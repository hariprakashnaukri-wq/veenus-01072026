import {
  Component,
  OnInit,
  ChangeDetectorRef,
  ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import {
  ActionButton,
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { environment } from '../../../../../environment/environment';

@Component({
  selector: 'app-subcontractor-bill-generation-approval-pending',
  standalone: true,
  imports: [
    DataTableComponent,
    CommonModule,
    FormsModule,
    SmartContainerComponent,
  ],
  templateUrl: './subcontractor-bill-generation-approval-pending.html',
})
export class SubcontractorBillGenerationApprovalPending implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Billing',
    breadcrumbSuffix: 'Bill Approval Pending',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: true,
    showRightButton: false,
  };

  columns: TableColumn[] = [
    { key: 'sno',              label: 'S.No',           align: 'center', width: '60px' },
    { key: 'workNo',           label: 'Entry No' },
    { key: 'workDate',         label: 'Date',           align: 'center' },
    { key: 'fromWorkDate',     label: 'From Date',      align: 'center' },
    { key: 'toWorkDate',       label: 'To Date',        align: 'center' },
    { key: 'billNo',           label: 'Bill No',        align: 'center' },
    { key: 'projectName',      label: 'Project Name' },
    { key: 'siteName',         label: 'Site Name' },
    { key: 'subcontractorName', label: 'Sub-Contractor Name' },
    { key: 'preparedByName',   label: 'Prepared By' },
    { key: 'netPayAmount',     label: 'Net Amount',     type: 'currency', align: 'right' },
    { key: 'billType',         label: 'Bill Type',      align: 'center' },
  ];

  customActions: ActionButton[] = [
    {
      type: 'approve',
      label: 'Approve',
      icon: 'verify',
      colorClass: 'text-green-600 hover:bg-green-50',
      tooltip: 'Approve this bill',
    },
  ];

  tableData: any[] = [];
  loading = false;
  error: string | null = null;

  constructor(
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadList();
  }

  loadList(): void {
    this.loading = true;
    this.error = null;
    this.http.get<any>(`${environment.apiBaseUrl}/api/SubContractorWorkQtyBOQ/GetToBeApprovedBillBoq`).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.result)) {
          this.tableData = res.result.map((item: any, i: number) => ({
            ...item,
            sno: i + 1,
            workNo: (item.workNo || '').trim(),
          }));
        } else {
          this.tableData = [];
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.error = err?.error?.message || 'Failed to load pending approvals.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  get columnTotals(): { [key: string]: number } {
    return { netPayAmount: this.tableData.reduce((s, r) => s + (r.netPayAmount || 0), 0) };
  }

  handleView(item: any): void {
    const id = item.id ?? item.workId;
    this.router.navigate(['/subcontractor-bill-generation'], {
      queryParams: { id, mode: 'view', fromPage: 'subcontractor-bill-generation-approval-pending' },
    });
  }

  handleCustomAction(event: { action: string; row: any }): void {
    if (event.action === 'approve') this.handleApprove(event.row);
  }

  handleApprove(item: any): void {
    const id = item.id ?? item.workId;
    this.router.navigate(['/subcontractor-bill-generation'], {
      queryParams: { id, mode: 'approve', fromPage: 'subcontractor-bill-generation-approval-pending' },
    });
  }
}
