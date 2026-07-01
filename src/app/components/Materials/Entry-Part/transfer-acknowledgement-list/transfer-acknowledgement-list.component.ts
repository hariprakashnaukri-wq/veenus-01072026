import { Component, OnInit, OnDestroy, ChangeDetectorRef, CUSTOM_ELEMENTS_SCHEMA, Inject, PLATFORM_ID, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { DataTableComponent, TableColumn } from '../../../../shared/form/app-data-table/app-data-table';
import { TransferAcknowledgementService } from '../transfer-acknowledgement/transfer-acknowledgement.service';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { FirstRowField, TableConfig } from '../../../../shared/form/modal/view-modal/view-modal';

interface AckListFilter {
  projectId?: number;
  projectName: string;
}

@Component({
  selector: 'app-transfer-acknowledgement-list',
  standalone: true,
  imports: [DataTableComponent, CommonModule, SmartContainerComponent, FormsModule],
  templateUrl: './transfer-acknowledgement-list.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})

export class TransferAcknowledgementListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Materials',
    breadcrumbSuffix: 'Transfer Acknowledgement List',
    redirectURL: '/transfer-acknowledgement',
    listRoute: '/transfer-acknowledgement-list',
    rightButtonText: 'Add New',
    isListScreen: true,
    skipValidation: true
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'ackNo', label: 'Ack No', wrapText: true },
    { key: 'date', label: 'Date', wrapText: true },
    { key: 'fromProjectName', label: 'From Project', wrapText: true },
    { key: 'toProjectName', label: 'To Project', wrapText: true },
    { key: 'toSiteName', label: 'To Site', wrapText: true },
    { key: 'transferNo', label: 'Transfer No', wrapText: true },
    { key: 'dcNo', label: 'Dc No', wrapText: true, align: 'right' },
    { key: 'preparedBy', label: 'Prepared By', wrapText: true }
  ];

  // View Modal Table Configuration
  materialsTableConfig: TableConfig = {
    dataKey: 'materialAckLinks',
    showSerialNumber: true,
    showTotal: false,
    columns: [
      { key: 'materialName', label: 'Material Name', type: 'text', align: 'left', width: '200px' },
      { key: 'scaleName', label: 'Unit', type: 'text', align: 'center', width: '100px' },
      { key: 'tranferQty', label: 'Transfer Qty', type: 'number', align: 'center', width: '100px' },
      { key: 'ackQty', label: 'Ack Qty', type: 'number', align: 'center', width: '100px' },
      { key: 'ackRemarks', label: 'Remarks', type: 'text', align: 'left', width: '150px' },
    ],
  };

  listData: any[] = [];
  allItems: any[] = [];
  loading = false;
  error: string | null = null;

  // View Modal properties
  viewModalOpen = false;
  selectedRowForView: any = null;
  viewModalFirstRowConfig: FirstRowField[] = [];

  // Filter properties
  filter: AckListFilter = {
    projectId: undefined,
    projectName: ''
  };

  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

  // Project dropdown
  projects: { value: string; label: string }[] = [];
  originalProjects: any[] = [];
  projectsLoading: boolean = false;
  filterDropdowns: { options: { value: string; label: string }[]; label: string; selectedLabel: string }[] = [];


  constructor(
    private ackService: TransferAcknowledgementService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private successModalService: SuccessModalService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.fetchProjects();
      this.loadData();
    }
  }


  private updateFilterDropdowns(): void {
    this.filterDropdowns = [
      { options: this.projects, label: 'Project Name', selectedLabel: this.filter.projectName || '' },
    ];
  }

  handleFilterDropdownSelect(event: { dropdownIndex: number; option: { value: string; label: string } }): void {
    const { dropdownIndex, option } = event;
    if (dropdownIndex === 0) {
      this.selectProject(option.label);
    }
  }

  handleFilterDropdownClear(event: { dropdownIndex: number }): void {
    const { dropdownIndex } = event;
    if (dropdownIndex === 0) {
      this.clearProjectSelection();
    }
  }


  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  getSevenDaysAgo(): string {
    const date = new Date();
    date.setDate(date.getDate() - 7);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  onFromDateChange(): void {
    // Ensure To Date is not before From Date
    if (this.toDate < this.fromDate) {
      this.toDate = this.fromDate;
    }
  }

  fetchProjects(): void {
    this.projectsLoading = true;
    this.ackService.getAllProjects().subscribe({
      next: (response) => {
        if (response && response.result) {
          this.originalProjects = response.result;
          this.projects = response.result.map((project: any) => ({
            value: project.id.toString(),
            label: project.projectName
          }));
          this.updateFilterDropdowns();
        }
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching projects:', err);
        this.projectsLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadData(): void {
    this.loading = true;
    this.error = null;
    this.listData = [];
    this.allItems = [];

    let fromDate = this.fromDate;
    let toDate = this.toDate;

    // Auto-swap dates if from > to
    if (fromDate && toDate && fromDate > toDate) {
      [fromDate, toDate] = [toDate, fromDate];
    }

    this.ackService.getAllTransferAckList(fromDate, toDate, this.filter.projectId).subscribe({
      next: (response) => {
        if (!response || response.success === false) {
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        // Changed from response.result to response.response
        let rawArray: any[] = [];

        if (Array.isArray(response.response)) {
          rawArray = response.response;
        } else if (response.response && typeof response.response === 'object') {
          rawArray = [response.response];
        }

        if (rawArray.length === 0) {
          this.listData = [];
          this.allItems = [];
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        // Group materials by acknowledgement ID
        const groupedData = this.groupByAckId(rawArray);

        this.allItems = groupedData.map((item: any) => ({
          id: item.id,
          ackNo: item.acknowledgeNo || '-',
          entryDate: item.createdDt,
          fromProjectName: (item.frProjectName || '').trim() || '-',
          toProjectName: (item.toProjectName || '').trim() || '-',
          toSiteName: (item.toSiteName || '').trim() || '-',
          dcNo: (item.dcno || '').trim() || '-',
          transferNo: item.transferNo || '-',
          preparedBy: (item.createdName || '').trim() || '-',
          vechileNo: item.vechileNo || '-',
          materialAckLinks: item.materials || []
        }));

        this.listData = this.allItems.map((item, index) => ({
          ...item,
          sno: index + 1,
          date: this.formatDate(item.entryDate || '')
        }));

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading acknowledgements:', err);
        this.error = err?.error?.message || 'Failed to load data';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  /**
   * Groups material rows by acknowledgement ID
   * Since the API returns one row per material, we need to combine them
   */
  private groupByAckId(rawArray: any[]): any[] {
    const grouped = new Map<number, any>();

    rawArray.forEach(item => {
      if (!grouped.has(item.id)) {
        // First time seeing this acknowledgement ID
        grouped.set(item.id, {
          id: item.id,
          acknowledgeNo: item.acknowledgeNo,
          transferId: item.transferId,
          transferNo: item.transferNo,
          fromProjectId: item.fromProjectId,
          frProjectName: item.frProjectName,
          toProjectId: item.toProjectId,
          toProjectName: item.toProjectName,
          toSiteId: item.toSiteId,
          toSiteName: item.toSiteName,
          dcno: item.dcno,
          vechileNo: item.vechileNo,
          createdBy: item.createdBy,
          createdName: item.createdName,
          createdDt: item.createdDt,
          materials: []
        });
      }

      // Add material details to the materials array
      const ackGroup = grouped.get(item.id);
      ackGroup.materials.push({
        materialId: item.materialId,
        materialName: item.materialName,
        scaleId: item.scaleId,
        scaleName: item.scaleName,
        tranferQty: item.tranferQty,
        ackQty: item.ackQty,
        ackRemarks: item.ackRemarks
      });
    });

    return Array.from(grouped.values());
  }



  onSearch(): void {
    this.loadData();
  }

  formatDate(dateString: string): string {
    if (!dateString || dateString === '0001-01-01') return '-';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return dateString;
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      return `${day}-${month}-${year}`;
    } catch (e) {
      return dateString;
    }
  }


  selectProject(projectName: string): void {
    const project = this.originalProjects.find(
      (p) => p.projectName.trim() === projectName.trim()
    );
    if (project) {
      this.filter.projectId = project.id;
      this.filter.projectName = projectName;
    }
    this.updateFilterDropdowns();
  }

  clearProjectSelection(): void {
    this.filter.projectId = undefined;
    this.filter.projectName = '';
    this.updateFilterDropdowns();
  }


  handleView(item: any): void {
    const originalItem = this.allItems.find((i) => i.id === item.id);
    if (!originalItem) return;

    // Data is already grouped with materials, so we can display it directly
    this.viewModalFirstRowConfig = [
      { label: 'DATE', value: originalItem.entryDate, isDate: true },
      { label: 'ACK NO', value: originalItem.ackNo || '-', class: 'font-bold' },

      { label: 'FROM PROJECT', value: originalItem.fromProjectName || '-' },
      { label: 'TO PROJECT', value: originalItem.toProjectName || '-' },
      { label: 'TRANSFER NO', value: originalItem.transferNo || '-' },
      { label: 'TO SITE', value: originalItem.toSiteName || '-' },
      { label: 'DC NO', value: originalItem.dcNo || '-' },

      { label: 'VEHICLE NO', value: originalItem.vechileNo || '-' },
      { label: 'PREPARED BY', value: originalItem.preparedBy || '-' },
    ];

    this.selectedRowForView = originalItem;
    this.viewModalOpen = true;
    this.cdr.detectChanges();
  }

  handleEdit(row: any): void {
    this.router.navigate(['/transfer-acknowledgement'], { queryParams: { id: row.id } });
  }

  onDeleteConfirm(item: any): void {
    // Set status to deleting IMMEDIATELY
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    this.ackService.deleteAck(item.id).subscribe({
      next: (response: any) => {
        // Success - set status immediately
        this.dataTable.deleteStatus = 'success';
        this.dataTable.deleteErrorMessage = '';

        // Trigger change detection
        this.cdr.detectChanges();

        // Refresh list after modal auto-closes
        setTimeout(() => {
          this.loadData();
        }, 2500);
      },
      error: (error: HttpErrorResponse) => {
        // Error - set status and message immediately
        const errorMsg = error?.error?.message || 'Failed to delete. Please try again.';

        this.dataTable.deleteStatus = 'error';
        this.dataTable.deleteErrorMessage = errorMsg;

        // Force change detection
        this.cdr.detectChanges();

        console.error('Delete error:', error);
      },
    });
  }

  handleExport(action: string): void {
    console.log('Export action:', action);
  }

  handleSearch(term: string): void { }
  handleEntriesChange(count: number): void { }
}
