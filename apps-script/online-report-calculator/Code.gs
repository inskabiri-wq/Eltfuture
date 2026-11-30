/**
 * Prep Score Calculator – Google Apps Script web app.
 * Deploy as: Web app · Execute as: Me · Who has access: Anyone within Fatih Sultan Mehmet Vakıf Üniversitesi
 */
function doGet() {
  // Works whether the HTML file was named "Index" or "Index.html" in the editor.
  var names = ['Index', 'Index.html', 'index', 'index.html'];
  for (var i = 0; i < names.length; i++) {
    try {
      return HtmlService.createHtmlOutputFromFile(names[i])
        .setTitle('Prep Score Calculator')
        .addMetaTag('viewport', 'width=device-width, initial-scale=1')
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
    } catch (e) { /* try the next name */ }
  }
  return HtmlService.createHtmlOutput(
    '<div style="font-family:Arial,sans-serif;padding:32px;max-width:560px">' +
    '<h2>Calculator file not found</h2>' +
    '<p>In this Apps Script project, add an HTML file named <b>Index</b> (File → New → HTML file, type <b>Index</b>) ' +
    'and paste the contents of <b>Index.html</b> into it. Then deploy a new version.</p></div>'
  ).setTitle('Prep Score Calculator – setup');
}
