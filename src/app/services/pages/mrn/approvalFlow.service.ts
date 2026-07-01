import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environment/environment';

export interface ApprovalConfig {
  id: number;
  screenName: string;
  isVerification: boolean;
  isPreApproval: boolean;
  isApproval: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class ApprovalWorkflowService {

  private apiUrl = `${environment.apiBaseUrl}/api/MaterialReqOrdMas/CheckApprovalLevel`;

  constructor(private http: HttpClient) { }

    getAllApprovalConfigs(): Observable<ApprovalConfig[]> {
    return this.http.get<any>(this.apiUrl).pipe(
      map(res => res.result || [])
    );
  }


  // 🔹 Call API
  getApprovalConfig(): Observable<ApprovalConfig> {
    return this.http.get<any>(this.apiUrl).pipe(
      map(res => {
        const configs: ApprovalConfig[] = res.result;
        const mrnConfig = configs.find(c => c.screenName === 'MRN');
        if (!mrnConfig) {
          // Return safe defaults if MRN config not found
          return { id: 0, screenName: 'MRN', isVerification: false, isPreApproval: false, isApproval: false };
        }
        return mrnConfig;
      })
    );
  }

  getPoApprovalConfig(): Observable<ApprovalConfig> {
    return this.http.get<any>(this.apiUrl).pipe(
      map(res => {
        const configs: ApprovalConfig[] = res.result;
        const poConfig = configs.find(c => c.screenName === 'PO');
        if (!poConfig) {
          return { id: 0, screenName: 'PO', isVerification: false, isPreApproval: false, isApproval: false };
        }
        return poConfig;
      })
    );
  }

     getApprovalConfigByScreen(screenName: string): Observable<ApprovalConfig> {
    return this.http.get<any>(this.apiUrl).pipe(
      map(res => {
        const configs: ApprovalConfig[] = res.result || [];
        const config = configs.find(c => c.screenName === screenName);

        if (!config) {
          return { id: 0, screenName, isVerification: false, isPreApproval: false, isApproval: false };
        }

        return config;
      })
    );
  }


  getConfigFromList(configs: ApprovalConfig[], screenName: string): ApprovalConfig {
    return configs.find(c => c.screenName === screenName)
      || { id: 0, screenName, isVerification: false, isPreApproval: false, isApproval: false };
  }

  getSupplierRequisitionApprovalConfig(): Observable<ApprovalConfig> {
    return this.getApprovalConfigByScreen('SupplierRequisition');
  }

  getSubcontractRequisitionApprovalConfig(): Observable<ApprovalConfig> {
    return this.getApprovalConfigByScreen('SubcontractRequisition');
  }

  getOfficeVoucherApprovalConfig(): Observable<ApprovalConfig> {
    return this.getApprovalConfigByScreen('Office Voucher');
  }

  // 🔹 Helpers (optional but useful)
  shouldShowVerification(config: ApprovalConfig): boolean {
    return config?.isVerification;
  }

  shouldShowPreApproval(config: ApprovalConfig): boolean {
    return config?.isPreApproval;
  }

  shouldShowApproval(config: ApprovalConfig): boolean {
    return config?.isApproval;
  }
}
