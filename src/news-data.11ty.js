// The AI news list (src/_data/news.json, newest first) as a public file the news pages read: /news.json
export const data = { permalink: "news.json", eleventyExcludeFromCollections: true };
export function render({ news }) {
  return JSON.stringify(news.map(({ title, summary, url, source, category, date_iso }) => ({ title, summary, url, source, category, date_iso })));
}
