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
import { HttpClient } from '@angular/common/http';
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
import { environment } from '../../../../../environment/environment';
import { ProjectBoqEstimationService } from '../project-boq-estimation/project-boq-estimation.service';

@Component({
  selector: 'app-project-boq-estimation-list',
  standalone: true,
  imports: [CommonModule, FormsModule, SmartContainerComponent, DataTableComponent],
  templateUrl: './project-boq-estimation-list.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  providers: [ProjectBoqEstimationService],
})

export class ProjectBoqEstimationListComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Project Planning',
    breadcrumbSuffix: 'BOQ Estimation List',
    redirectURL: '/project-boq-estimation',
    rightButtonText: 'Add New',
    isListScreen: true,
  };

  columns: TableColumn[] = [
    { key: 'sno', label: 'S.No', align: 'center' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'siteName', label: 'Site Name' },
    { key: 'entryDate', label: 'Entry Date', align: 'center' },
    { key: 'boqMasterHeaditemName', label: 'Main Head Name' },
    { key: 'headSeqNo', label: 'Seq No', align: 'center' },
    { key: 'headItemName', label: 'Head Name' },
  ];

  // Filter fields
  fromDate: string = this.getSevenDaysAgo();
  toDate: string = this.getCurrentDate();
  maxDate: string = this.getCurrentDate();
  selectedProjectId: string = '';
  selectedProjectName: string = '';
  projectSearchText: string = '';
  projectDropdownOpen: boolean = false;

  // Project options
  projects: { value: string; label: string }[] = [];
  private rawProjects: any[] = [];

  // Table data
  loading = false;
  error = '';
  listData: any[] = [];

  constructor(
    private router: Router,
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private boqService: ProjectBoqEstimationService,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadProjects();
      this.loadList();
      this.setupClickListener();
    }
  }

  getCurrentDate(): string {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  }

  getSevenDaysAgo(): string {
    const date = new Date();
    date.setDate(date.getDate() - 7);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  formatDateDisplay(dateStr: string): string {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
  }

  onFromDateChange(): void {
    if (this.toDate < this.fromDate) {
      this.toDate = this.fromDate;
    }
  }

  loadProjects(): void {
    const url = `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`;
    this.http.get<any>(url).subscribe({
      next: (res) => {
        if (res?.result) {
          this.rawProjects = res.result;
          this.projects = res.result.map((p: any) => ({
            value: p.id.toString(),
            label: p.projectName,
          }));
        }
        this.cdr.detectChanges();
      },
      error: () => { this.cdr.detectChanges(); },
    });
  }

  loadList(): void {
    this.loading = true;
    this.error = '';
    const projectId = this.selectedProjectId || '0';

    this.boqService.getBoqEstimationList(this.fromDate, this.toDate, projectId).subscribe({
      next: (res) => {
        if (res?.result) {
          const items = Array.isArray(res.result) ? res.result : [res.result];
          this.listData = items.map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
            entryDate: this.formatDateDisplay(item.entryDate),
          }));
        } else {
          this.listData = [];
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.error = 'Failed to load BOQ estimation list. Please try again.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onSearch(): void {
    this.loadList();
  }

  // Project dropdown
  toggleProjectDropdown(event?: Event): void {
    if (event) event.stopPropagation();
    this.projectDropdownOpen = !this.projectDropdownOpen;
  }

  selectProject(label: string): void {
    const found = this.rawProjects.find((p) => p.projectName === label);
    if (found) {
      this.selectedProjectId = found.id.toString();
      this.selectedProjectName = found.projectName;
    }
    this.projectSearchText = '';
    this.projectDropdownOpen = false;
  }

  clearProjectSelection(): void {
    this.selectedProjectId = '';
    this.selectedProjectName = '';
    this.projectSearchText = '';
    this.projectDropdownOpen = false;
  }

  get filteredProjectOptions(): { value: string; label: string }[] {
    if (!this.projectSearchText) return this.projects;
    const s = this.projectSearchText.toLowerCase();
    return this.projects.filter((p) => p.label.toLowerCase().includes(s));
  }

  // Row actions
  handleView(item: any): void {
    this.router.navigate(['/project-boq-estimation'], {
      queryParams: { id: item.id, view: '1' },
    });
  }

  handleEdit(item: any): void {
    this.router.navigate(['/project-boq-estimation'], {
      queryParams: { id: item.id, edit: '1' },
    });
  }


  onDeleteConfirm(item: any): void {
    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    this.boqService.deleteBoqEstimation(item.id).subscribe({
      next: (response) => {
        if (response?.success === false) {
          this.dataTable.deleteErrorMessage = response?.message || 'Failed to delete.';
          this.dataTable.deleteStatus = 'error';
          this.cdr.detectChanges();
          return;
        }

        this.dataTable.deleteStatus = 'success';
        this.dataTable.deleteErrorMessage = '';

        this.listData = this.listData
          .filter((r) => r.id !== item.id)
          .map((r, i) => ({ ...r, sno: i + 1 }));

        this.cdr.detectChanges();

        setTimeout(() => {
          this.loadList();
        }, 800);
      },
      error: (err) => {
        console.error('Delete error:', err);
        this.dataTable.deleteStatus = 'error';
        this.dataTable.deleteErrorMessage = 'Failed to delete. Please try again.';
        this.cdr.detectChanges();
      }
    });
  }

  private setupClickListener(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('click', () => {
        this.projectDropdownOpen = false;
        this.cdr.detectChanges();
      });
    }
  }
}
