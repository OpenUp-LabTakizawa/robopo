import { describe, expect, test } from "bun:test"
import { findBrokenLinks, parsePage } from "../utils/site-links"

const origin = "https://example.github.io"
const base = "/robopo/"

async function check(href: string): Promise<string[]> {
  const pages = new Map([
    [
      "/robopo/index.html",
      await parsePage(
        `<a href="${href}">日本語のラベル</a><h2 id="intro">Intro</h2>`,
      ),
    ],
    [
      "/robopo/docs/category/scoring/index.html",
      await parsePage('<h2 id="overview">Overview</h2>'),
    ],
  ])
  return findBrokenLinks(
    pages,
    new Set(["/robopo/files/manual.pdf"]),
    origin,
    base,
  )
}

describe("generated documentation links", () => {
  test("distinguishes the homepage cards from footer links", async () => {
    const page = await parsePage(
      '<main><a href="/robopo/docs/category/admin">大会運営</a></main><footer><a href="/robopo/docs/category/results">集計・印刷</a></footer>',
    )
    expect(page.mainHrefs).toEqual(["/robopo/docs/category/admin"])
    expect(page.hrefs).toHaveLength(2)
  })

  test.each([
    "/robopo/docs/category/scoring",
    "/robopo/docs/category/scoring/",
    "/robopo/docs/category/scoring/index.html#overview",
    "docs/category/scoring#overview",
    "#intro",
    "/robopo/files/manual.pdf",
    "https://example.com/日本語",
    "mailto:hello@example.com",
  ])("accepts %s", async (href) => {
    expect(await check(href)).toEqual([])
  })

  test("detects a raw homepage link missing the GitHub Pages base URL", async () => {
    expect(await check("/docs/category/scoring")).toEqual([
      "/robopo/index.html: link outside base URL /docs/category/scoring",
    ])
  })

  test("detects a missing page", async () => {
    expect(await check("/robopo/docs/category/missing")).toEqual([
      "/robopo/index.html: missing destination /robopo/docs/category/missing",
    ])
  })

  test.each(["#missing", "/robopo/docs/category/scoring#missing"])(
    "detects a missing anchor %s",
    async (href) => {
      expect(await check(href)).toEqual([
        `/robopo/index.html: missing anchor ${href}`,
      ])
    },
  )

  test.each(["/robopo/docs/category/採点者向け", "#%E6%8E%A1%E7%82%B9"])(
    "rejects non-English paths or anchors %s",
    async (href) => {
      expect(await check(href)).toContain(
        `/robopo/index.html: non-English URL ${href}`,
      )
    },
  )

  test("rejects invalid URL encoding", async () => {
    expect(await check("/robopo/docs/%")).toEqual([
      "/robopo/index.html: invalid link /robopo/docs/%",
    ])
  })
})
