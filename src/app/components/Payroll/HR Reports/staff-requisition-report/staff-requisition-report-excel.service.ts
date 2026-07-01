// src/app/components/Accounts/Voucher/staff-requisition-report/staff-requisition-report-excel.service.ts
import ExcelJS from 'exceljs';
import { applyTitleCellStyle, applyFilterCellStyle, applyHeaderCellStyle, applyDataCellStyle, applyTotalCellStyle, fmtDate } from '../../../../services/form/excel-report-utils';

export interface ExcelReportFilters {
  fromDate: string;
  toDate: string;
  staffName?: string;
  requisitionType?: string;
}

export async function generateStaffRequisitionExcel(
  reportData: any[],
  filters: ExcelReportFilters,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Staff Requisition');

  // Title
  const titleRow = ws.addRow(['Staff Requisition Report']);
  ws.mergeCells('A1:O1');
  applyTitleCellStyle(titleRow.getCell(1));

  // Filters
  const filterRow = ws.addRow([
    `Period: ${fmtDate(filters.fromDate)} - ${fmtDate(filters.toDate)}`,
    '', '', '',
    `Staff: ${filters.staffName || 'All'}`,
    '', '', '',
    `Type: ${filters.requisitionType || 'All'}`
  ]);
  ws.mergeCells('A2:D2');
  ws.mergeCells('E2:H2');
  ws.mergeCells('I2:O2');
  filterRow.eachCell(applyFilterCellStyle);

  // Headers     
  const headers = [
    'Staff Name', 'Date', 'Project', 'Request Type', 'Leave Reason',
    'From', 'To', 'Total Days', 'Other Reason', 'P From Time',
    'P To Time', 'Tot Hrs', 'Status', 'Verified By', 'Approved By'
  ];
  const headerRow = ws.addRow(headers);
  headerRow.eachCell(cell => applyHeaderCellStyle(cell));

  // Data
  reportData.forEach(item => {
    ws.addRow([
      item.staffName || '',
      item.date || '',
      item.project || '',
      item.requestType || '',
      item.leaveReason || '',
      item.fromDate || '',
      item.toDate || '',
      item.totalDays || '',
      item.otherReason || '',
      item.pFromTime || '',
      item.pToTime || '',
      item.totalPermHrs || '',
      item.status || '',
      item.verifiedBy || '',
      item.approvedBy || ''
    ]);
  });

  ws.columns = [
    { width: 25 }, { width: 12 }, { width: 25 }, { width: 12 },
    { width: 25 }, { width: 12 }, { width: 12 }, { width: 10 },
    { width: 25 }, { width: 10 }, { width: 10 }, { width: 10 },
    { width: 12 }, { width: 20 }, { width: 20 }
  ];

  ws.views = [{ state: 'frozen', ySplit: 3 }];

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Staff_Requisition_Report.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}