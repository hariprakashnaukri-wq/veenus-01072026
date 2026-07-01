import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environment/environment';

// ─── Response Interfaces ──────────────────────────────────────────────────────

// Site-Wise (GroupBy = 'S')
export interface SiteWiseSiteEntry {
  siteName: string;
  qty: number;
}

export interface SiteWiseMaterialEntry {
  materialName: string;
  scaleName: string;
  sites: SiteWiseSiteEntry[];
  totalQty: number;
}

// Abstract-Wise (GroupBy = 'A') — update fields when API structure is confirmed
export interface AbstractWiseEntry {
  [key: string]: any;
}

// Material-Wise (GroupBy = 'M') — update fields when API structure is confirmed
export interface MaterialWiseEntry {
  [key: string]: any;
}

export type StockReportResult =
  | SiteWiseMaterialEntry[]
  | AbstractWiseEntry[]
  | MaterialWiseEntry[];

export interface StockReportResponse {
  success: boolean;
  result: StockReportResult;
  message?: string;
}

// ─── Service ──────────────────────────────────────────────────────────────────

@Injectable({
  providedIn: 'root',
})
export class StockReportService {

  private readonly baseUrl = environment.apiBaseUrl; 

  constructor(private http: HttpClient) {}

  /**
   * GET /api/StockReports/GetStockReport
   *
   * @param projectId      Optional — filter by project
   * @param siteId         Optional — filter by site
   * @param groupBy        Required — 'S' (Site Wise) | 'A' (Abstract) | 'M' (Material Wise)
   * @param materialHeadId Optional — filter by material head
   * @param materialSubId  Optional — filter by material sub-item
   * @param materialId     Optional — filter by specific material (required for GroupBy=M)
   * @param reportType     Required — 'P' (All Transactions) | 'C' (Closing) | 'O' (Opening)
   * @param fromDate       Required — YYYY-MM-DD
   * @param toDate         Required — YYYY-MM-DD
   */
  getStockReport(
    projectId: number | undefined,
    siteId: number | undefined,
    groupBy: 'S' | 'A' | 'M',
    materialHeadId: number | undefined,
    materialSubId: number | undefined,
    materialId: number | undefined,
    reportType: string,   // '1' = Display All Transaction, '2' = Direct Stock Qty
    fromDate: string,
    toDate: string,
    reqtype: string = 'PO', // 'PO' = General Items, 'CP' = Asset Materials
  ): Observable<StockReportResponse> {

    let params = new HttpParams()
      .set('GroupBy', groupBy)
      .set('ReportType', 'p')          // always 'p' per API requirement
      .set('rptType', reportType)      // '1' or '2' — drives the actual report variant
      .set('fromDate', fromDate)
      .set('toDate', toDate)
      .set('Reqtype', reqtype);

    if (projectId !== undefined && projectId !== null) {
      params = params.set('ProjectId', projectId.toString());
    }
    if (siteId !== undefined && siteId !== null) {
      params = params.set('siteId', siteId.toString());
    }
    if (materialHeadId !== undefined && materialHeadId !== null) {
      params = params.set('MaterialHeadId', materialHeadId.toString());
    }
    if (materialSubId !== undefined && materialSubId !== null) {
      params = params.set('MaterialSubId', materialSubId.toString());
    }
    if (materialId !== undefined && materialId !== null) {
      params = params.set('MaterialId', materialId.toString());
    }

    return this.http.get<StockReportResponse>(
      `${this.baseUrl}/api/StockReports/GetStockReport`,
      { params },
    );
  }

  getMaterialHeadsByRequestType(): Observable<any> {
    const params = new HttpParams().set('asset', 'true');
    return this.http.get<any>(
      `${this.baseUrl}/api/MaterialReqOrdMas/GetHeadNameBasedonRequestType`,
      { params },
    );
  }
}
