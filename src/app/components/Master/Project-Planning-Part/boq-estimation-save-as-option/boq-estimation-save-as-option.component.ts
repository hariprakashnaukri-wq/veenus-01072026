import {
  Component,
  OnInit,
  CUSTOM_ELEMENTS_SCHEMA,
  ChangeDetectorRef,
  Inject,
  PLATFORM_ID,
} from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { PaginationComponent } from '../../../../shared/form/pagination/pagination';
import { PaginationService, PaginationState } from '../../../../services/ui/form/pagination.service';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { BoqEstimationSaveAsService } from './boq-estimation-save-as-option.service';
import { MeasureHeadItem } from './boq-estimation-save-as-option.interfaces';

@Component({
  selector: 'app-boq-estimation-save-as-option',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
    AlertModalComponent,
    PaginationComponent,
  ],
  templateUrl: './boq-estimation-save-as-option.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class BoqEstimationSaveAsOptionComponent implements OnInit {
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Project Planning',
    breadcrumbSuffix: 'BOQ Estimation [Save As] Option',
    redirectURL: '/project-boq-estimation-list',
    width: 'sm',
    listRoute: '/project-boq-estimation-list',
    hideCTA: true,
  };

  // Source section
  sourceProjectId = '';
  sourceSiteId = '';
  sourceProjectOptions: SelectOption[] = [];
  sourceSiteOptions: SelectOption[] = [];
  sourceProjectsLoading = false;
  sourceSitesLoading = false; 

  // Table
  tableRows: MeasureHeadItem[] = [];
  paginatedTableRows: MeasureHeadItem[] = [];
  tableLoading = false;

  // Destination section
  destProjectId = '';
  destSiteId = '';
  destProjectOptions: SelectOption[] = [];
  destSiteOptions: SelectOption[] = [];
  destProjectsLoading = false;
  destSitesLoading = false;

  // Prepared By
  preparedByName = '';

  // Saving state
  isSaving = false;

  // Alert
  showAlertModal = false;
  alertModalMessage = '';

  // Field validation
  fieldErrors: { [key: string]: boolean } = {};

  constructor(
    private router: Router,
    private cdr: ChangeDetectorRef,
    private authService: AuthService,
    private paginationService: PaginationService,
    private saveAsService: BoqEstimationSaveAsService,
    private successModalService: SuccessModalService,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {}

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.preparedByName = this.authService.getEmployeeName() || '';
      this.paginationService.initialize(0, 10);
      this.loadSourceProjects();
    }
  }

  // ── Source Project ──────────────────────────────────────────────────────
  loadSourceProjects(): void {
    this.sourceProjectsLoading = true;
    this.saveAsService.getSourceProjects().subscribe({
      next: (res) => {
        if (res?.result) {
          this.sourceProjectOptions = res.result.map((p) => ({
            value: p.id.toString(),
            label: p.projectName,
          }));
        }
        this.sourceProjectsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.sourceProjectsLoading = false; this.cdr.detectChanges(); },
    });
  }

  onSourceProjectChange(value: string): void {
    this.sourceProjectId = value;
    this.sourceSiteId = '';
    this.sourceSiteOptions = [];
    this.tableRows = [];
    this.paginatedTableRows = [];
    this.destProjectId = '';
    this.destSiteId = '';
    this.destProjectOptions = [];
    this.destSiteOptions = [];
    this.fieldErrors['sourceProject'] = false;
    this.paginationService.initialize(0, 10);

    if (value) {
      this.sourceSitesLoading = true;
      this.destProjectsLoading = true;
      forkJoin({
        sites: this.saveAsService.getSourceSites(value),
        destProjects: this.saveAsService.getDestProjects(value),
      }).subscribe({
        next: ({ sites, destProjects }) => {
          if (sites?.result) {
            this.sourceSiteOptions = sites.result.map((s) => ({
              value: s.id.toString(),
              label: s.siteName,
            }));
          }
          if (destProjects?.result) {
            this.destProjectOptions = destProjects.result.map((p) => ({
              value: p.id.toString(),
              label: p.projectName,
            }));
          }
          this.sourceSitesLoading = false;
          this.destProjectsLoading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.sourceSitesLoading = false;
          this.destProjectsLoading = false;
          this.cdr.detectChanges();
        },
      });
    }
  }

  // ── Source Site ─────────────────────────────────────────────────────────
  onSourceSiteChange(value: string): void {
    this.sourceSiteId = value;
    this.tableRows = [];
    this.paginatedTableRows = [];
    this.fieldErrors['sourceSite'] = false;
    this.paginationService.initialize(0, 10);

    if (value && this.sourceProjectId) {
      this.tableLoading = true;
      this.saveAsService.getMeasureHeadItems(this.sourceProjectId, value).subscribe({
        next: (res) => {
          if (res?.result) {
            this.tableRows = res.result.map((item) => ({ ...item, selected: false }));
          }
          this.tableLoading = false;
          this.refreshPagination();
        },
        error: () => { this.tableLoading = false; this.cdr.detectChanges(); },
      });
    }
  }

  refreshPagination(): void {
    this.paginationService.updateTotalItems(this.tableRows.length);
    this.paginatedTableRows = this.paginationService.getPaginatedData(this.tableRows);
    this.cdr.detectChanges();
  }

  onPaginationChange(state: PaginationState): void {
    this.paginatedTableRows = this.paginationService.getPaginatedData(this.tableRows);
  }

  // ── Destination Project ─────────────────────────────────────────────────
  onDestProjectChange(value: string): void {
    this.destProjectId = value;
    this.destSiteId = '';
    this.destSiteOptions = [];
    this.fieldErrors['destProject'] = false;

    if (value) {
      this.destSitesLoading = true;
      this.saveAsService.getDestSites(value).subscribe({
        next: (res) => {
          if (res?.result) {
            this.destSiteOptions = res.result.map((s) => ({
              value: s.id.toString(),
              label: s.siteName,
            }));
          }
          this.destSitesLoading = false;
          this.cdr.detectChanges();
        },
        error: () => { this.destSitesLoading = false; this.cdr.detectChanges(); },
      });
    }
  }

  onDestSiteChange(value: string): void {
    this.destSiteId = value;
    this.fieldErrors['destSite'] = false;
  }

  // ── Checkbox helpers ────────────────────────────────────────────────────
  // Only one row can be selected at a time (across all pages); selecting one
  // disables the rest until it's unchecked.
  isOtherRowSelected(row: MeasureHeadItem): boolean {
    return this.tableRows.some((r) => r !== row && r.selected);
  }

  // ── Save As ─────────────────────────────────────────────────────────────
  onSaveAs(): void {
    this.fieldErrors = {};
    let valid = true;

    if (!this.sourceProjectId) { this.fieldErrors['sourceProject'] = true; valid = false; }
    if (!this.sourceSiteId) { this.fieldErrors['sourceSite'] = true; valid = false; }
    if (!this.destProjectId) { this.fieldErrors['destProject'] = true; valid = false; }
    if (!this.destSiteId) { this.fieldErrors['destSite'] = true; valid = false; }
    if (!valid) return;

    const selected = this.tableRows.filter((r) => r.selected);
    if (selected.length === 0) {
      this.showAlert('Please select at least one item from the table before saving.');
      return;
    }
    
    this.isSaving = true;
    const toProjectId = parseInt(this.destProjectId);
    const toSiteId = parseInt(this.destSiteId);

    const calls = selected.map((item) =>
      this.saveAsService.saveAs(item.id, toProjectId, toSiteId)
    );

    forkJoin(calls).subscribe({
      next: (results) => {
        this.isSaving = false;
        const failed = results.find((r) => r?.success === false);
        if (failed) {
          const msg = typeof failed.result === 'string' && failed.result
            ? failed.result
            : 'Save As failed. Please check the parameters and try again.';
          this.showAlert(msg);
        } else {
          const successMsg = results[0]?.result && typeof results[0].result === 'string'
            ? results[0].result
            : 'BOQ Estimation SaveAs completed successfully.';
          this.successModalService.show({ message: successMsg, autoHideDuration: 2500 });
          this.clearForm();
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.isSaving = false;
        this.showAlert('Failed to save. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  // ── Clear ────────────────────────────────────────────────────────────────
  onClear(): void {
    this.clearForm();
  }

  clearForm(): void {
    this.sourceProjectId = '';
    this.sourceSiteId = '';
    this.sourceSiteOptions = [];
    this.tableRows = [];
    this.paginatedTableRows = [];
    this.destProjectId = '';
    this.destSiteId = '';
    this.destProjectOptions = [];
    this.destSiteOptions = [];
    this.fieldErrors = {};
    this.paginationService.initialize(0, 10);
  }

  // ── Alert ────────────────────────────────────────────────────────────────
  showAlert(msg: string): void { this.alertModalMessage = msg; this.showAlertModal = true; }
  hideAlert(): void { this.showAlertModal = false; this.alertModalMessage = ''; }
}
