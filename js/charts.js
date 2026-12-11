const PALETTE = [
  '#6366f1',
  '#f43f5e',
  '#38bdf8',
  '#f59e0b',
  '#10b981',
  '#a855f7',
  '#ec4899',
  '#14b8a6',
  '#fb7185',
  '#84cc16',
];

let trendChartInstance = null;
let categoryChartInstance = null;

function formatCurrency(num) {
  return 'NT$ ' + Number(num || 0).toLocaleString('zh-TW');
}

export function renderTrendChart(canvas, fallbackEl, monthlySeries) {
  if (typeof window.Chart === 'undefined') {
    canvas.classList.add('hidden');
    fallbackEl.classList.remove('hidden');
    fallbackEl.textContent = '圖表套件載入中或離線中，暫時無法顯示趨勢圖。';
    return;
  }

  canvas.classList.remove('hidden');
  fallbackEl.classList.add('hidden');

  if (trendChartInstance) {
    trendChartInstance.destroy();
  }

  trendChartInstance = new window.Chart(canvas, {
    type: 'bar',
    data: {
      labels: monthlySeries.map((m) => m.label),
      datasets: [
        {
          label: '收入',
          data: monthlySeries.map((m) => m.income),
          backgroundColor: 'rgba(16, 185, 129, 0.85)',
          borderRadius: 6,
          maxBarThickness: 28,
        },
        {
          label: '支出',
          data: monthlySeries.map((m) => m.expense),
          backgroundColor: 'rgba(244, 63, 94, 0.85)',
          borderRadius: 6,
          maxBarThickness: 28,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
          labels: {
            color: '#94a3b8',
            boxWidth: 10,
            boxHeight: 10,
            usePointStyle: true,
            pointStyle: 'circle',
            font: { size: 12 },
          },
        },
        tooltip: {
          backgroundColor: '#172033',
          borderColor: 'rgba(148, 163, 184, 0.25)',
          borderWidth: 1,
          titleColor: '#f1f5f9',
          bodyColor: '#cbd5e1',
          padding: 10,
          callbacks: {
            label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: '#94a3b8', font: { size: 11 } },
        },
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(148, 163, 184, 0.1)' },
          ticks: {
            color: '#64748b',
            font: { size: 11 },
            callback: (val) => (val >= 1000 ? `${Math.round(val / 1000)}k` : val),
          },
        },
      },
    },
  });
}

export function renderCategoryChart(canvas, fallbackEl, categoryItems) {
  const total = categoryItems.reduce((sum, item) => sum + item.amount, 0);
  const coloredItems = categoryItems.map((item, idx) => ({
    ...item,
    color: PALETTE[idx % PALETTE.length],
    percent: total > 0 ? Math.round((item.amount / total) * 1000) / 10 : 0,
  }));

  if (typeof window.Chart === 'undefined') {
    canvas.classList.add('hidden');
    fallbackEl.classList.remove('hidden');
    fallbackEl.textContent = '圖表套件載入中或離線中，右側仍可查看分類明細。';
    return { items: coloredItems, total };
  }

  if (categoryItems.length === 0) {
    if (categoryChartInstance) {
      categoryChartInstance.destroy();
      categoryChartInstance = null;
    }
    canvas.classList.add('hidden');
    fallbackEl.classList.remove('hidden');
    fallbackEl.textContent = '此期間尚無支出紀錄';
    return { items: [], total: 0 };
  }

  canvas.classList.remove('hidden');
  fallbackEl.classList.add('hidden');

  if (categoryChartInstance) {
    categoryChartInstance.destroy();
  }

  categoryChartInstance = new window.Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: coloredItems.map((item) => item.name),
      datasets: [
        {
          data: coloredItems.map((item) => item.amount),
          backgroundColor: coloredItems.map((item) => item.color),
          borderColor: '#111827',
          borderWidth: 2,
          hoverOffset: 4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '66%',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#172033',
          borderColor: 'rgba(148, 163, 184, 0.25)',
          borderWidth: 1,
          titleColor: '#f1f5f9',
          bodyColor: '#cbd5e1',
          padding: 10,
          callbacks: {
            label: (ctx) => {
              const pct = coloredItems[ctx.dataIndex]?.percent ?? 0;
              return `${ctx.label}: ${formatCurrency(ctx.parsed)} (${pct}%)`;
            },
          },
        },
      },
    },
  });

  return { items: coloredItems, total };
}
