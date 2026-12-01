export const PDF_THEME = Object.freeze({
  colors: Object.freeze({
    header: '#005E95',
    accent: '#0079C1',
    panel: '#EAF3FA',
    border: '#D0D0D0',
    text: '#323232',
    white: '#FFFFFF',
    muted: '#666666',
    expense: '#C62828',
    profit: '#2E7D32',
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

export function pdfHeader(title, subtitle = '') {
  return `<header class="pdf-header"><h1>${escapeHtml(title)}</h1>${
    subtitle ? `<p>${escapeHtml(subtitle)}</p>` : ''
  }</header>`;
}

export function pdfFooter(content) {
  return `<footer class="pdf-footer">${escapeHtml(content)}</footer>`;
}

export function pdfTable(headers, rows) {
  const headerCells = headers.map((header) => `<th scope="col">${escapeHtml(header)}</th>`).join('');
  const bodyRows = rows.map((row) =>
    `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`
  ).join('');

  return `<table class="pdf-table"><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table>`;
}

export function pdfCard(title, content, variant = 'neutral') {
  if (!['neutral', 'expense', 'profit'].includes(variant)) {
    throw new TypeError(`Unsupported PDF card variant: ${variant}`);
  }
  const contentClass = variant === 'neutral' ? '' : ` pdf-${variant}`;

  return `<section class="pdf-card"><h2 class="pdf-card-title">${escapeHtml(title)}</h2><div class="${contentClass.trim()}">${escapeHtml(content)}</div></section>`;
}

export default Object.freeze({
  ...PDF_THEME,
  styles: PDF_STYLES,
  pdfHeader,
  pdfFooter,
  pdfTable,
  pdfCard,
});
