import { buildDemoData } from './defaults.js';

const DEMO_STORAGE_KEY = 'ledgerflow_demo_v1';
const CONN_STORAGE_KEY = 'ledgerflow_gas_conn_v1';

function createId(prefix) {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function loadSavedConnection() {
  try {
    const rawSession = sessionStorage.getItem(CONN_STORAGE_KEY);
    if (rawSession) {
      return { ...JSON.parse(rawSession), remember: false };
    }
    const rawLocal = localStorage.getItem(CONN_STORAGE_KEY);
    if (rawLocal) {
      return { ...JSON.parse(rawLocal), remember: true };
    }
  } catch {
    // ignore storage parse failures
  }
  return null;
}

export function saveConnection(url, token, remember) {
  clearSavedConnection();
  const payload = JSON.stringify({ url: url.trim(), token: token.trim() });
  if (remember) {
    localStorage.setItem(CONN_STORAGE_KEY, payload);
  } else {
    sessionStorage.setItem(CONN_STORAGE_KEY, payload);
  }
}

export function clearSavedConnection() {
  localStorage.removeItem(CONN_STORAGE_KEY);
  sessionStorage.removeItem(CONN_STORAGE_KEY);
}

/* ---------------- Demo Provider (localStorage) ---------------- */
function readDemoStore() {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.transactions) && Array.isArray(parsed.accounts) && Array.isArray(parsed.categories)) {
        return parsed;
      }
    }
  } catch {
    // fallback to fresh demo data
  }
  const fresh = buildDemoData();
  writeDemoStore(fresh);
  return fresh;
}

function writeDemoStore(data) {
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(data));
}

export function resetDemoStore() {
  const fresh = buildDemoData();
  writeDemoStore(fresh);
  return fresh;
}

/* ---------------- GAS Remote Client ---------------- */
async function gasGet(url, token, action) {
  const endpoint = new URL(url);
  endpoint.searchParams.set('action', action);
  endpoint.searchParams.set('token', token);
  endpoint.searchParams.set('_t', String(Date.now()));

  const res = await fetch(endpoint.toString(), { method: 'GET' });
  if (!res.ok) {
    throw new Error(`HTTP 錯誤 (${res.status})，請確認 GAS 網址是否已部署為網頁應用程式`);
  }
  const json = await res.json();
  if (!json.ok) {
    throw new Error(json.error || 'Google Apps Script 回傳失敗');
  }
  return json.data;
}

async function gasPost(url, token, action, payload) {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({ token, action, payload }),
  });
  if (!res.ok) {
    throw new Error(`HTTP 錯誤 (${res.status})`);
  }
  const json = await res.json();
  if (!json.ok) {
    throw new Error(json.error || '寫入 Google 試算表失敗');
  }
  return json.data;
}

/* ---------------- Unified Data API ---------------- */
export async function fetchAllData(conn) {
  if (!conn) {
    return readDemoStore();
  }
  return gasGet(conn.url, conn.token, 'bootstrap');
}

export async function addTransaction(conn, tx) {
  if (!conn) {
    const store = readDemoStore();
    const record = { ...tx, id: createId('tx') };
    store.transactions.push(record);
    writeDemoStore(store);
    return record;
  }
  return gasPost(conn.url, conn.token, 'addTransaction', tx);
}

export async function updateTransaction(conn, tx) {
  if (!conn) {
    const store = readDemoStore();
    const idx = store.transactions.findIndex((item) => item.id === tx.id);
    if (idx === -1) throw new Error('找不到要編輯的帳目');
    store.transactions[idx] = { ...store.transactions[idx], ...tx };
    writeDemoStore(store);
    return store.transactions[idx];
  }
  return gasPost(conn.url, conn.token, 'updateTransaction', tx);
}

export async function deleteTransaction(conn, id) {
  if (!conn) {
    const store = readDemoStore();
    store.transactions = store.transactions.filter((item) => item.id !== id);
    writeDemoStore(store);
    return { id };
  }
  return gasPost(conn.url, conn.token, 'deleteTransaction', { id });
}

export async function saveAccount(conn, account) {
  if (!conn) {
    const store = readDemoStore();
    if (account.id) {
      const idx = store.accounts.findIndex((a) => a.id === account.id);
      if (idx !== -1) {
        store.accounts[idx] = { ...store.accounts[idx], ...account };
        writeDemoStore(store);
        return store.accounts[idx];
      }
    }
    const created = {
      ...account,
      id: createId('acc'),
      sortOrder: store.accounts.length + 1,
    };
    store.accounts.push(created);
    writeDemoStore(store);
    return created;
  }
  return gasPost(conn.url, conn.token, 'saveAccount', account);
}

export async function deleteAccount(conn, id) {
  if (!conn) {
    const store = readDemoStore();
    store.accounts = store.accounts.filter((a) => a.id !== id);
    writeDemoStore(store);
    return { id };
  }
  return gasPost(conn.url, conn.token, 'deleteAccount', { id });
}

export async function saveCategory(conn, category) {
  if (!conn) {
    const store = readDemoStore();
    const created = {
      ...category,
      id: createId('cat'),
      sortOrder: store.categories.length + 1,
    };
    store.categories.push(created);
    writeDemoStore(store);
    return created;
  }
  return gasPost(conn.url, conn.token, 'saveCategory', category);
}

export async function deleteCategory(conn, id) {
  if (!conn) {
    const store = readDemoStore();
    store.categories = store.categories.filter((c) => c.id !== id);
    writeDemoStore(store);
    return { id };
  }
  return gasPost(conn.url, conn.token, 'deleteCategory', { id });
}
