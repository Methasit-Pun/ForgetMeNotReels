const { google } = require('googleapis');
const path = require('path');

const SHEET_TAB = 'Videos';
const HEADERS = ['videoId', 'title', 'url', 'thumbnail', 'description', 'transcript', 'savedAt'];

function getAuth() {
  return new google.auth.GoogleAuth({
    keyFile: path.resolve(process.env.GOOGLE_SERVICE_ACCOUNT_PATH),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
}

async function getSheetsClient() {
  const auth = getAuth();
  return google.sheets({ version: 'v4', auth });
}

/**
 * Append an array of video objects as rows to the Google Sheet.
 * Writes the header row first if the sheet is empty.
 */
async function appendRows(videos) {
  const sheets = await getSheetsClient();
  const spreadsheetId = process.env.GOOGLE_SHEET_ID;

  // Check if sheet has any data (to decide if we need to write headers)
  const existing = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${SHEET_TAB}!A1:A1`,
  });

  const rows = [];
  if (!existing.data.values || existing.data.values.length === 0) {
    rows.push(HEADERS);
  }

  for (const v of videos) {
    rows.push([
      v.videoId,
      v.title,
      `https://www.youtube.com/watch?v=${v.videoId}`,
      v.thumbnail,
      v.description,
      v.transcript,
      v.savedAt,
    ]);
  }

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `${SHEET_TAB}!A:G`,
    valueInputOption: 'RAW',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values: rows },
  });
}

/**
 * Read all rows from the sheet and return as an array of objects.
 * Skips the header row.
 */
async function getAllRows() {
  const sheets = await getSheetsClient();
  const spreadsheetId = process.env.GOOGLE_SHEET_ID;

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${SHEET_TAB}!A:G`,
  });

  const rows = response.data.values || [];
  if (rows.length <= 1) return []; // empty or header only

  const [, ...dataRows] = rows; // skip header
  return dataRows.map((row) => ({
    videoId: row[0] || '',
    title: row[1] || '',
    url: row[2] || '',
    thumbnail: row[3] || '',
    description: row[4] || '',
    transcript: row[5] || '',
    savedAt: row[6] || '',
  }));
}

module.exports = { appendRows, getAllRows };
