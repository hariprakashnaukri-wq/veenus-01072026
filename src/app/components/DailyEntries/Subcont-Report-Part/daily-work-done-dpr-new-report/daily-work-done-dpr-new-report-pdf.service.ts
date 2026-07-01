  import {
    generatePDF,
    PdfConfig,
    esc,
    ReportDefinition,
  } from '../../../../services/form/report-pdf-generator';

  export interface DprNewReportFilters {
    projectName:       string;
    siteId:            string;
    subContractorName: string;
    headItemName:      string;
    subItemName:       string;
    preparedByName:    string;
    fromDate:          string;
    toDate:            string;
    workType:          string;
    groupBy:           string;
  }

  // ── Formatters ────────────────────────────────────────────────────────────────
  const fmtDec = (v: any, d = 2): string => {
    const n = Number(v) || 0;
    return n.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
  };

  // ── Shared styles ─────────────────────────────────────────────────────────────
  const thBase = `class="font-bold border border-blue-800 bg-blue-700 text-white"`;
  const th = (label: string, align = 'center', extraStyle = '') =>
    `<th ${thBase} style="padding:7px 8px;text-align:${align};font-size:12px;font-weight:700;white-space:normal;word-break:break-word;${extraStyle}">${label}</th>`;

  const groupRow = (label: string, value: string, cols: number) => `
  <tr class="avoid-break group-header" style="page-break-inside:avoid;page-break-before:auto;">
    <td colspan="${cols}" style="padding:0;border:none;border-top:1px solid #e2e8f0;">
      <div class="bg-blue-50 px-3" style="background:#eff6ff;font-size:11px;font-weight:500;color:#000;text-transform:uppercase;padding:5px 12px;">
        ${label} : ${esc(value)}
      </div>
    </td>
  </tr>`;

  const tdStyle = (align = 'left', extra = '') =>
    `style="font-size:10px;color:#000;padding:4px 3px;text-align:${align};word-break:break-word;border:1px solid #e2e8f0;${extra}"`;

  const COLS = 10;

  // ── Colgroup (10 cols = 100%) ─────────────────────────────────────────────────
  const colgroupHtml = `
  <col style="width:9%"/>
  <col style="width:6%"/>
  <col style="width:22%"/>
  <col style="width:9%"/>
  <col style="width:6%"/>
  <col style="width:6%"/>
  <col style="width:8%"/>
  <col style="width:9%"/>
  <col style="width:9%"/>
  <col style="width:16%"/>`;

  // ── Column headers ────────────────────────────────────────────────────────────
  const columnHeadersHtml = `
    ${th('Site Name',       'left', 'padding-left:12px;')}
    ${th('BOQ Code',        'center')}
    ${th('Item Description','left')}
    ${th('BOQ Rate',        'right')}
    ${th('Qty',             'right')}
    ${th('Unit',            'center')}
    ${th('Rate',            'right')}
    ${th('Amount',          'right')}
    ${th('Diff in Amt',     'right')}
    ${th('Remarks',         'left')}`;

  // ── Sub-table builders ────────────────────────────────────────────────────────
  const subThStyle = (align: string) =>
    `style="padding:3px 4px;font-size:10px;font-weight:700;background:#2563eb;color:#fff;text-align:${align};border:1px solid #1d4ed8;white-space:normal;word-break:break-word;"`;
  const subTdStyle = (align = 'left') =>
    `style="font-size:10px;color:#000;padding:4px 3px;text-align:${align};word-break:break-word;border:1px solid #e2e8f0;"`;

  function buildCategoryTable(categories: any[]): string {
    const rows = categories.map(c => `
      <tr>
        <td ${subTdStyle('left')}>${esc(c.categoryName)}</td>
        <td ${subTdStyle('right')}>${fmtDec(c.nos)}</td>
        <td ${subTdStyle('right')}>${fmtDec(c.wages)}</td>
        <td ${subTdStyle('right')}>${fmtDec(c.labourAmount)}</td>
      </tr>`).join('');
    return `
      <table style="width:100%;border-collapse:collapse;table-layout:fixed;">
        <thead><tr>
          <th ${subThStyle('left')}>Category Name</th>
          <th ${subThStyle('center')}>Nos</th>
          <th ${subThStyle('center')}>Wages</th>
          <th ${subThStyle('center')}>Amount</th>
        </tr></thead>
        <tbody>${rows || `<tr><td colspan="4" ${subTdStyle('center')}>—</td></tr>`}</tbody>
      </table>`;
  }

  function buildMaterialTable(materials: any[]): string {
    const rows = materials.map(m => `
      <tr>
        <td ${subTdStyle('left')}>${esc(m.materialName)}</td>
        <td ${subTdStyle('center')}>${esc(m.scaleName)}</td>
        <td ${subTdStyle('right')}>${fmtDec(m.cementQty)}</td>
      </tr>`).join('');
    return `
      <table style="width:100%;border-collapse:collapse;table-layout:fixed;">
        <thead><tr>
          <th ${subThStyle('left')}>Material</th>
          <th ${subThStyle('center')}>Unit</th>
          <th ${subThStyle('center')}>Qty</th>
        </tr></thead>
        <tbody>${rows || `<tr><td colspan="3" ${subTdStyle('center')}>—</td></tr>`}</tbody>
      </table>`;
  }

  function buildMeasurementTable(measurements: any[]): string {
    const rows = measurements.map(m => `
      <tr>
        <td ${subTdStyle('left')}>${esc(m.descriptionWork)}</td>
        <td ${subTdStyle('right')}>${m.no != null ? fmtDec(m.no, 3) : '—'}</td>
        <td ${subTdStyle('right')}>${m.lengths != null ? fmtDec(m.lengths, 3) : '—'}</td>
        <td ${subTdStyle('right')}>${m.breadth != null ? fmtDec(m.breadth, 3) : '—'}</td>
        <td ${subTdStyle('right')}>${m.depth != null ? fmtDec(m.depth, 3) : '—'}</td>
        <td ${subTdStyle('right')}>${fmtDec(m.measureQty, 3)}</td>
      </tr>`).join('');
    return `
      <table style="width:100%;border-collapse:collapse;table-layout:fixed;">
        <thead><tr>
          <th ${subThStyle('left')}>Description of Works</th>
          <th ${subThStyle('center')}>Nos</th>
          <th ${subThStyle('center')}>L</th>
          <th ${subThStyle('center')}>B</th>
          <th ${subThStyle('center')}>D/H</th>
          <th ${subThStyle('center')}>Qty</th>
        </tr></thead>
        <tbody>${rows || `<tr><td colspan="6" ${subTdStyle('center')}>—</td></tr>`}</tbody>
      </table>`;
  }

  // ── Table body builder ────────────────────────────────────────────────────────
  function buildTableBody(data: any[], netAmount: number): string {
    let html = '';

    for (const project of data) {
      html += groupRow('Project Name', project.projectName, COLS);

      const subcontractors: any[] = project.subContractorName || [];

      for (const subcont of subcontractors) {
        html += groupRow('Sub-Contractor', subcont.subcontractName, COLS);

        const workOrders: any[] = subcont.workOrder || [];  

for (const wo of workOrders) {
  html += groupRow('Work Order', wo.description, COLS);

  const dets: any[] = wo.dets || [];
  const categories   = wo.categories     || [];
  const materials    = wo.materials       || [];
  const measurements = wo.workMeasurement || [];

  html += `<tr>
    <td colspan="${COLS}" style="padding:2px 6px 6px 6px;border:none;background:#f8fafc;">
      <div style="border:1px solid #e2e8f0;border-radius:6px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.06);">

        <!-- Main data rows -->
        <table style="width:100%;border-collapse:collapse;table-layout:fixed;">
          <colgroup>${colgroupHtml}</colgroup>
          <tbody>
            ${dets.map((det, idx) => `
            <tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f1f5f9'};">
              <td ${tdStyle('left', 'padding-left:10px;border-color:#e2e8f0;')}>${esc(wo.siteName)}</td>
              <td ${tdStyle('center', 'border-color:#e2e8f0;')}>${esc(det.seqNo)}</td>
              <td ${tdStyle('left', 'border-color:#e2e8f0;')}>${esc(det.fullDescription)}</td>
              <td ${tdStyle('right', 'border-color:#e2e8f0;')}>${det.boqRate != null ? fmtDec(det.boqRate) : '—'}</td>
              <td ${tdStyle('right', 'border-color:#e2e8f0;')}>${fmtDec(det.qty, 3)}</td>
              <td ${tdStyle('center', 'border-color:#e2e8f0;')}>${esc(det.scaleName)}</td>
              <td ${tdStyle('right', 'border-color:#e2e8f0;')}>${fmtDec(det.rate)}</td>
              <td ${tdStyle('right', 'border-color:#e2e8f0;font-weight:600;color:#1e40af;')}>${fmtDec(det.amount)}</td>
              <td ${tdStyle('right', 'border-color:#e2e8f0;')}>${fmtDec(det.diff, 4)}</td>
              <td ${tdStyle('left', 'border-color:#e2e8f0;')}>${esc(det.remarks)}</td>
            </tr>`).join('')}
          </tbody>
        </table>

        <!-- Divider label -->
        <div style="background:#e8f0fe;padding:3px 10px;font-size:9px;font-weight:700;color:#3730a3;letter-spacing:0.8px;text-transform:uppercase;border-top:1px solid #c7d7fd;border-bottom:1px solid #c7d7fd;">
          Labour &nbsp;|&nbsp; Material &nbsp;|&nbsp; Measurement Details
        </div>

        <!-- Category + Material side by side -->
        <div style="display:flex;gap:0;background:#fff;">
          <div style="width:50%;padding:6px 6px 6px 8px;border-right:1px solid #e2e8f0;">
            ${buildCategoryTable(categories)}
          </div>
          <div style="width:50%;padding:6px 8px 6px 6px;">
            ${buildMaterialTable(materials)}
          </div>
        </div>

        <!-- Measurement table -->
        <div style="padding:0 8px 8px 8px;background:#fff;border-top:1px solid #e2e8f0;">
          ${buildMeasurementTable(measurements)}
        </div>

      </div>
    </td>
  </tr>`;
}

        // SubContractor wise total from API
        html += `<tr>
          <td colspan="${COLS - 2}" style="font-size:10px;font-weight:600;background:#f1f5f9;padding:4px 8px;border:1px solid #e2e8f0;text-align:right;color:#334155;text-transform:uppercase;">
            SubContractor Wise Total :
          </td>
          <td colspan="2" style="font-size:10px;font-weight:700;background:#f1f5f9;padding:4px 8px;border:1px solid #e2e8f0;text-align:right;color:#1e40af;">
            ${fmtDec(subcont.subWiseTotal)}
          </td>
        </tr>`;
      }

      // Project wise total from API
      html += `<tr>
        <td colspan="${COLS - 2}" style="font-size:10px;font-weight:600;background:#f1f5f9;padding:4px 8px;border:1px solid #e2e8f0;text-align:right;color:#334155;text-transform:uppercase;">
          Project Wise Total :
        </td>
        <td colspan="2" style="font-size:10px;font-weight:700;background:#f1f5f9;padding:4px 8px;border:1px solid #e2e8f0;text-align:right;color:#1e40af;">
          ${fmtDec(project.projectWiseTotal)}
        </td>
      </tr>`;
    }

    // Net total from API
    html += `<tr>
      <td colspan="${COLS - 2}" style="font-size:11px;font-weight:700;background:#1e3a5f;padding:5px 8px;border:1px solid #1e3a5f;text-align:right;color:#fff;text-transform:uppercase;">
        Net Total :
      </td>
      <td colspan="2" style="font-size:11px;font-weight:700;background:#1e3a5f;padding:5px 8px;border:1px solid #1e3a5f;text-align:right;color:#fff;">
        ${fmtDec(netAmount)}
      </td>
    </tr>`;

    return html;
  }

  // ── Main export ───────────────────────────────────────────────────────────────
  export async function generateDprNewReportPDF(
    data: any[],
    netAmount: number,
    filters: DprNewReportFilters,
    pdfConfig: PdfConfig,
  ): Promise<void> {
    const tableBodyHtml = buildTableBody(data, netAmount);

    const filterPills = [
      { label: 'Project',        value: filters.projectName       || 'All' },
      { label: 'Sub-Contractor', value: filters.subContractorName || 'All' },
      { label: 'Head Name',      value: filters.headItemName      || 'All' },
      { label: 'Sub Item',       value: filters.subItemName       || 'All' },
      { label: 'Prepared By',    value: filters.preparedByName    || 'All' },
      { label: 'Work Type',      value: filters.workType          || 'All' },
      { label: 'Group By',       value: filters.groupBy           || 'Project' },
    ];

    const report: ReportDefinition = {
      title:             'Daily Work Done - DPR Report',
      subtitle:          'Sub-Contractor Daily Work Report',
      fromDate:          filters.fromDate,
      toDate:            filters.toDate,
      filters:           filterPills,
      showDateBadge:     true,
      showGeneratedDate: true,
      showFilterRow:     true,
      columnHeadersHtml,
      colgroupHtml,
      tableBodyHtml,
      config:            pdfConfig,
      filename:          `DPR_New_Report_${filters.fromDate}_to_${filters.toDate}`,
      reportFooterLabel: 'Daily Work Done - DPR New Report',
    };

    await generatePDF(report);
  }
