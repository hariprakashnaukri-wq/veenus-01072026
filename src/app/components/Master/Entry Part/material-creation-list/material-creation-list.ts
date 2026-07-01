import { Component, OnInit, ChangeDetectorRef, HostListener, CUSTOM_ELEMENTS_SCHEMA, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { Router } from '@angular/router';
import { TableColumn } from '../../../../shared/form/app-data-table/app-data-table';
import { DeleteModalComponent } from '../../../../shared/form/modal/delete-modal/delete-modal';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faHouseUser, faPlus } from '@fortawesome/free-solid-svg-icons';
import { MaterialService, MaterialMasterResponse } from './material.service';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { MaterialCreation } from '../material-creation/material-creation';
import { MenuRights, MenuRightsService } from '../../../../services/menu/menu.rights.service';
import { Subscription } from 'rxjs';
import { FilterPipe } from '../../../../pipes/filter.pipe';

interface MaterialData {
  id: number;
  sno: number;
  selected: boolean;
  materialName: string;
  subName: string;
  headName: string;
  unit: string;
  rate: number;
  hsnCode: string;
  sgst: number;
  cgst: number;
  igst: number;
  active: boolean;
  [key: string]: any;
}

@Component({
  selector: 'app-material-creation-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule,
    DeleteModalComponent,
    FontAwesomeModule,
    SmartContainerComponent,
    MaterialCreation,
    FilterPipe,
  ],
  templateUrl: './material-creation-list.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class MaterialCreationList implements OnInit, OnDestroy {
  // Container configuration for list page
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Masters',
    breadcrumbSuffix: 'Material Creation List',
    redirectURL: '/material-creation',
    listRoute: '/material-creation-list',
    rightButtonText: 'Add New',
    isListScreen: true,
    skipValidation: true,
  };

  icons = {
    houseUser: faHouseUser,
    plus: faPlus,
  };

  isLoading = true;
  searchTerm = '';

  // Filter dropdowns
  materialHeads: { value: string; label: string }[] = [];
  materialSubs: { value: string; label: string }[] = [];
  materialNames: { value: string; label: string }[] = [];
  originalMaterialHeads: any[] = [];
  originalMaterialSubs: any[] = [];
  originalMaterialNames: any[] = [];

  selectedHeadId: number | null = null;
  selectedSubId: number | null = null;
  selectedMtrlId: number | null = null;
  selectedHeadName = '';
  selectedSubName = '';
  selectedMtrlName = '';

  headDropdownOpen = false;
  subDropdownOpen = false;
  mtrlDropdownOpen = false;
  headSearchText = '';
  subSearchText = '';
  mtrlSearchText = '';

  // Pagination properties
  entriesPerPage = 10;
  currentPage = 1;
  paginatedData: MaterialData[] = [];

  // Mobile menu
  activeActionMenuRow: any = null;

  // ADD inside the class (after existing fields)
  private menuRightsService = inject(MenuRightsService);
  menuRights: MenuRights = { allowAdd: true, allowEdit: true, allowDelete: true, allowView: true };
  private rightsSub!: Subscription;

  // Table configuration
  tableColumns: TableColumn[] = [
    { key: 'sno', label: 'S.NO', width: '50px', align: 'center' },
    { key: 'materialName', label: 'MATERIAL NAME', width: '280px' },
    { key: 'subName', label: 'SUB NAME' },
    { key: 'headName', label: 'HEAD NAME' },
    { key: 'unit', label: 'UNIT' },
    { key: 'rate', label: 'RATE' },
    { key: 'hsnCode', label: 'HSN CODE' },
    { key: 'sgst', label: 'S-GST %' },
    { key: 'cgst', label: 'C-GST %' },
    { key: 'igst', label: 'I-GST %' },
  ];

  materialData: MaterialData[] = [];
  filteredData: MaterialData[] = [];

  // Delete Modal State
  deleteModalOpen = false;
  selectedRowForDelete: MaterialData | null = null;
  deleteStatus: 'idle' | 'deleting' | 'success' | 'error' = 'idle';
  deleteErrorMessage = 'Failed to delete material. Please try again.';

  // Alert Modal State
  showAlertModal = false;
  alertModalMessage = '';

  // Edit Modal State
  showEditModal = false;
  selectedMaterialForEdit: MaterialData | null = null;

  constructor(
    private materialService: MaterialService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private successModalService: SuccessModalService
  ) { }

  ngOnInit(): void {
    this.rightsSub = this.menuRightsService.rights$.subscribe((rights) => {
      this.menuRights = rights;
      this.cdr.detectChanges();
    });
    this.fetchMaterialHeads();
    this.fetchMaterialSubs();
    this.fetchMaterialNames();
    this.loadMaterials();
  }

  ngOnDestroy(): void {
    this.rightsSub?.unsubscribe();
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.activeActionMenuRow = null;
    this.headDropdownOpen = false;
    this.subDropdownOpen = false;
    this.mtrlDropdownOpen = false;
  }

  toggleActionMenu(row: any): void {
    this.activeActionMenuRow = this.activeActionMenuRow === row ? null : row;
  }

  closeActionMenu(): void {
    this.activeActionMenuRow = null;
  }

  handleRedirect(): void {
    this.router.navigate(['/material-creation']);
  }


  get effectiveShowEdit(): boolean {
    return this.menuRights.allowEdit;
  }

  get effectiveShowDelete(): boolean {
    return this.menuRights.allowDelete;
  }

  get effectiveShowAdd(): boolean {
    return this.menuRights.allowAdd;
  }

  fetchMaterialHeads(): void {
    this.materialService.getAllMaterialHeads().subscribe({
      next: (result: any[]) => {
        this.originalMaterialHeads = result;
        this.materialHeads = result.map(h => ({ value: h.id.toString(), label: h.materialHeadName?.trim() }));
        this.cdr.detectChanges();
      }
    });
  }

  fetchMaterialSubs(): void {
    this.materialService.getAllMaterialSubs().subscribe({
      next: (result: any[]) => {
        this.originalMaterialSubs = result;
        this.materialSubs = result.map(s => ({ value: s.id.toString(), label: s.materialSubName?.trim() }));
        this.cdr.detectChanges();
      }
    });
  }

  fetchMaterialNames(): void {
    this.materialService.getAllMaterialMasters().subscribe({
      next: (result: any[]) => {
        this.originalMaterialNames = result;
        this.materialNames = result.map(m => ({ value: m.id.toString(), label: m.materialName?.trim() }));
        this.cdr.detectChanges();
      }
    });
  }

  onSearch(): void {
    this.loadMaterials();
  }

  toggleHeadDropdown(e: Event): void { e.stopPropagation(); this.headDropdownOpen = !this.headDropdownOpen; this.subDropdownOpen = false; this.mtrlDropdownOpen = false; }
  toggleSubDropdown(e: Event): void { e.stopPropagation(); this.subDropdownOpen = !this.subDropdownOpen; this.headDropdownOpen = false; this.mtrlDropdownOpen = false; }
  toggleMtrlDropdown(e: Event): void { e.stopPropagation(); this.mtrlDropdownOpen = !this.mtrlDropdownOpen; this.headDropdownOpen = false; this.subDropdownOpen = false; }

  selectHead(label: string): void {
    const found = this.originalMaterialHeads.find(h => h.materialHeadName?.trim() === label);
    if (found) { this.selectedHeadId = found.id; this.selectedHeadName = label; }
    this.headDropdownOpen = false; this.headSearchText = '';
  }
  clearHead(): void { this.selectedHeadId = null; this.selectedHeadName = ''; this.headDropdownOpen = false; }

  selectSub(label: string): void {
    const found = this.originalMaterialSubs.find(s => s.materialSubName?.trim() === label);
    if (found) { this.selectedSubId = found.id; this.selectedSubName = label; }
    this.subDropdownOpen = false; this.subSearchText = '';
  }
  clearSub(): void { this.selectedSubId = null; this.selectedSubName = ''; this.subDropdownOpen = false; }

  selectMtrl(label: string): void {
    const found = this.originalMaterialNames.find(m => m.materialName?.trim() === label);
    if (found) { this.selectedMtrlId = found.id; this.selectedMtrlName = label; }
    this.mtrlDropdownOpen = false; this.mtrlSearchText = '';
  }
  clearMtrl(): void { this.selectedMtrlId = null; this.selectedMtrlName = ''; this.mtrlDropdownOpen = false; }

  loadMaterials(): void {
    this.isLoading = true;
    this.materialService.getAllMaterialMasters(this.selectedHeadId, this.selectedSubId, this.selectedMtrlId).subscribe({
      next: (response: MaterialMasterResponse[]) => {
        this.materialData = response.map((item, index) => {
          const rawActive: any = (item as any)?.active;
          const normalizedActive = rawActive === true || rawActive === 1 || rawActive === 'true';

          return {
            id: item.id,
            sno: index + 1,
            selected: false,
            materialName: (item.materialName || '-').trim(),
            subName: (item.materialSubName || '-').trim(),
            headName: (item.materialHeadName || '-').trim(),
            unit: (item.scaleName || '-').trim(),
            rate: item.rate || 0,
            hsnCode: (item.hsnCode || '0').trim(),
            sgst: item.sgstPer || 0,
            cgst: item.cgstPer || 0,
            igst: item.igstPer || 0,
            active: normalizedActive,
          };
        });
        this.filteredData = [...this.materialData];

        // Decrease page if current page becomes empty after deletion/filter
        const totalPages = this.getTotalPages();
        if (this.currentPage > totalPages && totalPages > 0) {
          this.currentPage = totalPages;
        } else if (totalPages === 0) {
          this.currentPage = 1;
        }

        this.updatePagination();
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading materials:', error);
        this.isLoading = false;
        this.cdr.detectChanges();
        // alert('Failed to load materials. Please try again.');
      },
    });
  }

  onSearchChange(): void {
    if (!this.searchTerm) {
      this.filteredData = [...this.materialData];
    } else {
      const term = this.searchTerm.toLowerCase();
      this.filteredData = this.materialData.filter(
        (item) =>
          item.materialName.toLowerCase().includes(term) ||
          item.subName.toLowerCase().includes(term) ||
          item.headName.toLowerCase().includes(term) ||
          item.unit.toLowerCase().includes(term) ||
          item.rate.toString().includes(term) ||
          item.hsnCode.toLowerCase().includes(term) ||
          item.sgst.toString().includes(term) ||
          item.cgst.toString().includes(term) ||
          item.igst.toString().includes(term)
      );
    }
    this.currentPage = 1;
    this.updatePagination();
  }

  // Pagination methods
  onEntriesChange(): void {
    this.entriesPerPage = Number(this.entriesPerPage);
    this.currentPage = 1;
    this.updatePagination();
  }

  updatePagination(): void {
    const start = (this.currentPage - 1) * Number(this.entriesPerPage);
    const end = start + Number(this.entriesPerPage);
    this.paginatedData = [...this.filteredData.slice(start, end)];
  }

  getTotalPages(): number {
    return Math.ceil(this.filteredData.length / this.entriesPerPage);
  }

  getPageNumbers(): (number | string)[] {
    const totalPages = this.getTotalPages();
    const pages: (number | string)[] = [];

    if (totalPages <= 3) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (this.currentPage === 1) {
        pages.push(1, 2, '...', totalPages);
      } else if (this.currentPage === totalPages) {
        pages.push(1, '...', totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', this.currentPage, '...', totalPages);
      }
    }

    return pages;
  }

  isCurrentPage(page: number | string): boolean {
    return typeof page === 'number' && page === this.currentPage;
  }

  isEllipsis(page: number | string): boolean {
    return page === '...';
  }

  goToPage(page: number | string): void {
    if (typeof page === 'string') return;

    const totalPages = this.getTotalPages();
    if (page >= 1 && page <= totalPages && page !== this.currentPage) {
      this.currentPage = page;
      this.updatePagination();
    }
  }

  getStartIndex(): number {
    return this.filteredData.length === 0 ? 0 : (this.currentPage - 1) * this.entriesPerPage + 1;
  }

  getEndIndex(): number {
    const end = this.currentPage * this.entriesPerPage;
    return Math.min(end, this.filteredData.length);
  }

  // Checkbox selection methods
  toggleSelectAll(event: any): void {
    const checked = event.target.checked;
    this.paginatedData.forEach((item) => {
      const originalItem = this.materialData.find(d => d.id === item.id);
      if (originalItem) {
        originalItem.selected = checked;
      }
    });
  }

  isAllSelected(): boolean {
    return this.paginatedData.length > 0 &&
      this.paginatedData.every(item => {
        const originalItem = this.materialData.find(d => d.id === item.id);
        return originalItem?.selected;
      });
  }

  onRowSelectionChange(): void {
  }

  get deleteItemDetails(): { label: string; value: string }[] {
    if (!this.selectedRowForDelete) return [];
    return [
      { label: 'S.NO', value: this.selectedRowForDelete.sno.toString() },
      { label: 'Material Name', value: this.selectedRowForDelete.materialName },
      { label: 'Sub Name', value: this.selectedRowForDelete.subName },
      { label: 'Head Name', value: this.selectedRowForDelete.headName },
    ];
  }

  onEdit(row: any): void {
    this.selectedMaterialForEdit = row;
    this.showEditModal = true;
    this.cdr.detectChanges();

    // Disable body scroll when modal is open
    if (typeof document !== 'undefined') {
      document.body.style.overflow = 'hidden';
    }
  }

  closeEditModal(): void {
    this.showEditModal = false;
    this.selectedMaterialForEdit = null;
    this.cdr.detectChanges();

    // Re-enable body scroll
    if (typeof document !== 'undefined') {
      document.body.style.overflow = '';
    }
  }

  onModalBackdropClick(event: MouseEvent): void {
    // Only close if clicking directly on the backdrop, not on any child elements
    if (event.target === event.currentTarget) {
      this.closeEditModal();
    }
  }

  onEditModalSaved(): void {
    // Reload materials list after successful update
    this.loadMaterials();
    this.closeEditModal();
  }

  onDelete(row: any): void {
    this.selectedRowForDelete = row;
    this.deleteModalOpen = true;
  }

  confirmDelete(): void {
    if (!this.selectedRowForDelete) return;

    const itemId = this.selectedRowForDelete.id;
    this.deleteStatus = 'deleting';

    this.materialService.deleteMaterial(itemId)
      .subscribe({
        next: (response: any) => {
          if (response.success) {
            this.deleteStatus = 'success';
            this.loadMaterials();
          } else {
            this.deleteErrorMessage = response.message || 'Failed to delete material.';
            this.deleteStatus = 'error';
          }
          this.cdr.detectChanges();
        },
        error: (error) => {
          this.deleteErrorMessage = error?.error?.message || 'Failed to delete material. Please try again.';
          this.deleteStatus = 'error';
          this.cdr.detectChanges();
        }
      });
  }

  closeDeleteModal(): void {
    this.deleteModalOpen = false;
    this.selectedRowForDelete = null;
    this.deleteStatus = 'idle';
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
  }

  setSelectedActive(active: boolean): void {
    const selectedItems = this.materialData.filter((item) => item.selected);

    if (selectedItems.length === 0) {
      // alert('Please select at least one material.');
      return;
    }

    const payload = selectedItems.map((item) => ({
      id: item.id,
      active,
    }));

    this.materialService.updateActive(payload).subscribe({
      next: (response) => {
        if (response?.success) {
          selectedItems.forEach((item) => {
            item.active = active;
            item.selected = false;
          });
          this.filteredData = [...this.materialData];
          this.updatePagination();
          this.cdr.detectChanges();

          // Use backend message directly
          const apiMessage = response?.message || 'Success!';
          this.successModalService.show({
            title: apiMessage,
            message: apiMessage,
            ctaText: 'OK',
            onCTA: () => {
              this.successModalService.hide();
            },
            autoHideDuration: 2000,
          });
        } else {
          // alert(response?.message || 'Failed to update material status.');
        }
      },
      error: (error) => {
        console.error('Error updating material status:', error);
        // alert(error?.error?.message || 'Failed to update material status. Please try again.');
      },
    });
  }

  formatCurrency(value: number | string): string {
    if (value === null || value === undefined || value === '') return '0.00';
    const num = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(num)) return '0.00';

    return new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(num);
  }
}
