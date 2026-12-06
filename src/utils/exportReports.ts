import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Store, User } from '../types';
import { formatRoleLabel } from './validation';

function getDateStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

function sanitizeCsvCell(raw: string | number | null | undefined): string {
  const str = raw === null || raw === undefined ? '' : String(raw);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function triggerCsvDownload(filename: string, headers: string[], rows: Array<Array<string | number | null | undefined>>): void {
  const csvLines = [
    headers.map(sanitizeCsvCell).join(','),
    ...rows.map((row) => row.map(sanitizeCsvCell).join(',')),
  ];
  const csvContent = `\uFEFF${csvLines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function addPdfHeaderAndFooter(
  doc: jsPDF,
  title: string,
  subtitle: string,
  recordCount: number
): void {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text('StorePulse', 14, 16);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(title, 14, 24);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`Generated: ${new Date().toLocaleString()}   |   Records: ${recordCount}`, 14, 30);
  if (subtitle) {
    doc.text(subtitle, 14, 35);
  }
}

function finalizePdfPageNumbers(doc: jsPDF): void {
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`StorePulse Management Report`, 14, pageHeight - 8);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - 14, pageHeight - 8, { align: 'right' });
  }
}

export function exportUsersToCsv(users: User[]): void {
  const headers = ['ID', 'Name', 'Email', 'Address', 'Role', 'Joined Date'];
  const rows = users.map((u) => [
    u.id,
    u.name,
    u.email,
    u.address,
    formatRoleLabel(u.role),
    new Date(u.created_at).toLocaleDateString(),
  ]);
  triggerCsvDownload(`storepulse-users-report-${getDateStamp()}.csv`, headers, rows);
}

export function exportUsersToPdf(users: User[], filterSummary = ''): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  addPdfHeaderAndFooter(doc, 'Registered Users Report', filterSummary, users.length);

  autoTable(doc, {
    startY: filterSummary ? 40 : 35,
    head: [['ID', 'Full Name', 'Email Address', 'Address', 'Role', 'Joined']],
    body: users.map((u) => [
      `#${u.id}`,
      u.name,
      u.email,
      u.address,
      formatRoleLabel(u.role),
      new Date(u.created_at).toLocaleDateString(),
    ]),
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 3,
      textColor: [15, 23, 42],
      lineColor: [226, 232, 240],
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 14 },
      1: { cellWidth: 52 },
      2: { cellWidth: 54 },
      3: { cellWidth: 85 },
      4: { cellWidth: 38 },
      5: { cellWidth: 26 },
    },
  });

  finalizePdfPageNumbers(doc);
  doc.save(`storepulse-users-report-${getDateStamp()}.pdf`);
}

export function exportStoresToCsv(stores: Store[]): void {
  const headers = [
    'ID',
    'Store Name',
    'Email',
    'Address',
    'Store Owner',
    'Overall Rating',
    'Total Reviews',
    'Registered Date',
  ];
  const rows = stores.map((s) => [
    s.id,
    s.name,
    s.email,
    s.address,
    s.owner_name || 'Unassigned',
    s.overall_rating.toFixed(2),
    s.total_ratings,
    new Date(s.created_at).toLocaleDateString(),
  ]);
  triggerCsvDownload(`storepulse-stores-report-${getDateStamp()}.csv`, headers, rows);
}

export function exportStoresToPdf(stores: Store[], filterSummary = ''): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  addPdfHeaderAndFooter(doc, 'Registered Stores & Ratings Report', filterSummary, stores.length);

  autoTable(doc, {
    startY: filterSummary ? 40 : 35,
    head: [['ID', 'Store Name', 'Email', 'Address', 'Store Owner', 'Rating', 'Reviews']],
    body: stores.map((s) => [
      `#${s.id}`,
      s.name,
      s.email,
      s.address,
      s.owner_name || 'Unassigned',
      s.overall_rating.toFixed(2),
      String(s.total_ratings),
    ]),
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 3,
      textColor: [15, 23, 42],
      lineColor: [226, 232, 240],
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 14 },
      1: { cellWidth: 52 },
      2: { cellWidth: 48 },
      3: { cellWidth: 78 },
      4: { cellWidth: 44 },
      5: { cellWidth: 18, halign: 'right' },
      6: { cellWidth: 18, halign: 'right' },
    },
  });

  finalizePdfPageNumbers(doc);
  doc.save(`storepulse-stores-report-${getDateStamp()}.pdf`);
}
