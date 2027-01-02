// The page exists only when the account is connected to Firebase (site.json → account.firebase; public values, the rules protect the data).
// "open": true shows the links to it on the courses page and in the lesson plans.
export default { eleventyComputed: { permalink: (d) => (d.site.account?.firebase ? "account.html" : false) } };
