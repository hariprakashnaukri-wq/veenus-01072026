import {
  Component,
  OnInit,
  ChangeDetectorRef,
  Inject,
  PLATFORM_ID,
  NgZone,
  ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn } from '../../../../shared/form/app-data-table/app-data-table';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { environment } from '../../../../../environment/environment';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { ApprovalWorkflowService } from '../../../../services/pages/mrn/approvalFlow.service';
import { RevertModalComponent } from "../../../../shared/form/modal/revert-modal/revert-modal";

@Component({
  selector: 'app-subcontractor-payment-pending',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DataTableComponent,
    SmartContainerComponent,
    AlertModalComponent,
    RevertModalComponent
  ],
  templateUrl: './subcontractor-payment-pending.html',
})
export class SubcontractorPaymentPending implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'Subcontractor Payment Pending',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: true,
  };

  // Revert Modal
  showRevertModal: boolean = false;
  revertDetails: { label: string; value: string }[] = [];
  revertStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  revertMessage: string = '';
  private currentRevertId: number | null = null;
  private currentBillTypeId: number | null = null;

  // ─── Approval Flow State ──────────────────────────────────
  isRequisitionFlow = false;
  isApprovalEnabled = false;

  // ─── Table columns ───────────────────────────────────────
  // columns: TableColumn[] = [
  //   { key: 'sno', label: 'Sno', width: '50px', align: 'center' },
  //   { key: 'WorkNo', label: 'Entry No', width: '160px' },
  //   { key: 'WorkDate', label: 'Date', width: '110px' },
  //   { key: 'BillNo', label: 'Bill No', width: '140px' },
  //   { key: 'ProjectName', label: 'Project Name', width: '140px' },
  //   { key: 'SiteName', label: 'Site Name', width: '120px' },
  //   { key: 'SubcontractName', label: 'Sub Contractor Name', width: '150px' },
  //   { key: 'BillType', label: 'Bill Type', width: '110px' },
  //   { key: 'NetPayAmount', label: 'Net Pay Amount', width: '120px', align: 'right', type: 'currency' },
  //   { key: 'PaidAmt', label: 'Paid Amount', width: '110px', align: 'right', type: 'currency' },
  //   { key: 'BalAmt', label: 'Balance Amount', width: '130px', align: 'right', type: 'currency' },
  //   { key: 'CreatedByName', label: 'Prepared By', width: '120px' },
  //   { key: 'ApprovedByName', label: 'Approved By', width: '120px' },
  // ];


  requisitionColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No', width: '50px', align: 'center' },
    { key: 'WorkNo', label: 'Entry No', width: '160px' },
    { key: 'WorkDate1', label: 'Date', width: '110px' },
    { key: 'ProjectName', label: 'Project', width: '140px' },
    { key: 'SiteName', label: 'Site', width: '120px' },
    { key: 'SubcontractName', label: 'Sub-Contractor', width: '150px' },
    { key: 'BillNo', label: 'Bill No', width: '140px' },
    { key: 'BillType', label: 'Bill Type', width: '110px' },
    { key: 'ReqAmount', label: 'Requested Amount', width: '130px', align: 'right', type: 'currency' },
    { key: 'PaidAmt', label: 'Paid Amount', width: '110px', align: 'right', type: 'currency' },
    { key: 'BalAmt', label: 'Balance Amount', width: '130px', align: 'right', type: 'currency' },
  ];

  defaultColumns: TableColumn[] = [
    { key: 'sno', label: 'S.No', width: '50px', align: 'center' },
    { key: 'WorkNo', label: 'Entry No', width: '160px' },
    { key: 'BillNo', label: 'Bill No', width: '140px' },
    { key: 'WorkDate1', label: 'Date', width: '110px' },
    { key: 'ProjectName', label: 'Project Name', width: '140px' },
    { key: 'SiteName', label: 'Site Name', width: '120px' },
    { key: 'SubcontractName', label: 'Sub Contractor Name', width: '150px' },
    { key: 'BillType', label: 'Bill Type', width: '110px' },
    { key: 'NetPayAmount', label: 'Net Pay Amount', width: '120px', align: 'right', type: 'currency' },
    { key: 'PaidAmt', label: 'Paid Amount', width: '110px', align: 'right', type: 'currency' },
    { key: 'BalAmt', label: 'Balance Amount', width: '130px', align: 'right', type: 'currency' },
    { key: 'CreatedByName', label: 'Prepared By', width: '120px' },
    { key: 'ApprovedByName', label: 'Approved By', width: '120px' },
  ];

  // ─── Filter state ─────────────────────────────────────────
  selectedSubContractorId: number | null = null;
  selectedSubContractorName: string = '';
  subContractorDropdownOpen = false;
  subContractorSearchText = '';
  subContractors: { id: number; subcontractName: string }[] = [];

  selectedProjectId: number | null = null;
  selectedProjectName: string = '';
  projectDropdownOpen = false;
  projectSearchText = '';
  projects: { value: string; label: string }[] = [];
  originalProjects: any[] = [];

  // ─── Data ─────────────────────────────────────────────────
  tableData: any[] = [];
  loading = false;
  error = '';

  // ─── Alert modal ──────────────────────────────────────────
  showAlertModal = false;
  alertMessage = '';
  alertType: 'error' | 'warning' | 'info' = 'error';

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private ngZone: NgZone,
    private approvalService: ApprovalWorkflowService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) { }


  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.checkApprovalFlow();
    }
  }

  get activeColumns(): TableColumn[] {
    return this.isRequisitionFlow ? this.requisitionColumns : this.defaultColumns;
  }

  // ─── Check Approval Flow ──────────────────────────────────
  checkApprovalFlow(): void {
    this.approvalService.getSubcontractRequisitionApprovalConfig().subscribe({
      next: (config) => {
        this.isRequisitionFlow = config?.isApproval || false;
        this.isApprovalEnabled = config?.isApproval || false;

        this.fetchSubContractors();
        this.fetchProjects();
        this.fetchTableData();
        this.setupClickListener();
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching subcontract approval config', err);
        this.isRequisitionFlow = false;
        this.isApprovalEnabled = false;

        this.fetchSubContractors();
        this.fetchProjects();
        this.fetchTableData();
        this.setupClickListener();
      },
    });
  }

  // ─── API calls ────────────────────────────────────────────
  fetchSubContractors(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetSubcontract`).subscribe({
      next: (res) => {
        if (res?.result) this.subContractors = res.result;
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error fetching subcontractors', err),
    });
  }

  fetchProjects(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`).subscribe({
      next: (res) => {
        if (res?.result) {
          this.originalProjects = res.result;
          this.projects = res.result.map((p: any) => ({
            value: p.id.toString(),
            label: p.projectName.trim(),
          }));
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error fetching projects', err),
    });
  }


  formatDate(dateString: any): string {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  fetchTableData(): void {
    this.loading = true;
    this.error = '';

    const projectId = this.selectedProjectId ?? 0;
    const subcontractorId = this.selectedSubContractorId ?? 0;

    this.http
      .get<any>(
        `${environment.apiBaseUrl}/api/SubContractorPaymentRequisition/GetAllSubContractPaymentPending`,
        { params: { projectId, subcontractorId } }
      )
      .subscribe({
        next: (res) => {
          if (res?.success && Array.isArray(res?.result)) {
            this.tableData = res.result.map((item: any, idx: number) => ({
              ...item,
              sno: idx + 1,
              WorkNo: item.WorkNo?.trim() ?? '',
              BillNo: item.BillNo?.trim() ?? '',
              WorkDate1: item.WorkDate1 || this.formatDate(item.WorkDate),
              ProjectName: item.ProjectName?.trim() ?? '',
              SiteName: item.SiteName?.trim() ?? '',
              SubcontractName: item.SubcontractName?.trim() ?? '',
              BillType: item.BillType?.trim() ?? '',
              NetPayAmount: item.NetPayAmount || 0,
              ReqAmount: item.ReqAmount || item.NetPayAmount || 0,
              PaidAmt: item.PaidAmt || 0,
              BalAmt: item.BalAmt || 0,
            }));
          } else {
            this.tableData = [];
          }
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error fetching table data', err);
          this.error = 'Failed to load data.';
          this.tableData = [];
          this.loading = false;
          this.cdr.detectChanges();
        },
      });
  }

  // handleDelete(item: any): void {
  //   console.log("item :", item);
  //   if (!item?.WorkId) {
  //     this.showAlert('Invalid record selected.', 'error');
  //     return;
  //   }


  //   if (this.dataTable) {
  //     this.dataTable.deleteStatus = 'deleting';
  //     this.dataTable.deleteErrorMessage = '';
  //     this.cdr.detectChanges();
  //   }

  //   console.log("calling delete API")

  //   this.http
  //     .delete(`${environment.apiBaseUrl}/api/SubContractorPaymentRequisition/DeleteSubContractPaymentPending?id=${item.WorkId}`)
  //     .subscribe({
  //       next: (res: any) => {
  //         if (res?.success) {
  //           if (this.dataTable) {
  //             this.dataTable.deleteStatus = 'success';
  //             this.dataTable.deleteSuccessMessage = 'Record deleted successfully!';
  //           }

  //           this.fetchTableData();
  //         } else {
  //           if (this.dataTable) {
  //             this.dataTable.deleteStatus = 'error';
  //             this.dataTable.deleteErrorMessage = res?.message || 'Failed to delete';
  //           }
  //           this.showAlert(res?.message || 'Failed to delete record.', 'error');
  //         }
  //         this.cdr.detectChanges();
  //       },
  //       error: (err) => {
  //         console.error(err);
  //         if (this.dataTable) {
  //           this.dataTable.deleteStatus = 'error';
  //           this.dataTable.deleteErrorMessage = 'Error occurred while deleting';
  //         }

  //         this.cdr.detectChanges();
  //       }
  //     });
  // }

  // ─── Filter search ────────────────────────────────────────
  onSearch(): void { this.fetchTableData(); }

  // ─── SubContractor dropdown ─────────────────────────────────────
  toggleSubContractorDropdown(e?: Event): void {
    e?.stopPropagation();
    this.subContractorDropdownOpen = !this.subContractorDropdownOpen;
    this.projectDropdownOpen = false;
  }

  selectSubContractor(s: { id: number; subcontractName: string }): void {
    this.selectedSubContractorId = s.id;
    this.selectedSubContractorName = s.subcontractName;
    this.subContractorDropdownOpen = false;
    this.subContractorSearchText = '';
  }

  clearSubContractor(): void {
    this.selectedSubContractorId = null;
    this.selectedSubContractorName = '';
    this.subContractorDropdownOpen = false;
  }

  // ─── Project dropdown ─────────────────────────────────────
  toggleProjectDropdown(e?: Event): void {
    e?.stopPropagation();
    this.projectDropdownOpen = !this.projectDropdownOpen;
    this.subContractorDropdownOpen = false;
  }

  selectProject(label: string): void {
    const p = this.originalProjects.find((x) => x.projectName.trim() === label.trim());
    if (p) {
      this.selectedProjectId = p.id;
      this.selectedProjectName = label;
    }
    this.projectDropdownOpen = false;
    this.projectSearchText = '';
  }

  clearProject(): void {
    this.selectedProjectId = null;
    this.selectedProjectName = '';
    this.projectDropdownOpen = false;
  }


  onClickToPayment(row: any): void {
    console.log("row :", row);

    this.router.navigate(['/office-voucher'], {
      queryParams: {
        id: 0,
        workId: 0,
        subContId: row.SubContractorId,
        companyId: row.CompanyID,
        fromPage: 'subcontractor-payment-pending',
        billType: row.BillTypeId,
        type: this.isApprovalEnabled ? '1' : '0'
      },
    });
  }

  // ─── Custom action dispatcher ─────────────────────────────
  // onCustomAction(event: { action: string; row: any }): void {
  //   if (event.action === 'clickToPayment') {
  //     this.onClickToPayment(event.row);
  //   }
  //   else if (event.action === 'delete') {
  //     this.handleDelete(event.row);
  //   }
  // }

  // ─── Custom action dispatcher ─────────────────────────────
  onCustomAction(event: { action: string; row: any }): void {
    if (event.action === 'clickToPayment') {
      this.onClickToPayment(event.row);
    }
    else if (event.action === 'revert') {
      this.handleRevert(event.row);     // ← New handler
    }
    else if (event.action === 'delete') {
      this.handleDelete(event.row);
    }
  }


  // ─── Delete Handler ───────────────────────────────────────
handleDelete(item: any): void {
  if (!item?.WorkId || !item?.BillTypeId) {
    this.showAlert('Invalid record selected. Missing WorkId or BillTypeId.', 'error');
    return;
  }

  if (this.dataTable) {
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';
    this.cdr.detectChanges();
  }

  this.http
    .delete(`${environment.apiBaseUrl}/api/SubContractorPaymentRequisition/DeleteSubContractPaymentPending?id=${item.WorkId}&BillType=${item.BillTypeId}`)
    .subscribe({
      next: (res: any) => {
        if (res?.success) {
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'success';
            this.dataTable.deleteSuccessMessage = res?.message || 'Record deleted successfully!';
          }

          // Small delay so user can see the success state before refresh
          setTimeout(() => {
            this.fetchTableData();
          }, 1200);   // 1.2 seconds — enough to see success message

        } else {
          if (this.dataTable) {
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = res?.message || 'Failed to delete';
          }
          this.showAlert(res?.message || 'Failed to delete record.', 'error');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error(err);
        if (this.dataTable) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = 'Error occurred while deleting';
        }
        this.cdr.detectChanges();
      }
    });
}

  // ─── Revert Handler ───────────────────────────────────────
  handleRevert(item: any): void {
    console.log("Revert item:", item);

    if (!item?.WorkId || !item?.BillTypeId) {
      this.showAlert('Invalid record selected. Missing WorkId or BillTypeId.', 'error');
      return;
    }

    this.currentRevertId = item.WorkId;
    this.currentBillTypeId = item.BillTypeId;

    this.revertDetails = [
      { label: 'Entry No', value: item.WorkNo || '-' },
      { label: 'Bill No', value: item.BillNo || '-' },
      { label: 'Project', value: item.ProjectName || '-' },
      { label: 'Sub Contractor', value: item.SubcontractName || '-' },
      { label: 'Balance Amount', value: this.formatCurrency(item.BalAmt || 0) },
    ];

    this.revertStatus = 'idle';
    this.revertMessage = '';
    this.showRevertModal = true;
    this.cdr.detectChanges();
  }

  // ─── Confirm Revert ───────────────────────────────────────
  confirmRevert(): void {
    if (!this.currentRevertId || !this.currentBillTypeId) {
      this.revertStatus = 'error';
      this.revertMessage = 'Missing required parameters.';
      this.cdr.detectChanges();
      return;
    }

    this.revertStatus = 'processing';
    this.cdr.detectChanges();

    this.http
      .delete(
        `${environment.apiBaseUrl}/api/SubContractorPaymentRequisition/DeleteSubContractPaymentPending?id=${this.currentRevertId}&BillType=${this.currentBillTypeId}`
      )
      .subscribe({
        next: (res: any) => {
          if (res?.success) {
            this.revertStatus = 'success';
            this.revertMessage = 'Record reverted successfully!';

            setTimeout(() => {
              this.closeRevertModal();
              this.fetchTableData();
            }, 1800);
          } else {
            this.revertStatus = 'error';
            this.revertMessage = res?.message || 'Failed to revert record.';
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error(err);
          this.revertStatus = 'error';
          this.revertMessage = 'Error occurred while reverting the record.';
          this.cdr.detectChanges();
        }
      });
  }

  closeRevertModal(): void {
    this.showRevertModal = false;
    this.revertStatus = 'idle';
    this.revertMessage = '';
    this.currentRevertId = null;
    this.revertDetails = [];
    this.cdr.detectChanges();
  }

  // ─── Alert ────────────────────────────────────────────────
  showAlert(msg: string, type: 'error' | 'warning' | 'info' = 'error'): void {
    this.ngZone.run(() => {
      this.alertMessage = msg;
      this.alertType = type;
      this.showAlertModal = true;
      this.cdr.detectChanges();
    });
  }
  hideAlert(): void { this.showAlertModal = false; this.alertMessage = ''; }

  // ─── Helpers ──────────────────────────────────────────────
  formatCurrency(val: number): string {
    return (val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  get totalNetAmount(): number {
    return this.tableData.reduce((s, r) => s + (Number(r.NetPayAmount) || 0), 0);
  }

  get totalBalanceAmount(): number {
    return this.tableData.reduce((s, r) => s + (Number(r.BalAmt) || 0), 0);
  }

  private setupClickListener(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('click', () => {
        this.subContractorDropdownOpen = false;
        this.projectDropdownOpen = false;
        this.cdr.detectChanges();
      });
    }
  }

  // get customActions() {
  //   if (this.isRequisitionFlow) {
  //     return [
  //       {
  //         type: 'clickToPayment',
  //         label: 'Click to Payment',
  //         tooltip: 'Create Payment Voucher',
  //         colorClass: 'bg-blue-600 text-white hover:bg-blue-700 px-2 py-1 rounded-md text-xs font-medium',
  //       }
  //     ];
  //   }

  //   return [
  //     {
  //       type: 'clickToPayment',
  //       label: 'Click to Payment',
  //       tooltip: 'Create Office Payment Voucher',
  //       colorClass: 'bg-blue-600 text-white hover:bg-blue-700 px-3 py-1.5 rounded-md text-xs font-medium',
  //     }
  //   ];
  // }

  get customActions() {
    const actions: any[] = [
      {
        type: 'clickToPayment',
        label: 'Click to Payment',
        tooltip: this.isRequisitionFlow
          ? 'Create Payment Voucher'
          : 'Create Office Payment Voucher',
        colorClass: 'bg-blue-600 text-white hover:bg-blue-700 px-3 py-1.5 rounded-md text-xs font-medium',
      }
    ];

    // Show Revert ONLY in Default Flow (Non-Requisition)
    if (!this.isRequisitionFlow) {
      actions.push({
        type: 'revert',
        label: 'Revert',
        tooltip: 'Revert this pending payment',
        colorClass: 'text-amber-600 text-xs font-medium',
        icon: 'revert'
      });
    }

    return actions;
  }

  get filteredSubContractors() {
    return !this.subContractorSearchText
      ? this.subContractors
      : this.subContractors.filter((s) =>
        s.subcontractName.toLowerCase().includes(this.subContractorSearchText.toLowerCase())
      );
  }

  get filteredProjects() {
    return !this.projectSearchText
      ? this.projects
      : this.projects.filter((p) =>
        p.label.toLowerCase().includes(this.projectSearchText.toLowerCase())
      );
  }
}
