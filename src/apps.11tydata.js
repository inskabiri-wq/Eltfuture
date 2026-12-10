// Stand-alone pages for the member apps: one page per site.json entry with "standalone": true.
export default {
  pagination: {
    data: "site.pages",
    size: 1,
    alias: "fp",
    before: (pages) => pages.filter((p) => p.standalone),
  },
};
