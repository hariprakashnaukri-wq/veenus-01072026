import {
  Component,
  OnInit,
  ChangeDetectorRef,
  Inject,
  PLATFORM_ID,
  ViewChild,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { Router } from '@angular/router';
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
import { DailyWorkDoneNewService } from '../daily-work-done-new/daily-work-done-new.service';
import { DailyWorkDoneNewListItem } from './daily-work-done-new-list.interfaces';

@Component({
  selector: 'app-daily-work-done-new-list',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, FormsModule, DataTableComponent, SmartContainerComponent],
  templateUrl: './daily-work-done-new-list.component.html',
})
export class DailyWorkDoneNewListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Daily Entries',
    breadcrumbSuffix: 'Daily Work Done New List',
    redirectURL: '/daily-work-done-new',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  columns: TableColumn[] = [
    { key: 'sno',               label: 'S.No',               align: 'center' },
    { key: 'entryNo',           label: 'Entry No' },
    { key: 'entryDate',         label: 'Date' },
    { key: 'projectName',       label: 'Project Name' },
    { key: 'siteName',          label: 'Site Name' },
    { key: 'subContractorName', label: 'Sub-Contractor Name' },
    { key: 'entryType',         label: 'Entry Type' },
    { key: 'preparedBy',        label: 'Prepared By' },
  ];

  listData: any[] = [];
  allItems: DailyWorkDoneNewListItem[] = [];
  loading = false;
  error = '';

  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();

  projects: { value: string; label: string }[] = [];
  selectedProjectId: number | null = null;
  selectedProjectName = '';

  subContractors: { value: string; label: string }[] = [];
  selectedSubContractorId: number | null = null;
  selectedSubContractorName = '';

  filterDropdowns: { options: { value: string; label: string }[]; label: string; selectedLabel: string }[] = [];

  constructor(
    private service: DailyWorkDoneNewService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {}

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadProjects();
      this.loadList();
    }
  }

  getCurrentDate(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  getSevenDaysAgo(): string {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    return `${String(date.getDate()).padStart(2, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${date.getFullYear()}`;
  }

  formatEntryType(type: string): string {
    if (type === 'B') return 'RATE';
    if (type === 'N') return 'NMR';
    return type || '-';
  }

  onFromDateChange(): void {
    if (this.toDate < this.fromDate) this.toDate = this.fromDate;
  }

  private updateFilterDropdowns(): void {
    this.filterDropdowns = [
      { options: this.projects,       label: 'Project Name',   selectedLabel: this.selectedProjectName },
      { options: this.subContractors, label: 'Sub-Contractor', selectedLabel: this.selectedSubContractorName },
    ];
  }

  loadProjects(): void {
    this.service.getProjects().subscribe({
      next: (res: any) => {
        if (res?.result) {
          this.projects = res.result.map((p: any) => ({
            value: p.id.toString(),
            label: (p.projectName || '').trim(),
          }));
        }
        this.updateFilterDropdowns();
        this.cdr.detectChanges();
      },
    });
  }

  loadSubContractors(projectId: number): void {
    this.subContractors = [];
    this.updateFilterDropdowns();
    this.service.getSubContractorsByProject(projectId).subscribe({
      next: (res: any) => {
        if (res?.result) {
          this.subContractors = res.result.map((s: any) => ({
            value: s.id.toString(),
            label: (s.subcontractorName || s.subContractorName || '').trim(),
          }));
        }
        this.updateFilterDropdowns();
        this.cdr.detectChanges();
      },
    });
  }

  loadList(): void {
    this.loading = true;
    this.error = '';
    this.listData = [];
    this.allItems = [];

    this.service
      .getAllDailyWorkDoneNew(
        this.fromDate,
        this.toDate,
        this.selectedProjectId ?? undefined,
        this.selectedSubContractorId ?? undefined,
      )
      .subscribe({
        next: (response: any) => {
          if (!response?.success || !response?.result || response.result.length === 0) {
            this.listData = [];
            this.allItems = [];
            this.loading = false;
            this.cdr.detectChanges();
            return;
          }

          const raw: any[] = Array.isArray(response.result) ? response.result : [];

          this.allItems = raw.map((item: any) => ({
            id: item.id,
            entryNo: (item.workNo || '').trim(),
            entryDate: item.workDate || '',
            entryType: item.entryType || '',
            projectName: (item.projectName || '-').trim(),
            siteName: (item.siteName || '-').trim(),
            subContractorName: (item.subcontractorName || item.subContractorName || '-').trim(),
            preparedBy: item.createdName || item.preparedBy || '-',
          }));

          this.listData = this.allItems.map((item, index) => ({
            ...item,
            sno: index + 1,
            entryDate: this.formatDate(item.entryDate),
            entryType: this.formatEntryType(item.entryType),
          }));

          this.loading = false;
          this.cdr.detectChanges();
        },
        error: (err: any) => {
          if (err?.error?.success === false) {
            this.listData = [];
            this.allItems = [];
          } else {
            this.error = err?.error?.message || 'Failed to load data. Please try again.';
          }
          this.loading = false;
          this.cdr.detectChanges();
        },
      });
  }

  onSearch(): void {
    this.loadList();
  }

  handleFilterDropdownSelect(event: { dropdownIndex: number; option: { value: string; label: string } }): void {
    const { dropdownIndex, option } = event;
    if (dropdownIndex === 0) {
      this.selectedProjectId = parseInt(option.value);
      this.selectedProjectName = option.label;
      this.selectedSubContractorId = null;
      this.selectedSubContractorName = '';
      this.loadSubContractors(this.selectedProjectId);
    } else if (dropdownIndex === 1) {
      this.selectedSubContractorId = parseInt(option.value);
      this.selectedSubContractorName = option.label;
      this.updateFilterDropdowns();
    }
  }

  handleFilterDropdownClear(event: { dropdownIndex: number }): void {
    if (event.dropdownIndex === 0) {
      this.selectedProjectId = null;
      this.selectedProjectName = '';
      this.selectedSubContractorId = null;
      this.selectedSubContractorName = '';
      this.subContractors = [];
      this.updateFilterDropdowns();
    } else if (event.dropdownIndex === 1) {
      this.selectedSubContractorId = null;
      this.selectedSubContractorName = '';
      this.updateFilterDropdowns();
    }
  }

  handleEdit(item: any): void {
    this.router.navigate(['/daily-work-done-new'], {
      queryParams: { id: item.id, edit: '1' },
    });
  }

  handleView(item: any): void {
    this.router.navigate(['/daily-work-done-new'], {
      queryParams: { id: item.id, view: '1' },
    });
  }

  onDeleteConfirm(item: any): void {
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    this.service.deleteDailyWorkDoneNew(item.id).subscribe({
      next: (response: any) => {
        if (response?.success === false) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = response?.message || 'Failed to delete.';
          this.cdr.detectChanges();
          return;
        }
        this.dataTable.deleteStatus = 'success';
        this.dataTable.deleteErrorMessage = '';
        this.cdr.detectChanges();
        setTimeout(() => this.loadList(), 2500);
      },
      error: (err: any) => {
        this.dataTable.deleteStatus = 'error';
        this.dataTable.deleteErrorMessage = err?.error?.message || 'Failed to delete. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }
}
