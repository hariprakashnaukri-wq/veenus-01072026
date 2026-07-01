import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { DataTableComponent, TableColumn, ActionButton } from '../../../../shared/form/app-data-table/app-data-table';
import { environment } from '../../../../../environment/environment';
import { MaterialListWoModel } from '../../../ui/Approvals/material-list-wo-model/material-list-wo-model';
import { PendingDetailsWoModel } from '../../../ui/Approvals/pending-details-wo-model/pending-details-wo-model';

interface InwardPendingWoItem {
  WorkOrdMasId: number;
  projectid: number;
  siteid: number;
  supplierid: number;
  ProjectName: string;
  SiteName: string;
  SupplierName: string;
  WorkOrdNo: string;
  WoOrdDate: string;
  WorkOrdDate: string;
  inwType: string;
  inwtype: string;
  PreparedByName: string;
}

@Component({
  selector: 'app-inward-pending-wo',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    SmartContainerComponent,
    DataTableComponent,
    MaterialListWoModel,
    PendingDetailsWoModel
  ],
  providers: [DatePipe],
  templateUrl: './inward-pending-wo.html',
})
export class InwardPendingWo implements OnInit {
  loading = false;
  error = '';
  inwardPendingData: any[] = [];
  allItems: InwardPendingWoItem[] = [];

  // Modals state
  materialListModalOpen = false;
  detailsModalOpen = false;
  selectedWoId = 0;
  selectedWoData: any = null;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'Inward Pending WO',
    isListScreen: true,
    redirectURL: ''
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No', width: '60px' },
    { key: 'woNo', label: 'Wo No' },
    { key: 'woDate', label: 'Wo Date' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'supplierName', label: 'Supplier Name' },
    { key: 'preparedBy', label: 'Prepared By' }
  ];

  customActions: ActionButton[] = [
    {
      type: 'material-search',
      label: 'View',
      icon: 'view',
      tooltip: 'View Materials',
      colorClass: 'text-blue-600 hover:bg-blue-50',
    },
    {
      type: 'view-details',
      label: 'View',
      icon: 'view',
      tooltip: 'View Details',
      colorClass: 'text-green-600 hover:bg-green-50',
    },
    {
      type: 'inward',
      label: 'Click to inward',
      tooltip: 'Create Inward',
      colorClass: 'bg-blue-600 text-white hover:bg-blue-700 px-2 py-1 rounded-md text-xs font-medium',
    },
  ];

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private datePipe: DatePipe
  ) { }

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    const apiUrl = `${environment.apiBaseUrl}/api/MaterialInward/GetInwardPendingWo`;

    this.http.get<any>(apiUrl).subscribe({
      next: (res) => {
        if (res.success && res.result) {
          this.allItems = res.result;
          this.inwardPendingData = res.result.map((item: InwardPendingWoItem, index: number) => ({
            sno: index + 1,
            woNo: item.WorkOrdNo?.trim(),
            woDate: this.datePipe.transform(item.WoOrdDate, 'dd-MM-yyyy') || item.WorkOrdDate,
            projectName: item.ProjectName?.trim(),
            siteName: item.SiteName?.trim(),
            supplierName: item.SupplierName?.trim(),
            preparedBy: item.PreparedByName?.trim(),
            id: item.WorkOrdMasId,
            originalItem: item
          }));
        } else {
          this.error = 'No data found';
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error fetching inward pending WO:', err);
        this.error = 'Failed to load data';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  onCustomAction(event: any): void {
    let actionType: string;
    let rowData: any;

    if (event && typeof event === 'object' && event.action) {
      actionType = event.action;
      rowData = event.row;
    } else {
      actionType = 'inward';
      rowData = event;
    }

    if (!actionType || !rowData) return;

    switch (actionType) {
      case 'material-search':
        this.handleMaterialSearchAction(rowData);
        break;
      case 'view-details':
        this.handleViewDetailsAction(rowData);
        break;
      case 'inward':
        this.handleInwardAction(rowData);
        break;
      default:
        console.warn('Unhandled action type:', actionType);
    }
  }

  handleMaterialSearchAction(row: any): void {
    const originalItem = row.originalItem;
    if (!originalItem) return;

    this.selectedWoId = originalItem.WorkOrdMasId;
    this.selectedWoData = originalItem;
    this.materialListModalOpen = true;
    this.cdr.detectChanges();
  }

  handleViewDetailsAction(row: any): void {
    const originalItem = row.originalItem;
    if (!originalItem) return;

    this.selectedWoId = originalItem.WorkOrdMasId;
    this.selectedWoData = originalItem;
    this.detailsModalOpen = true;
    this.cdr.detectChanges();
  }

  handleInwardAction(row: any): void {
    const item = row.originalItem;
    if (!item) return;

    this.router.navigate(['/inward'], {
      queryParams: {
        woId: item.WorkOrdMasId,
        mode: 'inward-pending-wo',
        fromPending: true,
        projectId: item.projectid,
        siteId: item.siteid,
        supplierId: item.supplierid
      }
    });
  }

  closeMaterialListModal(): void {
    this.materialListModalOpen = false;
    this.resetModalState();
  }

  closeDetailsModal(): void {
    this.detailsModalOpen = false;
    this.resetModalState();
  }

  private resetModalState(): void {
    this.selectedWoId = 0;
    this.selectedWoData = null;
    this.cdr.detectChanges();
  }
}
