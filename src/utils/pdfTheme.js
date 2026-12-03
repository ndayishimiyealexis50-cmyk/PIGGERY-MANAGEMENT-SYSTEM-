import { PDF_CONTACT } from './pdfConfig.js';

export const PDF_THEME = Object.freeze({
  colors: Object.freeze({
    header: '#005E95',
    accent: '#0079C1',
    panel: '#EAF3FA',
    border: '#D0D0D0',
    tableLine: '#E5E5E5',
    alternateRow: '#FAFAFA',
    text: '#323232',
    white: '#FFFFFF',
    muted: '#666666',
    expense: '#C62828',
    expensePanel: '#FCEEEE',
    profit: '#2E7D32',
    profitPanel: '#EAF3FA',
    watermark: 'rgba(0, 121, 193, .045)',
  }),
  fonts: Object.freeze({
    body: 'Arial, Helvetica, sans-serif',
    heading: 'Arial, Helvetica, sans-serif',
  }),
  spacing: Object.freeze({
    page: '32px',
    section: '24px',
    element: '12px',
    card: '16px',
    tableCellVertical: '8px',
    tableCellHorizontal: '10px',
  }),
});

export const PDF_STYLES = `
  body {
    box-sizing: border-box;
    max-width: 800px;
    margin: 0 auto;
    padding: ${PDF_THEME.spacing.page};
    color: ${PDF_THEME.colors.text};
    font-family: ${PDF_THEME.fonts.body};
  }
  .pdf-header {
    margin-bottom: ${PDF_THEME.spacing.section};
    padding: ${PDF_THEME.spacing.card};
    background: ${PDF_THEME.colors.header};
    color: ${PDF_THEME.colors.white};
  }
  .pdf-header h1 {
    margin: 0;
    font-family: ${PDF_THEME.fonts.heading};
  }
  .pdf-header p {
    margin: ${PDF_THEME.spacing.element} 0 0;
  }
  .pdf-section { margin-bottom: ${PDF_THEME.spacing.section}; }
  .pdf-table {
    width: 100%;
    margin: ${PDF_THEME.spacing.element} 0;
    border-collapse: collapse;
  }
  .pdf-table th,
  .pdf-table td {
    padding: ${PDF_THEME.spacing.tableCellVertical} ${PDF_THEME.spacing.tableCellHorizontal};
    border: 1px solid ${PDF_THEME.colors.border};
    color: ${PDF_THEME.colors.text};
    text-align: left;
    vertical-align: top;
  }
  .pdf-table th {
    background: ${PDF_THEME.colors.header};
    color: ${PDF_THEME.colors.white};
  }
  .pdf-card {
    margin: ${PDF_THEME.spacing.element} 0;
    padding: ${PDF_THEME.spacing.card};
    border: 1px solid ${PDF_THEME.colors.border};
    background: ${PDF_THEME.colors.panel};
  }
  .pdf-card-title { margin: 0 0 ${PDF_THEME.spacing.element}; }
  .pdf-expense { color: ${PDF_THEME.colors.expense}; }
  .pdf-profit { color: ${PDF_THEME.colors.profit}; }
  .pdf-footer {
    margin-top: ${PDF_THEME.spacing.section};
    padding-top: ${PDF_THEME.spacing.element};
    border-top: 1px solid ${PDF_THEME.colors.border};
    color: ${PDF_THEME.colors.muted};
    font-size: 11px;
  }
  .pdf-header {
    position: relative;
    z-index: 1;
    overflow: hidden;
    margin: 0;
    padding: 0;
    border-bottom: 1px solid ${PDF_THEME.colors.border};
    background: ${PDF_THEME.colors.white};
    color: ${PDF_THEME.colors.text};
  }
  .pdf-header-band { height: 3px; background: ${PDF_THEME.colors.header}; }
  .pdf-branding {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 7px 0 5px;
  }
  .pdf-brand { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .pdf-logo {
    display: grid;
    width: 28px;
    height: 28px;
    flex: 0 0 28px;
    place-items: center;
    background: ${PDF_THEME.colors.header};
    color: ${PDF_THEME.colors.white};
    font-size: 9px;
    font-weight: 800;
    letter-spacing: .3px;
  }
  .pdf-brand-name { font-size: 11px; font-weight: 800; line-height: 1.2; }
  .pdf-farm-name { overflow: hidden; color: ${PDF_THEME.colors.muted}; font-size: 8px; text-overflow: ellipsis; white-space: nowrap; }
  .pdf-contact {
    display: flex;
    flex: 0 0 auto;
    flex-direction: column;
    align-items: flex-end;
    font-size: 8px;
    line-height: 1.35;
  }
  .pdf-contact a { color: ${PDF_THEME.colors.accent}; text-decoration: none; }
  .pdf-document-heading { padding: 2px 0 5px; }
  .pdf-document-heading h1 {
    margin: 0 0 3px;
    color: ${PDF_THEME.colors.header};
    font-family: ${PDF_THEME.fonts.heading};
    font-size: 12px;
    line-height: 1.2;
  }
  .pdf-metadata { display: flex; flex-wrap: wrap; gap: 2px 12px; font-size: 7px; line-height: 1.25; }
  .pdf-metadata strong { color: ${PDF_THEME.colors.text}; }
  .pdf-content { position: relative; z-index: 1; }
  .pdf-summary {
    margin: 0 0 12px;
    padding: 9px 11px;
    border: 1px solid ${PDF_THEME.colors.border};
    border-left: 3px solid ${PDF_THEME.colors.accent};
    background: ${PDF_THEME.colors.panel};
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .pdf-summary-title { margin: 0 0 6px; color: ${PDF_THEME.colors.header}; font-size: 9px; font-weight: 700; }
  .exec-band {
    margin: 0 0 12px;
    padding: 9px 11px;
    border: 1px solid ${PDF_THEME.colors.border};
    border-left: 3px solid ${PDF_THEME.colors.accent};
    background: ${PDF_THEME.colors.panel};
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .exec-band-title { margin: 0 0 6px; color: ${PDF_THEME.colors.header}; font-size: 9px; font-weight: 700; }
  .pdf-columns { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
  .pdf-metric { min-width: 0; }
  .pdf-metric-label { color: ${PDF_THEME.colors.muted}; font-size: 7px; }
  .pdf-metric-value { margin-top: 2px; color: ${PDF_THEME.colors.text}; font-size: 10px; font-weight: 700; overflow-wrap: anywhere; }
  .pdf-expense { color: ${PDF_THEME.colors.expense} !important; }
  .pdf-profit { color: ${PDF_THEME.colors.profit} !important; }
  .pdf-section { margin: 0 0 12px; }
  .pdf-section-title { margin: 0 0 6px; padding-bottom: 4px; border-bottom: 1px solid ${PDF_THEME.colors.border}; color: ${PDF_THEME.colors.header}; font-size: 10px; }
  .pdf-table { margin: 6px 0 10px; font-size: 8px; }
  .pdf-table th, .pdf-table td { padding: 5px 7px; border: 0; border-bottom: 1px solid ${PDF_THEME.colors.tableLine}; }
  .pdf-table th { background: ${PDF_THEME.colors.header}; color: ${PDF_THEME.colors.white}; font-size: 7.5px; }
  .pdf-table th.r, .pdf-table td.r, .pdf-table .number { text-align: right; }
  .pdf-table tr.total td { font-weight: 700; }
  .pdf-table tr:last-child td { border-bottom-color: ${PDF_THEME.colors.border}; }
  .pdf-card { border-radius: 0; break-inside: avoid; page-break-inside: avoid; }
  .pdf-card-title { color: ${PDF_THEME.colors.header}; font-size: 9px; }
  .pdf-footer { display: none; }
  body { position: relative; max-width: 800px; margin: 0 auto; padding: 0; color: ${PDF_THEME.colors.text}; font-family: ${PDF_THEME.fonts.body}; font-size: 9px; line-height: 1.4; }
  body::before {
    position: fixed;
    z-index: 0;
    top: 48%;
    left: 50%;
    color: ${PDF_THEME.colors.watermark};
    content: 'FARMIQ';
    font-size: 72px;
    font-weight: 800;
    letter-spacing: 8px;
    pointer-events: none;
    transform: translate(-50%, -50%) rotate(-32deg);
  }
  .section { margin-bottom: 14px; }
  .section-header { display: flex; align-items: center; gap: 7px; margin-bottom: 7px; padding-bottom: 4px; border-bottom: 1px solid ${PDF_THEME.colors.border}; }
  .section-title { flex: 1; color: ${PDF_THEME.colors.header}; font-size: 10px; font-weight: 700; }
  .section-badge { color: ${PDF_THEME.colors.accent}; font-size: 7px; font-weight: 700; }
  .sub-header { margin: 8px 0 4px; color: ${PDF_THEME.colors.header}; font-size: 8px; font-weight: 700; }
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px; }
  .col-box { padding: 7px 9px; border: 1px solid ${PDF_THEME.colors.border}; background: ${PDF_THEME.colors.panel}; break-inside: avoid; page-break-inside: avoid; }
  .col-box-title { margin-bottom: 5px; padding-bottom: 3px; border-bottom: 1px solid ${PDF_THEME.colors.border}; color: ${PDF_THEME.colors.header}; font-size: 7px; font-weight: 700; }
  .col-row { display: flex; justify-content: space-between; gap: 8px; padding: 2px 0; font-size: 8px; }
  .col-row-label { color: ${PDF_THEME.colors.text}; }
  .col-row-val { color: ${PDF_THEME.colors.text}; font-weight: 600; text-align: right; }
  .r { text-align: right !important; }
  .bold { font-weight: 700; }
  .green, .blue, .purple, .amber { color: ${PDF_THEME.colors.accent} !important; font-weight: 600; }
  .red { color: ${PDF_THEME.colors.expense} !important; font-weight: 600; }
  tr.grand-total td.green, .month-val[style*="#15803d"], [style*="#15803d"] { color: ${PDF_THEME.colors.profit} !important; }
  [style*="#dc2626"] { color: ${PDF_THEME.colors.expense} !important; }
  .badge { display: inline-block; padding: 1px 5px; border-radius: 2px; font-size: 7px; font-weight: 700; }
  .badge-green, .badge-blue, .badge-purple { background: ${PDF_THEME.colors.panel}; color: ${PDF_THEME.colors.accent}; }
  .badge-red { background: ${PDF_THEME.colors.expensePanel}; color: ${PDF_THEME.colors.expense}; }
  .badge-amber { background: ${PDF_THEME.colors.panel}; color: ${PDF_THEME.colors.text}; }
  .info-box { margin: 6px 0; padding: 6px 8px; border: 1px solid ${PDF_THEME.colors.border}; background: ${PDF_THEME.colors.panel}; break-inside: avoid; page-break-inside: avoid; }
  .info-box.blue, .info-box.amber { color: ${PDF_THEME.colors.text}; }
  table { width: 100%; margin: 6px 0 10px; border-collapse: collapse; font-size: 8px; }
  thead { display: table-header-group; }
  th { padding: 5px 7px; background: ${PDF_THEME.colors.header}; color: ${PDF_THEME.colors.white}; font-size: 7.5px; text-align: left; }
  th.r, td.r { text-align: right; }
  td { padding: 4px 7px; border-bottom: 1px solid ${PDF_THEME.colors.tableLine}; color: ${PDF_THEME.colors.text}; vertical-align: top; }
  tr { break-inside: avoid; page-break-inside: avoid; }
  tr:nth-child(even) td { background: ${PDF_THEME.colors.alternateRow}; }
  tr.section-total td, tr.grand-total td { font-weight: 700; }
  tr.section-total td { background: ${PDF_THEME.colors.panel}; }
  tr.grand-total td { background: ${PDF_THEME.colors.header}; color: ${PDF_THEME.colors.white}; }
  tr.grand-total td.profit { color: ${PDF_THEME.colors.white} !important; }
  .kpi-row { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
  .kpi-cell { padding: 5px 7px; border-left: 1px solid ${PDF_THEME.colors.border}; }
  .kpi-label { color: ${PDF_THEME.colors.muted}; font-size: 7px; }
  .kpi-value { margin-top: 2px; color: ${PDF_THEME.colors.text}; font-size: 11px; font-weight: 700; }
  .kpi-value.red { color: ${PDF_THEME.colors.expense} !important; }
  .kpi-value.profit { color: ${PDF_THEME.colors.profit} !important; }
  .kpi-sub { margin-top: 2px; color: ${PDF_THEME.colors.muted}; font-size: 7px; }
  .badge-profit { background: ${PDF_THEME.colors.profitPanel}; color: ${PDF_THEME.colors.profit}; }
  .month-bar-wrap { height: 8px; background: ${PDF_THEME.colors.tableLine}; }
  .month-bar-row { display: flex; gap: 6px; align-items: center; margin-bottom: 3px; }
  .month-label, .month-val { font-size: 7px; }
  .month-val { text-align: right; }
  .sig-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 14px; break-inside: avoid; }
  .sig-box { padding-top: 5px; border-top: 1px solid ${PDF_THEME.colors.border}; }
  .page-break { break-before: auto !important; page-break-before: auto !important; }
  [style*="color:"] { color: ${PDF_THEME.colors.text} !important; }
  .red, .pdf-expense { color: ${PDF_THEME.colors.expense} !important; }
  .profit, .pdf-profit { color: ${PDF_THEME.colors.profit} !important; }
  [style*="background:"] { background: ${PDF_THEME.colors.panel} !important; }
  [style*="margin-top:28px"] { margin-top: 14px !important; }
  [style*="margin-bottom:28px"] { margin-bottom: 14px !important; }
  .month-bar-wrap [style*="background:#16a34a"] { background: ${PDF_THEME.colors.accent} !important; }
  .month-bar-wrap [style*="background:#dc2626"] { background: ${PDF_THEME.colors.expense} !important; }
  [style*="border-color:"] { border-color: ${PDF_THEME.colors.border} !important; }
  [style*="border-top:"] { border-color: ${PDF_THEME.colors.border} !important; }
  @page { size: A4; margin: 10mm 13mm 18mm; }
  @media print {
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { max-width: none; font-size: 8.5px; }
    .pdf-header { break-inside: avoid; page-break-inside: avoid; }
    .pdf-footer { display: none; }
    .pdf-summary, .pdf-card, .col-box, .info-box, .sig-grid { break-inside: avoid; page-break-inside: avoid; }
    thead { display: table-header-group; }
    tr { break-inside: avoid; page-break-inside: avoid; }
    .section { break-inside: auto; page-break-inside: auto; }
    a { color: ${PDF_THEME.colors.accent}; }
  }
`;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

export function pdfHeader(title, subtitle = '', metadata = {}) {
  const farmName = metadata.farmName || 'FarmIQ Rwanda';
  return `<header class="pdf-header"><div class="pdf-header-band"></div><div class="pdf-branding"><div class="pdf-brand"><span class="pdf-logo" aria-label="FarmIQ logo">FIQ</span><div><div class="pdf-brand-name">FarmIQ Rwanda</div><div class="pdf-farm-name">${escapeHtml(farmName)}</div></div></div><div class="pdf-contact"><a href="${PDF_CONTACT.phoneHref}">Tel ${PDF_CONTACT.phone}</a><a href="${PDF_CONTACT.whatsappHref}">WhatsApp ${PDF_CONTACT.whatsapp}</a></div></div><div class="pdf-document-heading"><h1>${escapeHtml(title)}</h1><div class="pdf-metadata"><span><strong>Period:</strong> ${escapeHtml(metadata.period || subtitle || 'All records')}</span><span><strong>Doc No.:</strong> ${escapeHtml(metadata.documentNumber || '—')}</span><span><strong>Date:</strong> ${escapeHtml(metadata.date || new Date().toLocaleDateString())}</span><span><strong>Prepared by:</strong> ${escapeHtml(metadata.preparedBy || 'FarmIQ Management')}</span><span><strong>Currency:</strong> ${escapeHtml(metadata.currency || 'RWF')}</span></div></div></header>`;
}

export function pdfFooter(content, documentNumber = '') {
  return `<footer class="pdf-footer"><span>${escapeHtml(content)}</span><span>${escapeHtml(documentNumber)} · Confidential · ${PDF_CONTACT.phone} · Page <span class="pdf-page-number"></span></span></footer>`;
}

export function pdfTable(headers, rows) {
  const isNumericHeader = (header) => /amount|number|quantity|weight|kg|cost|total|income|expense|profit|loss|sick|death|head/i.test(header);
  const isNumericCell = (cell) => typeof cell === 'number'
    || /^[+-]?\d[\d,]*(?:\.\d+)?(?:\s*(?:kg|head|pigs?))?$/i.test(String(cell ?? '').trim());
  const headerCells = headers.map((header) =>
    `<th scope="col"${isNumericHeader(header) ? ' class="r"' : ''}>${escapeHtml(header)}</th>`
  ).join('');
  const bodyRows = rows.map((row) => {
    const totalRow = /total|profit|loss|net/i.test(String(row[0] ?? ''));
    return `<tr${totalRow ? ' class="total"' : ''}>${row.map((cell) => {
      const displayed = typeof cell === 'number' ? formatPdfAmount(cell) : cell;
      return `<td${isNumericCell(cell) ? ' class="r"' : ''}>${escapeHtml(displayed)}</td>`;
    }).join('')}</tr>`;
  }).join('');

  return `<table class="pdf-table"><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table>`;
}

export function pdfCard(title, content, variant = 'neutral') {
  if (!['neutral', 'expense', 'profit'].includes(variant)) {
    throw new TypeError(`Unsupported PDF card variant: ${variant}`);
  }
  const contentClass = variant === 'neutral' ? '' : ` pdf-${variant}`;

  return `<section class="pdf-card"><h2 class="pdf-card-title">${escapeHtml(title)}</h2><div class="${contentClass.trim()}">${escapeHtml(content)}</div></section>`;
}

export function formatPdfAmount(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return '0';
  return Math.round(amount).toLocaleString('en-US');
}

export function createPdfDocument({
  farmName,
  title,
  period,
  documentNumber,
  date,
  preparedBy,
  currency = 'RWF',
  body,
}) {
  const metadata = { farmName, period, documentNumber, date, preparedBy, currency };
  const pageFooter = `@page { @bottom-left { content: "CONFIDENTIAL · ${String(documentNumber || '').replace(/["\\]/g, '\\$&')}"; } @bottom-center { content: "${PDF_CONTACT.phone}"; } @bottom-right { content: "Page " counter(page) " of " counter(pages); } }`;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(title)}</title><style>${PDF_STYLES}${pageFooter}</style></head><body>${pdfHeader(title, period, metadata)}<main class="pdf-content">${body}</main>${pdfFooter('FarmIQ Rwanda', documentNumber)}<script>window.addEventListener('load',function(){setTimeout(function(){window.print();},350);});<\/script></body></html>`;
}

export function openPdfWindow(html) {
  const printWindow = window.open('', '_blank');
  if (!printWindow) throw new Error('Allow pop-ups to open the print preview.');
  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
  return printWindow;
}

export default Object.freeze({
  ...PDF_THEME,
  styles: PDF_STYLES,
  contact: PDF_CONTACT,
  pdfHeader,
  pdfFooter,
  pdfTable,
  pdfCard,
  formatPdfAmount,
  createPdfDocument,
  openPdfWindow,
});
