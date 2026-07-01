import { FormGroup } from '@angular/forms';
import { faTrashAlt } from '@fortawesome/free-solid-svg-icons';
import { SelectOption } from '../../../../shared/form/form-input/form-input';
import {
  ProjectData,
  SiteData,
  MaterialSubHeadData,
  MaterialData,
  SiteRequestIssueSlipItem,
  ModalMaterialData,
} from './site-request-issue-slip.interfaces';
import { SmartContainerConfig } from '../../../../wrappers/container/container';

export class SiteRequestIssueSlipState {

  // ─── Icons ───────────────────────────────────────────────────────────────
  icons = { trash: faTrashAlt };

  // ─── Container Config ─────────────────────────────────────────────────────
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Material',
    breadcrumbSuffix: 'Site Request Issue Slip',
    redirectURL: '/site-request-issue-slip-list',
    rightButtonText: 'List',
    hideCTA: true,
  };

  // ─── Form ─────────────────────────────────────────────────────────────────
  materialRequestForm!: FormGroup;
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  requestTypeOptions: SelectOption[] = [
    { value: '0', label: 'GENERAL MATERIAL' },
    { value: '1', label: 'ASSET MATERIAL' },
  ];

  // ─── Mode ─────────────────────────────────────────────────────────────────
  isEditMode: boolean = false;
  isVerificationMode: boolean = false;
  isApprovalMode: boolean = false;
  verificationReturnUrl: string = '/site-request-verification-pending';
  approvalReturnUrl: string = '/site-request-approval-pending';
  updateId: number | null = null;
  maxDate: string = '';
  fetchedVerifyById: number = 0;

  // ─── Alert ────────────────────────────────────────────────────────────────
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // ─── Dropdown Data - Projects ─────────────────────────────────────────────
  projectsLoading: boolean = false;
  originalProjects: ProjectData[] = [];
  projectOptions: SelectOption[] = [];

  // ─── Dropdown Data - Sites ────────────────────────────────────────────────
  sitesLoading: boolean = false;
  originalSites: SiteData[] = [];
  siteOptions: SelectOption[] = [];

  // ─── Dropdown Data - SubHeads ─────────────────────────────────────────────
  subHeadsLoading: boolean = false;
  originalSubHeads: MaterialSubHeadData[] = [];
  subHeadOptions: SelectOption[] = [];

  // ─── Dropdown Data - Materials ────────────────────────────────────────────
  materialsLoading: boolean = false;
  originalMaterials: MaterialData[] = [];
  materialOptions: SelectOption[] = [];

  // ─── Material Entry Fields (not in form) ──────────────────────────────────
  materialName: string = '';
  materialDescription: string = '';
  materialUnit: string = '';
  materialStockQty: string = '';
  materialQty: string = '';
  materialRemarks: string = '';
  materialEstBalQty: string = '0.00';
  displayQty: string = '';
  qtyValidated: boolean = false;

  // ─── Material Tracking IDs ────────────────────────────────────────────────
  currentMaterialId: number = 0;
  currentScaleId: number = 0;

  // ─── Materials Table ──────────────────────────────────────────────────────
  materials: SiteRequestIssueSlipItem[] = [];
  paginatedMaterials: SiteRequestIssueSlipItem[] = [];
  invalidMaterialNames: Set<string> = new Set();
  liveTableQtyErrors: { [materialName: string]: string } = {};

  // ─── Modal ────────────────────────────────────────────────────────────────
  showMaterialModal: boolean = false;
  materialSearchText: string = '';
  selectAllChecked: boolean = false;
  modalMaterials: ModalMaterialData[] = [];
  filteredModalMaterials: ModalMaterialData[] = [];
  modalMaterialsLoading: boolean = false;
  modalMaterialsError: string = '';

  // ─── Change Material Modal ────────────────────────────────────────────────
  showChangeMaterialModal: boolean = false;
  currentChangeMaterialName: string = '';
  selectedItemForChange: SiteRequestIssueSlipItem | null = null;

  // ─── Clear Confirm ────────────────────────────────────────────────────────
  showClearConfirm: boolean = false;

  // ─── Internal ─────────────────────────────────────────────────────────────
  searchTimeout: any = null;
}
