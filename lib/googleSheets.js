import { promises as fs } from "fs";
import path from "path";

import { google } from "googleapis";

import { normalizeIsraeliPhoneNumber } from "./phone";

const DEFAULT_ELIGIBILITY_SPREADSHEET_ID = "1TfThAufRKKPk_Jxtdmg43fwQKLv8CJT7J8k8w2CjEhc";
const DEFAULT_ELIGIBILITY_RANGE = "Sheet1!A:A";
const DEFAULT_COUPON_SPREADSHEET_ID = "1VZ8dFuN2sVeBwt6BS0d8tgvxUWvZskYedTV1-jGbQwU";
const DEFAULT_COUPON_RANGE = "Sheet1!A:B";
const DEFAULT_SERVICE_ACCOUNT_FILE = "alufim-490408-75dfb164965c.json";
const CACHE_TTL_MS = 60 * 1000;

let cache = {
  expiresAt: 0,
  phoneNumbers: new Set()
};

function getSheetNameFromRange(range) {
  const [sheetName] = String(range).split("!");

  return range.includes("!") ? sheetName : "Sheet1";
}

async function loadServiceAccountCredentials() {
  if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    return JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
  }

  const configuredFile = process.env.GOOGLE_SERVICE_ACCOUNT_FILE || DEFAULT_SERVICE_ACCOUNT_FILE;
  const absolutePath = path.join(process.cwd(), configuredFile);
  const rawContents = await fs.readFile(absolutePath, "utf8");

  return JSON.parse(rawContents);
}

async function getSheetsClient() {
  const credentials = await loadServiceAccountCredentials();

  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"]
  });

  return google.sheets({ version: "v4", auth });
}

async function fetchPhoneNumbersFromSheet() {
  const sheets = await getSheetsClient();
  const spreadsheetId =
    process.env.GOOGLE_ELIGIBILITY_SPREADSHEET_ID || DEFAULT_ELIGIBILITY_SPREADSHEET_ID;
  const range = process.env.GOOGLE_ELIGIBILITY_RANGE || DEFAULT_ELIGIBILITY_RANGE;

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range
  });

  const rows = response.data.values || [];
  const normalizedNumbers = rows
    .flat()
    .map((value) => normalizeIsraeliPhoneNumber(value))
    .filter(Boolean);

  return new Set(normalizedNumbers);
}

async function getCachedPhoneNumbers() {
  const now = Date.now();

  if (cache.expiresAt > now && cache.phoneNumbers.size > 0) {
    return cache.phoneNumbers;
  }

  const phoneNumbers = await fetchPhoneNumbersFromSheet();

  cache = {
    expiresAt: now + CACHE_TTL_MS,
    phoneNumbers
  };

  return phoneNumbers;
}

export async function findPhoneNumber(rawPhoneNumber) {
  const normalizedInput = normalizeIsraeliPhoneNumber(rawPhoneNumber);

  if (!normalizedInput) {
    return false;
  }

  const phoneNumbers = await getCachedPhoneNumbers();

  return phoneNumbers.has(normalizedInput);
}

export async function claimNextCoupon(rawPhoneNumber) {
  const normalizedPhoneNumber = normalizeIsraeliPhoneNumber(rawPhoneNumber);

  if (!normalizedPhoneNumber) {
    return { ok: false, reason: "INVALID_PHONE" };
  }

  const sheets = await getSheetsClient();
  const spreadsheetId =
    process.env.GOOGLE_COUPON_SPREADSHEET_ID || DEFAULT_COUPON_SPREADSHEET_ID;
  const range = process.env.GOOGLE_COUPON_RANGE || DEFAULT_COUPON_RANGE;
  const sheetName = getSheetNameFromRange(range);

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range
  });

  const rows = response.data.values || [];
  const allocationCountBeforeClaim = rows.slice(1).reduce((count, currentRow) => {
    const normalizedUsedByPhone = normalizeIsraeliPhoneNumber(currentRow[1] || "");

    return normalizedUsedByPhone === normalizedPhoneNumber ? count + 1 : count;
  }, 0);

  for (let index = 1; index < rows.length; index += 1) {
    const [couponUrl = "", usedByPhone = ""] = rows[index];

    if (!couponUrl || usedByPhone) {
      continue;
    }

    const rowNumber = index + 1;

    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${sheetName}!B${rowNumber}`,
      valueInputOption: "RAW",
      requestBody: {
        values: [[normalizedPhoneNumber]]
      }
    });

    return {
      ok: true,
      allocatedPhoneNumber: normalizedPhoneNumber,
      allocationCount: allocationCountBeforeClaim + 1,
      couponUrl,
      rowNumber
    };
  }

  return {
    ok: false,
    allocatedPhoneNumber: normalizedPhoneNumber,
    allocationCount: allocationCountBeforeClaim,
    reason: "NO_COUPONS_AVAILABLE"
  };
}
