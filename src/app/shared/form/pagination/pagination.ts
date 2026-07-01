// pagination.component.ts
import { Component, Input, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { PaginationService, PaginationState } from '../../../services/ui/form/pagination.service';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule, FormsModule],
template: `
    <div class="flex flex-col gap-3 mt-4">

      <!-- Mobile: Info Text on Top -->
      <div class="text-sm text-gray-600 text-center md:hidden">
        Showing {{ getStartIndex() }} to {{ getEndIndex() }} of {{ totalItems }} entries
      </div>

      <!-- Bottom Row: Show Entries (left) + Arrows (right) on Mobile | Full layout on Desktop -->
      <div class="flex items-center justify-between gap-4">

        <!-- Show Entries — visible on both, but styled differently -->
        <div class="flex items-center gap-2">
          <span class="text-sm text-gray-600">Show</span>
          <select
            [(ngModel)]="entriesPerPage"
            (change)="onEntriesChange()"
            class="px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option *ngFor="let option of entriesOptions" [value]="option">
              {{ option }}
            </option>
          </select>
          <span class="text-sm text-gray-600">Entries</span>
        </div>

        <!-- Info Text — Desktop only (center) -->
        <div class="text-sm text-gray-600 hidden md:block">
          Showing {{ getStartIndex() }} to {{ getEndIndex() }} of {{ totalItems }} entries
        </div>

        <!-- Pagination Controls -->
        <div class="flex items-center justify-center gap-1">
          <!-- Previous Button -->
          <button
            type="button"
            (click)="onPreviousClick()"
            [disabled]="currentPage === 1"
            class="md:px-4 px-2 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <!-- Page Numbers (hidden on mobile) -->
          <div class="hidden md:flex items-center gap-1">
            <button
              type="button"
              *ngFor="let page of pageNumbers"
              (click)="onPageClick(page)"
              [disabled]="isEllipsis(page)"
              [ngClass]="{
                'bg-blue-600 text-white border-blue-600': isCurrentPage(page),
                'cursor-default': isEllipsis(page),
                'hover:bg-gray-50': !isCurrentPage(page) && !isEllipsis(page)
              }"
              class="px-3 py-2 border border-gray-300 rounded-lg text-sm transition-colors min-w-[40px]"
            >
              {{ page }}
            </button>
          </div>

          <!-- Mobile: Current Page Indicator -->
          <span class="md:hidden px-3 py-2 border border-blue-600 bg-blue-600 text-white rounded-lg text-sm min-w-[40px] text-center">
            {{ currentPage }}
          </span>

          <!-- Next Button -->
          <button
            type="button"
            (click)="onNextClick()"
            [disabled]="currentPage === totalPages"
            class="md:px-4 px-2 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

      </div>
    </div>
  `,
})
export class PaginationComponent implements OnInit, OnDestroy {
  @Input() totalItems: number = 0;
  @Input() entriesOptions: number[] = [5, 10, 25, 50];
  @Input() defaultEntriesPerPage: number = 10;

  @Output() pageChange = new EventEmitter<PaginationState>();
  @Output() entriesChange = new EventEmitter<number>();

  currentPage: number = 1;
  entriesPerPage: number = 10;
  totalPages: number = 1;
  pageNumbers: (number | string)[] = [];

  private destroy$ = new Subject<void>();

  constructor(private paginationService: PaginationService) {}

  ngOnInit(): void {
    this.entriesPerPage = this.defaultEntriesPerPage;

    // Initialize pagination
    this.paginationService.initialize(this.totalItems, this.entriesPerPage);

    // Subscribe to pagination state changes
    this.paginationService.state$.pipe(takeUntil(this.destroy$)).subscribe((state) => {
      this.currentPage = state.currentPage;
      this.entriesPerPage = state.entriesPerPage;
      this.totalPages = state.totalPages;
      this.pageNumbers = this.paginationService.getPageNumbers();

      // Emit changes to parent
      this.pageChange.emit(state);
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Handle entries per page change
   */
  onEntriesChange(): void {
    // CRITICAL FIX: Convert to number to avoid string math issues
    const entriesPerPageNumber = Number(this.entriesPerPage);
    this.paginationService.setEntriesPerPage(entriesPerPageNumber);
    this.entriesChange.emit(entriesPerPageNumber);
  }

  /**
   * Handle page click
   */
  onPageClick(page: number | string): void {
    if (typeof page === 'number') {
      this.paginationService.goToPage(page);
    }
  }

  /**
   * Handle previous button click
   */
  onPreviousClick(): void {
    this.paginationService.previousPage();
  }

  /**
   * Handle next button click
   */
  onNextClick(): void {
    this.paginationService.nextPage();
  }

  /**
   * Check if page is ellipsis
   */
  isEllipsis(page: number | string): boolean {
    return page === '...';
  }

  /**
   * Check if page is current page
   */
  isCurrentPage(page: number | string): boolean {
    return page === this.currentPage;
  }

  /**
   * Get showing start index
   */
  getStartIndex(): number {
    return this.paginationService.getStartIndex();
  }

  /**
   * Get showing end index
   */
  getEndIndex(): number {
    return this.paginationService.getEndIndex();
  }

  /**
   * Update total items (call this when data changes)
   */
  updateTotalItems(totalItems: number): void {
    this.totalItems = totalItems;
    this.paginationService.updateTotalItems(totalItems);
  }
}
