/**
 * FSMEPT Exam Assignment Tool – FSM-only link.
 *
 * The website (eltfuture.com) links to THIS web app, never to the exam tool's own address.
 * Google only opens this web app for @fsm.edu.tr accounts, so outsiders never see the address.
 *
 * Deploy as: Web app · Execute as: Me · Who has access: Anyone within Fatih Sultan Mehmet Vakıf Üniversitesi
 *
 * Paste the exam tool's address (it looks like https://your-project.web.app) between the quotes below.
 * Keep it only here, in Apps Script: the website's files are public.
 */
var APP_URL = 'PASTE_THE_EXAM_TOOL_ADDRESS_HERE';

function doGet() {
  var ok = /^https:\/\/[^\s"'<>\\]+$/.test(APP_URL);
  return HtmlService.createHtmlOutput(ok ? openPage_(APP_URL) : setupPage_())
    .setTitle('FSMEPT Exam Assignment Tool')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function openPage_(url) {
  return shell_(
    '<h1>FSMEPT Exam Assignment Tool</h1>' +
    '<p>You are signed in with your FSM account.</p>' +
    '<a class="btn" href="' + url + '" target="_top">Open the tool</a>' +
    '<p class="fine">For FSM staff only. Please don’t share the tool’s address outside FSM.</p>' +
    // Try to go straight on; if the browser blocks it, the button above does it in one click.
    '<script>try { window.top.location.replace(' + JSON.stringify(url) + '); } catch (e) {}</script>'
  );
}

function setupPage_() {
  return shell_(
    '<h1>Link not set up yet</h1>' +
    '<p>In this Apps Script project, open <b>Code.gs</b> and paste the exam tool’s address into ' +
    '<b>APP_URL</b> (it starts with https://). Save, then deploy a new version.</p>'
  );
}

function shell_(body) {
  return '<!DOCTYPE html><html><head><base target="_top">' +
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif&family=Inter+Tight:wght@400;600&display=swap">' +
    '<style>' +
    'html,body{margin:0;min-height:100%;background:#0D1B2A;color:#E0E1DD;font-family:"Inter Tight",system-ui,sans-serif}' +
    '.card{max-width:520px;margin:12vh auto;padding:36px 32px;background:#fff;color:#0D1B2A;border-radius:20px;text-align:center}' +
    'h1{font-family:"Instrument Serif",Georgia,serif;font-weight:400;font-size:2rem;margin:0 0 10px}' +
    'p{color:#536378;line-height:1.5}' +
    '.btn{display:inline-block;margin-top:14px;padding:14px 26px;border-radius:999px;background:#00B4D8;color:#0D1B2A;font-weight:600;text-decoration:none}' +
    '.fine{font-size:.8rem;margin-top:22px}' +
    '</style></head><body><div class="card">' + body + '</div></body></html>';
}
