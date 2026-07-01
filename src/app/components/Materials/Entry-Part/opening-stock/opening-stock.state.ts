import { FormGroup } from '@angular/forms';
import { faTrashAlt } from '@fortawesome/free-solid-svg-icons';
import { SelectOption } from '../../../../shared/form/form-input/form-input';
import { SmartContainerConfig } from '../../../../wrappers/container/container';
import {
  ProjectData,
  SiteData,
  MaterialSubHeadData,
  MaterialData,
  OpeningStockMaterial,
  ModalMaterialData,
} from './opening-stock.interfaces';
import { MaterialHeadData } from './opening-stock.component';

export class OpeningStockState {

  // ─── Icons ────────────────────────────────────────────────────────────────
  icons = { trash: faTrashAlt };

  // ─── Container Config ─────────────────────────────────────────────────────
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Material',
    breadcrumbSuffix: 'Opening Stock',
    redirectURL: '/opening-stock-list',
    rightButtonText: 'List',
    hideCTA: true,
  };

  // ─── Form ─────────────────────────────────────────────────────────────────
  openingStockForm!: FormGroup;
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  // ─── Mode ─────────────────────────────────────────────────────────────────
  isEditMode: boolean = false;
  updateId: number | null = null;
  maxDate: string = '';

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

  // ─── Dropdown Data - Material Heads ──────────────────────────────────────
  materialHeadsLoading: boolean = false;
  originalMaterialHeads: MaterialHeadData[] = [];
  materialHeadOptions: SelectOption[] = [];

  // ─── Dropdown Data - Materials ────────────────────────────────────────────
  materialsLoading: boolean = false;
  originalMaterials: MaterialData[] = [];
  materialOptions: SelectOption[] = [];

  // ─── Material Entry Fields ────────────────────────────────────────────────
  materialName: string = '';
  materialUnit: string = '';
  materialStockQty: string = '';
  materialRateQty: string = '';
  displayStockQty: string = '';
  displayRateQty: string = '';
  stockQtyValidated: boolean = false;

  // ─── Material Tracking IDs ────────────────────────────────────────────────
  currentMaterialUnitId: number = 0;
  currentMaterialId: number = 0;

  // ─── Materials Table ──────────────────────────────────────────────────────
  materials: OpeningStockMaterial[] = [];
  paginatedMaterials: OpeningStockMaterial[] = [];
  invalidMaterialNames: Set<string> = new Set();

  // ─── Modal ────────────────────────────────────────────────────────────────
  showMaterialModal: boolean = false;
  materialSearchText: string = '';
  selectAllChecked: boolean = false;
  modalMaterials: ModalMaterialData[] = [];
  modalMaterialsLoading: boolean = false;
  modalMaterialsError: string = '';

  // ─── Internal ─────────────────────────────────────────────────────────────
  searchTimeout: any = null;
  validationTimeout: any = null;
}
