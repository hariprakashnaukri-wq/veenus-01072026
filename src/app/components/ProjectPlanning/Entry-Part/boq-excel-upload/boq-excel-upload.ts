import { ChangeDetectorRef, Component, NgZone, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { Router } from '@angular/router';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import {
  SmartContainerComponent,
  SmartContainerConfig,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { DeleteModalComponent } from '../../../../shared/form/modal/delete-modal/delete-modal';
import { NavigationHistoryService } from '../../../../services/navigation/navigation.history.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environment/environment';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';

interface UploadedFile {
  fileName: string;
  extension: string;
  selected: boolean;
  isNew?: boolean;
}

@Component({
  selector: 'app-boq-excel-upload',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    FontAwesomeModule,
    FormInputComponent,
    SmartContainerComponent,
    AlertModalComponent,
    DeleteModalComponent,
  ],
  templateUrl: './boq-excel-upload.html',
})
export class BOQExcelUpload implements OnInit, OnDestroy {

  uploadForm!: FormGroup;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Billing',
    breadcrumbSuffix: 'BOQ Excel Upload',
    redirectURL: '/work-order-boq-list',
    rightButtonText: 'List',
    hideCTA: true,
    width: 'sm',
  };

  // ─── Dropdown options ──────────────────────────────────────────────────────
  projectOptions:  { value: string; label: string }[] = [];
  siteOptions:     { value: string; label: string }[] = [];
  headItemOptions: { value: string; label: string }[] = [];

  originalProjects:  { id: number; projectName: string }[]      = [];
  originalSites:     { id: number; siteName: string }[]         = [];
  originalHeadItems: { headId: number; headItemName: string }[] = [];

  projectsLoading  = false;
  sitesLoading     = false;
  headItemsLoading = false;

  // ─── File upload ───────────────────────────────────────────────────────────
  selectedFile: File | null = null;
  uploadedFiles: UploadedFile[] = [];
  isUploading   = false;
  isRemoving    = false;

  // ─── UI state ──────────────────────────────────────────────────────────────
  showAlertModal    = false;
  alertModalMessage = '';
  fieldValidationErrors: Record<string, boolean> = {};
  validationErrors:      Record<string, string>  = {};

  // ─── Delete modal state ────────────────────────────────────────────────────
  showDeleteModal = false;
  deleteStatus: 'idle' | 'deleting' | 'success' | 'error' = 'idle';
  deleteErrorMessage = 'Failed to delete. Please try again.';
  deleteSuccessMessage = 'The selected file(s) have been permanently removed.';

  // ─── Recently uploaded indicator ───────────────────────────────────────────
  lastUploadedFileName: string | null = null;
  private lastUploadedTimeout: any;

  // Base for the VeenusAPI host (different host/port from environment.apiBaseUrl)
  private veenusBaseUrl = 'http://192.168.0.200:8080/VeenusAPI';

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private http: HttpClient,
    private router: Router,
    private navigationHistory: NavigationHistoryService,
    private successModalService: SuccessModalService,
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.fetchProjects();
  }

  // ─── Form ──────────────────────────────────────────────────────────────────

  initForm(): void {
    this.uploadForm = this.fb.group({
      projectName:  ['', Validators.required],
      siteName:     ['', Validators.required],
      headItemName: ['', Validators.required],
    });
  }

  // ─── Projects ──────────────────────────────────────────────────────────────

  fetchProjects(): void {
    this.projectsLoading = true;
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectBasedOnUserAllocation`
    ).subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.originalProjects = res.result.map((p: any) => ({
            id: p.id, projectName: p.projectName,
          }));
          this.projectOptions = this.originalProjects.map(p => ({
            value: p.projectName.trim(),
            label: p.projectName.trim(),
          }));
        }
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching projects:', err);
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onProjectChange(projectName: string): void {
    this.clearFieldError('projectName');
    this.uploadForm.patchValue({ siteName: '', headItemName: '' });
    this.siteOptions       = [];
    this.headItemOptions   = [];
    this.originalSites     = [];
    this.originalHeadItems = [];
    this.uploadedFiles     = [];

    const project = this.originalProjects.find(p => p.projectName.trim() === projectName.trim());
    if (!project) return;
    this.fetchSites(project.id);
  }

  // ─── Sites ─────────────────────────────────────────────────────────────────

  fetchSites(projectId: number): void {
    this.sitesLoading = true;
    this.http.get<any>(
      `${environment.apiBaseUrl}/api/GenericMaster/GetProjectWiseSiteList?ProjectId=${projectId}`
    ).subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.originalSites = res.result.map((s: any) => ({
            id: s.id, siteName: s.siteName,
          }));
          this.siteOptions = this.originalSites.map(s => ({
            value: s.siteName.trim(),
            label: s.siteName.trim(),
          }));
        }
        this.sitesLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching sites:', err);
        this.sitesLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onSiteChange(siteName: string): void {
    this.clearFieldError('siteName');
    this.uploadForm.patchValue({ headItemName: '' });
    this.headItemOptions   = [];
    this.originalHeadItems = [];
    this.uploadedFiles     = [];

    const f       = this.uploadForm.getRawValue();
    const project = this.originalProjects.find(p => p.projectName.trim() === f.projectName.trim());
    const site    = this.originalSites.find(s => s.siteName.trim() === siteName.trim());
    if (!project || !site) return;
    this.fetchHeadItems(site.id);
  }

  // ─── Head Items ────────────────────────────────────────────────────────────
  // GET /veenusAPI/api/BOQRevised/GetHeadItemBySite?siteId=<siteId>

  fetchHeadItems(siteId: number): void {
    this.headItemsLoading = true;
    this.http.get<any>(
      `${this.veenusBaseUrl}/api/BOQRevised/GetHeadItemBySite?siteId=${siteId}`
    ).subscribe({
      next: (res) => {
        if (res?.success && res.result) {
          this.originalHeadItems = res.result.map((h: any) => ({
            headId: h.id ?? h.id,
            headItemName: h.name,
          }));
          this.headItemOptions = this.originalHeadItems.map(h => ({
            value: String(h.headId),
            label: h.headItemName,
          }));
        } else {
          this.originalHeadItems = [];
          this.headItemOptions   = [];
        }
        this.headItemsLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching head items:', err);
        this.headItemsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onHeadItemChange(headId: string): void {
    this.clearFieldError('headItemName');
    this.uploadedFiles = [];
    if (!headId) return;

    // Optional validation check before allowing upload flow to proceed
    this.validateHeadItem(Number(headId));
    this.fetchUploadedFiles();
  }

  // GET /VeenusAPI/api/SubcontractWorkOrderMas/GetHeadItemSqNO?headItemId=<id>
  validateHeadItem(headItemId: number): void {
    this.http.get<any>(
      `${this.veenusBaseUrl}/api/SubcontractWorkOrderMas/GetHeadItemSqNO?headItemId=${headItemId}`
    ).subscribe({
      next: (res) => {
        if (res?.success === false) {
          this.showAlert(res?.message || 'Selected Head Item is not valid for upload.');
        }
      },
      error: (err) => {
        console.error('Error validating head item:', err);
      },
    });
  }

  // ─── File input ────────────────────────────────────────────────────────────

  onFileSelected(event: any): void {
    const file: File = event.target.files[0];
    if (!file) return;

    const allowed = ['application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/csv'];
    const ext = file.name.split('.').pop()?.toLowerCase();

    if (!allowed.includes(file.type) && !['xls', 'xlsx', 'csv'].includes(ext || '')) {
      this.showAlert('Only Excel (.xls, .xlsx) and CSV files are allowed.');
      event.target.value = '';
      return;
    }

    this.selectedFile = file;
    this.cdr.detectChanges();
  }

  // ─── Excel Save To Folder ──────────────────────────────────────────────────
  // POST /veenusAPI/api/ExcelUpload/UploadMeasurementExcel  (multipart/form-data, field "file")

  onExcelSaveToFolder(): void {
    if (!this.validateForm()) return;

    if (!this.selectedFile) {
      this.showAlert('Please choose an Excel or CSV file to upload.');
      return;
    }

    const formData = new FormData();
    formData.append('file', this.selectedFile);

    this.isUploading = true;
    this.cdr.detectChanges();

    this.http.post<any>(
      `${this.veenusBaseUrl}/api/ExcelUpload/UploadMeasurementExcel`,
      formData
    ).subscribe({
      next: (res) => {
        this.isUploading = false;
        if (res?.success) {
          const uploadedName = res?.fileName || this.selectedFile?.name || null;
          this.selectedFile = null;
          const fileInput = document.getElementById('boqFileInput') as HTMLInputElement;
          if (fileInput) fileInput.value = '';

          this.ngZone.run(() => {
            this.successModalService.show({
              message: res?.message || 'Excel Saved successfully',
              ctaText: 'Continue',
              onCTA: () => {},
              autoHideDuration: 2000,
            });
          });

          this.markAsRecentlyUploaded(uploadedName);
          this.fetchUploadedFiles(uploadedName);
        } else {
          this.showAlert(res?.message || 'Failed to upload file.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isUploading = false;
        console.error('Upload error:', err);
        this.showAlert('Failed to upload file. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  // Flags a filename as "just uploaded" for a short window so the UI can
  // show a checkmark / highlight on its row. Auto-clears after 6s.
  private markAsRecentlyUploaded(fileName: string | null): void {
    if (!fileName) return;
    if (this.lastUploadedTimeout) clearTimeout(this.lastUploadedTimeout);
    this.lastUploadedFileName = fileName;
    this.lastUploadedTimeout = setTimeout(() => {
      this.lastUploadedFileName = null;
      this.cdr.detectChanges();
    }, 6000);
  }

  // ─── Fetch uploaded files list ─────────────────────────────────────────────
  // GET /veenusAPI/api/ExcelUpload/GetMeasurementExcelTemplate

  fetchUploadedFiles(highlightFileName?: string | null): void {
    this.http.get<any>(
      `${this.veenusBaseUrl}/api/ExcelUpload/GetMeasurementExcelTemplate`
    ).subscribe({
      next: (res) => {
        const list: any[] = res?.success && Array.isArray(res.files) ? res.files : [];
        this.uploadedFiles = list.map((item: any) => ({
          fileName:  item.fileName,
          extension: item.extension || '',
          selected:  false,
          isNew:     !!highlightFileName && item.fileName === highlightFileName,
        }));
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching uploaded files:', err);
        this.uploadedFiles = [];
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Excel Upload / Import (process) ───────────────────────────────────────
  // POST /veenusAPI/api/ExcelUpload/ImportMeasurementFromUploadedFiles?projectId=&siteId=&headId=
  // Body: string[] of selected filenames

  onExcelUpload(): void {
    const selected = this.uploadedFiles.filter(f => f.selected);
    if (selected.length === 0) {
      this.showAlert('Please select at least one file to upload.');
      return;
    }

    const f       = this.uploadForm.getRawValue();
    const project = this.originalProjects.find(p => p.projectName.trim() === f.projectName.trim());
    const site    = this.originalSites.find(s => s.siteName.trim() === f.siteName.trim());
    const headId  = Number(f.headItemName);

    if (!project || !site || !headId) {
      this.showAlert('Please select Project, Site, and Head Item Name.');
      return;
    }

    const fileNames = selected.map(f => f.fileName);

    this.isUploading = true;
    this.cdr.detectChanges();

    this.http.post<any>(
      `${this.veenusBaseUrl}/api/ExcelUpload/ImportMeasurementFromUploadedFiles` +
      `?projectId=${project.id}&siteId=${site.id}&headId=${headId}`,
      fileNames
    ).subscribe({
      next: (res) => {
        this.isUploading = false;
        if (res?.success !== false) {
          this.ngZone.run(() => {
            this.successModalService.show({
              message: res?.message || res?.result || 'Files processed successfully!',
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate(['/work-order-boq-list']),
              autoHideDuration: 2000,
              autoRedirectUrl: '/work-order-boq-list',
            });
          });
          this.fetchUploadedFiles();
        } else {
          this.showAlert(res?.message || 'Failed to process files.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isUploading = false;
        console.error('Process error:', err);
        this.showAlert('Failed to process files. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Remove files (via DeleteModalComponent) ───────────────────────────────
  // DELETE /veenusAPI/api/ExcelUpload/DeleteMeasurementExcel
  // Body: string[] of selected filenames

  get selectedFileDetails(): { label: string; value: string }[] {
    const selected = this.uploadedFiles.filter(f => f.selected);
    if (selected.length === 1) {
      return [{ label: 'File Name', value: selected[0].fileName }];
    }
    return [{ label: 'Files Selected', value: `${selected.length} files` }];
  }

  onRemoveFiles(): void {
    const selected = this.uploadedFiles.filter(f => f.selected);
    if (selected.length === 0) {
      this.showAlert('Please select at least one file to remove.');
      return;
    }
    this.deleteStatus    = 'idle';
    this.showDeleteModal = true;
    this.cdr.detectChanges();
  }

  onConfirmDelete(): void {
    const selected = this.uploadedFiles.filter(f => f.selected);
    if (selected.length === 0) {
      this.showDeleteModal = false;
      return;
    }

    this.isRemoving   = true;
    this.deleteStatus = 'deleting';
    this.cdr.detectChanges();

    const fileNames = selected.map(f => f.fileName);

    this.http.request<any>(
      'DELETE',
      `${this.veenusBaseUrl}/api/ExcelUpload/DeleteMeasurementExcel`,
      { body: fileNames }
    ).subscribe({
      next: (res) => {
        this.isRemoving = false;
        if (res?.success !== false) {
          this.deleteSuccessMessage = res?.message ||
            `${fileNames.length} file(s) removed successfully.`;
          this.deleteStatus = 'success';
          this.fetchUploadedFiles();
        } else {
          this.deleteErrorMessage = res?.message || 'Failed to remove files.';
          this.deleteStatus = 'error';
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isRemoving = false;
        console.error('Remove error:', err);
        this.deleteErrorMessage = 'Failed to remove files. Please try again.';
        this.deleteStatus = 'error';
        this.cdr.detectChanges();
      },
    });
  }

  onCancelDelete(): void {
    this.showDeleteModal = false;
    this.deleteStatus    = 'idle';
    this.cdr.detectChanges();
  }

  // ─── Select all ────────────────────────────────────────────────────────────

  get allFilesSelected(): boolean {
    return this.uploadedFiles.length > 0 && this.uploadedFiles.every(f => f.selected);
  }

  get anyFileSelected(): boolean {
    return this.uploadedFiles.some(f => f.selected);
  }

  toggleSelectAll(checked: boolean): void {
    this.uploadedFiles.forEach(f => f.selected = checked);
    this.cdr.detectChanges();
  }

  // ─── Validation ────────────────────────────────────────────────────────────

  private validateForm(): boolean {
    this.uploadForm.markAllAsTouched();
    this.fieldValidationErrors = {};
    this.validationErrors      = {};

    const f = this.uploadForm.getRawValue();
    let valid = true;

    if (!f.projectName) {
      this.fieldValidationErrors['projectName'] = true;
      this.validationErrors['projectName']      = 'Project Name is required';
      valid = false;
    }
    if (!f.siteName) {
      this.fieldValidationErrors['siteName'] = true;
      this.validationErrors['siteName']      = 'Site Name is required';
      valid = false;
    }
    if (!f.headItemName) {
      this.fieldValidationErrors['headItemName'] = true;
      this.validationErrors['headItemName']      = 'Head Item Name is required';
      valid = false;
    }

    if (!valid) this.showAlert('Please select Project, Site, and Head Item Name.');
    this.cdr.detectChanges();
    return valid;
  }

  clearFieldError(field: string): void {
    if (this.fieldValidationErrors[field]) this.fieldValidationErrors[field] = false;
    if (this.validationErrors[field])      delete this.validationErrors[field];
  }

  // ─── Alert ─────────────────────────────────────────────────────────────────

  showAlert(msg: string): void {
    this.ngZone.run(() => {
      this.alertModalMessage = msg;
      this.showAlertModal    = true;
      this.cdr.detectChanges();
    });
  }

  hideAlert(): void {
    this.showAlertModal    = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }

  onExit(): void { this.navigationHistory.goBack(); }

  ngOnDestroy(): void {
    if (this.lastUploadedTimeout) clearTimeout(this.lastUploadedTimeout);
  }
}
