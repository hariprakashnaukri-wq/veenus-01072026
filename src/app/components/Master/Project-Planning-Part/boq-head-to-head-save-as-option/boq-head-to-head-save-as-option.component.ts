import {
  Component,
  OnInit,
  CUSTOM_ELEMENTS_SCHEMA,
  ChangeDetectorRef,
  Inject,
  PLATFORM_ID,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { BoqHeadToHeadSaveAsService } from './boq-head-to-head-save-as-option.service';

@Component({
  selector: 'app-boq-head-to-head-save-as-option',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
    AlertModalComponent,
  ],
  templateUrl: './boq-head-to-head-save-as-option.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class BoqHeadToHeadSaveAsOptionComponent implements OnInit {
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Project Planning',
    breadcrumbSuffix: 'BOQ Head To Head [Save As] Option',
    redirectURL: '/project-boq-estimation-list',
    width: 'sm',
    listRoute: '/project-boq-estimation-list',
    hideCTA: true,
  };

  // Source
  fromProjectId = '';
  fromSiteId = '';
  fromHeadItemId = '';
  fromProjectOptions: SelectOption[] = [];
  fromSiteOptions: SelectOption[] = [];
  fromHeadOptions: SelectOption[] = [];
  fromProjectsLoading = false;
  fromSitesLoading = false;
  fromHeadsLoading = false;

  // Destination
  toProjectId = '';
  toSiteId = '';
  toHeadItemId = '';
  toProjectOptions: SelectOption[] = [];
  toSiteOptions: SelectOption[] = [];
  toHeadOptions: SelectOption[] = [];
  toProjectsLoading = false;
  toSitesLoading = false;
  toHeadsLoading = false;

  // Saving
  isSaving = false;

  // Alert
  showAlertModal = false;
  alertModalMessage = '';

  // Field validation
  fieldErrors: { [key: string]: boolean } = {};

  constructor(
    private cdr: ChangeDetectorRef,
    private authService: AuthService,
    private saveAsService: BoqHeadToHeadSaveAsService,
    private successModalService: SuccessModalService,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {}

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadProjects();
    }
  }

  // ── Load all projects (shared for both source and destination) ──────────
  loadProjects(): void {
    this.fromProjectsLoading = true;
    this.toProjectsLoading = true;
    this.saveAsService.getProjects().subscribe({
      next: (res) => {
        const opts: SelectOption[] = res?.result
          ? res.result.map((p) => ({ value: p.id.toString(), label: p.projectName }))
          : [];
        this.fromProjectOptions = opts;
        this.toProjectOptions = opts;
        this.fromProjectsLoading = false;
        this.toProjectsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.fromProjectsLoading = false;
        this.toProjectsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // ── From (Source) handlers ──────────────────────────────────────────────
  // Project Name and Flat/Site Details use the same API/options for both
  // From and To, so once selected above, mirror them into the To section
  // below and keep those two To fields disabled.
  onFromProjectChange(value: string): void {
    this.fromProjectId = value;
    this.fromSiteId = '';
    this.fromSiteOptions = [];
    this.fromHeadItemId = '';
    this.fromHeadOptions = [];
    this.fieldErrors['fromProject'] = false;

    this.toProjectId = value;
    this.toSiteId = '';
    this.toSiteOptions = [];
    this.toHeadItemId = '';
    this.toHeadOptions = [];
    this.fieldErrors['toProject'] = false;

    if (value) {
      this.fromSitesLoading = true;
      this.toSitesLoading = true;
      this.saveAsService.getSitesByProject(value).subscribe({
        next: (res) => {
          const opts: SelectOption[] = res?.result
            ? res.result.map((s) => ({ value: s.id.toString(), label: s.siteName }))
            : [];
          this.fromSiteOptions = opts;
          this.toSiteOptions = opts;
          this.fromSitesLoading = false;
          this.toSitesLoading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.fromSitesLoading = false;
          this.toSitesLoading = false;
          this.cdr.detectChanges();
        },
      });
    }
  }

  onFromSiteChange(value: string): void {
    this.fromSiteId = value;
    this.fromHeadItemId = '';
    this.fromHeadOptions = [];
    this.fieldErrors['fromSite'] = false;

    this.toSiteId = value;
    this.toHeadItemId = '';
    this.toHeadOptions = [];
    this.fieldErrors['toSite'] = false;

    if (value) {
      this.fromHeadsLoading = true;
      this.saveAsService.getHeadItemsBySite(value).subscribe({
        next: (res) => {
          this.fromHeadOptions = res?.result
            ? res.result.map((h) => ({
               value: h.id.toString(),
                label: h.name
              }))
            : [];
          this.fromHeadsLoading = false;
          this.cdr.detectChanges();
        },
        error: () => { this.fromHeadsLoading = false; this.cdr.detectChanges(); },
      });

      this.toHeadsLoading = true;
      this.saveAsService.getToHeadItemsBySite(value).subscribe({
        next: (res) => {
          this.toHeadOptions = res?.result
            ? res.result.map((h) => ({ value: h.id.toString(), label: h.HeadItemName }))
            : [];
          this.toHeadsLoading = false;
          this.cdr.detectChanges();
        },
        error: () => { this.toHeadsLoading = false; this.cdr.detectChanges(); },
      });
    }
  }

  onFromHeadChange(value: string): void {
    this.fromHeadItemId = value;
    this.fieldErrors['fromHead'] = false;
  }

  // ── To (Destination) handlers ───────────────────────────────────────────
  onToHeadChange(value: string): void {
    this.toHeadItemId = value;
    this.fieldErrors['toHead'] = false;
  }

  // ── Save ────────────────────────────────────────────────────────────────
  onSave(): void {
    this.fieldErrors = {};
    let valid = true;

    if (!this.fromProjectId) { this.fieldErrors['fromProject'] = true; valid = false; }
    if (!this.fromSiteId)    { this.fieldErrors['fromSite'] = true;    valid = false; }
    if (!this.fromHeadItemId){ this.fieldErrors['fromHead'] = true;    valid = false; }
    if (!this.toProjectId)   { this.fieldErrors['toProject'] = true;   valid = false; }
    if (!this.toSiteId)      { this.fieldErrors['toSite'] = true;      valid = false; }
    if (!this.toHeadItemId)  { this.fieldErrors['toHead'] = true;      valid = false; }

    if (!valid) return;

    this.isSaving = true;
    this.saveAsService.saveAs(parseInt(this.fromHeadItemId), parseInt(this.toHeadItemId)).subscribe({
      next: (res) => {
        this.isSaving = false;
        if (res?.success === false) {
          const msg = typeof res.result === 'string' && res.result
            ? res.result
            : 'Save As failed. Please check the parameters and try again.';
          this.showAlert(msg);
        } else {
          const successMsg = typeof res?.result === 'string' && res.result
            ? res.result
            : 'BOQ Head To Head saved successfully.';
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

  // ── Clear ───────────────────────────────────────────────────────────────
  onClear(): void { this.clearForm(); }

  clearForm(): void {
    this.fromProjectId = '';
    this.fromSiteId = '';
    this.fromHeadItemId = '';
    this.fromSiteOptions = [];
    this.fromHeadOptions = [];
    this.toProjectId = '';
    this.toSiteId = '';
    this.toHeadItemId = '';
    this.toSiteOptions = [];
    this.toHeadOptions = [];
    this.fieldErrors = {};
  }

  // ── Alert ───────────────────────────────────────────────────────────────
  showAlert(msg: string): void { this.alertModalMessage = msg; this.showAlertModal = true; }
  hideAlert(): void { this.showAlertModal = false; this.alertModalMessage = ''; }
}
