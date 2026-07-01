import { FormGroup } from '@angular/forms';
import { faTrashAlt } from '@fortawesome/free-solid-svg-icons';
import { SelectOption } from '../../../../shared/form/form-input/form-input';
import {
  ProjectData,
  SiteData,
  MaterialSubHeadData,
  MaterialData,
  MaterialRequestItem,
  ModalMaterialData,
  Level3MrnItem,
} from './material-request.interfaces';
import {
  SmartContainerConfig,
} from '../../../../wrappers/container/container';

export class MaterialRequestState {
  // ─── Icons ───────────────────────────────────────────────────────────────
  icons = { trash: faTrashAlt };

  // ─── Container Config ─────────────────────────────────────────────────────
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Material',
    breadcrumbSuffix: 'Material Request',
    redirectURL: '/material-request-list',
    rightButtonText: 'List',
    hideCTA: true,
  };

  isSubmitting: boolean = false;
  
  // ─── Form ─────────────────────────────────────────────────────────────────
  materialRequestForm!: FormGroup;
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  requestDetails: any = null;

  requestTypeOptions: SelectOption[] = [
    { value: '0', label: 'GENERAL ITEMS' },
    { value: '1', label: 'ASSET MATERIALS' },
  ];

  // ─── Mode ─────────────────────────────────────────────────────────────────
  isEditMode: boolean = false;
  isFromStoreTransfer: boolean = false;
  updateId: number | null = null;
  maxDate: string = '';

  showBalQty: boolean = false;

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
  materialBalanceQty: string = '0.00';
  displayQty: string = '';
  qtyValidated: boolean = false;

  // ─── Material Tracking IDs ────────────────────────────────────────────────
  currentMaterialId: number = 0;
  currentScaleId: number = 0;

  // ─── Materials Table ──────────────────────────────────────────────────────
  materials: MaterialRequestItem[] = [];
  paginatedMaterials: MaterialRequestItem[] = [];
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

  // ─── BOQ Flow ─────────────────────────────────────────────────────────────
  transferTypeOptions: SelectOption[] = [
    { value: '0', label: 'Direct' },
    { value: '1', label: 'Against BOQ' },
  ];
  showBoqItemsModal: boolean = false;
  showBoqViewModal: boolean = false;
  level3Items: Level3MrnItem[] = [];
  filteredLevel3Items: Level3MrnItem[] = [];
  level3ItemsLoading: boolean = false;
  boqSearchText: string = '';
  selectedBoqItems: Level3MrnItem[] = [];
  selectAllBoqChecked: boolean = false;

  // ─── Internal ─────────────────────────────────────────────────────────────
  searchTimeout: any = null;
}
