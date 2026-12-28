import { expect, test } from "bun:test"
import { fileURLToPath } from "node:url"
import config from "../../docusaurus.config"
import { findBrokenLinks, parsePage, type SitePage } from "../utils/site-links"

test("all generated site links and anchors resolve under the Pages base URL", async () => {
  const buildDir = fileURLToPath(new URL("../../build/", import.meta.url))
  const pages = new Map<string, SitePage>()
  const assets = new Set<string>()

  for await (const file of new Bun.Glob("**/*").scan({
    cwd: buildDir,
    onlyFiles: true,
    dot: true,
  })) {
    const path = config.baseUrl + file
    assets.add(path)
    if (file.endsWith(".html")) {
      pages.set(path, await parsePage(await Bun.file(buildDir + file).text()))
    }
  }

  const homepage = pages.get(`${config.baseUrl}index.html`)
  expect(homepage).toBeDefined()
  // All three cards must resolve under the configured base URL.
  expect(homepage?.mainHrefs).toEqual(
    ["scoring", "results", "admin"].map(
      (slug) => `${config.baseUrl}docs/category/${slug}`,
    ),
  )
  expect(findBrokenLinks(pages, assets, config.url, config.baseUrl)).toEqual([])
})
