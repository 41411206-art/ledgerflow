import {
  ACCOUNT_TYPE_LABELS,
} from './defaults.js';
import {
  loadSavedConnection,
  saveConnection,
  clearSavedConnection,
  resetDemoStore,
  fetchAllData,
  addTransaction,
  updateTransaction,
  deleteTransaction,
  saveAccount,
  deleteAccount,
  saveCategory,
  deleteCategory,
} from './api.js';
import {
  renderTrendChart,
  renderCategoryChart,
} from './charts.js';

const VIEW_META = {
  overview: {
    title: '總覽儀表板',
    subtitle: '掌握本月收支、帳戶餘額與消費趨勢',
  },
  transactions: {
    title: '帳目明細表',
    subtitle: '多欄位篩選、即時搜尋、編輯與匯出 CSV',
  },
  manage: {
    title: '帳戶與分類',
    subtitle: '維護現金、銀行、信用卡餘額與自訂收支分類',
  },
  guide: {
    title: '試算表串接教學',
    subtitle: '5 分鐘將 GitHub Pages 儀表板連到你自己的 Google 試算表',
  },
};

function getTodayYmd() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getCurrentYm() {
  return getTodayYmd().slice(0, 7);
}

function shiftYm(ym, delta) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatMoney(val, withSign = false) {
  const num = Math.round(Number(val || 0));
  const absFormatted = Math.abs(num).toLocaleString('zh-TW');
  if (num < 0) return `-NT$ ${absFormatted}`;
  if (withSign && num > 0) return `+NT$ ${absFormatted}`;
  return `NT$ ${absFormatted}`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const state = {
  connection: loadSavedConnection(),
  spreadsheetName: '',
  transactions: [],
  accounts: [],
  categories: [],
  activeView: 'overview',
  activeMonth: getCurrentYm(),
  showAllMonths: false,
  txFormType: 'expense',
  filters: {
    search: '',
    type: 'all',
    category: 'all',
    account: 'all',
    dateFrom: '',
    dateTo: '',
    sort: 'date_desc',
  },
};

const els = {
  sidebar: document.getElementById('sidebar'),
  sidebarBackdrop: document.getElementById('sidebarBackdrop'),
  openSidebarBtn: document.getElementById('openSidebarBtn'),
  closeSidebarBtn: document.getElementById('closeSidebarBtn'),
  connectionStatusBox: document.getElementById('connectionStatusBox'),
  connectionStatusLabel: document.getElementById('connectionStatusLabel'),
  connectionStatusDesc: document.getElementById('connectionStatusDesc'),
  openConnectModalBtn: document.getElementById('openConnectModalBtn'),
  resetDemoBtn: document.getElementById('resetDemoBtn'),
  syncBtn: document.getElementById('syncBtn'),
  pageTitle: document.getElementById('pageTitle'),
  pageSubtitle: document.getElementById('pageSubtitle'),
  monthSwitcher: document.getElementById('monthSwitcher'),
  prevMonthBtn: document.getElementById('prevMonthBtn'),
  activeMonthInput: document.getElementById('activeMonthInput'),
  nextMonthBtn: document.getElementById('nextMonthBtn'),
  allMonthsBtn: document.getElementById('allMonthsBtn'),

  kpiIncomeLabel: document.getElementById('kpiIncomeLabel'),
  kpiIncome: document.getElementById('kpiIncome'),
  kpiIncomeCount: document.getElementById('kpiIncomeCount'),
  kpiExpenseLabel: document.getElementById('kpiExpenseLabel'),
  kpiExpense: document.getElementById('kpiExpense'),
  kpiExpenseCount: document.getElementById('kpiExpenseCount'),
  kpiNetLabel: document.getElementById('kpiNetLabel'),
  kpiNet: document.getElementById('kpiNet'),
  kpiSavingsRate: document.getElementById('kpiSavingsRate'),
  kpiTotalAssets: document.getElementById('kpiTotalAssets'),
  kpiAccountCount: document.getElementById('kpiAccountCount'),

  trendChart: document.getElementById('trendChart'),
  trendChartFallback: document.getElementById('trendChartFallback'),
  categoryChart: document.getElementById('categoryChart'),
  categoryChartFallback: document.getElementById('categoryChartFallback'),
  categoryChartTitle: document.getElementById('categoryChartTitle'),
  categoryChartDesc: document.getElementById('categoryChartDesc'),
  categoryBreakdownList: document.getElementById('categoryBreakdownList'),
  overviewAccountsGrid: document.getElementById('overviewAccountsGrid'),
  recentTxBody: document.getElementById('recentTxBody'),

  filterSearch: document.getElementById('filterSearch'),
  filterType: document.getElementById('filterType'),
  filterCategory: document.getElementById('filterCategory'),
  filterAccount: document.getElementById('filterAccount'),
  filterDateFrom: document.getElementById('filterDateFrom'),
  filterDateTo: document.getElementById('filterDateTo'),
  filterSort: document.getElementById('filterSort'),
  clearFiltersBtn: document.getElementById('clearFiltersBtn'),
  exportCsvBtn: document.getElementById('exportCsvBtn'),
  txSummaryBar: document.getElementById('txSummaryBar'),
  txTableBody: document.getElementById('txTableBody'),

  manageAccountsList: document.getElementById('manageAccountsList'),
  expenseCategoryChips: document.getElementById('expenseCategoryChips'),
  incomeCategoryChips: document.getElementById('incomeCategoryChips'),

  txModal: document.getElementById('txModal'),
  txModalTitle: document.getElementById('txModalTitle'),
  txForm: document.getElementById('txForm'),
  txId: document.getElementById('txId'),
  txDate: document.getElementById('txDate'),
  txAmount: document.getElementById('txAmount'),
  txCategoryField: document.getElementById('txCategoryField'),
  txCategory: document.getElementById('txCategory'),
  txAccountLabel: document.getElementById('txAccountLabel'),
  txAccount: document.getElementById('txAccount'),
  txToAccountField: document.getElementById('txToAccountField'),
  txToAccount: document.getElementById('txToAccount'),
  txNote: document.getElementById('txNote'),
  txSubmitBtn: document.getElementById('txSubmitBtn'),

  connectModal: document.getElementById('connectModal'),
  connectForm: document.getElementById('connectForm'),
  gasUrlInput: document.getElementById('gasUrlInput'),
  gasTokenInput: document.getElementById('gasTokenInput'),
  rememberConnCheckbox: document.getElementById('rememberConnCheckbox'),
  connectErrorBox: document.getElementById('connectErrorBox'),
  disconnectBtn: document.getElementById('disconnectBtn'),
  connectSubmitBtn: document.getElementById('connectSubmitBtn'),

  accountModal: document.getElementById('accountModal'),
  accountModalTitle: document.getElementById('accountModalTitle'),
  accountForm: document.getElementById('accountForm'),
  accountId: document.getElementById('accountId'),
  accountName: document.getElementById('accountName'),
  accountType: document.getElementById('accountType'),
  accountInitialBalance: document.getElementById('accountInitialBalance'),
  accountNote: document.getElementById('accountNote'),

  categoryModal: document.getElementById('categoryModal'),
  categoryForm: document.getElementById('categoryForm'),
  categoryType: document.getElementById('categoryType'),
  categoryIcon: document.getElementById('categoryIcon'),
  categoryName: document.getElementById('categoryName'),

  toastContainer: document.getElementById('toastContainer'),
};

function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  els.toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3200);
}

function openModal(modalEl) {
  modalEl.classList.remove('hidden');
}

function closeModal(modalEl) {
  modalEl.classList.add('hidden');
}

function closeSidebarMobile() {
  els.sidebar.classList.remove('open');
  els.sidebarBackdrop.classList.add('hidden');
}

function setActiveView(viewName) {
  state.activeView = viewName;
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });
  document.querySelectorAll('.view').forEach((section) => {
    section.classList.toggle('active', section.id === `view-${viewName}`);
  });
  const meta = VIEW_META[viewName] || VIEW_META.overview;
  els.pageTitle.textContent = meta.title;
  els.pageSubtitle.textContent = meta.subtitle;
  els.monthSwitcher.classList.toggle('hidden', viewName === 'manage' || viewName === 'guide');
  closeSidebarMobile();
}

function getCategoryIcon(name) {
  if (name === '帳戶轉帳') return '🔁';
  const match = state.categories.find((c) => c.name === name);
  return match ? match.icon : '📌';
}

function computeAccountBalances() {
  const map = new Map();
  state.accounts.forEach((acc) => {
    map.set(acc.name, Number(acc.initialBalance || 0));
  });

  state.transactions.forEach((tx) => {
    const amt = Number(tx.amount || 0);
    if (tx.type === 'income' && map.has(tx.account)) {
      map.set(tx.account, map.get(tx.account) + amt);
    } else if (tx.type === 'expense' && map.has(tx.account)) {
      map.set(tx.account, map.get(tx.account) - amt);
    } else if (tx.type === 'transfer') {
      if (map.has(tx.account)) {
        map.set(tx.account, map.get(tx.account) - amt);
      }
      if (tx.toAccount && map.has(tx.toAccount)) {
        map.set(tx.toAccount, map.get(tx.toAccount) + amt);
      }
    }
  });

  return state.accounts.map((acc) => ({
    ...acc,
    balance: map.get(acc.name) ?? Number(acc.initialBalance || 0),
  }));
}

function getScopedTransactions() {
  if (state.showAllMonths) return state.transactions;
  return state.transactions.filter((tx) => String(tx.date || '').startsWith(state.activeMonth));
}

function renderConnectionUI() {
  const isConnected = Boolean(state.connection);
  els.connectionStatusBox.classList.toggle('status-connected', isConnected);
  els.connectionStatusBox.classList.toggle('status-demo', !isConnected);
  els.syncBtn.classList.toggle('hidden', !isConnected);
  els.resetDemoBtn.classList.toggle('hidden', isConnected);

  if (isConnected) {
    els.connectionStatusLabel.textContent = 'Google 試算表已連線';
    els.connectionStatusDesc.textContent = state.spreadsheetName
      ? `試算表：${state.spreadsheetName}`
      : '所有新增與修改將即時同步至你的試算表。';
    els.openConnectModalBtn.textContent = '連線設定 / 中斷';
  } else {
    els.connectionStatusLabel.textContent = 'Demo 展示模式';
    els.connectionStatusDesc.textContent = '目前顯示範例資料，不會影響你的 Google 試算表。';
    els.openConnectModalBtn.textContent = '連線我的試算表';
  }
}

function renderMonthControls() {
  els.activeMonthInput.value = state.activeMonth;
  els.activeMonthInput.disabled = state.showAllMonths;
  els.prevMonthBtn.disabled = state.showAllMonths;
  els.nextMonthBtn.disabled = state.showAllMonths;
  els.allMonthsBtn.classList.toggle('active-toggle', state.showAllMonths);
  els.allMonthsBtn.textContent = state.showAllMonths ? '全部期間 ✓' : '全部';
}

function renderOverview() {
  const scopedTx = getScopedTransactions();
  const periodText = state.showAllMonths ? '全部期間' : state.activeMonth;

  const incomeTx = scopedTx.filter((t) => t.type === 'income');
  const expenseTx = scopedTx.filter((t) => t.type === 'expense');
  const totalIncome = incomeTx.reduce((s, t) => s + Number(t.amount || 0), 0);
  const totalExpense = expenseTx.reduce((s, t) => s + Number(t.amount || 0), 0);
  const net = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? Math.round((net / totalIncome) * 100) : null;

  const accountBalances = computeAccountBalances();
  const totalAssets = accountBalances.reduce((s, a) => s + a.balance, 0);

  els.kpiIncomeLabel.textContent = `${periodText} 總收入`;
  els.kpiIncome.textContent = formatMoney(totalIncome);
  els.kpiIncomeCount.textContent = `${incomeTx.length} 筆收入`;

  els.kpiExpenseLabel.textContent = `${periodText} 總支出`;
  els.kpiExpense.textContent = formatMoney(totalExpense);
  els.kpiExpenseCount.textContent = `${expenseTx.length} 筆支出`;

  els.kpiNetLabel.textContent = `${periodText} 淨結餘`;
  els.kpiNet.textContent = formatMoney(net, true);
  els.kpiNet.className = `kpi-value mono ${net >= 0 ? 'text-income' : 'text-expense'}`;
  els.kpiSavingsRate.textContent = savingsRate !== null ? `儲蓄率 ${savingsRate}%` : '尚無收入基準';

  els.kpiTotalAssets.textContent = formatMoney(totalAssets);
  els.kpiAccountCount.textContent = `${accountBalances.length} 個帳戶合計`;

  // 6-month trend anchored at activeMonth (or current month if all months)
  const anchorYm = state.showAllMonths ? getCurrentYm() : state.activeMonth;
  const monthlySeries = [];
  for (let i = -5; i <= 0; i++) {
    const ym = shiftYm(anchorYm, i);
    const monthTxs = state.transactions.filter((t) => String(t.date || '').startsWith(ym));
    const inc = monthTxs.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);
    const exp = monthTxs.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);
    monthlySeries.push({ ym, label: ym.slice(2), income: inc, expense: exp });
  }
  renderTrendChart(els.trendChart, els.trendChartFallback, monthlySeries);

  // Category breakdown
  els.categoryChartTitle.textContent = `${periodText} 支出分類佔比`;
  const catMap = new Map();
  expenseTx.forEach((t) => {
    const key = t.category || '未分類';
    catMap.set(key, (catMap.get(key) || 0) + Number(t.amount || 0));
  });
  const catItems = Array.from(catMap.entries())
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount);

  const { items: coloredCats } = renderCategoryChart(els.categoryChart, els.categoryChartFallback, catItems);
  if (coloredCats.length === 0) {
    els.categoryBreakdownList.innerHTML = '<li class="text-muted">此期間沒有支出資料</li>';
  } else {
    els.categoryBreakdownList.innerHTML = coloredCats
      .map(
        (c) => `
          <li class="breakdown-item">
            <div class="breakdown-left">
              <span class="breakdown-dot" style="background:${c.color}"></span>
              <span class="breakdown-name">${escapeHtml(getCategoryIcon(c.name))} ${escapeHtml(c.name)}</span>
            </div>
            <div class="breakdown-right">
              <span class="breakdown-pct">${c.percent}%</span>
              <span class="mono">${formatMoney(c.amount)}</span>
            </div>
          </li>
        `
      )
      .join('');
  }

  // Overview Accounts
  if (accountBalances.length === 0) {
    els.overviewAccountsGrid.innerHTML = '<p class="text-muted">尚未建立帳戶</p>';
  } else {
    els.overviewAccountsGrid.innerHTML = accountBalances
      .map(
        (acc) => `
          <div class="account-mini-card">
            <div class="account-mini-top">
              <span class="account-mini-name">${escapeHtml(acc.name)}</span>
              <span class="account-type-pill">${escapeHtml(ACCOUNT_TYPE_LABELS[acc.type] || acc.type)}</span>
            </div>
            <div class="account-mini-balance mono ${acc.balance < 0 ? 'text-expense' : ''}">
              ${formatMoney(acc.balance)}
            </div>
            <div class="account-mini-note">${escapeHtml(acc.note || '無備註')}</div>
          </div>
        `
      )
      .join('');
  }

  // Recent 8 transactions (sorted newest first from full list or scoped)
  const recentList = [...scopedTx]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)))
    .slice(0, 8);

  if (recentList.length === 0) {
    els.recentTxBody.innerHTML = '<tr><td colspan="5" class="empty-cell">此期間尚無帳目紀錄</td></tr>';
  } else {
    els.recentTxBody.innerHTML = recentList
      .map((tx) => {
        const signClass = tx.type === 'income' ? 'text-income' : tx.type === 'expense' ? 'text-expense' : 'text-transfer';
        const amountStr = tx.type === 'income'
          ? formatMoney(tx.amount, true)
          : tx.type === 'expense'
            ? formatMoney(-tx.amount)
            : formatMoney(tx.amount);
        const acctDisplay = tx.type === 'transfer'
          ? `${escapeHtml(tx.account)} → ${escapeHtml(tx.toAccount)}`
          : escapeHtml(tx.account);
        return `
          <tr>
            <td class="mono">${escapeHtml(tx.date)}</td>
            <td><span class="cat-chip">${escapeHtml(getCategoryIcon(tx.category))} ${escapeHtml(tx.category)}</span></td>
            <td>${acctDisplay}</td>
            <td class="text-muted">${escapeHtml(tx.note || '—')}</td>
            <td class="text-right mono ${signClass}">${amountStr}</td>
          </tr>
        `;
      })
      .join('');
  }
}

function populateFilterOptions() {
  const prevCat = els.filterCategory.value;
  const prevAcc = els.filterAccount.value;

  const uniqueCats = Array.from(
    new Set([
      ...state.categories.map((c) => c.name),
      ...state.transactions.map((t) => t.category).filter(Boolean),
    ])
  );
  els.filterCategory.innerHTML =
    '<option value="all">全部分類</option>' +
    uniqueCats.map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join('');
  if (uniqueCats.includes(prevCat)) els.filterCategory.value = prevCat;

  const uniqueAccs = Array.from(
    new Set([
      ...state.accounts.map((a) => a.name),
      ...state.transactions.flatMap((t) => [t.account, t.toAccount]).filter(Boolean),
    ])
  );
  els.filterAccount.innerHTML =
    '<option value="all">全部帳戶</option>' +
    uniqueAccs.map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join('');
  if (uniqueAccs.includes(prevAcc)) els.filterAccount.value = prevAcc;
}

function getFilteredTransactions() {
  const { search, type, category, account, dateFrom, dateTo, sort } = state.filters;
  const kw = search.trim().toLowerCase();
  const useMonthScope = !state.showAllMonths && !dateFrom && !dateTo;

  const list = state.transactions.filter((tx) => {
    if (useMonthScope && !String(tx.date || '').startsWith(state.activeMonth)) return false;
    if (type !== 'all' && tx.type !== type) return false;
    if (category !== 'all' && tx.category !== category) return false;
    if (account !== 'all' && tx.account !== account && tx.toAccount !== account) return false;
    if (dateFrom && tx.date < dateFrom) return false;
    if (dateTo && tx.date > dateTo) return false;
    if (kw) {
      const hay = `${tx.date} ${tx.category} ${tx.account} ${tx.toAccount} ${tx.note}`.toLowerCase();
      if (!hay.includes(kw)) return false;
    }
    return true;
  });

  list.sort((a, b) => {
    switch (sort) {
      case 'date_asc':
        return String(a.date).localeCompare(String(b.date));
      case 'amount_desc':
        return Number(b.amount) - Number(a.amount);
      case 'amount_asc':
        return Number(a.amount) - Number(b.amount);
      case 'date_desc':
      default:
        return String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id));
    }
  });

  return list;
}

function renderTransactionsTable() {
  populateFilterOptions();
  const list = getFilteredTransactions();

  const inc = list.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);
  const exp = list.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);
  const scopeLabel = (!state.showAllMonths && !state.filters.dateFrom && !state.filters.dateTo)
    ? `月份：${state.activeMonth}`
    : '期間：全部／自訂區間';

  els.txSummaryBar.innerHTML = `
    <span>${scopeLabel} ・ 共 <strong>${list.length}</strong> 筆明細</span>
    <span>篩選收入：<strong class="text-income mono">${formatMoney(inc)}</strong>　｜　篩選支出：<strong class="text-expense mono">${formatMoney(exp)}</strong></span>
  `;

  if (list.length === 0) {
    els.txTableBody.innerHTML = '<tr><td colspan="7" class="empty-cell">找不到符合條件的帳目明細</td></tr>';
    return;
  }

  els.txTableBody.innerHTML = list
    .map((tx) => {
      const typeLabel = tx.type === 'income' ? '收入' : tx.type === 'expense' ? '支出' : '轉帳';
      const signClass = tx.type === 'income' ? 'text-income' : tx.type === 'expense' ? 'text-expense' : 'text-transfer';
      const amountStr = tx.type === 'income'
        ? formatMoney(tx.amount, true)
        : tx.type === 'expense'
          ? formatMoney(-tx.amount)
          : formatMoney(tx.amount);
      const acctDisplay = tx.type === 'transfer'
        ? `${escapeHtml(tx.account)} → ${escapeHtml(tx.toAccount)}`
        : escapeHtml(tx.account);

      return `
        <tr>
          <td class="mono">${escapeHtml(tx.date)}</td>
          <td><span class="type-pill type-${escapeHtml(tx.type)}">${typeLabel}</span></td>
          <td><span class="cat-chip">${escapeHtml(getCategoryIcon(tx.category))} ${escapeHtml(tx.category)}</span></td>
          <td>${acctDisplay}</td>
          <td class="text-muted">${escapeHtml(tx.note || '—')}</td>
          <td class="text-right mono ${signClass}">${amountStr}</td>
          <td class="text-right">
            <div class="row-actions">
              <button class="btn btn-xs btn-ghost" data-edit-tx="${escapeHtml(tx.id)}">編輯</button>
              <button class="btn btn-xs btn-danger-ghost" data-delete-tx="${escapeHtml(tx.id)}">刪除</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

function renderManageView() {
  const accountBalances = computeAccountBalances();
  if (accountBalances.length === 0) {
    els.manageAccountsList.innerHTML = '<p class="text-muted">尚無帳戶，請點擊右上角新增帳戶。</p>';
  } else {
    els.manageAccountsList.innerHTML = accountBalances
      .map(
        (acc) => `
          <div class="manage-account-row">
            <div class="manage-account-meta">
              <div class="manage-account-title">
                <span>${escapeHtml(acc.name)}</span>
                <span class="account-type-pill">${escapeHtml(ACCOUNT_TYPE_LABELS[acc.type] || acc.type)}</span>
              </div>
              <div class="manage-account-sub">
                期初 ${formatMoney(acc.initialBalance)} ${acc.note ? `・ ${escapeHtml(acc.note)}` : ''}
              </div>
            </div>
            <div class="manage-account-right">
              <div class="mono ${acc.balance < 0 ? 'text-expense' : 'text-income'}" style="font-weight:700;">
                ${formatMoney(acc.balance)}
              </div>
              <div class="row-actions">
                <button class="btn btn-xs btn-ghost" data-edit-acc="${escapeHtml(acc.id)}">編輯</button>
                <button class="btn btn-xs btn-danger-ghost" data-delete-acc="${escapeHtml(acc.id)}">刪除</button>
              </div>
            </div>
          </div>
        `
      )
      .join('');
  }

  const renderChips = (type, container) => {
    const items = state.categories.filter((c) => c.type === type);
    if (items.length === 0) {
      container.innerHTML = '<span class="text-muted">尚無分類</span>';
      return;
    }
    container.innerHTML = items
      .map(
        (cat) => `
          <span class="manage-chip">
            <span>${escapeHtml(cat.icon)} ${escapeHtml(cat.name)}</span>
            <button class="chip-delete" data-delete-cat="${escapeHtml(cat.id)}" title="刪除分類" aria-label="刪除 ${escapeHtml(cat.name)}">✕</button>
          </span>
        `
      )
      .join('');
  };

  renderChips('expense', els.expenseCategoryChips);
  renderChips('income', els.incomeCategoryChips);
}

function renderAll() {
  renderConnectionUI();
  renderMonthControls();
  renderOverview();
  renderTransactionsTable();
  renderManageView();
}

/* ---------------- Transaction Modal Helpers ---------------- */
function setTxFormType(type) {
  state.txFormType = type;
  document.querySelectorAll('.segment-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.txType === type);
  });

  const isTransfer = type === 'transfer';
  els.txCategoryField.classList.toggle('hidden', isTransfer);
  els.txCategory.required = !isTransfer;
  els.txToAccountField.classList.toggle('hidden', !isTransfer);
  els.txToAccount.required = isTransfer;
  els.txAccountLabel.textContent = isTransfer ? '轉出帳戶' : type === 'income' ? '入帳帳戶' : '付款帳戶';

  if (!isTransfer) {
    const validCats = state.categories.filter((c) => c.type === type);
    const currentVal = els.txCategory.value;
    els.txCategory.innerHTML = validCats
      .map((c) => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.icon)} ${escapeHtml(c.name)}</option>`)
      .join('');
    if (validCats.some((c) => c.name === currentVal)) {
      els.txCategory.value = currentVal;
    }
  }
}

function populateTxAccountSelects() {
  const optionsHtml = state.accounts
    .map((a) => `<option value="${escapeHtml(a.name)}">${escapeHtml(a.name)}</option>`)
    .join('');
  els.txAccount.innerHTML = optionsHtml;
  els.txToAccount.innerHTML = optionsHtml;
  if (state.accounts.length > 1) {
    els.txToAccount.selectedIndex = 1;
  }
}

function openTxModal(existingTx = null) {
  if (state.accounts.length === 0) {
    showToast('請先至少建立一個帳戶才能記帳', 'error');
    setActiveView('manage');
    return;
  }

  populateTxAccountSelects();

  if (existingTx) {
    els.txModalTitle.textContent = '編輯帳目';
    els.txId.value = existingTx.id;
    els.txDate.value = existingTx.date;
    els.txAmount.value = existingTx.amount;
    els.txNote.value = existingTx.note || '';
    setTxFormType(existingTx.type);
    if (existingTx.type !== 'transfer') {
      els.txCategory.value = existingTx.category;
    }
    els.txAccount.value = existingTx.account;
    if (existingTx.toAccount) {
      els.txToAccount.value = existingTx.toAccount;
    }
  } else {
    els.txModalTitle.textContent = '新增一筆帳目';
    els.txId.value = '';
    els.txDate.value = getTodayYmd();
    els.txAmount.value = '';
    els.txNote.value = '';
    setTxFormType('expense');
  }

  openModal(els.txModal);
  setTimeout(() => els.txAmount.focus(), 50);
}

/* ---------------- Connect Modal ---------------- */
function openConnectModal() {
  els.connectErrorBox.classList.add('hidden');
  if (state.connection) {
    els.gasUrlInput.value = state.connection.url;
    els.gasTokenInput.value = state.connection.token;
    els.rememberConnCheckbox.checked = Boolean(state.connection.remember);
    els.disconnectBtn.classList.remove('hidden');
  } else {
    els.gasUrlInput.value = '';
    els.gasTokenInput.value = '';
    els.rememberConnCheckbox.checked = true;
    els.disconnectBtn.classList.add('hidden');
  }
  openModal(els.connectModal);
}

/* ---------------- Data Loading ---------------- */
async function syncData({ silent = false } = {}) {
  try {
    const data = await fetchAllData(state.connection);
    state.transactions = data.transactions || [];
    state.accounts = data.accounts || [];
    state.categories = data.categories || [];
    state.spreadsheetName = data.spreadsheetName || '';
    renderAll();
    if (!silent) {
      showToast(state.connection ? '已從 Google 試算表同步最新資料' : '已載入 Demo 資料', 'success');
    }
  } catch (err) {
    showToast(err.message || '資料同步失敗', 'error');
    if (state.connection && !state.transactions.length) {
      // Fallback to Demo if saved connection failed on initial load
      state.connection = null;
      const demo = await fetchAllData(null);
      state.transactions = demo.transactions;
      state.accounts = demo.accounts;
      state.categories = demo.categories;
      renderAll();
    }
  }
}

/* ---------------- CSV Export ---------------- */
function exportFilteredCsv() {
  const list = getFilteredTransactions();
  if (list.length === 0) {
    showToast('目前篩選結果沒有資料可匯出', 'info');
    return;
  }

  const escapeCsv = (val) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replaceAll('"', '""')}"`;
    }
    return str;
  };

  const headers = ['日期', '類型', '分類', '帳戶', '轉入帳戶', '金額', '備註'];
  const rows = list.map((t) => [
    t.date,
    t.type === 'income' ? '收入' : t.type === 'expense' ? '支出' : '轉帳',
    t.category,
    t.account,
    t.toAccount || '',
    t.type === 'expense' ? -Number(t.amount) : Number(t.amount),
    t.note || '',
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ledgerflow-${state.showAllMonths ? 'all' : state.activeMonth}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast(`已匯出 ${list.length} 筆明細為 CSV`, 'success');
}

/* ---------------- Event Listeners ---------------- */
function bindEvents() {
  // Navigation
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => setActiveView(btn.dataset.view));
  });
  document.querySelectorAll('[data-goto-view]').forEach((btn) => {
    btn.addEventListener('click', () => setActiveView(btn.dataset.gotoView));
  });

  // Mobile sidebar
  els.openSidebarBtn.addEventListener('click', () => {
    els.sidebar.classList.add('open');
    els.sidebarBackdrop.classList.remove('hidden');
  });
  els.closeSidebarBtn.addEventListener('click', closeSidebarMobile);
  els.sidebarBackdrop.addEventListener('click', closeSidebarMobile);

  // Month switcher
  els.prevMonthBtn.addEventListener('click', () => {
    state.activeMonth = shiftYm(state.activeMonth, -1);
    renderAll();
  });
  els.nextMonthBtn.addEventListener('click', () => {
    state.activeMonth = shiftYm(state.activeMonth, 1);
    renderAll();
  });
  els.activeMonthInput.addEventListener('change', (e) => {
    if (e.target.value) {
      state.activeMonth = e.target.value;
      renderAll();
    }
  });
  els.allMonthsBtn.addEventListener('click', () => {
    state.showAllMonths = !state.showAllMonths;
    renderAll();
  });

  // Global Actions
  document.getElementById('sidebarAddTxBtn').addEventListener('click', () => openTxModal());
  document.getElementById('topbarAddTxBtn').addEventListener('click', () => openTxModal());
  els.openConnectModalBtn.addEventListener('click', openConnectModal);
  document.getElementById('guideConnectBtn').addEventListener('click', openConnectModal);
  els.syncBtn.addEventListener('click', () => syncData());

  els.resetDemoBtn.addEventListener('click', () => {
    const fresh = resetDemoStore();
    state.transactions = fresh.transactions;
    state.accounts = fresh.accounts;
    state.categories = fresh.categories;
    renderAll();
    showToast('已重設為預設 Demo 範例資料', 'info');
  });

  // Modal close buttons
  document.querySelectorAll('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', () => {
      const target = document.getElementById(el.dataset.closeModal);
      if (target) closeModal(target);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal:not(.hidden)').forEach((m) => closeModal(m));
    }
  });

  // Transaction type switch
  document.querySelectorAll('.segment-btn').forEach((btn) => {
    btn.addEventListener('click', () => setTxFormType(btn.dataset.txType));
  });

  // Submit Transaction
  els.txForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const isTransfer = state.txFormType === 'transfer';
    const account = els.txAccount.value;
    const toAccount = isTransfer ? els.txToAccount.value : '';

    if (isTransfer && account === toAccount) {
      showToast('轉出與轉入帳戶不能相同', 'error');
      return;
    }

    const payload = {
      id: els.txId.value || undefined,
      date: els.txDate.value,
      type: state.txFormType,
      amount: Number(els.txAmount.value),
      category: isTransfer ? '帳戶轉帳' : els.txCategory.value,
      account,
      toAccount,
      note: els.txNote.value.trim(),
    };

    els.txSubmitBtn.disabled = true;
    els.txSubmitBtn.textContent = '儲存中...';
    try {
      if (payload.id) {
        const updated = await updateTransaction(state.connection, payload);
        const idx = state.transactions.findIndex((t) => t.id === payload.id);
        if (idx !== -1) state.transactions[idx] = updated;
        showToast('已更新帳目並同步', 'success');
      } else {
        const created = await addTransaction(state.connection, payload);
        state.transactions.push(created);
        state.activeMonth = created.date.slice(0, 7);
        showToast('已新增一筆帳目', 'success');
      }
      closeModal(els.txModal);
      renderAll();
    } catch (err) {
      showToast(err.message || '儲存失敗', 'error');
    } finally {
      els.txSubmitBtn.disabled = false;
      els.txSubmitBtn.textContent = '儲存帳目';
    }
  });

  // Table Row Edit / Delete
  els.txTableBody.addEventListener('click', async (e) => {
    const editBtn = e.target.closest('[data-edit-tx]');
    if (editBtn) {
      const tx = state.transactions.find((t) => t.id === editBtn.dataset.editTx);
      if (tx) openTxModal(tx);
      return;
    }

    const delBtn = e.target.closest('[data-delete-tx]');
    if (delBtn) {
      const id = delBtn.dataset.deleteTx;
      if (!window.confirm('確定要刪除這筆帳目嗎？')) return;
      try {
        await deleteTransaction(state.connection, id);
        state.transactions = state.transactions.filter((t) => t.id !== id);
        renderAll();
        showToast('已刪除帳目', 'info');
      } catch (err) {
        showToast(err.message || '刪除失敗', 'error');
      }
    }
  });

  // Filters
  const updateFilter = (key, value) => {
    state.filters[key] = value;
    renderTransactionsTable();
  };
  els.filterSearch.addEventListener('input', (e) => updateFilter('search', e.target.value));
  els.filterType.addEventListener('change', (e) => updateFilter('type', e.target.value));
  els.filterCategory.addEventListener('change', (e) => updateFilter('category', e.target.value));
  els.filterAccount.addEventListener('change', (e) => updateFilter('account', e.target.value));
  els.filterDateFrom.addEventListener('change', (e) => updateFilter('dateFrom', e.target.value));
  els.filterDateTo.addEventListener('change', (e) => updateFilter('dateTo', e.target.value));
  els.filterSort.addEventListener('change', (e) => updateFilter('sort', e.target.value));

  els.clearFiltersBtn.addEventListener('click', () => {
    state.filters = {
      search: '',
      type: 'all',
      category: 'all',
      account: 'all',
      dateFrom: '',
      dateTo: '',
      sort: 'date_desc',
    };
    els.filterSearch.value = '';
    els.filterType.value = 'all';
    els.filterCategory.value = 'all';
    els.filterAccount.value = 'all';
    els.filterDateFrom.value = '';
    els.filterDateTo.value = '';
    els.filterSort.value = 'date_desc';
    renderTransactionsTable();
  });

  els.exportCsvBtn.addEventListener('click', exportFilteredCsv);

  // Connection Form
  els.connectForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    els.connectErrorBox.classList.add('hidden');

    const url = els.gasUrlInput.value.trim();
    const token = els.gasTokenInput.value.trim();
    const remember = els.rememberConnCheckbox.checked;

    els.connectSubmitBtn.disabled = true;
    els.connectSubmitBtn.textContent = '連線驗證中...';
    try {
      const candidate = { url, token, remember };
      const data = await fetchAllData(candidate);
      saveConnection(url, token, remember);
      state.connection = candidate;
      state.transactions = data.transactions || [];
      state.accounts = data.accounts || [];
      state.categories = data.categories || [];
      state.spreadsheetName = data.spreadsheetName || '';
      closeModal(els.connectModal);
      renderAll();
      showToast('已成功連線你的 Google 試算表！', 'success');
    } catch (err) {
      els.connectErrorBox.textContent = err.message || '無法連線，請檢查網址與密碼是否正確';
      els.connectErrorBox.classList.remove('hidden');
    } finally {
      els.connectSubmitBtn.disabled = false;
      els.connectSubmitBtn.textContent = '驗證並載入資料';
    }
  });

  els.disconnectBtn.addEventListener('click', async () => {
    clearSavedConnection();
    state.connection = null;
    state.spreadsheetName = '';
    closeModal(els.connectModal);
    await syncData({ silent: true });
    showToast('已中斷試算表連線，切換回 Demo 模式', 'info');
  });

  // Account Management
  document.getElementById('addAccountBtn').addEventListener('click', () => {
    els.accountModalTitle.textContent = '新增帳戶';
    els.accountId.value = '';
    els.accountName.value = '';
    els.accountType.value = 'bank';
    els.accountInitialBalance.value = '0';
    els.accountNote.value = '';
    openModal(els.accountModal);
  });

  els.accountForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      id: els.accountId.value || undefined,
      name: els.accountName.value.trim(),
      type: els.accountType.value,
      initialBalance: Number(els.accountInitialBalance.value || 0),
      note: els.accountNote.value.trim(),
    };
    try {
      const saved = await saveAccount(state.connection, payload);
      if (payload.id) {
        const idx = state.accounts.findIndex((a) => a.id === payload.id);
        if (idx !== -1) state.accounts[idx] = saved;
      } else {
        state.accounts.push(saved);
      }
      closeModal(els.accountModal);
      renderAll();
      showToast('已儲存帳戶設定', 'success');
    } catch (err) {
      showToast(err.message || '儲存帳戶失敗', 'error');
    }
  });

  els.manageAccountsList.addEventListener('click', async (e) => {
    const editBtn = e.target.closest('[data-edit-acc]');
    if (editBtn) {
      const acc = state.accounts.find((a) => a.id === editBtn.dataset.editAcc);
      if (!acc) return;
      els.accountModalTitle.textContent = '編輯帳戶';
      els.accountId.value = acc.id;
      els.accountName.value = acc.name;
      els.accountType.value = acc.type;
      els.accountInitialBalance.value = acc.initialBalance;
      els.accountNote.value = acc.note || '';
      openModal(els.accountModal);
      return;
    }

    const delBtn = e.target.closest('[data-delete-acc]');
    if (delBtn) {
      const id = delBtn.dataset.deleteAcc;
      if (!window.confirm('確定要刪除此帳戶嗎？（歷史明細仍會保留，但帳戶不再計算餘額）')) return;
      try {
        await deleteAccount(state.connection, id);
        state.accounts = state.accounts.filter((a) => a.id !== id);
        renderAll();
        showToast('已刪除帳戶', 'info');
      } catch (err) {
        showToast(err.message || '刪除帳戶失敗', 'error');
      }
    }
  });

  // Category Management
  document.getElementById('addCategoryBtn').addEventListener('click', () => {
    els.categoryType.value = 'expense';
    els.categoryIcon.value = '📌';
    els.categoryName.value = '';
    openModal(els.categoryModal);
  });

  els.categoryForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      type: els.categoryType.value,
      icon: els.categoryIcon.value.trim() || '📌',
      name: els.categoryName.value.trim(),
    };
    if (state.categories.some((c) => c.type === payload.type && c.name === payload.name)) {
      showToast('相同類型的分類名稱已存在', 'error');
      return;
    }
    try {
      const saved = await saveCategory(state.connection, payload);
      state.categories.push(saved);
      closeModal(els.categoryModal);
      renderAll();
      showToast('已新增分類', 'success');
    } catch (err) {
      showToast(err.message || '新增分類失敗', 'error');
    }
  });

  const handleCatDelete = async (e) => {
    const delBtn = e.target.closest('[data-delete-cat]');
    if (!delBtn) return;
    const id = delBtn.dataset.deleteCat;
    if (!window.confirm('確定要刪除此分類嗎？')) return;
    try {
      await deleteCategory(state.connection, id);
      state.categories = state.categories.filter((c) => c.id !== id);
      renderAll();
      showToast('已刪除分類', 'info');
    } catch (err) {
      showToast(err.message || '刪除分類失敗', 'error');
    }
  };
  els.expenseCategoryChips.addEventListener('click', handleCatDelete);
  els.incomeCategoryChips.addEventListener('click', handleCatDelete);
}

/* ---------------- Init ---------------- */
async function init() {
  bindEvents();
  await syncData({ silent: true });
}

init();
