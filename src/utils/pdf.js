import { getBusinessProfile as readBusinessProfile } from './market';
import { toDay } from './helpers';
import { createPdfDocument, openPdfWindow, pdfTable } from './pdfTheme';

export function getBusinessProfile() {
  return readBusinessProfile();
}

function formatFieldName(key) {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/^./, (character) => character.toUpperCase());
}

export function downloadContractPDF(contract = {}, worker = {}) {
  contract = contract || {};
  worker = worker || {};
  const profile = getBusinessProfile();
  const documentNumber = `FIQ-${toDay().replace(/-/g, '')}-CONTRACT-${String(contract.id || worker.uid || 'WORKER')
    .replace(/[^a-z0-9]/gi, '')
    .slice(0, 8)
    .toUpperCase()}`;
  const details = Object.entries(contract)
    .filter(([key, value]) => key !== 'id' && value != null && typeof value !== 'object')
    .map(([key, value]) => [formatFieldName(key), String(value)]);
  const summary = `<section class="pdf-summary"><h2 class="pdf-summary-title">Contract parties</h2>${pdfTable(
    ['Employee', 'Role', 'Start date', 'Employer'],
    [[worker.name || contract.workerName || '—', worker.jobTitle || contract.workerRole || '—', contract.startDate || '—', profile.farmName || 'FarmIQ Rwanda']],
  )}</section>`;
  const html = createPdfDocument({
    farmName: profile.farmName || 'FarmIQ Rwanda',
    title: 'Employment Contract',
    period: contract.startDate
      ? `${contract.startDate}${contract.endDate ? ` to ${contract.endDate}` : ' onward'}`
      : 'Contract term not specified',
    documentNumber,
    date: toDay(),
    preparedBy: profile.ownerName || 'FarmIQ Management',
    body: `${summary}<section class="pdf-section"><h2 class="pdf-section-title">Contract details</h2>${pdfTable(
      ['Contract item', 'Details'],
      [
        ['Employee', worker.name || contract.workerName || '—'],
        ['Role', worker.jobTitle || contract.workerRole || '—'],
        ...details,
      ],
    )}</section>`,
  });

  openPdfWindow(html);
  return false;
}
