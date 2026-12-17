/**
 * meShop signups -> Google Sheet
 *
 * Paste this into the sheet's Apps Script editor (Extensions > Apps Script),
 * set SIGNUP_SECRET under Project Settings > Script properties, then
 * Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
 * Put the web app URL and the same secret in Vercel as SIGNUP_SHEET_URL and
 * SIGNUP_SHEET_SECRET. See README.md for the full steps.
 */
function doPost(e) {
  var body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply({ ok: false, error: "bad json" });
  }

  var secret = PropertiesService.getScriptProperties().getProperty("SIGNUP_SECRET");
  if (!secret || body.secret !== secret) {
    return reply({ ok: false, error: "unauthorized" });
  }

  var email = String(body.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return reply({ ok: false, error: "invalid email" });
  }

  // One signup at a time, so the duplicate check and the append can't race.
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(["email", "signed up at"]);
    }
    var found = sheet.getRange("A:A").createTextFinder(email).matchEntireCell(true).findNext();
    if (!found) {
      sheet.appendRow([email, new Date()]);
    }
    return reply({ ok: true, duplicate: Boolean(found) });
  } finally {
    lock.releaseLock();
  }
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
