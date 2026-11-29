/**
 * Prep Score Calculator as a Google Apps Script web app.
 * Deploy with "Who has access: Anyone within Fatih Sultan Mehmet Vakıf Üniversitesi"
 * so only @fsm.edu.tr accounts can open it.
 */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Prep Score Calculator')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
