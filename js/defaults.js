export const ACCOUNT_TYPE_LABELS = {
  cash: '💵 現金',
  bank: '🏦 銀行帳戶',
  credit: '💳 信用卡',
  ewallet: '📱 電子支付',
};

export const DEFAULT_ACCOUNTS = [
  { id: 'acc_cash', name: '錢包現金', type: 'cash', initialBalance: 3500, note: '隨身零用現金', sortOrder: 1 },
  { id: 'acc_bank', name: '銀行帳戶', type: 'bank', initialBalance: 85000, note: '薪轉／活存帳戶', sortOrder: 2 },
  { id: 'acc_card', name: '信用卡', type: 'credit', initialBalance: 0, note: '每月刷卡消費（負數為待繳）', sortOrder: 3 },
  { id: 'acc_ewallet', name: 'LINE Pay / 電子支付', type: 'ewallet', initialBalance: 2500, note: '行動支付與儲值金', sortOrder: 4 },
];

export const DEFAULT_CATEGORIES = [
  { id: 'cat_food', name: '餐飲美食', type: 'expense', icon: '🍜', sortOrder: 1 },
  { id: 'cat_transport', name: '交通通勤', type: 'expense', icon: '🚇', sortOrder: 2 },
  { id: 'cat_shopping', name: '日常購物', type: 'expense', icon: '🛍️', sortOrder: 3 },
  { id: 'cat_entertainment', name: '休閒娛樂', type: 'expense', icon: '🎮', sortOrder: 4 },
  { id: 'cat_housing', name: '居家水電', type: 'expense', icon: '🏠', sortOrder: 5 },
  { id: 'cat_health', name: '醫療保健', type: 'expense', icon: '💊', sortOrder: 6 },
  { id: 'cat_education', name: '學習進修', type: 'expense', icon: '📚', sortOrder: 7 },
  { id: 'cat_other_exp', name: '其他支出', type: 'expense', icon: '📦', sortOrder: 8 },
  { id: 'cat_salary', name: '薪資獎金', type: 'income', icon: '💼', sortOrder: 9 },
  { id: 'cat_invest', name: '投資理財', type: 'income', icon: '📈', sortOrder: 10 },
  { id: 'cat_side', name: '副業收入', type: 'income', icon: '💡', sortOrder: 11 },
  { id: 'cat_other_inc', name: '其他收入', type: 'income', icon: '🎁', sortOrder: 12 },
];

function formatDateYmd(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftMonthDate(baseDate, monthOffset, dayOfMonth) {
  const target = new Date(baseDate.getFullYear(), baseDate.getMonth() + monthOffset, 1);
  const maxDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  const clampedDay = Math.min(dayOfMonth, maxDay, monthOffset === 0 ? baseDate.getDate() : maxDay);
  return formatDateYmd(new Date(target.getFullYear(), target.getMonth(), clampedDay));
}

export function buildDemoData(now = new Date()) {
  const transactions = [
    // Current month
    { id: 'demo_01', date: shiftMonthDate(now, 0, 5), type: 'income', amount: 52000, category: '薪資獎金', account: '銀行帳戶', toAccount: '', note: '本月薪資入帳' },
    { id: 'demo_02', date: shiftMonthDate(now, 0, 6), type: 'expense', amount: 14500, category: '居家水電', account: '銀行帳戶', toAccount: '', note: '房租與管理費' },
    { id: 'demo_03', date: shiftMonthDate(now, 0, 7), type: 'transfer', amount: 3000, category: '帳戶轉帳', account: '銀行帳戶', toAccount: '錢包現金', note: 'ATM 領現' },
    { id: 'demo_04', date: shiftMonthDate(now, 0, 8), type: 'expense', amount: 1280, category: '交通通勤', account: '信用卡', toAccount: '', note: 'TPASS 月票儲值' },
    { id: 'demo_05', date: shiftMonthDate(now, 0, 9), type: 'expense', amount: 185, category: '餐飲美食', account: 'LINE Pay / 電子支付', toAccount: '', note: '商業午餐便當' },
    { id: 'demo_06', date: shiftMonthDate(now, 0, 10), type: 'expense', amount: 640, category: '日常購物', account: '信用卡', toAccount: '', note: '全聯採買日用品' },
    { id: 'demo_07', date: shiftMonthDate(now, 0, 11), type: 'income', amount: 3200, category: '副業收入', account: '銀行帳戶', toAccount: '', note: '設計接案尾款' },
    { id: 'demo_08', date: shiftMonthDate(now, 0, Math.max(1, now.getDate())), type: 'expense', amount: 320, category: '休閒娛樂', account: 'LINE Pay / 電子支付', toAccount: '', note: '咖啡廳與電子書' },

    // -1 month
    { id: 'demo_09', date: shiftMonthDate(now, -1, 5), type: 'income', amount: 52000, category: '薪資獎金', account: '銀行帳戶', toAccount: '', note: '上月薪資' },
    { id: 'demo_10', date: shiftMonthDate(now, -1, 6), type: 'expense', amount: 14920, category: '居家水電', account: '銀行帳戶', toAccount: '', note: '房租＋電費' },
    { id: 'demo_11', date: shiftMonthDate(now, -1, 10), type: 'expense', amount: 4850, category: '餐飲美食', account: '信用卡', toAccount: '', note: '外食與朋友聚餐' },
    { id: 'demo_12', date: shiftMonthDate(now, -1, 14), type: 'expense', amount: 2600, category: '日常購物', account: '信用卡', toAccount: '', note: '換季衣物' },
    { id: 'demo_13', date: shiftMonthDate(now, -1, 18), type: 'expense', amount: 980, category: '醫療保健', account: '錢包現金', toAccount: '', note: '牙科檢查與保健品' },
    { id: 'demo_14', date: shiftMonthDate(now, -1, 22), type: 'income', amount: 1850, category: '投資理財', account: '銀行帳戶', toAccount: '', note: 'ETF 季配息' },
    { id: 'demo_15', date: shiftMonthDate(now, -1, 25), type: 'transfer', amount: 8000, category: '帳戶轉帳', account: '銀行帳戶', toAccount: '信用卡', note: '繳交上期信用卡費' },

    // -2 months
    { id: 'demo_16', date: shiftMonthDate(now, -2, 5), type: 'income', amount: 52000, category: '薪資獎金', account: '銀行帳戶', toAccount: '', note: '薪資入帳' },
    { id: 'demo_17', date: shiftMonthDate(now, -2, 6), type: 'expense', amount: 14500, category: '居家水電', account: '銀行帳戶', toAccount: '', note: '房租' },
    { id: 'demo_18', date: shiftMonthDate(now, -2, 12), type: 'expense', amount: 5400, category: '餐飲美食', account: 'LINE Pay / 電子支付', toAccount: '', note: '日常餐費' },
    { id: 'demo_19', date: shiftMonthDate(now, -2, 19), type: 'expense', amount: 3400, category: '學習進修', account: '信用卡', toAccount: '', note: '線上課程訂閱' },
    { id: 'demo_20', date: shiftMonthDate(now, -2, 24), type: 'expense', amount: 1950, category: '休閒娛樂', account: '信用卡', toAccount: '', note: '週末電影與展覽' },

    // -3 months
    { id: 'demo_21', date: shiftMonthDate(now, -3, 5), type: 'income', amount: 50000, category: '薪資獎金', account: '銀行帳戶', toAccount: '', note: '薪資入帳' },
    { id: 'demo_22', date: shiftMonthDate(now, -3, 7), type: 'expense', amount: 14500, category: '居家水電', account: '銀行帳戶', toAccount: '', note: '房租' },
    { id: 'demo_23', date: shiftMonthDate(now, -3, 15), type: 'expense', amount: 6100, category: '餐飲美食', account: '錢包現金', toAccount: '', note: '三餐與飲料' },
    { id: 'demo_24', date: shiftMonthDate(now, -3, 21), type: 'expense', amount: 4200, category: '日常購物', account: '信用卡', toAccount: '', note: '家電補貨' },

    // -4 months
    { id: 'demo_25', date: shiftMonthDate(now, -4, 5), type: 'income', amount: 50000, category: '薪資獎金', account: '銀行帳戶', toAccount: '', note: '薪資入帳' },
    { id: 'demo_26', date: shiftMonthDate(now, -4, 6), type: 'expense', amount: 14500, category: '居家水電', account: '銀行帳戶', toAccount: '', note: '房租' },
    { id: 'demo_27', date: shiftMonthDate(now, -4, 16), type: 'expense', amount: 5200, category: '餐飲美食', account: 'LINE Pay / 電子支付', toAccount: '', note: '日常餐費' },
    { id: 'demo_28', date: shiftMonthDate(now, -4, 20), type: 'income', amount: 2400, category: '投資理財', account: '銀行帳戶', toAccount: '', note: '股息入帳' },

    // -5 months
    { id: 'demo_29', date: shiftMonthDate(now, -5, 5), type: 'income', amount: 50000, category: '薪資獎金', account: '銀行帳戶', toAccount: '', note: '薪資入帳' },
    { id: 'demo_30', date: shiftMonthDate(now, -5, 8), type: 'expense', amount: 14500, category: '居家水電', account: '銀行帳戶', toAccount: '', note: '房租' },
    { id: 'demo_31', date: shiftMonthDate(now, -5, 17), type: 'expense', amount: 7300, category: '休閒娛樂', account: '信用卡', toAccount: '', note: '國內小旅行' },
  ];

  return {
    transactions,
    accounts: structuredClone(DEFAULT_ACCOUNTS),
    categories: structuredClone(DEFAULT_CATEGORIES),
  };
}
