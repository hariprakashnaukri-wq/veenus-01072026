import { Component, OnInit, ChangeDetectorRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { DataTableComponent, TableColumn, ActionButton } from '../../../../shared/form/app-data-table/app-data-table';
import { InwardPendingService, InwardPendingItem } from './inward-pending.service';
import { PendingInwardViewModel } from '../../../ui/Approvals/pending-inwardview-model/pending-inwardview-model';

@Component({
  selector: 'app-inward-pending',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    SmartContainerComponent,
    DataTableComponent,
    PendingInwardViewModel
  ],
  templateUrl: './inward-pending.html',
})
export class InwardPending implements OnInit {


  loading = false;
  error = '';
  inwardPendingData: any[] = [];
  allItems: InwardPendingItem[] = [];

  // View Modal state
  viewModalOpen: boolean = false;
  selectedPoId: number = 0;
  selectedPoData: any = null;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Approvals',
    breadcrumbSuffix: 'Inward Pending',
    isListScreen: true,
    redirectURL: ''
  };

columns: TableColumn[] = [
  { key: 'sno', label: 'S.No' },
  { key: 'poNo', label: 'PO No' },
  { key: 'poDate', label: 'PO Date' },
  { key: 'projectName', label: 'Project Name' },
  { key: 'siteName', label: 'Site Name' },
  { key: 'supplierName', label: 'Supplier Name' },
  { key: 'delayDays', label: 'Delay Days' },
  { key: 'preparedBy', label: 'Prepared By' },
  // { key: 'approvedBy', label: 'Approved By' },
];

  customActions: ActionButton[] = [
    {
      type: 'view',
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
    private service: InwardPendingService,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    this.service.getAllInwardPending().subscribe({
      next: (res) => {
        if (res.success && res.result) {
          this.allItems = res.result;
          this.inwardPendingData = res.result.map((item, index) => ({
            sno: index + 1,
            poNo: item.PurchaseOrdNo,
            poDate: item.Pur_ord_date1, // Using formatted date
            projectName: item.ProjectName,
            siteName: item.SiteName,
            supplierName: item.SupplierName,
            delayDays: `${item.DelayDays} Days`,
            preparedBy: item.Preparedby?.trim(),
            approvedBy: item.approvedby?.trim(),
            // Mapping for actions
            id: item.id,
            originalItem: item
          }));
        } else {
          this.error = 'No data found';
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching inward pending:', err);
        this.error = 'Failed to load data';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  onCustomAction(event: any): void {
    console.log('Raw customAction event:', event);

    let actionType: string;
    let rowData: any;

    if (event && typeof event === 'object' && event.action) {
      actionType = event.action;
      rowData = event.row;
    } else {
      actionType = 'inward';
      rowData = event;
    }

    if (!actionType || !rowData) {
      console.error('Invalid custom action payload:', event);
      return;
    }

    console.log(`Executing action: ${actionType}`, rowData);

    switch (actionType) {
      case 'view':
        this.handleViewAction(rowData);
        break;
      case 'inward':
        this.handleInwardAction(rowData);
        break;
      default:
        console.warn('Unhandled action type:', actionType);
    }
  }

  handleViewAction(row: any): void {
    const originalItem = row.originalItem || this.allItems.find((i: any) => i.id === row.id);
    if (!originalItem) {
      console.error('Invalid item selected.');
      return;
    }

    console.log('Opening view modal for:', originalItem);
    this.selectedPoId = originalItem.id;
    this.selectedPoData = originalItem;
    this.viewModalOpen = true;
    this.cdr.detectChanges();
  }

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.selectedPoId = 0;
    this.selectedPoData = null;
    this.cdr.detectChanges();
  }

  handleInwardAction(row: any): void {
    const item = row.originalItem;
    // Navigate to Inward page with query params
    // Assuming we need to pass data to pre-fill the inward form
    // Based on user request "Click To Inward"

    // Construct query params based on available data from the API response
    // ProjectID, SiteID, SupplierID, PO Number etc.

    this.router.navigate(['/inward'], {
      queryParams: {
        poId: item.id,
        inwType: item.inw_type,
        fromPending: true,
        mode: 'save',
        // Keep these in case they are needed for fallback or immediate display
        poNo: item.PurchaseOrdNo,
        projectId: item.ProjectID,
        siteId: item.SiteID,
        supplierId: item.SupplierID
      }
    });
  }
}
