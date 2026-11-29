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
