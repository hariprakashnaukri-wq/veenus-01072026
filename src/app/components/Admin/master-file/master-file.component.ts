import { Component, OnInit, ChangeDetectorRef, PLATFORM_ID, Inject, CUSTOM_ELEMENTS_SCHEMA, NgZone, ViewChild } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpClientModule, HttpErrorResponse } from '@angular/common/http';
import { Location } from '@angular/common';
import { FormInputComponent } from '../../../shared/form/form-input/form-input';
import { DataTableComponent, TableColumn } from '../../../shared/form/app-data-table/app-data-table';
import { SuccessModalService } from '../../../shared/form/modal/success-modal/SucessModalService';
import { SmartContainerComponent, SmartContainerConfig } from '../../../wrappers/container/container';
import { AlertModalComponent } from '../../../shared/form/modal/alert-modal/alert-modal';
import { environment } from '../../../../environment/environment';
import { StatusToggleComponent } from "../../../shared/form/status-toggle/status-toggle";
import { ClearConfirmModalComponent } from '../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';

// Interfaces
interface MasterItem {
  id?: number;
  sno?: number;
  name: string;
  active?: string;
  addLessType?: '+' | '-' | 'y' | string;
  createdBy?: number;
  createdDt?: string;
}

interface FormData {
  masterName: string;
  items: MasterItem[];
}

interface UIState {
  loading: boolean;
  entriesPerPage: number;
  currentPage: number;
  searchQuery: string;
  sort: {
    column: string;
    direction: 'asc' | 'desc';
  };
}

interface MasterConfig {
  fetchUrl: string;
  getByIdUrl: string;
  addUrl: string;
  updateUrl: string;
  deleteUrl: string;
  nameField: string;
  deleteMethod: 'DELETE' | 'POST';
  useAddOrUpdate?: boolean;
}

@Component({
  selector: 'app-master-file',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    FormInputComponent,
    DataTableComponent,
    SmartContainerComponent,
    AlertModalComponent,
    StatusToggleComponent,
    ClearConfirmModalComponent
  ],
  templateUrl: './master-file.component.html',
  styleUrl: './master-file.component.css'
})

export class MasterFileComponent implements OnInit {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent;
  // Configuration

  private readonly API_BASE_URL_WITH_PORT = `${environment.apiBaseUrl}/api/GenericMaster`;
  private readonly DEFAULT_CREATED_BY = 1;

  // Container configuration
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Admin',
    breadcrumbSuffix: 'Master File',
    redirectURL: '/admin/master-list',
    listRoute: '/admin/master-list',
    showRightButton: false,
    isListScreen: true, // Don't show default form container/buttons
    skipValidation: true
  };

  // State
  formData: FormData = {
    masterName: '',
    items: [{ name: '' }]
  };

  tableData: MasterItem[] = [];
  cityInputErrors: string[] = [];
  formSubmitted: boolean = false;
  editMode: boolean = false;
  editItemData: MasterItem | null = null;
  isSaving: boolean = false;

  // Validation and Alert Modal
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  masterOptions: { value: string; label: string }[] = [];

  tableColumns: TableColumn[] = [
    { key: 'sno', label: 'S.NO', width: '50px', align: 'center' },
    { key: 'name', label: 'ITEM NAME', width: '350px', align: 'center' },
    { key: 'active', label: 'STATUS', width: '90px', align: 'center' },
  ];

  uiState: UIState = {
    loading: false,
    entriesPerPage: 10,
    currentPage: 1,
    searchQuery: '',
    sort: {
      column: 'sno',
      direction: 'asc'
    }
  };


  private readonly masterConfigs: Record<string, MasterConfig> = {
    'CityInfo': {
      fetchUrl: `${this.API_BASE_URL_WITH_PORT}/GetAllCityInfo`,
      getByIdUrl: `${this.API_BASE_URL_WITH_PORT}/GetCityInfoByID`,
      addUrl: `${this.API_BASE_URL_WITH_PORT}/AddCityInfo`,
      updateUrl: `${this.API_BASE_URL_WITH_PORT}/UpdateCityInfo`,
      deleteUrl: `${this.API_BASE_URL_WITH_PORT}/DeleteCityInfo`,
      nameField: 'cityName',
      deleteMethod: 'DELETE'
    },
    'BankMas': {
      fetchUrl: `${this.API_BASE_URL_WITH_PORT}/GetAllBankInfo`,
      getByIdUrl: `${this.API_BASE_URL_WITH_PORT}/GetBankInfoByID`,
      addUrl: `${this.API_BASE_URL_WITH_PORT}/AddOrUpdBankInfo`,
      updateUrl: `${this.API_BASE_URL_WITH_PORT}/AddOrUpdBankInfo`,
      deleteUrl: `${this.API_BASE_URL_WITH_PORT}/DeleteBankInfo`,
      nameField: 'bankName',
      deleteMethod: 'DELETE',
      useAddOrUpdate: true
    },
    'DepartmentMas': {
      fetchUrl: `${this.API_BASE_URL_WITH_PORT}/GetAllDepartment`,
      getByIdUrl: `${this.API_BASE_URL_WITH_PORT}/GetDepartmentByID`,
      addUrl: `${this.API_BASE_URL_WITH_PORT}/AddDepartment`,
      updateUrl: `${this.API_BASE_URL_WITH_PORT}/UpdateDepartmentMas`,
      deleteUrl: `${this.API_BASE_URL_WITH_PORT}/DeleteDepartmentMas`,
      nameField: 'departmentName',
      deleteMethod: 'DELETE'
    },
    'DesignationMas': {
      fetchUrl: `${this.API_BASE_URL_WITH_PORT}/GetAllDesignation`,
      getByIdUrl: `${this.API_BASE_URL_WITH_PORT}/GetDesignationByID`,
      addUrl: `${this.API_BASE_URL_WITH_PORT}/AddDesignation`,
      updateUrl: `${this.API_BASE_URL_WITH_PORT}/UpdateDesignation`,
      deleteUrl: `${this.API_BASE_URL_WITH_PORT}/DeleteDesignation`,
      nameField: 'designationName',
      deleteMethod: 'DELETE'
    },
    'LabourCategoryMas': {
      fetchUrl: `${this.API_BASE_URL_WITH_PORT}/GetAllLabourCategory`,
      getByIdUrl: `${this.API_BASE_URL_WITH_PORT}/GetLabourCategoryByID`,
      addUrl: `${this.API_BASE_URL_WITH_PORT}/AddLabourCategory`,
      updateUrl: `${this.API_BASE_URL_WITH_PORT}/UpdateLabourCategory`,
      deleteUrl: `${this.API_BASE_URL_WITH_PORT}/DeleteLabourCategory`,
      nameField: 'categoryName',
      deleteMethod: 'DELETE'
    },
    'MainCategoryMas': {
      fetchUrl: `${this.API_BASE_URL_WITH_PORT}/GetAllMainCategoryMas`,
      getByIdUrl: `${this.API_BASE_URL_WITH_PORT}/GetMainCategoryMasByID`,
      addUrl: `${this.API_BASE_URL_WITH_PORT}/AddOrUpdateMainCategoryMas`,
      updateUrl: `${this.API_BASE_URL_WITH_PORT}/AddOrUpdateMainCategoryMas`,
      deleteUrl: `${this.API_BASE_URL_WITH_PORT}/DeleteMainCategoryMas`,
      nameField: 'categoryName',
      deleteMethod: 'DELETE',
      useAddOrUpdate: true
    },
    'BuildingTypeMas': {
      fetchUrl: `${this.API_BASE_URL_WITH_PORT}/GetAllBuildingType`,
      getByIdUrl: `${this.API_BASE_URL_WITH_PORT}/GetBuildingTypeByID`,
      addUrl: `${this.API_BASE_URL_WITH_PORT}/AddBuildingType`,
      updateUrl: `${this.API_BASE_URL_WITH_PORT}/UpdateBuildingType`,
      deleteUrl: `${this.API_BASE_URL_WITH_PORT}/DeleteBuildingType`,
      nameField: 'buildingTypeName',
      deleteMethod: 'DELETE'
    },
    'WorkTypeMas': {
      fetchUrl: `${this.API_BASE_URL_WITH_PORT}/GetAllWorkType`,
      getByIdUrl: `${this.API_BASE_URL_WITH_PORT}/GetWorkTypeByID`,
      addUrl: `${this.API_BASE_URL_WITH_PORT}/AddWorkType`,
      updateUrl: `${this.API_BASE_URL_WITH_PORT}/UpdateWorkType`,
      deleteUrl: `${this.API_BASE_URL_WITH_PORT}/DeleteWorkType`,
      nameField: 'workTypeName',
      deleteMethod: 'DELETE'
    },
    'ScaleMas': {
      fetchUrl: `${this.API_BASE_URL_WITH_PORT}/GetAllScaleMas`,
      getByIdUrl: `${this.API_BASE_URL_WITH_PORT}/GetByScaleMas`,
      addUrl: `${this.API_BASE_URL_WITH_PORT}/AddScaleMas`,
      updateUrl: `${this.API_BASE_URL_WITH_PORT}/UpdateScaleMas`,
      deleteUrl: `${this.API_BASE_URL_WITH_PORT}/DeleteScaleMas`,
      nameField: 'scaleName',
      deleteMethod: 'DELETE'
    },
    'AccountHeadMas': {
      fetchUrl: `${this.API_BASE_URL_WITH_PORT}/GetAllAccountHead`,
      getByIdUrl: `${this.API_BASE_URL_WITH_PORT}/GetAccountHeadById`,
      addUrl: `${this.API_BASE_URL_WITH_PORT}/SaveAndUpdateAccounHead`,
      updateUrl: `${this.API_BASE_URL_WITH_PORT}/SaveAndUpdateAccounHead`,
      deleteUrl: `${this.API_BASE_URL_WITH_PORT}/RemoveAccountHead`,
      nameField: 'accountHeadName',
      deleteMethod: 'DELETE',
      useAddOrUpdate: true
    },
    'AccountMainGroupMas': {
      fetchUrl: `${this.API_BASE_URL_WITH_PORT}/GetAllAccountMainGroupMas`,
      getByIdUrl: `${this.API_BASE_URL_WITH_PORT}/GetAccountMainGroupMasById`,
      addUrl: `${this.API_BASE_URL_WITH_PORT}/SaveAndUpdateAccountMainGroupMas`,
      updateUrl: `${this.API_BASE_URL_WITH_PORT}/SaveAndUpdateAccountMainGroupMas`,
      deleteUrl: `${this.API_BASE_URL_WITH_PORT}/RemoveAccountMainGroupMas`,
      nameField: 'accountMainGroupName',
      deleteMethod: 'DELETE',
      useAddOrUpdate: true
    },
    'BOQMainHeadMas': {
      fetchUrl: `${this.API_BASE_URL_WITH_PORT}/GetAllBOQMainHead`,
      getByIdUrl: `${this.API_BASE_URL_WITH_PORT}/GetBOQMainHeadbyId`,
      addUrl: `${this.API_BASE_URL_WITH_PORT}/SaveAndUpdateBOQMainHead`,
      updateUrl: `${this.API_BASE_URL_WITH_PORT}/SaveAndUpdateBOQMainHead`,
      deleteUrl: `${this.API_BASE_URL_WITH_PORT}/RemoveBOQMainHead`,
      nameField: 'boqMainHeadName',
      deleteMethod: 'DELETE',
      useAddOrUpdate: true
    },
    'AddLessMas': {
      fetchUrl: `${this.API_BASE_URL_WITH_PORT}/GetAllAddLessMas`,
      getByIdUrl: `${this.API_BASE_URL_WITH_PORT}/GetByIDAddLessMas`,
      addUrl: `${this.API_BASE_URL_WITH_PORT}/AddAddLessMas`,
      updateUrl: `${this.API_BASE_URL_WITH_PORT}/UpdateAddLessMas`,
      deleteUrl: `${this.API_BASE_URL_WITH_PORT}/DeleteAddLessMas`,
      nameField: 'addLessName',
      deleteMethod: 'DELETE'
    },
    'MenuType': {
      fetchUrl: `${this.API_BASE_URL_WITH_PORT}/GetAllMenuType`,
      getByIdUrl: `${this.API_BASE_URL_WITH_PORT}/GetMenuTypeById`,
      addUrl: `${this.API_BASE_URL_WITH_PORT}/SaveAndUpdateMenuType`,
      updateUrl: `${this.API_BASE_URL_WITH_PORT}/SaveAndUpdateMenuType`,
      deleteUrl: `${this.API_BASE_URL_WITH_PORT}/RemoveMenuType`,
      nameField: 'menuTypeName',
      deleteMethod: 'DELETE',
      useAddOrUpdate: true
    },
    'UserGroupMas': {
      fetchUrl: `${this.API_BASE_URL_WITH_PORT}/GetUserGroup`,
      getByIdUrl: `${this.API_BASE_URL_WITH_PORT}/GetUserGroupById`,
      addUrl: `${this.API_BASE_URL_WITH_PORT}/SaveAndUpdateusergroupList`,
      updateUrl: `${this.API_BASE_URL_WITH_PORT}/SaveAndUpdateusergroupList`,
      deleteUrl: `${this.API_BASE_URL_WITH_PORT}/RemoveUserGroup`,
      nameField: 'userGroupName',
      deleteMethod: 'DELETE',
      useAddOrUpdate: true
    },
    'SubContracRateFixingMainCategory': {
      fetchUrl: `${this.API_BASE_URL_WITH_PORT}/GetAllSubconRateFixingMainCategory`,
      getByIdUrl: `${this.API_BASE_URL_WITH_PORT}/GetSubconRateFixingMainCategoryByID`,
      addUrl: `${this.API_BASE_URL_WITH_PORT}/AddSubconRateFixingMainCategory`,
      updateUrl: `${this.API_BASE_URL_WITH_PORT}/UpdateSubConRateFixingMainCategory`,
      deleteUrl: `${this.API_BASE_URL_WITH_PORT}/DeleteSubConRateFixingMainCategory`,
      nameField: 'rateFixingMainCategoryName',
      deleteMethod: 'DELETE',
      useAddOrUpdate: true
    },
    'SubContractorCategory': {
      fetchUrl: `${this.API_BASE_URL_WITH_PORT}/GetAllSubContractorCategory`,
      getByIdUrl: `${this.API_BASE_URL_WITH_PORT}/GetSubContractorCategoryById`,
      addUrl: `${this.API_BASE_URL_WITH_PORT}/AddOrUpdateSubContractorCategory`,
      updateUrl: `${this.API_BASE_URL_WITH_PORT}/AddOrUpdateSubContractorCategory`,
      deleteUrl: `${this.API_BASE_URL_WITH_PORT}/DeleteSubContCategory`,
      nameField: 'subContractorCategoryName',
      deleteMethod: 'DELETE',
      useAddOrUpdate: true
    },
    'ScopeOfSupplier': {
      fetchUrl: `${this.API_BASE_URL_WITH_PORT}/GetAllScopeOfSupplier`,
      getByIdUrl: `${this.API_BASE_URL_WITH_PORT}/GetScopeOfSupplierById`,
      addUrl: `${this.API_BASE_URL_WITH_PORT}/AddOrUpdateScopeOfSupplier`,
      updateUrl: `${this.API_BASE_URL_WITH_PORT}/AddOrUpdateScopeOfSupplier`,
      deleteUrl: `${this.API_BASE_URL_WITH_PORT}/DeleteScopeOfSupplier`,
      nameField: 'scopeOfSupplierName',
      deleteMethod: 'DELETE',
      useAddOrUpdate: true
    }
  };

  public Math = Math;

  constructor(
    private http: HttpClient,
    private location: Location,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private successModalService: SuccessModalService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) { }

  ngOnInit(): void {
    this.loadMasterOptions();
  }

  private loadMasterOptions(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/api/Admin/getMasterFiles`).subscribe({
      next: (response) => {
        if (response?.success && response.result) {
          this.masterOptions = response.result
            .filter((item: any) => item.active === 'Y')
            .map((item: any) => ({
              value: item.tableName,   // ← changed to tableName
              label: item.masterName   // ← label stays masterName (display purpose)
            }));
          this.cdr.detectChanges();
        }
      },
      error: (err) => {
        console.error('Failed to load master options:', err);
      }
    });
  }



  // Add this helper method
  private getConfig(masterName: string): MasterConfig | undefined {
    const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, '').trim();
    const normalizedInput = normalize(masterName);
    const matchedKey = Object.keys(this.masterConfigs).find(
      key => normalize(key) === normalizedInput
    );
    return matchedKey ? this.masterConfigs[matchedKey] : undefined;
  }

  // Master name change handler
  onMasterNameChange(): void {
    this.clearDataTableSearch();
    this.resetState();
    if (this.formData.masterName && this.getConfig(this.formData.masterName)) {
      this.fetchMasterData();
      this.cdr.detectChanges();
    }
  }

  // Fetch master data
  private fetchMasterData(): void {
    const config = this.getConfig(this.formData.masterName);
    if (!config) {
      console.error('No config found for master:', this.formData.masterName);
      return;
    }
    this.uiState.loading = true;

    this.http.get<any>(config.fetchUrl).subscribe({
      next: (data) => {
        this.ngZone.run(() => {
          this.tableData = this.mapResponseToTableData(data.result || [], config.nameField);
          this.uiState.loading = false;
          this.cdr.detectChanges();
        });
      },
      error: (err) => {
        console.error('API Error:', err);
        this.ngZone.run(() => {
          this.handleError('Failed to fetch data', err);
          this.tableData = [];
          this.uiState.loading = false;
          this.cdr.detectChanges();
        });
      }
    });
  }

  onDeleteFromTable(item: MasterItem): void {
    if (!item.id) {
      this.showAlert('Cannot delete: missing ID.');
      return;
    }

    const config = this.getConfig(this.formData.masterName);
    if (!config) return;

    this.dataTable.deleteStatus = 'deleting';
    this.dataTable.deleteErrorMessage = '';

    const deleteRequest = config.deleteMethod === 'DELETE'
      ? this.http.delete(`${config.deleteUrl}?id=${item.id}`)
      : this.http.post(`${config.deleteUrl}?id=${item.id}`, {});

    deleteRequest.subscribe({
      next: (response: any) => {
        if (response?.success === false) {
          this.dataTable.deleteStatus = 'error';
          this.dataTable.deleteErrorMessage = response?.message || 'Failed to delete item.';
          this.cdr.detectChanges();
          return;
        }

        this.dataTable.deleteStatus = 'success';
        this.dataTable.deleteErrorMessage = '';
        this.clearDataTableSearch();
        this.clearForm();
        this.cdr.detectChanges();

        setTimeout(() => {
          this.ngZone.run(() => {
            this.tableData = [];
            this.cdr.detectChanges();
            this.reloadTableData();
          });
        }, 2500);
      },
      error: (error: HttpErrorResponse) => {
        const errorMsg = error?.error?.message || 'Failed to delete. Please try again.';
        this.dataTable.deleteStatus = 'error';
        this.dataTable.deleteErrorMessage = errorMsg;
        this.cdr.detectChanges();
      }
    });
  }

  startEditItem(item: MasterItem): void {
    const config = this.getConfig(this.formData.masterName);
    if (!config || !item.id) {
      this.showAlert('Cannot edit: Invalid configuration or missing ID');
      return;
    }

    this.uiState.loading = true;

    this.http.get<any>(`${config.getByIdUrl}?id=${item.id}`).subscribe({
      next: (response) => {
        let itemData = response.result;

        if (itemData?.value?.response) {
          itemData = itemData.value.response;
        }

        if (itemData) {
          this.editMode = true;
          this.editItemData = {
            id: itemData.id,
            name: (itemData[config.nameField] || '').trim(),
            active: itemData.active || 'Y',
            createdBy: itemData.createdBy,
            createdDt: itemData.createdDt
          };

          this.formData.items = [{
            id: this.editItemData.id,
            name: this.editItemData.name,
            active: this.editItemData.active,
            createdBy: this.editItemData.createdBy,
            createdDt: this.editItemData.createdDt
          }];
        }

        this.uiState.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.handleError('Failed to fetch item details', err);
        this.uiState.loading = false;
      }
    });
  }

  saveEditItem(): void {
    if (!this.validateEditItem()) return;

    const config = this.getConfig(this.formData.masterName);
    if (!config) {
      this.showAlert('Unsupported master type.');
      return;
    }

    const payload = this.buildPayload(config.nameField, true);
    this.uiState.loading = true;
    this.isSaving = true;

    this.http.post(config.updateUrl, payload).subscribe({
      next: (response: any) => {
        if (response?.success === false) {
          const message = response?.result;
          this.ngZone.run(() => {
            this.alertModalMessage = message;
            this.showAlertModal = true;
            this.uiState.loading = false;
            this.isSaving = false;
            this.cdr.detectChanges();
          });
          return;
        }

        const apiMessage = response?.result || 'Item updated successfully!';
        this.ngZone.run(() => {
          this.clearDataTableSearch();
          this.cancelEditItem();
          this.reloadTableData();
          this.uiState.loading = false;
          this.isSaving = false;

          this.successModalService.show({
            title: apiMessage,
            message: apiMessage,
            ctaText: 'Continue',
            autoHideDuration: 2000,
          });
        });
      },
      error: (err) => {
        const message = err?.error?.result || err?.result || 'An error occurred while updating.';
        this.ngZone.run(() => {
          this.alertModalMessage = message;
          this.showAlertModal = true;
          this.uiState.loading = false;
          this.isSaving = false;
          this.cdr.detectChanges();
        });
      }
    });
  }

  private reloadTableData(): void {
    const config = this.getConfig(this.formData.masterName);
    if (!config) return;

    this.http.get<any>(config.fetchUrl).subscribe({
      next: (data) => {
        this.ngZone.run(() => {
          this.tableData = [...this.mapResponseToTableData(data.result || [], config.nameField)];
          this.cdr.markForCheck();
          this.cdr.detectChanges();
        });
      },
      error: (err) => {
        console.error('Failed to reload table:', err);
      }
    });
  }

  private addNewItem(): void {
    const newItems = this.formData.items.filter(i => i.name.trim() !== '');
    if (newItems.length === 0) return;

    const hasDuplicateRows = this.cityInputErrors.some(e => e === 'Duplicate name');
    if (hasDuplicateRows) {
      this.showAlert('Please remove duplicate names before saving.');
      return;
    }

    const config = this.getConfig(this.formData.masterName);
    if (!config) {
      this.showAlert('Unsupported master type.');
      return;
    }

    const payload = this.buildPayload(config.nameField, false);
    this.uiState.loading = true;
    this.isSaving = true;
    this.cdr.detectChanges();

    this.http.post(config.addUrl, payload).subscribe({
      next: (response: any) => {
        if (response?.success === false) {
          this.ngZone.run(() => {
            this.uiState.loading = false;
            this.isSaving = false;
            this.handleDuplicateError(response?.result || 'An error occurred while saving.');
            this.cdr.detectChanges();
          });
          return;
        }

        const apiMessage = response?.result || 'Item added successfully!';
        this.ngZone.run(() => {
          this.clearDataTableSearch();
          this.clearForm();
          this.reloadTableData();
          this.uiState.loading = false;
          this.isSaving = false;
          this.successModalService.show({
            title: apiMessage,
            message: apiMessage,
            ctaText: 'Continue',
            autoHideDuration: 2000,
          });
        });
      },
      error: (err) => {
        this.ngZone.run(() => {
          const message = err?.error?.message || err?.error?.result || err?.message || 'An error occurred while saving.';
          this.uiState.loading = false;
          this.isSaving = false;
          this.handleDuplicateError(message);
          this.cdr.detectChanges();
        });
      }
    });
  }

  private buildPayload(nameField: string, isUpdate: boolean): any {
    const now = new Date().toISOString();
    const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, '').trim();
    const normalizedMaster = normalize(this.formData.masterName);

    if (isUpdate) {
      const item = this.editItemData!;

      const payload: any = {
        [nameField]: item.name?.trim() || '',
        active: item.active || 'Y',
        createdBy: item.createdBy || this.DEFAULT_CREATED_BY,
        createdDt: item.createdDt || now
      };

      if (normalizedMaster === 'addless') {
        payload.addLessType = item.addLessType || '+';
      }

      if (item.id) {
        payload.id = item.id;
      }

      // const objectPayloadMasters = new Set([
      //   'city', 'department', 'designation', 'labourcategory', 'buildingtype',
      //   'scale', 'worktype', 'addless', 'prefix', 'ratefixingmaincategory'
      // ]);

      const objectPayloadMasters = new Set([
        'cityinfo', 'departmentmas', 'designationmas', 'labourcategorymas',
        'buildingtypemas', 'scalemas', 'worktypemas', 'addlessmas', 'prefixmas',
        'subcontracratefixingmaincategory'
      ]);

      return objectPayloadMasters.has(normalizedMaster) ? payload : [payload];
    }

    // Add: map all non-empty rows to array of objects
    const items = this.formData.items.filter(i => i.name.trim() !== '');
    return items.map(item => {
      const payload: any = {
        id: 0,
        [nameField]: item.name?.trim() || '',
        active: item.active || 'Y',
        createdBy: item.createdBy || this.DEFAULT_CREATED_BY,
        createdDt: item.createdDt || now
      };

      if (normalizedMaster === 'addless') {
        payload.addLessType = item.addLessType || '+';
      }

      return payload;
    });
  }

  toggleItemStatus(item: MasterItem): void {
    const newStatus = item.active === 'Y' ? 'N' : 'Y';
    const config = this.getConfig(this.formData.masterName);

    if (!config || !item.id) return;

    const payload = {
      id: item.id,
      [config.nameField]: item.name,
      active: newStatus,
      createdBy: item.createdBy || this.DEFAULT_CREATED_BY,
      createdDt: item.createdDt || new Date().toISOString()
    };

    this.http.post(config.updateUrl, payload).subscribe({
      next: (response: any) => {
        if (response?.success === false) {
          const message = response?.message || 'An error occurred while updating status.';
          this.ngZone.run(() => {
            this.alertModalMessage = message;
            this.showAlertModal = true;
            this.cdr.detectChanges();
          });
          return;
        }

        item.active = newStatus;
        const statusText = newStatus === 'Y' ? 'activated' : 'deactivated';
        const apiMessage = response?.message || `Item ${statusText} successfully!`;

        this.ngZone.run(() => {
          this.successModalService.show({
            title: apiMessage,
            message: apiMessage,
            ctaText: 'Continue',
            autoHideDuration: 1500,
          });
        });
      },
      error: (err) => {
        const message = err?.error?.message || err?.message || 'An error occurred while updating status.';
        this.ngZone.run(() => {
          this.alertModalMessage = message;
          this.showAlertModal = true;
          this.cdr.detectChanges();
        });
      }
    });
  }

  // Map API response to table data
  private mapResponseToTableData(items: any[], nameField: string): MasterItem[] {
    console.log('Mapping items:', items);
    console.log('Using nameField:', nameField);

    if (!items || items.length === 0) {
      console.log('No items to map');
      return [];
    }

    // Log first item to see its structure
    console.log('First item structure:', items[0]);
    console.log('First item[nameField]:', items[0][nameField]);

    // Create a new array reference to ensure change detection
    const mapped = [...items.map((item, idx) => ({
      id: item.id,
      sno: idx + 1,
      name: (item[nameField] || item.name || '').trim(),
      active: item.active || 'Y',
      createdBy: item.createdBy,
      createdDt: item.createdDt
    }))];

    console.log('Mapped result:', mapped);
    return mapped;
  }

  onCityInputChange(item: MasterItem, index: number): void {
    if (index >= 0) {
      const errors = [...this.cityInputErrors];
      const value = item.name.trim();

      if (value) {
        const isDuplicateInForm = this.formData.items.some(
          (otherItem, idx) => idx !== index && otherItem.name.trim().toLowerCase() === value.toLowerCase()
        );
        errors[index] = isDuplicateInForm ? 'Duplicate name' : '';
      } else {
        errors[index] = '';
      }

      this.cityInputErrors = errors;
      this.cdr.detectChanges();
    }
  }

  private checkDuplicate(value: string, currentIndex: number): boolean {
    const valueLower = value.toLowerCase();

    // Check in form items
    const duplicateInForm = this.formData.items.some(
      (item, idx) => idx !== currentIndex && item.name.trim().toLowerCase() === valueLower
    );

    // Check in table data
    const duplicateInTable = this.tableData.some(
      item => item.name && item.name.trim().toLowerCase() === valueLower
    );

    return duplicateInForm || duplicateInTable;
  }

  // Add new item row
  addItem(): void {
    if (this.formData.items.length === 1 && !this.formData.items[0].name.trim()) {
      this.showAlert(' Enter a value before adding another row.');
      return;
    }
    this.formData.items.push({ name: '' });
    this.formSubmitted = false;
  }

  // Remove item row from input form
  removeItem(index: number): void {
    this.removeItemFromForm(index);
  }

  // After
  private removeItemFromForm(index: number): void {
    if (this.formData.items.length === 1) {
      this.showAlert('Cannot delete the only row.');
      return;
    }
    this.formData.items.splice(index, 1);
    const errors = [...this.cityInputErrors];
    errors.splice(index, 1);
    this.cityInputErrors = errors;
  }



  cancelEditItem(): void {
    this.editMode = false;
    this.editItemData = null;
    this.formData.items = [{ name: '' }];
    this.cityInputErrors = [];
    this.formSubmitted = false;
    this.cdr.detectChanges();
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



  private validateEditItem(): boolean {
    if (!this.editItemData?.name?.trim()) {
      this.showAlert('Name cannot be empty');
      return false;
    }
    if (!this.editItemData.id) {
      this.showAlert('Invalid item: missing ID');
      return false;
    }
    return true;
  }

  // Save form
  saveForm(): void {
    this.formSubmitted = true;

    if (!this.validateForm()) {
      if (isPlatformBrowser(this.platformId)) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    if (this.editMode) {
      this.updateEditedItem();
      return;
    }

    // Show red borders for empty item name fields
    const hasEmpty = this.formData.items.some(i => !i.name.trim());
    if (hasEmpty) {
      this.cityInputErrors = this.formData.items.map(i => i.name.trim() ? '' : 'Required');
      this.cdr.detectChanges();
      return;
    }

    this.addNewItem();
  }

  private validateForm(): boolean {
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    let isValid = true;

    // Master Name validation
    if (!this.formData.masterName || this.formData.masterName === '') {
      this.fieldValidationErrors['masterName'] = true;
      this.validationErrors['masterName'] = 'Required';
      isValid = false;
    }

    if (!isValid) {
      setTimeout(() => {
        this.fieldValidationErrors = {};
        this.validationErrors = {};
        this.cdr.detectChanges();
      }, 5000);
    }

    this.cdr.detectChanges();
    return isValid;
  }

  private updateEditedItem(): void {
    if (this.editItemData) {
      this.editItemData.name = this.formData.items[0].name;
      if ('active' in this.formData.items[0]) {
        this.editItemData.active = this.formData.items[0].active;
      }
      this.saveEditItem();
    }
  }



  private handleDuplicateError(message: string): void {
    this.ngZone.run(() => {
      this.uiState.loading = false;
      this.isSaving = false;

      const errors: string[] = new Array(this.formData.items.length).fill('');
      const singleQuoteMatch = message.match(/'([^']+)'/);
      const doubleQuoteMatch = message.match(/"([^"]+)"/);
      const dupName = (singleQuoteMatch?.[1] || doubleQuoteMatch?.[1] || '').toLowerCase().trim();

      if (dupName) {
        let firstMatchFound = false;
        this.formData.items.forEach((item, idx) => {
          if (!firstMatchFound && item.name.trim().toLowerCase() === dupName) {
            errors[idx] = 'Already exists';
            firstMatchFound = true;
          }
        });
      }

      this.cityInputErrors = [...errors];
      this.alertModalMessage = message;
      this.showAlertModal = true;
      this.cdr.detectChanges();
    });
  }


  // Clear form
  clearForm(): void {
    this.formData.items = [{ name: '' }];
    this.cityInputErrors = [];
    this.formSubmitted = false;
    this.editMode = false;
    this.editItemData = null;
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.cdr.detectChanges();
  }

  // Reset state
  private resetState(): void {
    this.uiState.loading = false;
    this.tableData = [];
    this.clearForm();
  }

  // Toggle form item status (for input table)
  toggleFormItemStatus(item: MasterItem): void {
    item.active = (item.active === 'Y' || !item.active) ? 'N' : 'Y';
  }


  // Sorting
  sortTable(column: string): void {
    if (this.uiState.sort.column === column) {
      this.uiState.sort.direction = this.uiState.sort.direction === 'asc' ? 'desc' : 'asc';
    } else {
      this.uiState.sort.column = column;
      this.uiState.sort.direction = 'asc';
    }
  }

  // Computed properties
  get filteredItems(): MasterItem[] {
    if (!this.uiState.searchQuery.trim()) {
      return this.tableData;
    }
    return this.tableData.filter(item =>
      (item.name || '').toLowerCase().includes(this.uiState.searchQuery.toLowerCase())
    );
  }

  get sortedItems(): MasterItem[] {
    return [...this.filteredItems].sort((a, b) => {
      const valA = a[this.uiState.sort.column as keyof MasterItem];
      const valB = b[this.uiState.sort.column as keyof MasterItem];

      if (valA! < valB!) return this.uiState.sort.direction === 'asc' ? -1 : 1;
      if (valA! > valB!) return this.uiState.sort.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }

  get hasMasterSelected(): boolean {
    return !!this.formData.masterName && this.formData.masterName !== '';
  }

  get paginatedItems(): MasterItem[] {
    const start = (this.uiState.currentPage - 1) * this.uiState.entriesPerPage;
    const end = start + this.uiState.entriesPerPage;
    return this.sortedItems.slice(start, end);
  }

  get totalPages(): number {
    return Math.ceil(this.filteredItems.length / this.uiState.entriesPerPage);
  }

  // Pagination
  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.uiState.currentPage = page;
    }
  }

  // Utility methods
  private handleError(message: string, err: any): void {
    const errorMsg = err.error?.message || err.message || 'Unknown error';
    this.ngZone.run(() => {
      this.showAlert(`${message}: ${errorMsg}`);
    });
  }

  showAlert(message: string): void {
    this.alertModalMessage = message;
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }

  clearFieldError(fieldName: string): void {
    if (this.fieldValidationErrors[fieldName]) {
      this.fieldValidationErrors[fieldName] = false;
    }
    if (this.validationErrors[fieldName]) {
      delete this.validationErrors[fieldName];
    }
    this.cdr.detectChanges();
  }

  goBack(): void {
    this.location.back();
  }
  // Add this helper method in your component class
  toTitleCase(value: string): string {
    if (!value) return '';
    return value
      .toLowerCase()
      .replace(/(^\s*\w|[\s.]+\w)/g, c => c.toUpperCase());
  }

  private clearDataTableSearch(): void {
    if (this.dataTable) {
      this.dataTable.clearSearch();
    }
  }


}
