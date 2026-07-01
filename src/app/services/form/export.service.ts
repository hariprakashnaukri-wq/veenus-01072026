import { Injectable } from '@angular/core';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface ExportColumn {
  key: string;
  label: string;
  selected: boolean;
}

export interface ExportOptions {
  filename?: string;
  orientation?: 'portrait' | 'landscape';
  pageSize?: 'a4' | 'a3' | 'letter' | 'legal';
  fontSize?: number;
  includeHeader?: boolean;
  dateFormat?: string;
}

@Injectable({
  providedIn: 'root',
})
export class ExportService {
  constructor() { }
  private totalPages: number = 0;


exportToPDF(data: any[], columns: ExportColumn[], options: ExportOptions = {}): void {
  const selectedColumns = columns.filter((col) => col.selected);

  if (selectedColumns.length === 0 || data.length === 0) {
    console.warn('No columns selected or no data to export');
    return;
  }

  const doc = new jsPDF({
    orientation: options.orientation || 'landscape',
    unit: 'mm',
    format: options.pageSize || 'a4',
  });

  let startY = 15;
  if (options.filename) {
    doc.setFontSize(18);
    doc.setFont('helvetica', 'semibold');
    doc.text(options.filename, 14, startY);
    startY = 25;
  }

  const headers = selectedColumns.map((col) => col.label);

  // ── Detect image columns ──
  const imageKeyPattern = /image|photo|img|logo|picture/i;
  const imageColIndices = new Set<number>(
    selectedColumns
      .map((col, i) => (imageKeyPattern.test(col.key) ? i : -1))
      .filter((i) => i !== -1)
  );

  // ── Build body: empty string for image cells (drawn manually) ──
  const body = data.map((row) =>
    selectedColumns.map((col, i) =>
      imageColIndices.has(i) ? '' : this.formatCellValue(row[col.key])
    )
  );

  // ── Column widths: only override when image cols exist ──
  const pageWidth = doc.internal.pageSize.getWidth();
  const usableWidth = pageWidth - 28;
  const imageColWidth = 20;
  const imageCols = imageColIndices.size;
  const otherColWidth =
    imageCols > 0
      ? (usableWidth - imageCols * imageColWidth) / (selectedColumns.length - imageCols)
      : usableWidth / selectedColumns.length;

  const columnStyles: { [key: number]: any } = {};
  if (imageCols > 0) {
    selectedColumns.forEach((_, i) => {
      columnStyles[i] = imageColIndices.has(i)
        ? { cellWidth: imageColWidth, halign: 'center' }
        : { cellWidth: otherColWidth };
    });
  }

  const totalPagesExp = '{total_pages_count_string}';

  autoTable(doc, {
    head: [headers],
    body: body,
    startY: startY,
    theme: 'grid',
    styles: {
      fontSize: options.fontSize || 10,
      cellPadding: 3,
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [37, 99, 235],
      textColor: 255,
      fontStyle: 'bold',
      halign: 'center',
      lineColor: [255, 255, 255],
      lineWidth: 0.3,
    },
    alternateRowStyles: {
      fillColor: [249, 250, 251],
    },
    columnStyles: imageCols > 0 ? columnStyles : {},
    margin: { top: startY + 5, bottom: 20 },

    // ── Draw images inside cells ──
    didDrawCell: (hookData) => {
      if (hookData.section !== 'body') return;
      if (!imageColIndices.has(hookData.column.index)) return;

      const rowIndex = hookData.row.index;
      const imgValue = data[rowIndex]?.[selectedColumns[hookData.column.index].key];

      if (!imgValue || typeof imgValue !== 'string') return;

      const isBase64 = imgValue.startsWith('data:image');
      const isUrl = imgValue.startsWith('http');

      if (!isBase64 && !isUrl) return;

      try {
        const { x, y, width, height } = hookData.cell;
        const padding = 2;
        const imgW = width - padding * 2;
        const imgH = height - padding * 2;

        if (isBase64) {
          const format = imgValue.includes('png') ? 'PNG' : 'JPEG';
          doc.addImage(imgValue, format, x + padding, y + padding, imgW, imgH);
        } else {
          // URL images can't be fetched synchronously — render as clickable link
          doc.setFontSize(7);
          doc.setTextColor(37, 99, 235);
          doc.textWithLink('View Image', x + padding, y + height / 2, { url: imgValue });
          doc.setTextColor(0);
        }
      } catch (e) {
        console.warn('Could not render image in PDF cell:', e);
      }
    },

    didDrawPage: (hookData) => {
      const pageSize = doc.internal.pageSize;
      const pageHeight = pageSize.height || pageSize.getHeight();
      const pageWidth = pageSize.width || pageSize.getWidth();
      const currentPage = hookData.pageNumber;

      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.setFont('helvetica', 'normal');

      const pageText = `Page ${currentPage} of ${totalPagesExp}`;
      const x = pageWidth - 36;
      const y = pageHeight - 10;
      doc.text(pageText, x, y);

      doc.setDrawColor(200);
      doc.setLineWidth(0.2);
      doc.line(14, pageHeight - 15, pageWidth - 14, pageHeight - 15);
    },
  });

  if (typeof (doc as any).putTotalPages === 'function') {
    (doc as any).putTotalPages(totalPagesExp);
  }

  const filename = `${options.filename || 'export'}_${this.getTimestamp()}.pdf`;
  doc.save(filename);
}


  exportToExcel(data: any[], columns: ExportColumn[], options: ExportOptions = {}): void {
    const selectedColumns = columns.filter((col) => col.selected);

    if (selectedColumns.length === 0 || data.length === 0) {
      console.warn('No columns selected or no data to export');
      return;
    }

    // Prepare data for Excel
    const excelData = data.map((row) => {
      const obj: any = {};
      selectedColumns.forEach((col) => {
        obj[col.label] = this.formatCellValue(row[col.key]);
      });
      return obj;
    });

    // Create worksheet
    const ws = XLSX.utils.json_to_sheet(excelData);

    // Set column widths
    const colWidths = selectedColumns.map((col) => ({
      wch: Math.max(col.label.length, 15),
    }));
    ws['!cols'] = colWidths;

    // Apply header styling
    const range = XLSX.utils.decode_range(ws['!ref'] || 'A1');
    for (let col = range.s.c; col <= range.e.c; col++) {
      const cellAddress = XLSX.utils.encode_cell({ r: 0, c: col });
      if (!ws[cellAddress]) continue;

      // Apply header styling
      ws[cellAddress].s = {
        font: {
          bold: true,
          color: { rgb: 'FFFFFF' },
          sz: 12,
        },
        fill: {
          fgColor: { rgb: '2563EB' }, // Blue-600
        },
        alignment: {
          horizontal: 'center',
          vertical: 'center',
        },
        border: {
          top: { style: 'thin', color: { rgb: '000000' } },
          bottom: { style: 'thin', color: { rgb: '000000' } },
          left: { style: 'thin', color: { rgb: '000000' } },
          right: { style: 'thin', color: { rgb: '000000' } },
        },
      };
    }

    // Create workbook
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Data');

    // Save file
    const filename = `${options.filename || 'export'}_${this.getTimestamp()}.xlsx`;
    XLSX.writeFile(wb, filename, { cellStyles: true });
  }


  exportToCSV(data: any[], columns: ExportColumn[], options: ExportOptions = {}): void {
    const selectedColumns = columns.filter((col) => col.selected);

    if (selectedColumns.length === 0 || data.length === 0) {
      console.warn('No columns selected or no data to export');
      return;
    }

    // Create CSV header with uppercase for emphasis
    const headers = selectedColumns.map((col) => col.label.toUpperCase()).join(',');

    // Add a separator line for visual distinction
    const separatorLine = selectedColumns.map(() => '---').join(',');

    // Create CSV rows
    const rows = data.map((row) =>
      selectedColumns
        .map((col) => {
          const value = this.formatCellValue(row[col.key]);
          // Escape commas and quotes in CSV
          return `"${String(value).replace(/"/g, '""')}"`;
        })
        .join(',')
    );

    // Combine header, separator, and rows
    const csvContent = [headers, separatorLine, ...rows].join('\n');

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', `${options.filename || 'export'}_${this.getTimestamp()}.csv`);
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }


  printTable(data: any[], columns: ExportColumn[], options: ExportOptions = {}): void {
    const selectedColumns = columns.filter((col) => col.selected);

    if (selectedColumns.length === 0 || data.length === 0) {
      console.warn('No columns selected or no data to export');
      return;
    }

    // Create print window content
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const title = options.filename || 'Data Export';

    const headers = selectedColumns
      .map(
        (col) =>
          `<th style="padding: 12px; background-color: #2563eb; color: white; border: 1px solid #ddd; text-align: left; font-weight: bold;">${col.label}</th>`
      )
      .join('');

    const rows = data
      .map((row) => {
        const cells = selectedColumns
          .map(
            (col) =>
              `<td style="padding: 12px; border: 1px solid #ddd;">${this.formatCellValue(
                row[col.key]
              )}</td>`
          )
          .join('');
        return `<tr>${cells}</tr>`;
      })
      .join('');

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${title}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h1 { color: #333; margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { font-size: 14px; }
            @media print {
              body { padding: 0; }
              button { display: none; }
            }
          </style>
        </head>
        <body>
          <h1>${title}</h1>
          <button onclick="window.print()" style="padding: 10px 20px; background-color: #2563eb; color: white; border: none; border-radius: 5px; cursor: pointer; margin-bottom: 20px;">Print</button>
          <table>
            <thead>
              <tr>${headers}</tr>
            </thead>
            <tbody>
              ${rows}
            </tbody>
          </table>
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  }


  async copyToClipboard(data: any[], columns: ExportColumn[]): Promise<boolean> {
    const selectedColumns = columns.filter((col) => col.selected);

    if (selectedColumns.length === 0 || data.length === 0) {
      console.warn('No columns selected or no data to copy');
      return false;
    }

    // Create tab-separated text (works well with Excel paste)
    const headers = selectedColumns.map((col) => col.label).join('\t');
    const rows = data.map((row) =>
      selectedColumns.map((col) => this.formatCellValue(row[col.key])).join('\t')
    );
    const textContent = [headers, ...rows].join('\n');

    try {
      await navigator.clipboard.writeText(textContent);
      return true;
    } catch (err) {
      console.error('Failed to copy to clipboard:', err);
      return false;
    }
  }


  private formatCellValue(value: any): string {
    if (value === null || value === undefined) {
      return '';
    }

    if (typeof value === 'object') {
      return JSON.stringify(value);
    }

    return String(value);
  }


  private getTimestamp(): string {
    const now = new Date();
    return now.toISOString().replace(/[:.]/g, '-').slice(0, -5);
  }
}
