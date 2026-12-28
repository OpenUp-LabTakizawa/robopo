export type SitePage = {
  hrefs: string[]
  mainHrefs: string[]
  ids: Set<string>
}

export async function parsePage(html: string): Promise<SitePage> {
  const page: SitePage = { hrefs: [], mainHrefs: [], ids: new Set() }
  const response = new HTMLRewriter()
    .on("a[href]", {
      element(element) {
        const href = element.getAttribute("href")
        if (href !== null) {
          page.hrefs.push(href)
        }
      },
    })
    .on("main a[href]", {
      element(element) {
        const href = element.getAttribute("href")
        if (href !== null) {
          page.mainHrefs.push(href)
        }
      },
    })
    .on("[id]", {
      element(element) {
        const id = element.getAttribute("id")
        if (id !== null) {
          page.ids.add(id)
        }
      },
    })
    .transform(new Response(html))
  await response.text()
  return page
}

function hasNonAscii(value: string): boolean {
  return [...value].some((character) => character.charCodeAt(0) > 127)
}

function pagePath(path: string): string {
  return path.replace(/\/index\.html$/, "/").replace(/\/$/, "")
}

export function findBrokenLinks(
  pages: ReadonlyMap<string, SitePage>,
  assets: ReadonlySet<string>,
  siteUrl: string,
  baseUrl: string,
): string[] {
  const origin = new URL(siteUrl).origin
  const routes = new Map(
    [...pages].map(([path, page]) => [pagePath(path), page]),
  )
  const errors: string[] = []

  for (const [path, page] of pages) {
    for (const href of page.hrefs) {
      let destination: URL
      let decodedPath: string
      let fragment: string
      try {
        destination = new URL(href, new URL(path, origin))
        if (
          destination.origin !== origin ||
          !["http:", "https:"].includes(destination.protocol)
        ) {
          continue
        }
        decodedPath = decodeURIComponent(destination.pathname)
        fragment = decodeURIComponent(destination.hash.slice(1))
      } catch {
        errors.push(`${path}: invalid link ${href}`)
        continue
      }

      if (!decodedPath.startsWith(baseUrl)) {
        errors.push(`${path}: link outside base URL ${href}`)
        continue
      }
      if (hasNonAscii(decodedPath) || hasNonAscii(fragment)) {
        errors.push(`${path}: non-English URL ${href}`)
      }

      const target = routes.get(pagePath(decodedPath))
      if (!target && !assets.has(decodedPath)) {
        errors.push(`${path}: missing destination ${href}`)
      } else if (target && fragment && !target.ids.has(fragment)) {
        errors.push(`${path}: missing anchor ${href}`)
      }
    }
  }

  return errors
}
