// Pagination for tool + app pages (one page per entry in site.json).
export default {
  pagination: {
    data: "site.pages",
    size: 1,
    alias: "fp",
    before: (pages) => pages.filter((p) => p.kind === "tool" || p.kind === "app"),
  },
};
