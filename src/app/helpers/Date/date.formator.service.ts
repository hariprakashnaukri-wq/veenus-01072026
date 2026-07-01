import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class DateFormatService {   // ← fixed spelling


  formatDate(value: any): string {
    if (!value) {
      return '-';
    }

    const str = String(value).trim();

    // Already in DD-MM-YYYY → return as-is
    if (/^\d{2}-\d{2}-\d{4}$/.test(str)) {
      return str;
    }

    let date: Date | null = null;

    // 1. ISO format (most common from APIs) — 2024-03-04 or 2024-03-04T...
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
      date = new Date(str);
      if (!isNaN(date.getTime())) {
        // valid → format and return early
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}-${month}-${year}`;
      }
    }

    // 2. European / common formats: DD-MM-YYYY, DD/MM/YYYY, DD.MM.YYYY
    const matchDDMM = str.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/);
    if (matchDDMM) {
      const [, dayStr, monthStr, yearStr] = matchDDMM;
      const d = Number(dayStr);
      const m = Number(monthStr);
      const y = Number(yearStr.length === 2 ? `20${yearStr}` : yearStr);

      date = new Date(y, m - 1, d);

      if (!isNaN(date.getTime()) && date.getDate() === d) {   // extra validation
        const outDay = String(date.getDate()).padStart(2, '0');
        const outMonth = String(date.getMonth() + 1).padStart(2, '0');
        const outYear = date.getFullYear();
        return `${outDay}-${outMonth}-${outYear}`;
      }
    }

    // 3. US format MM-DD-YYYY — only if above didn't match
    const matchMMDD = str.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/);
    if (matchMMDD && !matchDDMM) {   // avoid processing twice
      const [, monthStr, dayStr, yearStr] = matchMMDD;
      const m = Number(monthStr);
      const d = Number(dayStr);
      const y = Number(yearStr.length === 2 ? `20${yearStr}` : yearStr);

      date = new Date(y, m - 1, d);

      if (!isNaN(date.getTime()) && date.getDate() === d) {
        const outDay = String(date.getDate()).padStart(2, '0');
        const outMonth = String(date.getMonth() + 1).padStart(2, '0');
        const outYear = date.getFullYear();
        return `${outDay}-${outMonth}-${outYear}`;
      }
    }

    // Everything failed
    return '-';
  }

}
