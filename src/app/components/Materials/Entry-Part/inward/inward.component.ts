import { Component, OnInit, ChangeDetectorRef, NgZone, CUSTOM_ELEMENTS_SCHEMA, LOCALE_ID, Inject } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { InwardService } from './inward.service';
import { InwardMaterial } from './inward.interfaces';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { AlertModalComponent } from "../../../../shared/form/modal/alert-modal/alert-modal";
import { AuthService } from '../../../../services/api/auth/auth.service';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { ConfirmModalComponent } from "../../../../shared/form/modal/confirm-modal/confirm-modal";

@Component({
  selector: 'app-inward',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterModule, SmartContainerComponent, FormInputComponent, AlertModalComponent, ClearConfirmModalComponent, ConfirmModalComponent],
  providers: [DecimalPipe],
  templateUrl: './inward.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})

export class InwardComponent implements OnInit {
  inwardForm: FormGroup;
  materials: InwardMaterial[] = [];
  projects: { value: string; label: string }[] = [];
  sites: { value: string; label: string }[] = [];
  supplierOptions: { value: string; label: string }[] = [];
  refNoOptions: { value: string; label: string }[] = [];
  editSelectedNo: string = '';

  typeOptions = [
    { value: 'P', label: 'Against PO' },
    { value: 'O', label: 'Against Rental WO' },
    { value: 'R', label: 'Against Request' },
  ];

  purchaseTypeOptions = [
    { value: 'CR', label: 'CREDIT' },
    { value: 'CA', label: 'CASH' }
  ];

  projectsLoading = false;
  sitesLoading = false;
  refNosLoading = false;

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Materials',
    breadcrumbSuffix: 'Inward',
    rightButtonText: 'List',
    redirectURL: '/inward-list',
    skipValidation: true
  };

  originalProjects: any[] = [];
  originalSites: any[] = [];
  originalRefNos: any[] = [];
  originalSuppliers: any[] = [];

  isEditMode: boolean = false;
  isFromPending: boolean = false;
  maxDate: string = this.getCurrentISTDate();
  updateId: number | null = null;
  editInwType: string = '';

  pendingProjectId: number = 0;
  pendingSiteId: number = 0;
  pendingSupplierId: number = 0;
  private expandedMaterials = new Set<any>();


  // ============================================================================
  // PROPERTIES - Image Modal
  // ============================================================================
  showInwardImageModal: boolean = false;
  inwardImages: { id: number; name: string; url: string }[] = [];
  inwardImagesLoading: boolean = false;
  inwardImagesError: string | null = null;

  showImageViewerModal: boolean = false;
  selectedImageUrl: string = '';
  selectedImageName: string = '';

  newUploadedFiles: File[] = [];
  newUploadPreviews: string[] = [];

  showDeleteImageConfirm: boolean = false;
  deleteImageConfirmStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  deleteImageErrorMessage: string = '';
  private pendingDeleteImage: { id: number; name: string; url: string } | null = null;

  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};
  materialErrors: { [key: number]: boolean } = {};

  constructor(
    private fb: FormBuilder,
    private inwardService: InwardService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private route: ActivatedRoute,
    private successModalService: SuccessModalService,
    private ngZone: NgZone,
    private decimalPipe: DecimalPipe,
    private authService: AuthService,
    @Inject(LOCALE_ID) private locale: string
  ) {

    this.inwardForm = this.fb.group({
      grnNo: ['Loading...', Validators.required],
      projectName: ['', Validators.required],
      type: ['', Validators.required],
      dcNo: ['0'],
      invoiceNo: ['0'],
      grnDate: [this.getCurrentISTDate(), Validators.required],
      siteName: ['', Validators.required],
      refNo: [''],
      gateEntryNo: [''],
      dcDate: [this.getCurrentISTDate()],
      invoiceDate: [this.getCurrentISTDate()],
      grnTime: [this.getCurrentISTTime()],
      supplierName: ['', Validators.required],
      manualInwardNo: ['0'],
      purchaseType: ['CR'],
      vehicleNo: [''],
      driverName: [''],
      testReportsAttached: [false],
      freightCharges: [null],
      labourCharges: [null],
      roundOff: [null],
      netAmount: [0],
      remarks: [''],
      receivedBy: [{ value: this.authService.getEmployeeName(), disabled: true }],
    });
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      const id = params['id'];
      const type = params['type'];
      const mode = params['mode'];

      if (id) {
        this.isEditMode = true;
        this.updateId = +id;
        this.editInwType = type ? type.trim() : '';

        this.updateContainerConfigForEditMode();
        this.disableFieldsInEditMode();
        this.fetchProjectsThenInward();
      }
      else if (params['mode'] === 'inward-pending-wo' && params['woId']) {
        this.isFromPending = true;
        this.containerConfig = { ...this.containerConfig, redirectURL: '/inward-pending-wo' };
        this.disablePendingFields();
        this.generateNextGrnNo();
        this.fetchServerTime();
        this.fetchProjectsThenPendingWo(+params['woId']);
      }

      else if (params['fromPending'] === 'true' && params['poId']) {
        this.isFromPending = true;
        this.containerConfig = { ...this.containerConfig, redirectURL: '/inward-pending' };
        this.disablePendingFields();
        this.generateNextGrnNo();
        this.fetchServerTime();
        this.fetchInwardPending(+params['poId'], params['inwType']);
      }
      else {
        this.generateNextGrnNo();
        this.fetchProjects();
        this.fetchServerTime();
      }
    });

    if (!this.isFromPending) {
      this.fetchSuppliers();
    }
  }

  fetchProjectsThenPendingWo(woId: number): void {
    this.projectsLoading = true;
    this.inwardService.getProjects().subscribe({
      next: (res) => {
        if (res.success && res.result) {
          this.originalProjects = res.result;
          this.projects = res.result.map(p => ({ value: p.projectName, label: p.projectName }));
          this.fetchInwardPendingWo(woId);
        }
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => this.projectsLoading = false
    });
  }

  fetchInwardPending(poId: number, inwType: string): void {
    this.inwardService.getInwardPendingById(poId).subscribe({
      next: (res) => {
        if (res.success && res.result && res.result.length > 0) {
          const data = res.result;
          const header = data[0];
          const type = (inwType || 'P').trim();

          // Store IDs for use in constructPayload
          this.pendingProjectId = header.projectid || 0;
          this.pendingSiteId = header.siteid || 0;
          this.pendingSupplierId = header.supplierid || 0;

          // Populate option arrays so dropdowns can match and display the label
          if (header.ProjectName) {
            this.projects = [{ value: header.ProjectName, label: header.ProjectName }];
          }
          if (header.SiteName) {
            this.sites = [{ value: header.SiteName, label: header.SiteName }];
          }
          if (header.SupplierName) {
            this.supplierOptions = [{ value: header.SupplierName, label: header.SupplierName }];
          }

          // Set form values directly from API response — no extra API calls needed
          this.inwardForm.patchValue({
            projectName: header.ProjectName || '',
            siteName: header.SiteName || '',
            supplierName: header.SupplierName || '',
            type: type,
            purchaseType: header.PurchaseType || 'CR'
          });

          // Populate refNo dropdown with the single PO entry
          if (header.PurOrdMasId && header.PurchaseOrdNo) {
            this.originalRefNos = [{ Id: header.PurOrdMasId, No: header.PurchaseOrdNo }];
            this.refNoOptions = [{ value: header.PurOrdMasId.toString(), label: header.PurchaseOrdNo }];
            this.inwardForm.patchValue({ refNo: header.PurOrdMasId.toString() }, { emitEvent: false });
          }

          this.materials = data.map((d: any, index: number) => ({
            sno: index + 1,
            itemId: d.MaterialId,
            itemName: (d.MaterialName || '').trim(),
            unit: (d.UnitName || '').trim(),
            scaleId: d.UnitId,
            poQty: d.poqty || 0,
            balQty: d.balqty || 0,
            rate: d.rate || 0,
            inwardQty: '0.00',
            amount: 0,
            qtyPlus: d.addQty || 0,
            qtyMinus: d.lessQty || 0,
            isChecked: true,
            loadDetId: d.PurOrdDetId
          }));

          this.calculatenetAmount();
          this.cdr.detectChanges();
        }
      },
      error: (err) => console.error('Error fetching pending inward:', err)
    });
  }


  // ============================================================================
  // METHODS - Image Uploader
  // ============================================================================

  onImageFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const files = Array.from(input.files);

    files.forEach(file => {
      // Avoid duplicates by name+size
      const alreadyAdded = this.newUploadedFiles.some(
        f => f.name === file.name && f.size === file.size
      );
      if (alreadyAdded) return;

      this.newUploadedFiles.push(file);

      // Generate preview
      const reader = new FileReader();
      reader.onload = (e) => {
        this.newUploadPreviews.push(e.target?.result as string);
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);
    });

    // Reset input so same file can be re-selected if removed
    input.value = '';
    this.cdr.detectChanges();
  }

  removeNewUploadedFile(index: number): void {
    this.newUploadedFiles.splice(index, 1);
    this.newUploadPreviews.splice(index, 1);
    this.cdr.detectChanges();
  }

  clearNewUploadedFiles(): void {
    this.newUploadedFiles = [];
    this.newUploadPreviews = [];
  }

  fetchInwardPendingWo(woId: number): void {
    this.inwardService.getInwardPendingWoById(woId).subscribe({
      next: (res) => {
        if (res.success && res.result && res.result.length > 0) {
          const header = res.result[0];

          if (header.projectid) {
            const proj = this.originalProjects.find(p => p.id === header.projectid);
            if (proj) this.inwardForm.patchValue({ projectName: proj.projectName });
          }

          if (header.projectid && header.siteid) {
            this.fetchSitesAndSetValue(header.projectid, header.siteid);
          }

          const type = 'O'; // WO is always Against Rental WO

          if (header.supplierid) {
            const setSupplier = () => {
              const supp = this.originalSuppliers.find(s => s.id === header.supplierid);
              if (supp) {
                this.inwardForm.patchValue({ supplierName: supp.supplierName });
                this.triggerRefNoFetch(header.projectid, header.siteid, header.supplierid, type, header.WorkOrdId);
              }
            };

            if (this.originalSuppliers.length > 0) {
              setSupplier();
            } else {
              this.inwardService.getAllSuppliers().subscribe(sRes => {
                if (sRes.success && sRes.response) {
                  this.originalSuppliers = sRes.response;
                  this.supplierOptions = sRes.response.map(s => ({
                    value: s.supplierName,
                    label: s.supplierName
                  }));
                  setSupplier();
                }
              });
            }
          }

          this.inwardForm.patchValue({
            type: type,
            purchaseType: header.PurchaseType || 'CR'
          });

          // Fetch details
          this.inwardService.getInwardPendingWoDetById(woId).subscribe({
            next: (detRes) => {
              if (detRes.success && detRes.result && detRes.result.length > 0) {
                this.materials = detRes.result.map((d: any, index: number) => ({
                  sno: index + 1,
                  itemId: d.Materialid,
                  itemName: (d.MaterialName || '').trim(),
                  unit: (d.ScaleName || '').trim(),
                  scaleId: d.ScaleID,
                  poQty: d.WoQty || 0,
                  balQty: d.balqty || 0,
                  rate: d.rate || 0,
                  inwardQty: '0.00',
                  amount: 0,
                  qtyPlus: 0,
                  qtyMinus: 0,
                  isChecked: true,
                  loadDetId: d.WorkOrdDetId || 0
                }));
                this.calculatenetAmount();
                this.cdr.detectChanges();
              }
            }
          });
        }
      },
      error: (err) => console.error('Error fetching pending WO inward:', err)
    });
  }


  // ============================================================================
  // METHODS - Image Modal
  // ============================================================================

  openInwardImageModal(): void {
    // Only works in edit mode where updateId exists
    if (!this.updateId) {
      this.showAlert('Images are available only after saving the inward.');
      return;
    }

    this.showInwardImageModal = true;
    this.inwardImages = [];
    this.inwardImagesError = null;
    this.inwardImagesLoading = true;
    this.cdr.detectChanges();

    this.inwardService.getInwardImages(this.updateId).subscribe({
      next: (response: any[]) => {
        this.inwardImages = Array.isArray(response) ? response : [];
        this.inwardImagesLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.inwardImagesError = 'Failed to load images. Please try again.';
        this.inwardImagesLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  closeInwardImageModal(): void {
    this.showInwardImageModal = false;
    this.inwardImages = [];
    this.inwardImagesError = null;
    this.cdr.detectChanges();
  }

  deletingImageId: number | null = null;

  // Replace deleteInwardImage with these two methods:
  deleteInwardImage(img: { id: number; name: string; url: string }, event: Event): void {
    event.stopPropagation();
    this.pendingDeleteImage = img;
    this.deleteImageConfirmStatus = 'idle';
    this.deleteImageErrorMessage = '';
    this.showDeleteImageConfirm = true;
    this.cdr.detectChanges();
  }

  confirmDeleteImage(): void {
    if (!this.pendingDeleteImage) return;
    const img = this.pendingDeleteImage;

    this.deleteImageConfirmStatus = 'processing';
    this.cdr.detectChanges();

    this.inwardService.deleteInwardImage(img.id).subscribe({
      next: () => {
        this.inwardImages = this.inwardImages.filter(i => i.id !== img.id);
        this.deleteImageConfirmStatus = 'success';
        this.deletingImageId = null;
        this.pendingDeleteImage = null;
        this.cdr.detectChanges();
      },
      error: () => {
        this.deleteImageConfirmStatus = 'error';
        this.deleteImageErrorMessage = 'Failed to delete image. Please try again.';
        this.deletingImageId = null;
        this.cdr.detectChanges();
      }
    });
  }

  cancelDeleteImage(): void {
    this.showDeleteImageConfirm = false;
    this.deleteImageConfirmStatus = 'idle';
    this.pendingDeleteImage = null;
    this.cdr.detectChanges();
  }

  // openImageViewer(img: { id: number; name: string; url: string }): void {
  //   this.selectedImageUrl = img.url;
  //   this.selectedImageName = img.name;
  //   this.showImageViewerModal = true;
  //   this.cdr.detectChanges();
  // }

  openImageViewer(img: { id: number; name: string; url: string }): void {
    window.open(img.url, '_blank');
  }

  closeImageViewer(): void {
    this.showImageViewerModal = false;
    this.selectedImageUrl = '';
    this.selectedImageName = '';
    this.cdr.detectChanges();
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="%23d1d5db" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
  }

  triggerRefNoFetch(projectId: number, siteId: number, supplierId: number, type: string, targetRefId: number): void {
    this.refNosLoading = true;
    this.inwardService.getNos(projectId, siteId, supplierId, type).subscribe({
      next: (res) => {
        let data = [];
        if (res?.result?.value?.result) {
          data = res.result.value.result;
        } else if (res?.result?.result) {
          data = res.result.result;
        } else if (Array.isArray(res?.result)) {
          data = res.result;
        }

        if (data) {
          this.originalRefNos = data;
          this.refNoOptions = data
            .filter((item: any) => (item.id || item.Id) !== 0 && (item.no || item.No) !== '--SELECT--')
            .map((item: any) => ({
              value: (item.id || item.Id || item.no || item.No).toString(),
              label: (item.no || item.No || '').trim()
            }));

          const exists = this.refNoOptions.some(opt => opt.value == targetRefId.toString());
          if (exists) {
            this.inwardForm.patchValue({ refNo: targetRefId.toString() }, { emitEvent: false });
          }
        }
        this.refNosLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.refNosLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  fetchServerTime(): void {
    this.inwardService.getServerDate().subscribe({
      next: (serverDate) => {
        const istDate = serverDate.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
        const istTime = serverDate.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false });

        this.inwardForm.patchValue({
          grnDate: istDate,
          dcDate: istDate,
          invoiceDate: istDate,
          grnTime: istTime
        });
      },
      error: (err) => console.error('Failed to fetch server time', err)
    });
  }

  // allowNumbersOnly(event: KeyboardEvent) {
  //   const charCode = event.which || event.keyCode;
  //   // Allow digits (48-57) and decimal point (46)
  //   if ((charCode < 48 || charCode > 57) && charCode !== 46) {
  //     event.preventDefault();
  //   }
  // }

  allowNumbersOnly(event: KeyboardEvent) {
    const charCode = event.which || event.keyCode;
    if ((charCode < 48 || charCode > 57) && charCode !== 46) {
      event.preventDefault();
    }
  }


  allowSignedNumbersOnly(event: KeyboardEvent) {
    const charCode = event.which || event.keyCode;
    const input = event.target as HTMLInputElement;

    if (charCode === 45) {
      if (input.selectionStart === 0 && input.value.indexOf('-') === -1) {
        return;
      }
      event.preventDefault();
      return;
    }

    if ((charCode < 48 || charCode > 57) && charCode !== 46) {
      event.preventDefault();
    }
  }

  updateContainerConfigForEditMode(): void {
    this.containerConfig = {
      ...this.containerConfig,
      rightButtonText: 'List',
      redirectURL: '/inward-list'
    };
  }

  disablePendingFields(): void {
    this.inwardForm.get('projectName')?.disable();
    this.inwardForm.get('siteName')?.disable();
    this.inwardForm.get('supplierName')?.disable();
    this.inwardForm.get('type')?.disable();
    this.inwardForm.get('refNo')?.disable();
  }

  fetchProjectsThenInward(): void {
    this.projectsLoading = true;
    this.inwardService.getProjects().subscribe({
      next: (res) => {
        if (res.success && res.result) {
          this.originalProjects = res.result;
          this.projects = res.result.map(p => ({ value: p.projectName, label: p.projectName }));
          if (this.updateId) {
            this.fetchInwardById(this.updateId, this.editInwType);
          }
        }
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => this.projectsLoading = false
    });
  }

  private parseDateToISO(dateStr: string | null | undefined): string {
    if (!dateStr) return '';
    if (dateStr.includes('T')) return dateStr.split('T')[0];
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;

    // Handle "dd-MMM-yyyy" format explicitly
    const ddMMMyyy = /^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/;
    const match = dateStr.match(ddMMMyyy);
    if (match) {
      const months: { [key: string]: string } = {
        Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06',
        Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12'
      };
      const day = match[1].padStart(2, '0');
      const month = months[match[2]] || '01';
      const year = match[3];
      return `${year}-${month}-${day}`;
    }

    // Fallback
    const parsed = new Date(dateStr);
    if (!isNaN(parsed.getTime())) {
      const y = parsed.getFullYear();
      const m = String(parsed.getMonth() + 1).padStart(2, '0');
      const d = String(parsed.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
    return dateStr;
  }
  fetchInwardById(id: number, type?: string): void {
    this.inwardService.getInwardMasById(id).subscribe({
      next: (res) => {
        let data = res.result;
        if (Array.isArray(data) && data.length > 0) {
          data = data[0];
        }
        if (data) {
          const inwType = (data.inwType || data.InwType || '').trim() || 'P';

          this.inwardForm.patchValue({
            grnNo: data.inwardNo,
            inwardNo: data.inwardNo,
            entryDate: this.parseDateToISO(data.entryDate),
            grnDate: this.parseDateToISO(data.entryDate),
            grnTime: data.entryTime || this.getCurrentISTTime(),
            type: inwType,
            dcNo: data.dcNo,
            dcDate: this.parseDateToISO(data.DcDate),
            invoiceNo: data.invoiceNo,
            invoiceDate: this.parseDateToISO(data.invoiceDate),
            manualInwardNo: data.manualInwNo,
            purchaseType: data.PurType ? data.PurType.trim() : 'CR',
            vehicleNo: data.vechileName,
            driverName: data.driverName,
            remarks: data.remarks,
            freightCharges: data.freightCharges,
            labourCharges: data.labourCharges ?? data.LabourCharges ?? 0,
            roundOff: data.roundOff,
            netAmount: data.netAmount,
            testReportsAttached: data.rptattached === 'Y' || data.rptattached === true,
            refNo: ''
          });
          this.formatChargeFieldsOnLoad();



          if (data.ProjectID || data.projectID) {
            const projectId = data.ProjectID || data.projectID;
            const siteId = data.siteID || data.SiteID;
            const proj = this.originalProjects.find(p => p.id === projectId);
            if (proj) {
              this.inwardForm.patchValue({ projectName: proj.projectName });
              this.fetchSitesAndSetValue(projectId, siteId);
            }
          }

          if (data.supplierID || data.SupplierID) {
            const supplierId = data.SupplierID || data.supplierID;
            const supp = this.originalSuppliers.find(s => s.id === supplierId);
            if (supp) {
              this.inwardForm.patchValue({ supplierName: supp.supplierName });
            }
          }

          let refId = 0;
          if (inwType === 'P') refId = data.purOrdMasId;
          else if (inwType === 'O') refId = data.WorkOrdMasId || data.workOrdMasId;
          else if (inwType === 'R') refId = data.ReqOrdMasId || data.reqOrdMasId;

          if (this.isEditMode) {
            // In edit mode: skip GetNo API — just populate the dropdown with the saved value directly
            if (refId) {
              const label = (
                data.SelectedNo || data.selectedNo ||
                (inwType === 'P' ? data.purOrdMasNo :
                  inwType === 'O' ? data.workOrdMasNo :
                    inwType === 'R' ? data.reqOrdMasNo :
                      `Ref #${refId}`)
              ) || '';
              this.editSelectedNo = label.trim();
              this.refNoOptions = [{ value: refId.toString(), label: label.trim() }];
              this.inwardForm.patchValue({ refNo: refId.toString() }, { emitEvent: false });
              this.inwardForm.get('refNo')?.disable({ emitEvent: false });
            }
            this.cdr.detectChanges();
          } else if (data.projectID && data.siteID && data.supplierID && inwType) {
            this.inwardService.getNos(data.projectID, data.siteID, data.supplierID, inwType).subscribe({
              next: (res) => {
                let refData = [];
                if (res?.result?.value?.result) {
                  refData = res.result.value.result;
                } else if (res?.result?.result) {
                  refData = res.result.result;
                } else if (Array.isArray(res?.result)) {
                  refData = res.result;
                }

                if (refData) {
                  this.originalRefNos = refData;
                  this.refNoOptions = refData
                    .filter((item: any) => (item.id || item.Id) !== 0 && (item.no || item.No) !== '--SELECT--')
                    .map((item: any) => ({
                      value: (item.id || item.Id || item.no || item.No).toString(),
                      label: (item.no || item.No || '').trim()
                    }));
                  if (refId) {
                    const exists = this.refNoOptions.some(opt => opt.value == refId.toString());
                    this.inwardForm.patchValue({ refNo: refId.toString() }, { emitEvent: false });

                    if (!exists) {
                      const fallbackLabel =
                        data.selectedNo ||
                        (inwType === 'P' ? data.purOrdMasNo :
                          inwType === 'O' ? data.workOrdMasNo :
                            inwType === 'R' ? data.reqOrdMasNo :
                              `Ref #${refId}`);

                      this.refNoOptions.push({
                        value: refId.toString(),
                        label: (fallbackLabel || '').trim()
                      });
                    }
                  }
                }
                this.cdr.detectChanges();
              }
            });
          }

          // 2nd API: Get table/detail data
          this.inwardService.getInwardDetById(id, inwType).subscribe({
            next: (detRes) => {
              let detData = detRes.result;
              if (!Array.isArray(detData)) detData = [];
              const seenItems = new Map<number, any>();
              for (const row of detData) {
                const key = row.itemid;
                if (!seenItems.has(key) || (!seenItems.get(key).InwardDetId && row.InwardDetId)) {
                  seenItems.set(key, row);
                }
              }
              detData = Array.from(seenItems.values());

              this.materials = detData.map((link: any, index: number) => ({
                sno: index + 1,
                itemId: link.itemid,
                itemName: link.item || `Item ID: ${link.itemid}`,
                unit: link.Unit ? link.Unit.toString() : 'Nos',
                scaleId: link.ScaleID || link.Unit || 0,
                poQty: link.poqty || 0,
                balQty: link.balqty || 0,
                inwardQty: String(link.qty || link.InwardQty || 0),
                rate: link.rate,
                amount: link.amount,
                qtyPlus: 0,
                qtyMinus: 0,
                isChecked: true,
                id: link.InwardDetId || 0,
                loadDetId: link.id || 0
              }));

              // Auto-calculate qtyPlus/qtyMinus for each row on load (same logic as user typing qty)
              this.materials.forEach(m => this.calculateItemAmount(m));
              this.cdr.detectChanges();
            },
            error: () => {
              this.cdr.detectChanges();
            }
          });
        }
        if (this.isEditMode) {
          this.disableFieldsInEditMode();
        }
        this.cdr.detectChanges();
      },
      error: () => {
      }
    });
  }

  fetchSitesAndSetValue(projectId: number, siteId: number): void {
    this.sitesLoading = true;
    this.inwardService.getSitesByProject(projectId).subscribe({
      next: (res) => {
        if (res.success && res.result) {
          this.originalSites = res.result;
          this.sites = res.result.map(s => ({ value: s.siteName, label: s.siteName }));

          const site = this.originalSites.find(s => s.id === siteId);
          if (site) {
            this.inwardForm.patchValue({ siteName: site.siteName });
          }
        }
        this.sitesLoading = false;
        this.cdr.detectChanges();
      },
      error: () => this.sitesLoading = false
    });
  }

  getControl(name: string): any {
    return this.inwardForm.get(name);
  }

  formatCurrency(value: number | null | undefined): string {
    if (value === null || value === undefined) {
      return '0.00';
    }
    return this.decimalPipe.transform(value, '1.2-2', this.locale) || '0.00';
  }

  get formattedNetAmount(): string {
    const netAmount = this.inwardForm.get('netAmount')?.value || 0;
    return this.formatCurrency(netAmount);
  }

  getCurrentISTDate(): string {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  }

  getCurrentISTTime(): string {
    return new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false });
  }

  generateNextGrnNo(): void {
    if (this.isEditMode) return;
    this.inwardService.generateNextGrnNo().subscribe({
      next: (res) => {
        if (res.success) {
          this.inwardForm.patchValue({ grnNo: res.entryAutoNo });
          this.cdr.detectChanges();
        }
      }
    });
  }

  fetchProjects(): void {
    this.projectsLoading = true;
    this.inwardService.getProjects().subscribe({
      next: (res) => {
        if (res.success && res.result) {
          this.originalProjects = res.result;
          this.projects = res.result.map(p => ({ value: p.projectName, label: p.projectName }));
        }
        this.projectsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => this.projectsLoading = false
    });
  }

  fetchSuppliers(): void {
    this.inwardService.getAllSuppliers().subscribe({
      next: (res) => {
        if (res.success && res.response) {
          this.originalSuppliers = res.response;
          this.supplierOptions = res.response.map(s => ({ value: s.supplierName, label: s.supplierName }));
        }
      }
    });
  }

  onProjectChange(projectName: string): void {
    this.clearFieldError('projectName');
    const proj = this.originalProjects.find(p => p.projectName.trim() === projectName.trim());
    if (proj) {
      this.fetchSites(proj.id);
    } else {
      this.sites = [];
    }
    this.fetchRefNos();
  }

  fetchSites(projectId: number): void {
    this.sitesLoading = true;
    this.inwardService.getSitesByProject(projectId).subscribe({
      next: (res) => {
        if (res.success && res.result) {
          this.originalSites = res.result;
          this.sites = res.result.map(s => ({ value: s.siteName, label: s.siteName }));
        }
        this.sitesLoading = false;
        this.cdr.detectChanges();
      },
      error: () => this.sitesLoading = false
    });
  }

  onTypeChange(type: string): void {
    this.clearFieldError('type');
    if (type === 'P') {
      this.inwardForm.patchValue({ purchaseType: 'CR' });
    } else if (type === 'O' || type === 'R') {
      this.inwardForm.patchValue({ purchaseType: 'CR' });
    }
    // Clear refNo when type changes and fetch new options
    this.inwardForm.patchValue({ refNo: '' });
    this.materials = [];
    this.fetchRefNos();
  }

  onSiteChange(siteName: string): void {
    this.clearFieldError('siteName');
    this.fetchRefNos();
  }

  onSupplierChange(supplierName: string): void {
    this.clearFieldError('supplierName');
    this.fetchRefNos();
  }

  fetchRefNos(): void {
    const type = this.inwardForm.get('type')?.value;
    const projectName = this.inwardForm.get('projectName')?.value;
    const siteName = this.inwardForm.get('siteName')?.value;
    const supplierName = this.inwardForm.get('supplierName')?.value;
    const proj = this.originalProjects.find(p => p.projectName && projectName && p.projectName.trim() === projectName.trim());
    const site = this.originalSites.find(s => s.siteName && siteName && s.siteName.trim() === siteName.trim());
    const supp = this.originalSuppliers.find(s => s.supplierName && supplierName && s.supplierName.trim() === supplierName.trim());

    // All 4 parameters required: project, site, supplier, type
    if (proj && site && supp && type && type.trim() !== '') {
      this.refNosLoading = true;
      this.inwardService.getNos(proj.id, site.id, supp.id, type).subscribe({
        next: (res) => {
          let data = [];
          if (res?.result?.value?.result) {
            data = res.result.value.result;
          } else if (res?.result?.result) {
            data = res.result.result;
          } else if (Array.isArray(res?.result)) {
            data = res.result;
          }

          if (data) {
            this.originalRefNos = data;
            this.refNoOptions = data
              .filter((item: any) => (item.id || item.Id) !== 0 && (item.no || item.No) !== '--SELECT--')
              .map((item: any) => ({
                value: (item.id || item.Id || item.no || item.No).toString(),
                label: (item.no || item.No || '').trim()
              }));
          } else {
            this.refNoOptions = [];
          }

          this.refNosLoading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.refNosLoading = false;
          this.refNoOptions = [];
          this.cdr.detectChanges();
        }
      });
    } else {
      this.refNoOptions = [];
      this.cdr.detectChanges();
    }
  }

  onRefNoChange(refNo: string): void {
    this.clearFieldError('refNo');
    const type = this.inwardForm.get('type')?.value || '';
    if (refNo && type) {
      this.inwardService.getLoadDetails(refNo, type).subscribe({
        next: (res) => {
          let data = [];

          if (res?.success && res?.result) {
            data = res.result;
          } else if (res?.result && Array.isArray(res.result)) {
            data = res.result;
          } else if (res?.result?.value?.result) {
            data = res.result.value.result;
          }
          if (data && data.length > 0) {
            const mappedMaterials = data.map((item: any) => ({
              itemId: item.itemid || item.itemId,
              itemName: item.itemName,
              unit: item.ScaleName || item.scaleName || 'Nos',
              scaleId: item.ScaleID || item.scaleId || 0,
              poQty: item.poQty || 0,
              balQty: item.balQty || 0,
              rate: item.rate || 0,
              amount: item.amount || 0,
              addQty: item.qtyPlus || 0,
              lessQty: item.qtyMinus || 0,
              loadDetId: item.ReqOrdDetId || item.PurOrdDetId || item.WorkOrdDetId || item.Pur_ord_det_id || item.id || 0,
            }));
            this.mapMaterialsToTable(mappedMaterials);
          } else {
            this.materials = [];
          }
          this.cdr.detectChanges();
        },
        error: () => {
          this.materials = [];
          this.cdr.detectChanges();
        }
      });
    } else {
      this.materials = [];
      this.cdr.detectChanges();
    }
  }

  mapMaterialsToTable(apiMaterials: any[]): void {
    this.materials = apiMaterials.map((m: any, index: number) => ({
      sno: index + 1,
      itemId: m.itemId,
      itemName: m.itemName,
      unit: m.unit,
      scaleId: m.scaleId || 0,
      poQty: m.poQty || 0,
      balQty: m.balQty || 0,
      rate: m.rate || 0,
      inwardQty: '0',
      amount: 0,
      qtyPlus: 0,
      qtyMinus: 0,
      isChecked: false,
      loadDetId: m.loadDetId || 0
    }));
    this.calculatenetAmount();
  }

  // Method to toggle material expansion
  toggleMaterialExpand(item: any): void {
    if (this.expandedMaterials.has(item)) {
      this.expandedMaterials.delete(item);
    } else {
      this.expandedMaterials.add(item);
    }
  }

  // Method to check if material is expanded
  isMaterialExpanded(item: any): boolean {
    return this.expandedMaterials.has(item);
  }

  calculateItemAmount(item: InwardMaterial): void {
    const inwardQty = Number(item.inwardQty) || 0;
    const balQty = item.balQty || 0;

    item.amount = inwardQty * (item.rate || 0);

    if (inwardQty > balQty) {
      item.qtyPlus = inwardQty - balQty;
      item.qtyMinus = 0;
    } else if (inwardQty < balQty) {
      item.qtyMinus = balQty - inwardQty;
      item.qtyPlus = 0;
    } else {
      item.qtyPlus = 0;
      item.qtyMinus = 0;
    }

    this.calculatenetAmount();
  }

  getTotalInwardQty(): number {
    return this.materials.reduce((sum, item) => sum + (Number(item.inwardQty) || 0), 0);
  }

  getTotalAmount(): number {
    return this.materials.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  }

  calculatenetAmount(): void {
    const totalAmount = this.getTotalAmount();
    const freight = parseFloat(this.inwardForm.get('freightCharges')?.value) || 0;
    const labour = parseFloat(this.inwardForm.get('labourCharges')?.value) || 0;
    const roundOff = parseFloat(this.inwardForm.get('roundOff')?.value) || 0;
    const net = totalAmount + freight + labour + roundOff;
    this.inwardForm.patchValue({ netAmount: net }, { emitEvent: false });
  }

  clearForm(): void {
    this.clearNewUploadedFiles();

    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.materialErrors = {};
    this.inwardForm.reset({
      grnNo: this.inwardForm.get('grnNo')?.value,
      grnDate: this.getCurrentISTDate(),
      dcDate: this.getCurrentISTDate(),
      invoiceDate: this.getCurrentISTDate(),
      grnTime: this.getCurrentISTTime(),
      type: '',
      projectName: '',
      siteName: '',
      supplierName: '',
      refNo: '',
      dcNo: '0',
      invoiceNo: '0',
      manualInwardNo: '0',
      purchaseType: 'CR',
      saveAndAmendment: true,
      receivedBy: this.authService.getEmployeeName(),
      freightCharges: null,
      labourCharges: null,
      roundOff: null,
      netAmount: 0,
      remarks: ''
    });
    this.materials = [];
    this.sites = [];
    this.refNoOptions = [];
    this.cdr.detectChanges();
  }

  onCancel(): void {
    if (this.isFromPending) {
      const isWoPending = this.route.snapshot.queryParams['mode'] === 'inward-pending-wo';
      this.router.navigate([isWoPending ? '/inward-pending-wo' : '/inward-pending']);
    } else {
      this.router.navigate(['/inward-list']);
    }
  }

  onSave(): void {
    this.inwardForm.markAllAsTouched();
    this.cdr.detectChanges();

    this.fieldValidationErrors = {};
    this.validationErrors = {};

    const rawValue = this.inwardForm.getRawValue();

    const requiredFields = ['projectName', 'siteName', 'supplierName', 'type', 'refNo'];
    let hasErrors = false;

    requiredFields.forEach(field => {
      const value = rawValue[field];
      if (!value || value.toString().trim() === '') {
        this.fieldValidationErrors[field] = true;
        this.validationErrors[field] = this.getCustomErrorMessage(field);
        hasErrors = true;
      }
    });

    const dcNo = rawValue['dcNo'];
    const invoiceNo = rawValue['invoiceNo'];
    const isDcEmpty = !dcNo || dcNo.toString().trim() === '' || dcNo == '0';
    const isInvoiceEmpty = !invoiceNo || invoiceNo.toString().trim() === '' || invoiceNo == '0';

    if (isDcEmpty && isInvoiceEmpty) {
      this.fieldValidationErrors['dcNo'] = true;
      this.validationErrors['dcNo'] = 'Required';
      this.fieldValidationErrors['invoiceNo'] = true;
      this.validationErrors['invoiceNo'] = 'Required';
      hasErrors = true;
    }

    if (hasErrors) {
      this.cdr.detectChanges();
      this.scrollToTop();
      return;
    }

    if (this.materials.length === 0) {
      this.showAlert(
        this.isEditMode
          ? 'Update cannot be done without Material'
          : 'Material details are entered but not added to the list'
      );
      this.scrollToTop();
      return;
    }

    // Check if at least one row has qty > 0
    this.materialErrors = {};
    const hasAtLeastOneQty = this.materials.some(m => Number(m.inwardQty) > 0);

    if (!hasAtLeastOneQty) {
      this.materials.forEach((_, index) => {
        this.materialErrors[index] = true;
      });
      this.showAlert('Inward Qty cannot be zero');
      this.cdr.detectChanges();
      return;
    }

    this.materialErrors = {};
    this.cdr.detectChanges();

    if (this.isEditMode) {
      this.updateInward();
    } else {
      this.createInward();
    }
  }

  getCustomErrorMessage(key: string): string {
    const map: { [key: string]: string } = {
      'projectName': ' Required',
      'siteName': ' Required',
      'supplierName': ' Required',
      'type': ' Required',
      'refNo': 'Required',
      'dcNo': ' Required',
      'invoiceNo': 'Required'
    };
    return map[key] || 'This field is required';
  }

  private scrollToTop(): void {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  clearFieldError(fieldName: string): void {
    if (this.fieldValidationErrors[fieldName]) {
      this.fieldValidationErrors[fieldName] = false;
    }
    if (this.validationErrors[fieldName]) {
      delete this.validationErrors[fieldName];
    }
    if (fieldName === 'dcNo' || fieldName === 'invoiceNo') {
      const dcNo = this.inwardForm.get('dcNo')?.value;
      const invoiceNo = this.inwardForm.get('invoiceNo')?.value;

      const isDcFilled = dcNo && dcNo.toString().trim() !== '' && dcNo != '0';
      const isInvoiceFilled = invoiceNo && invoiceNo.toString().trim() !== '' && invoiceNo != '0';

      if (isDcFilled) {
        this.fieldValidationErrors['invoiceNo'] = false;
        delete this.validationErrors['invoiceNo'];
        // Auto-set invoiceNo to "0" if it's empty
        if (!isInvoiceFilled) {
          this.inwardForm.patchValue({ invoiceNo: '0' }, { emitEvent: false });
        }
      }
      if (isInvoiceFilled) {
        this.fieldValidationErrors['dcNo'] = false;
        delete this.validationErrors['dcNo'];
        // Auto-set dcNo to "0" if it's empty
        if (!isDcFilled) {
          this.inwardForm.patchValue({ dcNo: '0' }, { emitEvent: false });
        }
      }
    }

    this.cdr.detectChanges();
  }

  clearMaterialError(index: number): void {
    const updated = { ...this.materialErrors };
    delete updated[index];
    this.materialErrors = updated;
    this.cdr.detectChanges();
  }

  hasMaterialError(index: number): boolean {
    return this.materialErrors[index] === true;
  }

  buildFormData(id: number): FormData {
    const p = this.constructPayload(id);
    const fd = new FormData();

    this.newUploadedFiles.forEach((file) => {
      fd.append('inwardImg', file, file.name);
    });
    fd.append('id', String(p.id ?? 0));
    fd.append('InwardNo', p.inwardNo ?? '');
    fd.append('InwType', p.inwType ?? '');
    fd.append('EntryDate', p.entryDate ?? '');
    fd.append('EntryTime', p.entryTime ?? '');
    fd.append('ProjectID', String(p.projectID ?? 0));
    fd.append('SiteID', String(p.siteID ?? 0));
    fd.append('SupplierID', String(p.supplierID ?? 0));
    fd.append('PurType', p.purType ?? '');
    fd.append('DcNo', p.dcNo ?? '');
    fd.append('DcDate', p.dcDate ?? '');
    fd.append('InvoiceNo', p.invoiceNo ?? '');
    fd.append('InvoiceDate', p.invoiceDate ?? '');
    fd.append('PurOrdMasId', String(p.purOrdMasId ?? 0));
    fd.append('WorkOrdMasId', String(p.workOrdMasId ?? 0));
    fd.append('ReqOrdMasId', String(p.reqOrdMasId ?? 0));
    fd.append('SelectedNo', p.selectedNo ?? '');
    fd.append('GateEntryId', String(p.gateEntryId ?? 0));
    fd.append('FreightCharges', String(p.freightCharges ?? 0));
    fd.append('LabourCharges', String(p.labourCharges ?? 0));
    fd.append('RoundOff', String(p.roundOff ?? 0));
    fd.append('NetAmount', String(p.netAmount ?? 0));
    fd.append('Rptattached', (p.rptattached ?? '').trim());
    fd.append('VechileName', p.vechileName ?? '');
    fd.append('DriverName', p.driverName ?? '');
    fd.append('ManualInwNo', p.manualInwNo ?? '');
    fd.append('Remarks', p.remarks ?? '');
    fd.append('CreatedBy', String(p.createdBy ?? 0));
    fd.append('CreatedDt', p.createdDt ?? new Date().toISOString());
    fd.append('ProjectName', p.projectName ?? '');
    fd.append('SiteName', p.siteName ?? '');
    fd.append('SupplierName', p.supplierName ?? '');
    fd.append('PurOrdMasNo', p.purOrdMasNo ?? '');
    fd.append('WorkOrdMasNo', p.workOrdMasNo ?? '');
    fd.append('ReqOrdMasNo', p.reqOrdMasNo ?? '');
    fd.append('CreatedName', p.createdName ?? '');
    fd.append('Financialyear', p.financialyear ?? '');
    (p.materialInwardMasLink ?? []).forEach((item: any, i: number) => {
      const prefix = `MaterialInwardMasLink[${i}]`;
      fd.append(`${prefix}.id`, String(item.id ?? 0));
      fd.append(`${prefix}.materialInwardMasID`, String(item.materialInwardMasID ?? 0));
      fd.append(`${prefix}.materialID`, String(item.materialID ?? 0));
      fd.append(`${prefix}.materialName`, String(item.materialName ?? ''));
      fd.append(`${prefix}.scaleID`, String(item.scaleID ?? 0));
      fd.append(`${prefix}.scaleName`, String(item.scaleName ?? ''));
      fd.append(`${prefix}.purOrdDetId`, String(item.purOrdDetId ?? 0));
      fd.append(`${prefix}.workOrdDetId`, String(item.workOrdDetId ?? 0));
      fd.append(`${prefix}.reqOrdDetId`, String(item.reqOrdDetId ?? 0));
      fd.append(`${prefix}.qty`, String(item.qty ?? 0));
      fd.append(`${prefix}.poQty`, String(item.poQty ?? 0));
      fd.append(`${prefix}.rate`, String(item.rate ?? 0));
      fd.append(`${prefix}.amount`, String(item.amount ?? 0));
      fd.append(`${prefix}.netAmount`, String(item.netAmount ?? 0));
      fd.append(`${prefix}.balQty`, String(item.balQty ?? 0));
      fd.append(`${prefix}.addQty`, String(item.addQty ?? 0));
      fd.append(`${prefix}.lessQty`, String(item.lessQty ?? 0));
      fd.append(`${prefix}.amdCheck`, String((item.amdCheck ?? 'N')).trim());
      fd.append(`${prefix}.discntAmount`, String(item.discntAmount ?? 0));
      fd.append(`${prefix}.discntPercentage`, String(item.discntPercentage ?? 0));
      fd.append(`${prefix}.vatPercentage`, String(item.vatPercentage ?? 0));
      fd.append(`${prefix}.vatAmout`, String(item.vatAmout ?? 0));
    });
    return fd;
  }

  createInward(): void {
    const payload = this.buildFormData(0);
    const isWoPending = this.route.snapshot.queryParams['mode'] === 'inward-pending-wo';
    const pendingRoute = isWoPending ? '/inward-pending-wo' : '/inward-pending';
    const redirectUrl = this.isFromPending ? pendingRoute : '/inward-list';
    this.inwardService.createInward(payload).subscribe({
      next: (res) => {
        const backendMessage = res?.message || res?.result || 'Inward created successfully';
        const success = res?.success || res?.message?.value?.success;

        if (success) {
          this.ngZone.run(() => {
            this.successModalService.show({
              // title: 'Inward Saved Successfully!',
              message: backendMessage,
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate([redirectUrl]),
              autoHideDuration: 2000,
              autoRedirectUrl: redirectUrl,
            });
            this.clearNewUploadedFiles();
          });
        } else {
          const errorMsg = res?.message?.value?.message || res?.message || 'Failed to save inward';
          this.showAlert(errorMsg);
        }
      },
      error: (err) => {
        const errorMsg = err?.error?.message?.value?.message || err?.error?.message || 'Error saving inward';
        this.showAlert(errorMsg);
      }
    });
  }

  updateInward(): void {
    const payload = this.buildFormData(this.updateId || 0);  // ← was constructPayload
    const isWoPending = this.route.snapshot.queryParams['mode'] === 'inward-pending-wo';
    const pendingRoute = isWoPending ? '/inward-pending-wo' : '/inward-pending';
    const redirectUrl = this.isFromPending ? pendingRoute : '/inward-list';

    this.inwardService.updateInward(this.updateId!, payload).subscribe({
      next: (res) => {
        const backendMessage = res?.message?.value?.message || res?.result || 'Inward updated successfully';
        const success = res?.success || res?.message?.value?.success;

        if (success) {
          this.ngZone.run(() => {
            this.successModalService.show({
              title: 'Inward Updated Successfully!',
              message: backendMessage,
              ctaText: 'Go to List Page',
              onCTA: () => this.router.navigate([redirectUrl]),
              autoHideDuration: 2000,
              autoRedirectUrl: redirectUrl,
            });
            this.clearNewUploadedFiles(); // ← added
          });
        } else {
          const errorMsg = res?.message?.value?.message || res?.message || 'Failed to update inward';
          this.showAlert(errorMsg);
        }
      },
      error: (err) => {
        const errorMsg = err?.error?.message?.value?.message || err?.error?.message || 'Error updating inward';
        this.showAlert(errorMsg);
      }
    });
  }

  constructPayload(id: number): any {
    const formValue = this.inwardForm.getRawValue();

    const proj = this.originalProjects.find(p =>
      p.projectName && formValue.projectName &&
      p.projectName.trim() === formValue.projectName.trim()
    );
    const site = this.originalSites.find(s =>
      s.siteName && formValue.siteName &&
      s.siteName.trim() === formValue.siteName.trim()
    );
    const supp = this.originalSuppliers.find(s =>
      s.supplierName && formValue.supplierName &&
      s.supplierName.trim() === formValue.supplierName.trim()
    );

    // In edit mode use the value stored from GetInwardMasById response directly
    let selectedNoValue = '';
    if (this.isEditMode) {
      selectedNoValue = this.editSelectedNo;
    } else {
      const selectedRefNo = this.originalRefNos.find((item: any) =>
        (item.id || item.Id)?.toString() === formValue.refNo?.toString()
      );
      selectedNoValue = selectedRefNo ? (selectedRefNo.no || selectedRefNo.No || '').trim() : '';
    }

    return {
      id: id,
      inwardNo: formValue.grnNo,
      selectedNo: selectedNoValue,
      inwType: formValue.type,
      entryDate: formValue.grnDate,
      entryTime: formValue.grnTime,
      projectID: proj?.id || this.pendingProjectId || 0,
      siteID: site?.id || this.pendingSiteId || 0,
      supplierID: supp?.id || this.pendingSupplierId || 0,
      purType: formValue.purchaseType,
      dcNo: formValue.dcNo,
      dcDate: formValue.dcDate,
      invoiceNo: formValue.invoiceNo,
      invoiceDate: formValue.invoiceDate ? `${formValue.invoiceDate}T00:00:00` : null,
      purOrdMasId: formValue.type === 'P' ? (Number(formValue.refNo) || 0) : 0,
      workOrdMasId: formValue.type === 'O' ? (Number(formValue.refNo) || 0) : 0,
      reqOrdMasId: formValue.type === 'R' ? (Number(formValue.refNo) || 0) : 0,
      gateEntryId: 0,
      freightCharges: formValue.freightCharges || 0.00,
      labourCharges: formValue.labourCharges || 0.00,
      roundOff: formValue.roundOff || 0.00,
      netAmount: formValue.netAmount || 0.00,
      rptattached: formValue.testReportsAttached ? "Y" : "N",
      vechileName: formValue.vehicleNo || "",
      driverName: formValue.driverName || "",
      manualInwNo: (!formValue.manualInwardNo || formValue.manualInwardNo === '0') ? '-' : String(formValue.manualInwardNo),
      remarks: formValue.remarks || "",
      createdBy: this.authService.getEmployeeId(),
      createdDt: new Date().toISOString(),
      projectName: null,
      siteName: null,
      supplierName: null,
      purOrdMasNo: null,
      workOrdMasNo: null,
      reqOrdMasNo: null,
      createdName: this.authService.getEmployeeName(),
      materialInwardMasLink: this.materials
        .filter(m => (Number(m.inwardQty) || 0) > 0)
        .map(m => ({
          id: m.id || 0,
          materialInwardMasID: id,
          purOrdDetId: formValue.type === 'P' ? (m.loadDetId || 0) : 0,
          workOrdDetId: formValue.type === 'O' ? (m.loadDetId || 0) : 0,
          reqOrdDetId: formValue.type === 'R' ? (m.loadDetId || 0) : 0,
          materialID: m.itemId,
          scaleID: m.scaleId || 0,
          // qty: m.inwardQty,
          qty: Number(m.inwardQty) || 0,
          rate: m.rate,
          amount: m.amount,
          balQty: m.balQty,
          discntAmount: 0.00,
          discntPercentage: 0.00,
          vatPercentage: 0.00,
          vatAmout: 0.00,
          addQty: m.qtyPlus || 0.00,
          lessQty: m.qtyMinus || 0.00,
          amdCheck: (m.qtyPlus || 0) > 0 ? "Y" : "N",
          netAmount: m.amount,
          materialName: m.itemName || '',
          scaleName: m.unit || '',
          poQty: m.poQty || 0
        }))
    };
  }

  showAlert(message: string): void {
    this.ngZone.run(() => {
      this.alertModalMessage = message;
      this.showAlertModal = true;
      this.cdr.detectChanges();
    });
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }

  isDcNoRequired(): boolean {
    const invoiceNo = this.inwardForm.get('invoiceNo')?.value;
    const isInvoiceFilled = invoiceNo && invoiceNo.toString().trim() !== '' && invoiceNo != '0';
    return !isInvoiceFilled; // DC is required only if Invoice is not filled
  }

  isInvoiceNoRequired(): boolean {
    const dcNo = this.inwardForm.get('dcNo')?.value;
    const isDcFilled = dcNo && dcNo.toString().trim() !== '' && dcNo != '0';
    return !isDcFilled; // Invoice is required only if DC is not filled
  }

  formatChargeFieldsOnLoad(): void {
    setTimeout(() => {
      const fields = ['freightCharges', 'labourCharges', 'roundOff'];
      fields.forEach(fieldName => {
        const value = this.inwardForm.get(fieldName)?.value;
        if (value !== null && value !== undefined) {
          const numValue = Number(value);
          if (!isNaN(numValue)) {
            const input = document.querySelector(`input[formcontrolname="${fieldName}"]`) as HTMLInputElement;
            if (input) {
              input.value = numValue.toFixed(2);
            }
          }
        }
      });
    }, 0);
  }

  onInwardQtyFocus(event: Event, item: InwardMaterial): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;

    // If field has value, select it
    if (input.value && input.value !== '0' && input.value !== '0.00') {
      input.select();
    } else {
      // Clear the field so user can type freely
      input.value = '';
      // item.inwardQty = '';
    }
  }

  showClearConfirm: boolean = false;

  onClearClick(): void {
    this.showClearConfirm = true;
  }

  onClearConfirmed(): void {
    this.showClearConfirm = false;
    this.clearForm();
  }

  onClearCancelled(): void {
    this.showClearConfirm = false;
  }
  onInwardQtyBlur(event: Event, item: InwardMaterial, index: number): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;

    const value = input.value.trim();

    if (value === '' || value === '.') {
      item.inwardQty = '0';
      input.value = '0.00';
    } else {
      const numValue = parseFloat(value);
      if (!isNaN(numValue)) {
        const roundedValue = Number(numValue.toFixed(2));
        item.inwardQty = roundedValue.toString();
        input.value = roundedValue.toFixed(2);
        if (roundedValue > 0) {
          this.clearMaterialError(index);
        }
      }
    }
    this.calculateItemAmount(item);
  }

  onDcNoFocus(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;

    // Clear if it's "0"
    if (input.value === '0') {
      input.value = '';
    }
  }

  onDcNoBlur(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;

    const value = input.value.trim();

    // Set back to "0" if empty
    if (value === '') {
      this.inwardForm.patchValue({ dcNo: '0' }, { emitEvent: false });
      input.value = '0';
    }
  }
  onInwardQtyInput(item: InwardMaterial, index: number): void {
    const qty = Number(item.inwardQty);
    if (qty > 0) {
      this.clearMaterialError(index);
    }
  }

  onInvoiceNoFocus(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;

    // Clear if it's "0"
    if (input.value === '0') {
      input.value = '';
    }
  }

  onInvoiceNoBlur(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;

    const value = input.value.trim();

    // Set back to "0" if empty
    if (value === '') {
      this.inwardForm.patchValue({ invoiceNo: '0' }, { emitEvent: false });
      input.value = '0';
    }
  }

  onManualInwardNoFocus(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;

    // Clear if it's "0"
    if (input.value === '0') {
      input.value = '';
    }
  }

  onManualInwardNoBlur(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;

    const value = input.value.trim();

    // Set back to "0" if empty
    if (value === '') {
      this.inwardForm.patchValue({ manualInwardNo: '0' }, { emitEvent: false });
      input.value = '0';
    }
  }

  onFreightChargesFocus(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;

    // Clear if it's "0.00" or "0"
    if (input.value === '0.00' || input.value === '0') {
      input.value = '';
    } else if (input.value) {
      // Select text if it has a value
      input.select();
    }
  }

  onFreightChargesBlur(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;

    const value = input.value.trim();

    if (value === '' || value === '.') {
      // Set back to 0.00 if empty
      this.inwardForm.patchValue({ freightCharges: 0 }, { emitEvent: false });
      input.value = '0.00';
    } else {
      // Round to 2 decimal places
      const numValue = parseFloat(value);
      if (!isNaN(numValue)) {
        const roundedValue = Number(numValue.toFixed(2));
        this.inwardForm.patchValue({ freightCharges: roundedValue }, { emitEvent: false });
        input.value = roundedValue.toFixed(2);
      } else {
        this.inwardForm.patchValue({ freightCharges: 0 }, { emitEvent: false });
        input.value = '0.00';
      }
    }
    this.calculatenetAmount();
  }

  onLabourChargesFocus(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;

    // Clear if it's "0.00" or "0"
    if (input.value === '0.00' || input.value === '0') {
      input.value = '';
    } else if (input.value) {
      // Select text if it has a value
      input.select();
    }
  }

  onLabourChargesBlur(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;

    const value = input.value.trim();

    if (value === '' || value === '.') {
      // Set back to 0.00 if empty
      this.inwardForm.patchValue({ labourCharges: 0 }, { emitEvent: false });
      input.value = '0.00';
    } else {
      const numValue = parseFloat(value);
      if (!isNaN(numValue)) {
        const roundedValue = Number(numValue.toFixed(2));
        this.inwardForm.patchValue({ labourCharges: roundedValue }, { emitEvent: false });
        input.value = roundedValue.toFixed(2);
      } else {
        this.inwardForm.patchValue({ labourCharges: 0 }, { emitEvent: false });
        input.value = '0.00';
      }
    }
    this.calculatenetAmount();
  }

  onRoundOffFocus(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;

    if (input.value === '0.00' || input.value === '0') {
      input.value = '';
    } else if (input.value) {
      input.select();
    }
  }

  onRoundOffBlur(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;

    const value = input.value.trim();

    if (value === '' || value === '.' || value === '-') {
      this.inwardForm.patchValue({ roundOff: 0 }, { emitEvent: false });
      input.value = '0.00';
    } else {
      const numValue = parseFloat(value);
      if (!isNaN(numValue)) {
        const roundedValue = Number(numValue.toFixed(2));
        this.inwardForm.patchValue({ roundOff: roundedValue }, { emitEvent: false });
        input.value = roundedValue.toFixed(2);
      } else {
        this.inwardForm.patchValue({ roundOff: 0 }, { emitEvent: false });
        input.value = '0.00';
      }
    }
    this.calculatenetAmount();
  }


  private disableFieldsInEditMode(): void {
    const fields = [
      'projectName', 'siteName', 'supplierName',
      'type', 'refNo', 'manualInwardNo', 'purchaseType'
    ];

    fields.forEach(field => {
      this.inwardForm.get(field)?.disable({ emitEvent: false });
    });
  }

}
