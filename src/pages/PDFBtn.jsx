import { C, S } from '../utils/constants';
import { useState } from 'react';
import { toDay } from '../utils/utils';
import { getBusinessProfile } from '../utils/market';
import {
  createPdfDocument,
  formatPdfAmount,
  openPdfWindow,
  pdfTable,
} from '../utils/pdfTheme';

function buildPdfHtml(type, data, label) {
  const { pigs = [], feeds = [], sales = [], logs = [], expenses = [], incomes = [] } = data;
  const business = getBusinessProfile();
  const title = label || (type === 'health' ? 'Health & Feeding Report' : 'Farm Finance Report');
  const activePigs = pigs.filter((pig) => pig.status === 'active').length;
  const totalIncome = sales.reduce((sum, sale) => sum + (Number(sale.total) || 0), 0)
    + incomes.reduce((sum, income) => sum + (Number(income.amount) || 0), 0);
  const totalExpenses = feeds.reduce((sum, feed) => sum + (Number(feed.cost) || 0), 0)
    + expenses.reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
  const profit = totalIncome - totalExpenses;
  const documentNumber = `FIQ-${toDay().replace(/-/g, '')}-${String(type).toUpperCase()}`;
  const summary = `<section class="pdf-summary"><h2 class="pdf-summary-title">Report summary</h2><div class="pdf-columns"><div class="pdf-metric"><div class="pdf-metric-label">Active pigs</div><div class="pdf-metric-value">${formatPdfAmount(activePigs)}</div></div><div class="pdf-metric"><div class="pdf-metric-label">Income (RWF)</div><div class="pdf-metric-value">${formatPdfAmount(totalIncome)}</div></div><div class="pdf-metric"><div class="pdf-metric-label">Expenses (RWF)</div><div class="pdf-metric-value pdf-expense">${formatPdfAmount(totalExpenses)}</div></div><div class="pdf-metric"><div class="pdf-metric-label">${profit >= 0 ? 'Profit' : 'Loss'} (RWF)</div><div class="pdf-metric-value ${profit >= 0 ? 'pdf-profit' : 'pdf-expense'}">${formatPdfAmount(Math.abs(profit))}</div></div></div></section>`;

  let details;
  if (type === 'health') {
    details = `<section class="pdf-section"><h2 class="pdf-section-title">Feeding activity</h2>${pdfTable(
      ['Date', 'Feed type', 'Quantity (kg)', 'Cost (RWF)', 'Worker'],
      feeds.slice(-30).reverse().map((feed) => [
        feed.date || '—',
        feed.feedType || '—',
        feed.kg ?? '—',
        formatPdfAmount(feed.cost),
        feed.worker || '—',
      ]),
    )}</section><section class="pdf-section"><h2 class="pdf-section-title">Daily logs</h2>${pdfTable(
      ['Date', 'Worker', 'Sick', 'Deaths', 'Notes'],
      logs.slice(-20).reverse().map((log) => [
        log.date || '—',
        log.worker || '—',
        log.sick || 0,
        log.deaths || 0,
        log.notes || '—',
      ]),
    )}</section>`;
  } else {
    details = `<section class="pdf-section"><h2 class="pdf-section-title">Sales</h2>${pdfTable(
      ['Date', 'Pig tag', 'Buyer', 'Weight', 'Total (RWF)'],
      sales.slice(-30).reverse().map((sale) => [
        sale.date || '—',
        sale.pigTag || '—',
        sale.buyer || '—',
        sale.weight == null ? '—' : `${sale.weight} kg`,
        formatPdfAmount(sale.total),
      ]),
    )}</section><section class="pdf-section"><h2 class="pdf-section-title">Income and expenses</h2>${pdfTable(
      ['Category', 'Amount (RWF)'],
      [
        ['Total income', formatPdfAmount(totalIncome)],
        ['Total expenses', formatPdfAmount(totalExpenses)],
        [`${profit >= 0 ? 'Net profit' : 'Net loss'}`, formatPdfAmount(Math.abs(profit))],
      ],
    )}</section>`;
  }

  return createPdfDocument({
    farmName: business.farmName || 'FarmIQ Rwanda',
    title,
    period: `All available records through ${toDay()}`,
    documentNumber,
    date: toDay(),
    preparedBy: business.ownerName || 'FarmIQ Management',
    body: `${summary}${details}`,
  });
}

function printReport(type, data, label) {
  openPdfWindow(buildPdfHtml(type, data, label));
}

export default function PDFBtn({ label, type, getData, icon, color }) {
  const [busy, setBusy] = useState(false);

  function go() {
    setBusy(true);
    try {
      printReport(type, getData(), label);
    } catch (error) {
      alert(`PDF error: ${error.message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      style={{ ...S.btn(color || C.purple), display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, padding: '7px 13px' }}
      onClick={go}
      disabled={busy}
    >
      {busy ? <span className="spin" style={S.loader} /> : <span>{icon || '📄'}</span>}
      {busy ? 'Opening…' : label}
    </button>
  );
}
