/**
 * Prep Score Calculator as a Google Apps Script web app.
 * Deploy with "Who has access: Anyone within your university"
 * so only @university.edu accounts can open it.
 */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Prep Score Calculator')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
