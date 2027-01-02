// @vitest-environment jsdom
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const SITE = "https://metro.itstom.me/";
const html = readFileSync("index.html", "utf8");
const doc = new DOMParser().parseFromString(html, "text/html");
const attr = (selector, name = "content") => doc.querySelector(selector)?.getAttribute(name);
/** Everything in public/ is served from the site root. */
const served = (path) => existsSync(`public${path}`);

describe("index.html metadata", () => {
  it("has a title and description that fit in a search result", () => {
    expect(doc.title.length).toBeLessThanOrEqual(60);
    const description = attr('meta[name="description"]');
    expect(description.length).toBeGreaterThanOrEqual(70);
    expect(description.length).toBeLessThanOrEqual(160);
  });

  it("points search engines and share cards at the live site", () => {
    expect(attr('link[rel="canonical"]', "href")).toBe(SITE);
    expect(attr('meta[property="og:url"]')).toBe(SITE);
    for (const key of ["type", "site_name", "title", "description", "image:alt", "locale"]) {
      expect(attr(`meta[property="og:${key}"]`), `og:${key}`).toBeTruthy();
    }
    expect(attr('meta[name="twitter:card"]')).toBe("summary_large_image");
  });

  it("links only to files that are actually shipped", () => {
    const image = new URL(attr('meta[property="og:image"]'));
    expect(image.origin + "/").toBe(SITE);
    expect(served(image.pathname)).toBe(true);
    for (const rel of ["icon", "apple-touch-icon", "manifest"]) {
      expect(served(attr(`link[rel="${rel}"]`, "href")), rel).toBe(true);
    }
  });

  it("carries valid structured data that credits both data sources", () => {
    const graph = JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)[
      "@graph"
    ];
    expect(graph.map((node) => node["@type"])).toEqual(["WebApplication", "Dataset"]);
    expect(graph[1].creditText).toMatch(/OpenStreetMap.*ODbL.*Namtang.*CC-BY 4\.0/);
  });

  it("gives readers without JavaScript real content in both languages", () => {
    const fallback = doc.querySelector("#root main");
    expect(fallback.querySelector("h1").textContent).toContain("Greater Bangkok Metro");
    expect(fallback.querySelector('p[lang="th"]')).toBeTruthy();
    expect(html).toMatch(/<noscript>[\s\S]*JavaScript[\s\S]*<\/noscript>/);
  });
});

describe("web app manifest", () => {
  const manifest = JSON.parse(readFileSync("public/site.webmanifest", "utf8"));

  it("meets the browsers' install requirements", () => {
    expect(manifest).toMatchObject({ start_url: "/", display: "standalone" });
    const sizes = manifest.icons.map((icon) => icon.sizes);
    expect(sizes).toEqual(expect.arrayContaining(["192x192", "512x512"]));
    expect(manifest.icons.some((icon) => icon.purpose === "maskable")).toBe(true);
  });

  it("lists only icons that are shipped", () => {
    for (const icon of manifest.icons) expect(served(icon.src), icon.src).toBe(true);
  });
});

it("robots.txt allows the site but not the binary timetable", () => {
  const robots = readFileSync("public/robots.txt", "utf8");
  expect(robots).toMatch(/^Allow: \/$/m);
  expect(robots).toMatch(/^Disallow: \/data\/$/m);
});
