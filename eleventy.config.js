import yaml from "js-yaml";

export default function (eleventyConfig) {
  eleventyConfig.addDataExtension("yml,yaml", (contents) => yaml.load(contents));

  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/embed": "embed" });
  eleventyConfig.addPassthroughCopy({ "src/CNAME": "CNAME" });
  eleventyConfig.addPassthroughCopy({ "src/favicon.ico": "favicon.ico" });
  eleventyConfig.addPassthroughCopy({ "src/.nojekyll": ".nojekyll" });

  // Nunjucks has no working selectattr('x','equalto',y): use these instead.
  eleventyConfig.addFilter("where", (list, key, value) => (list || []).filter((x) => x[key] === value));
  eleventyConfig.addFilter("whereNot", (list, key, value) => (list || []).filter((x) => x[key] !== value));
  eleventyConfig.addFilter("findBy", (list, key, value) => (list || []).find((x) => x[key] === value));
  eleventyConfig.addFilter("pageHref", (p) => p.href || p.file);
  eleventyConfig.addFilter("isExternal", (href) => /^(https?:|mailto:|tel:)/.test(href || ""));
  eleventyConfig.addFilter("json", (v) => JSON.stringify(v));
  eleventyConfig.addFilter("year", () => new Date().getFullYear());
  eleventyConfig.addFilter("host", (href) => { try { return new URL(href).hostname.replace(/^www\./, ""); } catch { return ""; } });

  // Dates on workshops.html: "11–13" and "March 2027".
  eleventyConfig.addFilter("dayRange", (from, to) => (to && to !== from ? `${+from.slice(8)}–${+to.slice(8)}` : String(+from.slice(8))));
  eleventyConfig.addFilter("monthYear", (d) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }));

  // Workshops: the day of the build in Istanbul decides which ones are already past (the page checks again by itself).
  const buildDay = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Istanbul" });
  eleventyConfig.addFilter("isPast", (w) => (w.lastDay || w.day) < buildDay);
  eleventyConfig.addFilter("soonestFirst", (list) => [...list].sort((a, b) => a.day.localeCompare(b.day)));
  // What the calendar needs to know: id, title and blocks of days [[from, to], …].
  eleventyConfig.addFilter("calendarData", (list) => list.map((w) => ({ id: w.id, title: w.title, days: (w.dates || [w]).map((d) => [d.day, d.lastDay || d.day]) })));
  eleventyConfig.addFilter("newestFirst", (list) => [...list].sort((a, b) => b.day.localeCompare(a.day)));

  // One build id per build: used for the service worker cache and asset cache-busting.
  const buildId = Date.now().toString(36);
  eleventyConfig.addGlobalData("buildId", buildId);

  return {
    dir: { input: "src", includes: "_includes", data: "_data", output: "_site" },
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk",
    templateFormats: ["njk", "11ty.js", "md"],
  };
}
