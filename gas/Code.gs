/**
 * 個人記帳儀表板 - Google Apps Script 後端 API
 *
 * 部署步驟：
 * 1. 開啟一個新的 Google 試算表，點擊上方選單「擴充功能」>「Apps Script」。
 * 2. 將本檔案全部內容貼上覆蓋原本的 Code.gs。
 * 3. 修改下方的 API_TOKEN 為你自己的秘密密碼。
 * 4. 點擊右上角「部署」>「新增部署作業」> 類型選「網頁應用程式」。
 *    - 執行身分：我
 *    - 誰可以存取：所有人（有 API_TOKEN 保護，無密碼無法讀寫）
 * 5. 複製產生的「網頁應用程式網址 (Web App URL)」，貼回記帳網頁的連線設定即可使用！
 */

const API_TOKEN = 'my-secret-token-2026'; // ⬅️ 請務必修改成你自己的密碼！

const SHEET_NAMES = {
  TRANSACTIONS: '明細',
  ACCOUNTS: '帳戶',
  CATEGORIES: '分類',
};

const HEADERS = {
  TRANSACTIONS: ['ID', 'Date', 'Type', 'Amount', 'Category', 'Account', 'ToAccount', 'Note', 'CreatedAt', 'UpdatedAt'],
  ACCOUNTS: ['ID', 'Name', 'Type', 'InitialBalance', 'Note', 'SortOrder'],
  CATEGORIES: ['ID', 'Name', 'Type', 'Icon', 'SortOrder'],
};

const DEFAULT_ACCOUNTS = [
  ['acc_cash', '錢包現金', 'cash', 3500, '隨身零用現金', 1],
  ['acc_bank', '銀行帳戶', 'bank', 85000, '薪轉／活存帳戶', 2],
  ['acc_card', '信用卡', 'credit', 0, '每月刷卡消費（負數為待繳金額）', 3],
  ['acc_ewallet', 'LINE Pay / 電子支付', 'ewallet', 2500, '行動支付與儲值金', 4],
];

const DEFAULT_CATEGORIES = [
  ['cat_food', '餐飲美食', 'expense', '🍜', 1],
  ['cat_transport', '交通通勤', 'expense', '🚇', 2],
  ['cat_shopping', '日常購物', 'expense', '🛍️', 3],
  ['cat_entertainment', '休閒娛樂', 'expense', '🎮', 4],
  ['cat_housing', '居家水電', 'expense', '🏠', 5],
  ['cat_health', '醫療保健', 'expense', '💊', 6],
  ['cat_education', '學習進修', 'expense', '📚', 7],
  ['cat_other_exp', '其他支出', 'expense', '📦', 8],
  ['cat_salary', '薪資獎金', 'income', '💼', 9],
  ['cat_invest', '投資理財', 'income', '📈', 10],
  ['cat_side', '副業收入', 'income', '💡', 11],
  ['cat_other_inc', '其他收入', 'income', '🎁', 12],
];

/**
 * 取得設定的 Token（優先讀取指令碼屬性，否則使用上方常數）
 */
function getConfiguredToken_() {
  const propToken = PropertiesService.getScriptProperties().getProperty('API_TOKEN');
  return (propToken || API_TOKEN || '').trim();
}

/**
 * 驗證 Token
 */
function verifyToken_(token) {
  const expected = getConfiguredToken_();
  return Boolean(expected && token && String(token).trim() === expected);
}

/**
 * 建立 JSON 回應
 */
function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * 初始化試算表工作表與預設資料
 */
function ensureSheets_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const txSheet = ensureSheet_(ss, SHEET_NAMES.TRANSACTIONS, HEADERS.TRANSACTIONS);
  const accSheet = ensureSheet_(ss, SHEET_NAMES.ACCOUNTS, HEADERS.ACCOUNTS);
  const catSheet = ensureSheet_(ss, SHEET_NAMES.CATEGORIES, HEADERS.CATEGORIES);

  if (accSheet.getLastRow() <= 1 && DEFAULT_ACCOUNTS.length > 0) {
    accSheet.getRange(2, 1, DEFAULT_ACCOUNTS.length, HEADERS.ACCOUNTS.length).setValues(DEFAULT_ACCOUNTS);
  }

  if (catSheet.getLastRow() <= 1 && DEFAULT_CATEGORIES.length > 0) {
    catSheet.getRange(2, 1, DEFAULT_CATEGORIES.length, HEADERS.CATEGORIES.length).setValues(DEFAULT_CATEGORIES);
  }

  return { txSheet, accSheet, catSheet };
}

function ensureSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#1e293b');
    headerRange.setFontColor('#f8fafc');
  }
  return sheet;
}

/**
 * 讀取工作表為物件陣列
 */
function readSheetRows_(sheet, headers) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  const values = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
  const tz = Session.getScriptTimeZone() || 'Asia/Taipei';

  return values
    .filter((row) => row[0] !== '' && row[0] !== null)
    .map((row) => {
      const obj = {};
      headers.forEach((key, idx) => {
        let val = row[idx];
        if (val instanceof Date) {
          val = key === 'Date'
            ? Utilities.formatDate(val, tz, 'yyyy-MM-dd')
            : Utilities.formatDate(val, tz, "yyyy-MM-dd'T'HH:mm:ss");
        }
        obj[key] = val;
      });
      return obj;
    });
}

function formatTransaction_(raw) {
  return {
    id: String(raw.ID || ''),
    date: String(raw.Date || ''),
    type: String(raw.Type || 'expense'),
    amount: Number(raw.Amount || 0),
    category: String(raw.Category || ''),
    account: String(raw.Account || ''),
    toAccount: String(raw.ToAccount || ''),
    note: String(raw.Note || ''),
    createdAt: String(raw.CreatedAt || ''),
    updatedAt: String(raw.UpdatedAt || ''),
  };
}

function formatAccount_(raw) {
  return {
    id: String(raw.ID || ''),
    name: String(raw.Name || ''),
    type: String(raw.Type || 'bank'),
    initialBalance: Number(raw.InitialBalance || 0),
    note: String(raw.Note || ''),
    sortOrder: Number(raw.SortOrder || 0),
  };
}

function formatCategory_(raw) {
  return {
    id: String(raw.ID || ''),
    name: String(raw.Name || ''),
    type: String(raw.Type || 'expense'),
    icon: String(raw.Icon || '📌'),
    sortOrder: Number(raw.SortOrder || 0),
  };
}

/**
 * 依據第一欄 ID 尋找列號（1-based），找不到回傳 -1
 */
function findRowById_(sheet, id) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return -1;
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) {
      return i + 2;
    }
  }
  return -1;
}

/**
 * GET 入口：讀取所有資料 (bootstrap)
 */
function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    if (!verifyToken_(params.token)) {
      return jsonResponse_({ ok: false, error: '驗證失敗：存取密碼 (Token) 不正確' });
    }

    const action = params.action || 'bootstrap';
    if (action !== 'bootstrap' && action !== 'ping') {
      return jsonResponse_({ ok: false, error: '不支援的 GET action：' + action });
    }

    if (action === 'ping') {
      return jsonResponse_({ ok: true, message: 'pong' });
    }

    const { txSheet, accSheet, catSheet } = ensureSheets_();
    const transactions = readSheetRows_(txSheet, HEADERS.TRANSACTIONS).map(formatTransaction_);
    const accounts = readSheetRows_(accSheet, HEADERS.ACCOUNTS).map(formatAccount_);
    const categories = readSheetRows_(catSheet, HEADERS.CATEGORIES).map(formatCategory_);

    return jsonResponse_({
      ok: true,
      data: {
        transactions,
        accounts,
        categories,
        spreadsheetName: SpreadsheetApp.getActiveSpreadsheet().getName(),
        syncedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}

/**
 * POST 入口：新增／編輯／刪除明細、帳戶、分類
 * 前端請使用 Content-Type: text/plain;charset=utf-8 送出 JSON 字串以避免 CORS Preflight 問題。
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);

    const bodyText = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const body = JSON.parse(bodyText);

    if (!verifyToken_(body.token)) {
      return jsonResponse_({ ok: false, error: '驗證失敗：存取密碼 (Token) 不正確' });
    }

    const action = body.action;
    const payload = body.payload || {};
    const { txSheet, accSheet, catSheet } = ensureSheets_();
    const now = new Date().toISOString();

    switch (action) {
      case 'addTransaction': {
        const id = payload.id || ('tx_' + Utilities.getUuid().slice(0, 8));
        const row = [
          id,
          "'" + String(payload.date || '').slice(0, 10),
          String(payload.type || 'expense'),
          Number(payload.amount || 0),
          String(payload.category || ''),
          String(payload.account || ''),
          String(payload.toAccount || ''),
          String(payload.note || ''),
          now,
          now,
        ];
        txSheet.appendRow(row);
        return jsonResponse_({
          ok: true,
          data: {
            id,
            date: String(payload.date || '').slice(0, 10),
            type: String(payload.type || 'expense'),
            amount: Number(payload.amount || 0),
            category: String(payload.category || ''),
            account: String(payload.account || ''),
            toAccount: String(payload.toAccount || ''),
            note: String(payload.note || ''),
            createdAt: now,
            updatedAt: now,
          },
        });
      }

      case 'updateTransaction': {
        const rowNum = findRowById_(txSheet, payload.id);
        if (rowNum === -1) {
          return jsonResponse_({ ok: false, error: '找不到該筆明細 ID：' + payload.id });
        }
        const existingCreatedAt = txSheet.getRange(rowNum, 9).getValue() || now;
        const row = [
          String(payload.id),
          "'" + String(payload.date || '').slice(0, 10),
          String(payload.type || 'expense'),
          Number(payload.amount || 0),
          String(payload.category || ''),
          String(payload.account || ''),
          String(payload.toAccount || ''),
          String(payload.note || ''),
          existingCreatedAt,
          now,
        ];
        txSheet.getRange(rowNum, 1, 1, HEADERS.TRANSACTIONS.length).setValues([row]);
        return jsonResponse_({
          ok: true,
          data: {
            id: String(payload.id),
            date: String(payload.date || '').slice(0, 10),
            type: String(payload.type || 'expense'),
            amount: Number(payload.amount || 0),
            category: String(payload.category || ''),
            account: String(payload.account || ''),
            toAccount: String(payload.toAccount || ''),
            note: String(payload.note || ''),
            createdAt: String(existingCreatedAt),
            updatedAt: now,
          },
        });
      }

      case 'deleteTransaction': {
        const rowNum = findRowById_(txSheet, payload.id);
        if (rowNum === -1) {
          return jsonResponse_({ ok: false, error: '找不到該筆明細 ID：' + payload.id });
        }
        txSheet.deleteRow(rowNum);
        return jsonResponse_({ ok: true, data: { id: String(payload.id) } });
      }

      case 'saveAccount': {
        const id = payload.id || ('acc_' + Utilities.getUuid().slice(0, 8));
        const rowNum = findRowById_(accSheet, id);
        const sortOrder = Number(payload.sortOrder || accSheet.getLastRow());
        const row = [
          id,
          String(payload.name || '').trim(),
          String(payload.type || 'bank'),
          Number(payload.initialBalance || 0),
          String(payload.note || ''),
          sortOrder,
        ];
        if (rowNum === -1) {
          accSheet.appendRow(row);
        } else {
          accSheet.getRange(rowNum, 1, 1, HEADERS.ACCOUNTS.length).setValues([row]);
        }
        return jsonResponse_({
          ok: true,
          data: {
            id,
            name: String(payload.name || '').trim(),
            type: String(payload.type || 'bank'),
            initialBalance: Number(payload.initialBalance || 0),
            note: String(payload.note || ''),
            sortOrder,
          },
        });
      }

      case 'deleteAccount': {
        const rowNum = findRowById_(accSheet, payload.id);
        if (rowNum === -1) {
          return jsonResponse_({ ok: false, error: '找不到該帳戶 ID：' + payload.id });
        }
        accSheet.deleteRow(rowNum);
        return jsonResponse_({ ok: true, data: { id: String(payload.id) } });
      }

      case 'saveCategory': {
        const id = payload.id || ('cat_' + Utilities.getUuid().slice(0, 8));
        const rowNum = findRowById_(catSheet, id);
        const sortOrder = Number(payload.sortOrder || catSheet.getLastRow());
        const row = [
          id,
          String(payload.name || '').trim(),
          String(payload.type || 'expense'),
          String(payload.icon || '📌'),
          sortOrder,
        ];
        if (rowNum === -1) {
          catSheet.appendRow(row);
        } else {
          catSheet.getRange(rowNum, 1, 1, HEADERS.CATEGORIES.length).setValues([row]);
        }
        return jsonResponse_({
          ok: true,
          data: {
            id,
            name: String(payload.name || '').trim(),
            type: String(payload.type || 'expense'),
            icon: String(payload.icon || '📌'),
            sortOrder,
          },
        });
      }

      case 'deleteCategory': {
        const rowNum = findRowById_(catSheet, payload.id);
        if (rowNum === -1) {
          return jsonResponse_({ ok: false, error: '找不到該分類 ID：' + payload.id });
        }
        catSheet.deleteRow(rowNum);
        return jsonResponse_({ ok: true, data: { id: String(payload.id) } });
      }

      default:
        return jsonResponse_({ ok: false, error: '不支援的 POST action：' + action });
    }
  } catch (err) {
    return jsonResponse_({ ok: false, error: err && err.message ? err.message : String(err) });
  } finally {
    lock.releaseLock();
  }
}
