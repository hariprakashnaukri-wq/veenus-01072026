import {
  Component,
  OnInit,
  ChangeDetectorRef,
  ViewChild,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  DataTableComponent,
  TableColumn,
  ActionButton,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { DailyWorkDoneApprovalListService } from '../daily-work-done-approval-list/daily-work-done-approval-list.service';

@Component({
  selector: 'app-daily-work-done-approval-pending',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, FormsModule, DataTableComponent, SmartContainerComponent],
  templateUrl: './daily-work-done-approval-pending.html',
})
export class DailyWorkDoneApprovalPending implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'DPR Approval Pending',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: true,
  };

  columns: TableColumn[] = [
    { key: 'sno',                label: 'S.No',                align: 'center' },
    { key: 'workNo',             label: 'Work No'                               },
    { key: 'workDate',           label: 'Work Date'                             },
    { key: 'projectName',        label: 'Project Name'                          },
    { key: 'siteName',           label: 'Site Name'                             },
    { key: 'subContractorName',  label: 'Sub-Contractor Name'                   },
    { key: 'entryType',          label: 'Entry Type'                            },
    { key: 'preparedBy',         label: 'Prepared By'                           },
  ];

  customActions: ActionButton[] = [
    {
      type: 'approve',
      label: 'Approve',
      tooltip: 'Approve DPR',
      colorClass: 'bg-green-600 text-white hover:bg-green-700 px-2 py-1 rounded-md text-xs! font-medium border-full',
    },
  ];

  tableData: any[] = [];
  loading = false;
  error = '';

  constructor(
    private service: DailyWorkDoneApprovalListService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadList();
  }

  loadList(): void {
    this.loading = true;
    this.error = '';
    this.tableData = [];

    this.service.getToBeApprovedDPR().subscribe({
      next: (res: any) => {
        this.loading = false;
        if (res?.success && Array.isArray(res.result) && res.result.length) {
          this.tableData = res.result.map((item: any, i: number) => ({
            ...item,
            sno: i + 1,
            workNo: (item.workNo || '').trim(),
            workDate: item.workDate || '',
            projectName: (item.projectName || '-').trim(),
            siteName: (item.siteName || '-').trim(),
            subContractorName: (item.subcontractName || '-').trim(),
            entryType: item.worktype || item.entryType || '-',
            preparedBy: item.preparedby || '-',
            dprType: item.DPRType || item.dprType || 1,
          }));
        } else {
          this.tableData = [];
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.error = 'Failed to load pending DPR list.';
        this.tableData = [];
        this.cdr.detectChanges();
      },
    });
  }

  handleCustomAction(event: { action: string; row: any }): void {
    if (event.action === 'approve') this.handleApprove(event.row);
  }

  handleApprove(item: any): void {
    const route = item.dprType === 2 ? '/daily-work-done-new' : '/daily-work-done';
    this.router.navigate([route], { queryParams: { id: item.id, mode: 'approve', fromPage: 'daily-work-done-approval-pending' } });
  }
}
