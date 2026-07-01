import { Component, OnInit, ChangeDetectorRef, Inject, PLATFORM_ID, ViewChild, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  DataTableComponent,
  TableColumn,
} from '../../../../shared/form/app-data-table/app-data-table';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { FilterPipe } from '../../../../pipes/filter.pipe';
import { TransferBetweenProjectsListService } from './transfer-between-projects-list.service';
import { TransferListFilter, TransferListItem } from './transfer-between-projects-list.interfaces';
import { environment } from '../../../../../environment/environment';
import { FirstRowField, TableConfig, ViewModalComponent } from '../../../../shared/form/modal/view-modal/view-modal';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';

@Component({
  selector: 'app-transfer-between-projects-list',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, SmartContainerComponent, ViewModalComponent, AlertModalComponent],
  templateUrl: './transfer-between-projects-list.component.html',
})

export class TransferBetweenProjectsListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;
  grandTotalFromApi: number = 0;
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Material',
    breadcrumbSuffix: 'Transfer Between Projects List',
    redirectURL: '/transfer-between-projects',
    rightButtonText: 'Add New',
    isListScreen: true,
  };
  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No' },
    { key: 'transferNo', label: 'Transfer No' },
    { key: 'entryDt', label: 'Date' },
    { key: 'fromProjectName', label: 'From Project' },
    { key: 'toProjectName', label: 'To Project' },
    { key: 'against', label: 'Against' },
    { key: 'approvalNo', label: 'No', align: 'left' },
    { key: 'dcNo', label: 'Dc No', align: 'right' },
    { key: 'vehicleName', label: 'Vehicle No' },
  ];

  materialsTableConfig: TableConfig = {
    dataKey: 'materialTransLinks',
    showSerialNumber: true,
    showTotal: true,
    columns: [
      { key: 'materialName', label: 'Material Name', type: 'text', align: 'left' },
      { key: 'scaleName', label: 'Unit', type: 'text', align: 'center', width: '100px' },
      { key: 'stockQty', label: 'Stock Qty', type: 'number', align: 'center', width: '100px' },
      { key: 'balQty', label: 'Balance Qty', type: 'number', align: 'center', width: '100px' },
      { key: 'qty', label: 'Transfer Qty', type: 'number', align: 'center', width: '100px' },
      { key: 'rate', label: 'Rate', type: 'currency', align: 'center', width: '100px' },
      {
        key: 'total',
        label: 'Total',
        type: 'currency',
        align: 'right',
        width: '130px',
        calculate: (row: any) => (row.qty || 0) * (row.rate || 0),
        showSum: true
      },
    ],
  };

  transferData: any[] = [];
  allItems: TransferListItem[] = [];
  loading = false;
  error = '';
  searchClicked: boolean = true;

  filter: TransferListFilter = {
    projectId: undefined,
    projectName: '',
  };

  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

  dateValidationError: string = '';

  projects: { value: string; label: string }[] = [];
  originalProjects: any[] = [];
  projectsLoading: boolean = false;
  projectsError = '';
  filterDropdowns: { options: { value: string; label: string }[]; label: string; selectedLabel: string }[] = [];

  viewModalOpen = false;
  selectedRowForView: any = null;
  viewModalFirstRowConfig: FirstRowField[] = [];
  loadingViewData: boolean = false;

  showAlertModal = false;
  alertModalMessage = '';


  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private transferService: TransferBetweenProjectsListService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.fetchProjects();
      this.loadTransferList();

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



  fetchProjects(): void {
    this.projectsLoading = true;
    this.projectsError = '';
    const apiUrl = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (response) {
          this.originalProjects = response.result;
          this.projects = response.result.map((project: any) => ({
            value: project.id.toString(),
            label: project.projectName,
          }));
          this.updateFilterDropdowns();
        } else {
          this.projectsError = 'Failed to load projects';
        }
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error fetching projects:', error);
        this.projectsError = 'Error loading projects.';
      },
      complete: () => {
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  loadTransferList(): void {
    this.loading = true;
    this.error = '';
    this.transferData = [];
    this.allItems = [];

    const params: string[] = [];

    let fromDate = this.fromDate;
    let toDate = this.toDate;

    if (this.searchClicked && fromDate && toDate && fromDate > toDate) {
      [fromDate, toDate] = [toDate, fromDate];
    }

    if (this.searchClicked) {
      if (fromDate) params.push(`fromDate=${fromDate}`);
      if (toDate) params.push(`toDate=${toDate}`);
    }

    if (this.filter.projectId) {
      params.push(`projectId=${this.filter.projectId}`);
    }

    const queryString = params.length > 0 ? '?' + params.join('&') : '';

    this.transferService.getTransferList(queryString).subscribe({
      next: (httpResponse) => {
        const response = httpResponse.body;

        if (!response || response.success === false) {
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        let rawArray: any[] = [];

        if (Array.isArray(response.result)) {
          rawArray = response.result;
        } else if (response.result && typeof response.result === 'object') {
          rawArray = [response.result];
        }

        if (rawArray.length === 0) {
          this.transferData = [];
          this.allItems = [];
          this.grandTotalFromApi = 0;
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        this.grandTotalFromApi = response.overallTotalAmount || 0;

        this.allItems = rawArray.map((item: any) => {
          let approvalNo = '-';
          const entryType = (item.entryType || '').trim().toUpperCase();

          if (entryType === 'R') {
            approvalNo = (item.matTransferReqNo || '').trim() || '-';
          } else if (entryType === 'A') {
            if (item.materialTransLinks && item.materialTransLinks.length > 0) {
              approvalNo = (item.materialTransLinks[0].matReqNo || '').trim() || '-';
            }
          }

          return {
            id: item.id,
            transferNo: (item.transferNo || '').trim(),
            entryDate: item.entryDate,
            fromProjectName: (item.frProjectName || '').trim() || '-',
            toProjectName: (item.toProjectName || '').trim() || '-',
            against: this.getAgainstLabel(item.entryType),
            approvalNo: approvalNo,
            dcNo: (item.dcNo || '').trim() || '-',
            vehicleName: (item.vehicleName || '').trim() || '-',
            preparedBy: (item.createdName || '').trim() || '-',
            remarks: item.remarks || '-',
            materialTransLinks: item.materialTransLinks || []
          };
        });

        this.transferData = this.allItems.map((item, index) => ({
          ...item,
          sno: index + 1,
          entryDt: this.formatDate(item.entryDate || ''),
        }));

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error:', error);
        this.error = error.error?.message || 'Failed to connect to server.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }


  onSearch(): void {
    this.searchClicked = true;
    this.loadTransferList();
  }


  formatDate(dateString: string): string {
    if (!dateString) return '';

    const datePart = dateString.split('T')[0];
    const [year, month, day] = datePart.split('-');

    if (!year || !month || !day) return '';

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthName = monthNames[parseInt(month, 10) - 1];

    return `${day}-${monthName}-${year}`;
  }

  getAgainstLabel(entryType: string): string {
    const type = (entryType || '').trim().toUpperCase();
    switch (type) {
      case 'R':
        return 'Transfer Request';
      case 'A':
        return 'MRN Approval';
      case 'D':
        return 'Direct';
      default:
        return type || '-';
    }
  }

  handleView(item: any): void {
    if (!item?.id) return;

    this.viewModalOpen = true;
    this.loadingViewData = true;
    this.viewModalFirstRowConfig = [];
    this.cdr.detectChanges();

    const apiUrl = `${environment.apiBaseUrl}/api/MaterialTransfer/GetMaterialTransferbtnProById?id=${item.id}`;

    this.http.get<any>(apiUrl).subscribe({
      next: (response) => {
        if (!response?.success || !response?.result) {
          this.loadingViewData = false;
          this.cdr.detectChanges();
          return;
        }

        const master = response.result;
        const entryType = (master.entryType || '').trim().toUpperCase();
        let approvalNo = '-';
        if (entryType === 'R') {
          approvalNo = (master.matTransferReqNo || '').trim() || '-';
        } else if (entryType === 'A') {
          approvalNo = (master.approveNo || '').trim() || '-';
        }

        this.viewModalFirstRowConfig = [
          { label: 'TRANSFER NO', value: (master.transferNo || '').trim() || '-', class: 'font-bold' },
          { label: 'DATE', value: master.entryDate, isDate: true },
          { label: 'FROM PROJECT', value: master.frProjectName || '-' },
          { label: 'FROM SITE', value: master.frSiteName || '-' },
          { label: 'TO PROJECT', value: master.toProjectName || '-' },
          { label: 'AGAINST', value: this.getAgainstLabel(master.entryType) },
          { label: 'NO', value: approvalNo },
          { label: 'DC NO', value: (master.dcNo || '').trim() || '-' },
          { label: 'VEHICLE NO', value: (master.vehicleName || '').trim() || '-' },
          { label: 'REMARKS', value: master.remarks },
        ];

        if (this.dataTable) {
          this.dataTable.viewModalOpen = true;
          this.dataTable.selectedRowForView = Object.assign({}, master, {
            materialTransLinks: master.materialTransLinks || [],
          });
        }

        this.loadingViewData = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loadingViewData = false;
        this.cdr.detectChanges();
      },
    });
  }

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.selectedRowForView = null;
    this.loadingViewData = false;
    this.cdr.detectChanges();
  }

  handleEdit(item: any): void {
    const checkUrl = `${environment.apiBaseUrl}/api/MaterialTransfer/checkForUpdateAndDelete?id=${item.id}`;
    this.http.get<any>(checkUrl).subscribe({
      next: (response) => {
        if (response?.success === false) {
          this.alertModalMessage = response.message || 'Cannot edit this record.';
          this.showAlertModal = true;
          this.cdr.detectChanges();
        } else {
          this.router.navigate(['/transfer-between-projects'], {
            queryParams: { id: item.id, edit: '1' },
          });
        }
      },
      error: (error: HttpErrorResponse) => {
        this.alertModalMessage = error?.error?.message || 'Failed to check record status.';
        this.showAlertModal = true;
        this.cdr.detectChanges();
      },
    });
  }

  onDeleteConfirm(item: any): void {
    const checkUrl = `${environment.apiBaseUrl}/api/MaterialTransfer/checkForUpdateAndDelete?id=${item.id}`;
    this.http.get<any>(checkUrl).subscribe({
      next: (checkResponse) => {
        if (checkResponse?.success === false) {
          this.dataTable.deleteModalOpen = false;
          this.dataTable.deleteStatus = 'idle';
          this.dataTable.deleteErrorMessage = '';
          this.alertModalMessage = checkResponse.message || 'Cannot delete this record.';
          this.showAlertModal = true;
          this.cdr.detectChanges();
          return;
        }

        this.dataTable.deleteStatus = 'deleting';
        this.dataTable.deleteErrorMessage = '';

        this.transferService.deleteTransfer(item.id).subscribe({
          next: (response) => {

            if (response.success) {
              this.dataTable.deleteStatus = 'success';
              this.dataTable.deleteSuccessMessage = response.message;
            }

            this.cdr.detectChanges();

            setTimeout(() => {
              this.loadTransferList();
            }, 2500);
          },

          error: (error: HttpErrorResponse) => {
            const errorMsg = error?.error?.message;
            this.dataTable.deleteStatus = 'error';
            this.dataTable.deleteErrorMessage = errorMsg;
            this.cdr.detectChanges();
          },
        });
      },
      error: (error: HttpErrorResponse) => {
        this.dataTable.deleteModalOpen = false;
        this.dataTable.deleteStatus = 'idle';
        this.dataTable.deleteErrorMessage = '';
        this.alertModalMessage = error?.error?.message || 'Failed to check record status.';
        this.showAlertModal = true;
        this.cdr.detectChanges();
      },
    });
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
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

}
