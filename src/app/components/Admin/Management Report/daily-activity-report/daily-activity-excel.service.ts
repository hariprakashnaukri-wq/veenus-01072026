// import ExcelJS from 'exceljs';

// // ─── Interfaces (shared with PDF generator) ───────────────────────────────────

// export interface DateCount {
//   rdate: string;   // "14-Apr-2026"
//   counts: number;  // 0 or 1
// }

// export interface TypeEntry {
//   typeName: string;
//   data: DateCount[];
// }

// export interface ProjectEntry {
//   projectName: string;
//   typeName: TypeEntry[];
// }

// export interface CompanyEntry {
//   companyName: string;
//   projectName: ProjectEntry[];
// }

// export interface TypeColumn {
//   typeName: string;
//   dates: { raw: string; label: string }[];
// }

// // ─── Color palette (mirrors the PDF blues) ───────────────────────────────────

// const CLR = {
//   headerBg1:      'FF2563EB',   // type-name header row  (blue-600)
//   headerBg2:      'FF1D4ED8',   // date header row        (blue-700)
//   headerText:     'FFFFFFFF',   // white
//   companyBg:      'FFEFF6FF',   // company band           (blue-50)
//   companyText:    'FF1E3A8A',   // blue-900
//   rowEven:        'FFFFFFFF',
//   rowOdd:         'FFF8FAFC',
//   tickColor:      'FFEF4444',   // red-500  ✓
//   crossColor:     'FF93C5FD',   // blue-300 ✗
//   borderLight:    'FFE2E8F0',   // slate-200
//   borderTypeSep:  'FFCBD5E1',   // slate-300  (type-group divider)
//   titleBg:        'FFEFF6FF',
//   titleText:      'FF1E3A8A',
//   footerText:     'FF94A3B8',
//   borderHeader:   'FF1D4ED8',
// } as const;

// // ─── Style helpers ────────────────────────────────────────────────────────────

// function solidFill(argb: string): ExcelJS.Fill {
//   return { type: 'pattern', pattern: 'solid', fgColor: { argb } };
// }

// function border(style: ExcelJS.BorderStyle['style'], argb: string): Partial<ExcelJS.Border> {
//   return { style, color: { argb } };
// }

// function thinBorder(argb: string): Partial<ExcelJS.Border> {
//   return border('thin', argb);
// }

// function mediumBorder(argb: string): Partial<ExcelJS.Border> {
//   return border('medium', argb);
// }

// function allBorders(argb: string): Partial<ExcelJS.Borders> {
//   const b = thinBorder(argb);
//   return { top: b, bottom: b, left: b, right: b };
// }

// // ─── Main export ──────────────────────────────────────────────────────────────

// /**
//  * Generates a Daily Activities Summary Excel file that mirrors the PDF layout:
//  *
//  *  Row 1   → Report title (merged across all columns)
//  *  Row 2   → [Company | Project | <TypeName colspan> | <TypeName colspan> …]
//  *  Row 3   → [        |         | date | date | …   | date | date | …   ]
//  *  Row 4+  → Company band rows (full-width) + Project data rows (✓ / ✗)
//  *  Last    → Footer note row
//  */
// export async function generateDailyActivitiesExcel(
//   rawData: CompanyEntry[],
//   typeColumns: TypeColumn[],
// ): Promise<void> {

//   // ── 1. Flatten all type×date into ordered slots (same logic as PDF) ──────

//   interface DateSlot {
//     typeIndex: number;
//     typeName:  string;
//     dateIndex: number;
//     dateRaw:   string;
//     dateLabel: string;
//   }

//   const allSlots: DateSlot[] = [];
//   typeColumns.forEach((tc, ti) => {
//     tc.dates.forEach((d, di) => {
//       allSlots.push({
//         typeIndex: ti,
//         typeName:  tc.typeName,
//         dateIndex: di,
//         dateRaw:   d.raw,
//         dateLabel: d.label,
//       });
//     });
//   });

//   // ── 2. Build lookup: companyName / projectName → slotKey → count ─────────

//   interface ProjectLookup {
//     companyName: string;
//     projectName: string;             // '' = company sentinel row
//     counts:      Record<string, number | null>;
//   }

//   const projectRows: ProjectLookup[] = [];

//   for (const company of rawData) {
//     projectRows.push({ companyName: company.companyName, projectName: '', counts: {} });

//     for (const project of company.projectName) {
//       // Build raw lookup: typeName → rdate → summed count
//       const raw: Record<string, Record<string, number>> = {};
//       for (const type of project.typeName) {
//         raw[type.typeName] ??= {};
//         for (const d of type.data) {
//           raw[type.typeName][d.rdate] = (raw[type.typeName][d.rdate] ?? 0) + d.counts;
//         }
//       }

//       const counts: Record<string, number | null> = {};
//       allSlots.forEach(slot => {
//         const key      = `${slot.typeIndex}_${slot.dateIndex}`;
//         const typeData = raw[slot.typeName];
//         counts[key]    = typeData && slot.dateRaw in typeData ? typeData[slot.dateRaw] : null;
//       });

//       projectRows.push({
//         companyName: company.companyName,
//         projectName: project.projectName,
//         counts,
//       });
//     }
//   }

//   // ── 3. Workbook / worksheet setup ────────────────────────────────────────

//   const wb = new ExcelJS.Workbook();
//   wb.creator  = 'Daily Activities Report';
//   wb.created  = new Date();

//   const ws = wb.addWorksheet('Daily Activities', {
//     properties: { defaultRowHeight: 18 },
//     views: [{ state: 'frozen', ySplit: 3 }],   // freeze title + 2 header rows
//   });

//   const FIXED_COLS   = 2;                        // Company + Project
//   const totalCols    = FIXED_COLS + allSlots.length;

//   // Column widths (characters)
//   const COL_COMPANY_W = 24;
//   const COL_PROJECT_W = 34;
//   const COL_DATE_W    = 10;

//   ws.getColumn(1).width = COL_COMPANY_W;
//   ws.getColumn(2).width = COL_PROJECT_W;
//   for (let c = 3; c <= totalCols; c++) {
//     ws.getColumn(c).width = COL_DATE_W;
//   }

//   const genDate = new Date().toLocaleDateString('en-GB', {
//     day: '2-digit', month: 'short', year: 'numeric',
//   });

//   // ── 4. Row 1 — Report title ───────────────────────────────────────────────

//   const titleRow = ws.addRow(['Daily Activities Summary Report']);
//   ws.mergeCells(1, 1, 1, totalCols);

//   const titleCell = titleRow.getCell(1);
//   titleCell.font      = { bold: true, size: 14, color: { argb: CLR.titleText }, name: 'Arial' };
//   titleCell.fill      = solidFill(CLR.titleBg);
//   titleCell.alignment = { horizontal: 'left', vertical: 'middle' };
//   titleRow.height = 30;

//   // Generated date — place in last column of title row
//   const genCell = titleRow.getCell(totalCols);
//   genCell.value     = `Generated: ${genDate}`;
//   genCell.font      = { size: 8, color: { argb: 'FF64748B' }, name: 'Arial' };
//   genCell.alignment = { horizontal: 'right', vertical: 'middle' };

//   // ── 5. Row 2 — Type-name header (Company rowspan + Project rowspan + TypeName colspan) ──

//   const typeHeaderRow = ws.addRow([]);
//   typeHeaderRow.height = 22;

//   // Company cell (will span rows 2–3)
//   const companyTh = typeHeaderRow.getCell(1);
//   companyTh.value     = 'COMPANY';
//   companyTh.font      = { bold: true, size: 9, color: { argb: CLR.headerText }, name: 'Arial' };
//   companyTh.fill      = solidFill(CLR.headerBg1);
//   companyTh.alignment = { horizontal: 'left', vertical: 'middle', wrapText: false };
//   companyTh.border    = allBorders(CLR.borderHeader);

//   // Project cell (will span rows 2–3)
//   const projectTh = typeHeaderRow.getCell(2);
//   projectTh.value     = 'PROJECT';
//   projectTh.font      = { bold: true, size: 9, color: { argb: CLR.headerText }, name: 'Arial' };
//   projectTh.fill      = solidFill(CLR.headerBg1);
//   projectTh.alignment = { horizontal: 'left', vertical: 'middle', wrapText: false };
//   projectTh.border    = allBorders(CLR.borderHeader);

//   // Group slots by consecutive typeName (same as PDF typeGroups)
//   const typeGroups: { typeName: string; startCol: number; endCol: number }[] = [];
//   let colCursor = FIXED_COLS + 1;
//   for (const slot of allSlots) {
//     const last = typeGroups[typeGroups.length - 1];
//     if (last && last.typeName === slot.typeName) {
//       last.endCol = colCursor;
//     } else {
//       typeGroups.push({ typeName: slot.typeName, startCol: colCursor, endCol: colCursor });
//     }
//     colCursor++;
//   }

//   for (const group of typeGroups) {
//     const cell = typeHeaderRow.getCell(group.startCol);
//     cell.value     = group.typeName.toUpperCase();
//     cell.font      = { bold: true, size: 9, color: { argb: CLR.headerText }, name: 'Arial' };
//     cell.fill      = solidFill(CLR.headerBg1);
//     cell.alignment = { horizontal: 'center', vertical: 'middle' };
//     cell.border = {
//       top:    thinBorder(CLR.borderHeader),
//       bottom: thinBorder(CLR.borderHeader),
//       left:   mediumBorder('FFFFFFFF'),   // visible group separator
//       right:  thinBorder(CLR.borderHeader),
//     };

//     if (group.startCol !== group.endCol) {
//       ws.mergeCells(2, group.startCol, 2, group.endCol);
//     }

//     // Fill remaining cells in the merged range with the same style
//     for (let c = group.startCol + 1; c <= group.endCol; c++) {
//       const fc = typeHeaderRow.getCell(c);
//       fc.fill   = solidFill(CLR.headerBg1);
//       fc.border = allBorders(CLR.borderHeader);
//     }
//   }

//   // ── 6. Row 3 — Date header ────────────────────────────────────────────────

//   const dateHeaderRow = ws.addRow([]);
//   dateHeaderRow.height = 18;

//   // Company + Project cells in date row (part of the row-span effect)
//   for (let c = 1; c <= 2; c++) {
//     const cell = dateHeaderRow.getCell(c);
//     cell.fill   = solidFill(CLR.headerBg2);
//     cell.border = allBorders(CLR.borderHeader);
//   }

//   allSlots.forEach((slot, i) => {
//     const col  = FIXED_COLS + 1 + i;
//     const cell = dateHeaderRow.getCell(col);
//     cell.value     = slot.dateLabel;
//     cell.font      = { bold: true, size: 8, color: { argb: CLR.headerText }, name: 'Arial' };
//     cell.fill      = solidFill(CLR.headerBg2);
//     cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: false };

//     const isFirstOfType = i === 0 || allSlots[i - 1].typeName !== slot.typeName;
//     cell.border = {
//       top:    thinBorder(CLR.borderHeader),
//       bottom: thinBorder(CLR.borderHeader),
//       left:   isFirstOfType
//                 ? mediumBorder('FFFFFFFF')
//                 : thinBorder(CLR.borderHeader),
//       right: thinBorder(CLR.borderHeader),
//     };
//   });

//   // Merge rows 2–3 for Company and Project columns (rowspan="2" in PDF)
//   ws.mergeCells(2, 1, 3, 1);
//   ws.mergeCells(2, 2, 3, 2);

//   // Re-apply style to merged Company/Project cells after merge
//   const mergedCompany = ws.getCell(2, 1);
//   mergedCompany.font      = { bold: true, size: 9, color: { argb: CLR.headerText }, name: 'Arial' };
//   mergedCompany.fill      = solidFill(CLR.headerBg1);
//   mergedCompany.alignment = { horizontal: 'left', vertical: 'middle' };
//   mergedCompany.border    = allBorders(CLR.borderHeader);

//   const mergedProject = ws.getCell(2, 2);
//   mergedProject.font      = { bold: true, size: 9, color: { argb: CLR.headerText }, name: 'Arial' };
//   mergedProject.fill      = solidFill(CLR.headerBg1);
//   mergedProject.alignment = { horizontal: 'left', vertical: 'middle' };
//   mergedProject.border    = allBorders(CLR.borderHeader);

//   // ── 7. Data rows ──────────────────────────────────────────────────────────

//   let dataRowIndex = 0;   // for zebra striping

//   projectRows.forEach(row => {
//     if (!row.projectName) {
//       // ── Company band row (full-width, like PDF's <td colspan="totalCols">) ──
//       const r = ws.addRow([row.companyName.toUpperCase()]);
//       ws.mergeCells(r.number, 1, r.number, totalCols);

//       const cell = r.getCell(1);
//       cell.font      = { bold: true, size: 9, color: { argb: CLR.companyText }, name: 'Arial' };
//       cell.fill      = solidFill(CLR.companyBg);
//       cell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
//       cell.border    = {
//         top:    thinBorder(CLR.borderLight),
//         bottom: thinBorder(CLR.borderLight),
//         left:   thinBorder(CLR.borderLight),
//         right:  thinBorder(CLR.borderLight),
//       };
//       r.height = 18;

//       dataRowIndex = 0;   // reset zebra per company
//     } else {
//       // ── Project data row ──────────────────────────────────────────────────
//       const isEven = dataRowIndex % 2 === 0;
//       const bgArgb  = isEven ? CLR.rowEven : CLR.rowOdd;
//       const r       = ws.addRow([]);
//       r.height      = 17;

//       // Company cell (blank — visual indent, company shown in band above)
//       const companyCell = r.getCell(1);
//       companyCell.fill   = solidFill(bgArgb);
//       companyCell.border = allBorders(CLR.borderLight);

//       // Project name cell
//       const projectCell = r.getCell(2);
//       projectCell.value     = row.projectName;
//       projectCell.font      = { size: 9, color: { argb: 'FF374151' }, name: 'Arial' };
//       projectCell.fill      = solidFill(bgArgb);
//       projectCell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
//       projectCell.border    = allBorders(CLR.borderLight);

//       // Date tick/cross cells
//       allSlots.forEach((slot, i) => {
//         const col       = FIXED_COLS + 1 + i;
//         const key       = `${slot.typeIndex}_${slot.dateIndex}`;
//         const count     = row.counts[key];
//         const hasTick   = count !== null && count !== undefined && count >= 1;
//         const isFirst   = i === 0 || allSlots[i - 1].typeName !== slot.typeName;

//         const cell = r.getCell(col);
//         cell.value     = hasTick ? '✓' : '✗';
//         cell.font      = {
//           bold: true,
//           size: 11,
//           color: { argb: hasTick ? CLR.tickColor : CLR.crossColor },
//           name: 'Arial',
//         };
//         cell.fill      = solidFill(bgArgb);
//         cell.alignment = { horizontal: 'center', vertical: 'middle' };
//         cell.border    = {
//           top:    thinBorder(CLR.borderLight),
//           bottom: thinBorder(CLR.borderLight),
//           left:   isFirst
//                     ? mediumBorder(CLR.borderTypeSep)
//                     : thinBorder(CLR.borderLight),
//           right:  thinBorder(CLR.borderLight),
//         };
//       });

//       dataRowIndex++;
//     }
//   });

//   // ── 8. Footer row ─────────────────────────────────────────────────────────

//   const footerRow = ws.addRow([]);
//   footerRow.height = 14;

//   const footerLeft = footerRow.getCell(1);
//   footerLeft.value     = '* All amounts are in base currency';
//   footerLeft.font      = { size: 7, italic: true, color: { argb: CLR.footerText }, name: 'Arial' };
//   footerLeft.alignment = { horizontal: 'left', vertical: 'middle' };

//   const footerRight = footerRow.getCell(totalCols);
//   footerRight.value     = 'Confidential — Internal Use Only';
//   footerRight.font      = { size: 7, italic: true, color: { argb: CLR.footerText }, name: 'Arial' };
//   footerRight.alignment = { horizontal: 'right', vertical: 'middle' };

//   // ── 9. Print setup (landscape, fit-to-page) ───────────────────────────────

//   ws.pageSetup = {
//     orientation:    'landscape',
//     paperSize:      8,            // A3
//     fitToPage:      true,
//     fitToWidth:     1,
//     fitToHeight:    0,
//     margins: {
//       left: 0.25, right: 0.25,
//       top: 0.5,   bottom: 0.5,
//       header: 0.3, footer: 0.3,
//     },
//   };

//   ws.headerFooter = {
//     oddHeader: '&C&"Arial,Bold"&12Daily Activities Summary Report',
//     oddFooter: '&L&"Arial,Regular"&7Daily Activities Summary&R&"Arial,Regular"&7Page &P of &N',
//   };

//   // ── 10. Export ────────────────────────────────────────────────────────────

//   const buffer = await wb.xlsx.writeBuffer();
//   const blob   = new Blob([buffer], {
//     type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
//   });
//   const url = URL.createObjectURL(blob);
//   const a   = document.createElement('a');
//   a.href     = url;
//   a.download = 'Daily_Activities_Summary.xlsx';
//   a.click();
//   URL.revokeObjectURL(url);
// }
