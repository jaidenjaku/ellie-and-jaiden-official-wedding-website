// GOOGLE SHEET SCRIPT
// This is a copy for safekeeping. The website does not use this file.
// The working version lives in your Google Sheet, under Extensions > Apps Script.

const HEADINGS = ['Submitted', 'First name', 'Last name', 'Email', 'Attending', 'Party size', 'Guests'];

// RUN THIS ONCE: makes the "RSVPs" and "Totals" tabs
function setup() {
  const file = SpreadsheetApp.getActiveSpreadsheet();

  if (!file.getSheetByName('RSVPs')) {
    const list = file.insertSheet('RSVPs');
    list.appendRow(HEADINGS);
    list.getRange('A1:G1').setFontWeight('bold');
    list.setFrozenRows(1);
  }

  if (!file.getSheetByName('Totals')) {
    const totals = file.insertSheet('Totals');
    totals.getRange('A1:B3').setValues([
      ['Total people coming', '=SUM(RSVPs!F2:F)'],
      ['Replies: yes', '=COUNTIF(RSVPs!E2:E,"Yes")'],
      ['Replies: no', '=COUNTIF(RSVPs!E2:E,"No")'],
    ]);
    totals.getRange('A1:A3').setFontWeight('bold');
    totals.autoResizeColumn(1);
  }

  // Asks Google for permission to email you, so it's ready for the first RSVP
  MailApp.getRemainingDailyQuota();
}

// Runs each time a guest presses Send
function doPost(request) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);   // if two guests send at once, they take turns

    const answers = JSON.parse(request.postData.contents);
    const first = clean(answers.firstName);
    const last = clean(answers.lastName);
    const email = clean(answers.email);
    const coming = answers.attending === 'Yes';
    if (!first || !last || !email || !['Yes', 'No'].includes(answers.attending)) {
      throw new Error('Missing answers');
    }

    const guests = coming ? (answers.guests || []).slice(0, 20).map(clean).filter(Boolean) : [];
    const partySize = coming ? 1 + guests.length : 0;
    const row = [new Date(), first, last, email, answers.attending, partySize, guests.join(', ')];

    // Same name and email as before? Update that row, so nobody is counted twice.
    const list = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('RSVPs');
    const key = values => values.slice(1, 4).join('|').toLowerCase();
    const found = list.getDataRange().getValues().findIndex((old, i) => i > 0 && key(old) === key(row));
    if (found > 0) {
      list.getRange(found + 1, 1, 1, row.length).setValues([row]);
    } else {
      list.appendRow(row);
    }
    SpreadsheetApp.flush();

    emailMe(row, found > 0);
    return reply({ ok: true });
  } catch (error) {
    console.error(error);
    return reply({ ok: false });
  } finally {
    lock.releaseLock();
  }
}

// Shows a short message if you open the web app link yourself
function doGet() {
  return ContentService.createTextOutput('The RSVP script is working!');
}

// Emails you about each RSVP. If the email fails, the RSVP is still saved.
function emailMe(row, updated) {
  try {
    const [, first, last, email, attending, partySize, guests] = row;
    MailApp.sendEmail(
      Session.getEffectiveUser().getEmail(),
      `${updated ? 'Updated RSVP' : 'RSVP'}: ${first} ${last} - ${attending}`,
      `Name: ${first} ${last}\nEmail: ${email}\nAttending: ${attending}\nParty size: ${partySize}\nGuests: ${guests || 'none'}`
    );
  } catch (error) {
    console.error(error);
  }
}

// Tidies an answer, and stops the Sheet from treating it as a formula
function clean(answer) {
  return String(answer || '').trim().slice(0, 200).replace(/^[=+\-@\s]+/, '');
}

function reply(message) {
  return ContentService.createTextOutput(JSON.stringify(message)).setMimeType(ContentService.MimeType.JSON);
}
