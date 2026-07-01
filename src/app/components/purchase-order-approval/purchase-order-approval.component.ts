import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';

export interface PurchaseOrderItem {
  id: number;
  poNo: string;
  poDate: string;
  projectName: string;
  siteName: string;
  supplierName: string;
  netAmount: number;
  preparedBy?: string;
  approvedBy?: string;
  status: string;
  verifyStatus: string;
}

export interface PurchaseOrderApiResponse {
  success: boolean;
  result: PurchaseOrderItem[];
  message?: string;
}

@Component({
  selector: 'app-purchase-order-approval',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './purchase-order-approval.component.html',
})
export class PurchaseOrderApprovalComponent implements OnInit {
  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) {}

  selectedStatus: 'unverified' | 'verified' | 'cancelled' = 'unverified';
  animationStatus: 'unverified' | 'verified' | 'cancelled' = 'unverified';

  // Data properties
  unverifiedList: PurchaseOrderItem[] = [];
  verifiedList: PurchaseOrderItem[] = [];
  cancelledList: PurchaseOrderItem[] = [];

  // Filtered arrays
  filteredUnverifiedList: PurchaseOrderItem[] = [];
  filteredVerifiedList: PurchaseOrderItem[] = [];
  filteredCancelledList: PurchaseOrderItem[] = [];

  // Loading and state management
  loading = false;
  error = '';
  alertMessage = '';
  alertType: 'success' | 'danger' | '' = '';

  // Pagination and search
  searchTerm: string = '';
  itemsPerPage = 10;
  currentPage = 1;

  ngOnInit(): void {
    this.loadUnverifiedList();
  }

  getTotalPages(): number {
    const currentList = this.getCurrentFilteredList();
    return Math.ceil(currentList.length / this.itemsPerPage);
  }

  getPageNumbers(): number[] {
    return Array.from({ length: this.getTotalPages() }, (_, i) => i + 1);
  }

  getCurrentFilteredList(): PurchaseOrderItem[] {
    switch (this.selectedStatus) {
      case 'unverified':
        return this.filteredUnverifiedList;
      case 'verified':
        return this.filteredVerifiedList;
      case 'cancelled':
        return this.filteredCancelledList;
      default:
        return [];
    }
  }

  getPaginatedItems(): PurchaseOrderItem[] {
    const currentList = this.getCurrentFilteredList();
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;
    return currentList.slice(startIndex, endIndex);
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.getTotalPages()) {
      this.currentPage = page;
    }
  }

  goToFirstPage(): void { this.goToPage(1); }
  goToLastPage(): void { this.goToPage(this.getTotalPages()); }
  goToPreviousPage(): void { this.goToPage(this.currentPage - 1); }
  goToNextPage(): void { this.goToPage(this.currentPage + 1); }

  getStartItem(): number {
    const currentList = this.getCurrentFilteredList();
    return currentList.length > 0 ? (this.currentPage - 1) * this.itemsPerPage + 1 : 0;
  }

  getEndItem(): number {
    const currentList = this.getCurrentFilteredList();
    const end = this.currentPage * this.itemsPerPage;
    return Math.min(end, currentList.length);
  }

  onItemsPerPageChange(value: number): void {
    const parsed = Number(value) || 10;
    this.itemsPerPage = parsed;
    this.currentPage = 1;
  }

  onSearchTermChange(term: string): void {
    this.searchTerm = (term || '').trim();
    this.currentPage = 1;
    this.filteredUnverifiedList = this.filterItems(this.unverifiedList, this.searchTerm);
    this.filteredVerifiedList = this.filterItems(this.verifiedList, this.searchTerm);
    this.filteredCancelledList = this.filterItems(this.cancelledList, this.searchTerm);
  }

  private filterItems(items: PurchaseOrderItem[], searchTerm: string): PurchaseOrderItem[] {
    if (!searchTerm.trim()) {
      return [...items];
    }

    const words = searchTerm.toLowerCase().split(/\s+/).filter(Boolean);

    return items.filter((item) => {
      const searchableText = [
        item.poNo,
        item.poDate,
        item.projectName,
        item.siteName,
        item.supplierName,
        item.preparedBy,
        item.approvedBy,
        item.netAmount?.toString()
      ].filter(Boolean).join(' ').toLowerCase();

      return words.every(word => searchableText.includes(word));
    });
  }

  getTotalAmount(): number {
    const currentList = this.getPaginatedItems();
    return currentList.reduce((sum, item) => sum + (item.netAmount || 0), 0);
  }

  changeStatus(status: 'unverified' | 'verified' | 'cancelled') {
    if (this.selectedStatus === status) {
      return;
    }

    this.animationStatus = status;
    this.selectedStatus = status;
    this.currentPage = 1;

    setTimeout(() => {
      switch (status) {
        case 'unverified':
          this.loadUnverifiedList();
          break;
        case 'verified':
          this.loadVerifiedList();
          break;
        case 'cancelled':
          this.loadCancelledList();
          break;
      }
    }, 150);
  }

  retryLoading(): void {
    this.error = '';
    switch (this.selectedStatus) {
      case 'unverified':
        this.loadUnverifiedList();
        break;
      case 'verified':
        this.loadVerifiedList();
        break;
      case 'cancelled':
        this.loadCancelledList();
        break;
    }
  }

  loadUnverifiedList(): void {
    this.loading = true;
    this.error = '';

    // Dummy data - No API call
    setTimeout(() => {
      this.unverifiedList = [
        {
          id: 1,
          poNo: 'VNU/PO/25-26/00003',
          poDate: '2025-10-03',
          projectName: 'TEST PROJECT B',
          siteName: 'SITE B',
          supplierName: 'TEST SUPPLIER',
          netAmount: 5335592.20,
          preparedBy: 'ADMIN',
          approvedBy: 'ADMIN',
          status: 'Pending',
          verifyStatus: 'N'
        },
        {
          id: 2,
          poNo: 'VNU/PO/25-26/00002',
          poDate: '2025-10-03',
          projectName: 'TEST',
          siteName: 'TEST',
          supplierName: 'TEST SUPPLIER',
          netAmount: 22200.00,
          preparedBy: 'ADMIN',
          approvedBy: 'ADMIN',
          status: 'Pending',
          verifyStatus: 'N'
        },
        {
          id: 3,
          poNo: 'VNU/PO/25-26/00001',
          poDate: '2025-10-03',
          projectName: 'TEST',
          siteName: 'TEST',
          supplierName: 'TEST SUPPLIER',
          netAmount: 8660.00,
          preparedBy: 'ADMIN',
          approvedBy: 'ADMIN',
          status: 'Pending',
          verifyStatus: 'N'
        }
      ];
      this.filteredUnverifiedList = this.filterItems(this.unverifiedList, this.searchTerm);
      this.loading = false;
      this.cdr.detectChanges();
    }, 500);
  }

  loadVerifiedList(): void {
    this.loading = true;
    this.error = '';

    // Dummy data - No API call
    setTimeout(() => {
      this.verifiedList = [
        {
          id: 1,
          poNo: 'VNU/PO/25-26/00003',
          poDate: '2025-10-03',
          projectName: 'TEST PROJECT B',
          siteName: 'SITE B',
          supplierName: 'TEST SUPPLIER',
          netAmount: 5335592.20,
          preparedBy: 'ADMIN',
          approvedBy: 'ADMIN',
          status: 'Approved',
          verifyStatus: 'Y'
        },
        {
          id: 2,
          poNo: 'VNU/PO/25-26/00002',
          poDate: '2025-10-03',
          projectName: 'TEST',
          siteName: 'TEST',
          supplierName: 'TEST SUPPLIER',
          netAmount: 22200.00,
          preparedBy: 'ADMIN',
          approvedBy: 'ADMIN',
          status: 'Approved',
          verifyStatus: 'Y'
        },
        {
          id: 3,
          poNo: 'VNU/PO/25-26/00001',
          poDate: '2025-10-03',
          projectName: 'TEST',
          siteName: 'TEST',
          supplierName: 'TEST SUPPLIER',
          netAmount: 8660.00,
          preparedBy: 'ADMIN',
          approvedBy: 'ADMIN',
          status: 'Approved',
          verifyStatus: 'Y'
        }
      ];
      this.filteredVerifiedList = this.filterItems(this.verifiedList, this.searchTerm);
      this.loading = false;
      this.cdr.detectChanges();
    }, 500);
  }

  loadCancelledList(): void {
    this.loading = true;
    this.error = '';

    // Dummy data - No API call
    setTimeout(() => {
      this.cancelledList = [];
      this.filteredCancelledList = this.filterItems(this.cancelledList, this.searchTerm);
      this.loading = false;
      this.cdr.detectChanges();
    }, 500);
  }

  viewItem(item: PurchaseOrderItem): void {
    this.router.navigate(['/purchase-order-view'], {
      queryParams: {
        id: item.id,
        poNo: item.poNo
      }
    });
  }

  printItem(item: PurchaseOrderItem): void {
    console.log('Print:', item);
    window.print();
  }

  mailItem(item: PurchaseOrderItem): void {
    console.log('Mail:', item);
    this.showAlert('Email sent successfully', 'success');
  }

  revertItem(item: PurchaseOrderItem): void {
    console.log('Revert:', item);
    this.showAlert('Purchase order reverted successfully', 'success');
  }

  cancelItem(item: PurchaseOrderItem): void {
    if (confirm(`Are you sure you want to cancel PO ${item.poNo}?`)) {
      console.log('Cancel:', item);
      this.showAlert('Purchase order cancelled successfully', 'success');
    }
  }

  approveItem(item: PurchaseOrderItem): void {
    console.log('Approve:', item);
    this.showAlert('Purchase order approved successfully', 'success');
  }

  private showAlert(message: string, type: 'success' | 'danger'): void {
    this.alertMessage = message;
    this.alertType = type;
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    this.cdr.detectChanges();
  }

  closeAlert(): void {
    this.alertMessage = '';
    this.alertType = '';
    this.cdr.detectChanges();
  }
}
