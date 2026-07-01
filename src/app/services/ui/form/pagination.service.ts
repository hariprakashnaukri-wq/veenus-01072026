// pagination.service.ts
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface PaginationState {
  currentPage: number;
  entriesPerPage: number;
  totalItems: number;
  totalPages: number;
}

@Injectable({
  providedIn: 'root',
})
export class PaginationService {
  private paginationState = new BehaviorSubject<PaginationState>({
    currentPage: 1,
    entriesPerPage: 10,
    totalItems: 0,
    totalPages: 0,
  });

  public state$: Observable<PaginationState> = this.paginationState.asObservable();

  constructor() {}

  /**
   * Initialize pagination with total items
   */
  initialize(totalItems: number, entriesPerPage: number = 10): void {
    const totalPages = Math.ceil(totalItems / entriesPerPage) || 1;
    this.paginationState.next({
      currentPage: 1,
      entriesPerPage,
      totalItems,
      totalPages,
    });
  }

  /**
   * Update total items (useful when data changes)
   */
  updateTotalItems(totalItems: number): void {
    const currentState = this.paginationState.value;
    const totalPages = Math.ceil(totalItems / currentState.entriesPerPage) || 1;
    const currentPage = Math.min(currentState.currentPage, totalPages);

    this.paginationState.next({
      ...currentState,
      totalItems,
      totalPages,
      currentPage,
    });
  }

  /**
   * Change entries per page
   */
  setEntriesPerPage(entriesPerPage: number): void {
    const currentState = this.paginationState.value;
    // Ensure it's a number
    const entriesNum = Number(entriesPerPage);
    const totalPages = Math.ceil(currentState.totalItems / entriesNum) || 1;

    this.paginationState.next({
      ...currentState,
      entriesPerPage: entriesNum,
      totalPages,
      currentPage: 1, // Reset to first page
    });
  }

  /**
   * Go to specific page
   */
  goToPage(page: number): void {
    const currentState = this.paginationState.value;

    if (page < 1 || page > currentState.totalPages) {
      return;
    }

    this.paginationState.next({
      ...currentState,
      currentPage: page,
    });
  }

  /**
   * Go to next page
   */
  nextPage(): void {
    const currentState = this.paginationState.value;
    if (currentState.currentPage < currentState.totalPages) {
      this.goToPage(currentState.currentPage + 1);
    }
  }

  /**
   * Go to previous page
   */
  previousPage(): void {
    const currentState = this.paginationState.value;
    if (currentState.currentPage > 1) {
      this.goToPage(currentState.currentPage - 1);
    }
  }

  /**
   * Get current state
   */
  getCurrentState(): PaginationState {
    return this.paginationState.value;
  }

  /**
   * Calculate start and end indices for slicing data
   */
  getSliceIndices(): { start: number; end: number } {
    const state = this.paginationState.value;
    const start = (state.currentPage - 1) * state.entriesPerPage;
    const end = start + state.entriesPerPage;
    return { start, end };
  }

  /**
   * Get paginated data from array
   */
  getPaginatedData<T>(data: T[]): T[] {
    const { start, end } = this.getSliceIndices();
    return data.slice(start, end);
  }

  /**
   * Generate page numbers for display with ellipsis (matching data table logic)
   */
  getPageNumbers(): (number | string)[] {
    const state = this.paginationState.value;
    const { currentPage, totalPages } = state;
    const pages: (number | string)[] = [];

    // If 3 or fewer pages, show all
    if (totalPages <= 3) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
      return pages;
    }

    // More than 3 pages - use ellipsis logic
    if (currentPage === 1) {
      // At first page: [1] 2 ... last
      pages.push(1, 2, '...', totalPages);
    } else if (currentPage === totalPages) {
      // At last page: 1 ... second-last [last]
      pages.push(1, '...', totalPages - 1, totalPages);
    } else {
      // In middle: 1 ... [current] ... last
      pages.push(1, '...', currentPage, '...', totalPages);
    }

    return pages;
  }

  /**
   * Get start index for "Showing X to Y" display
   */
  getStartIndex(): number {
    const state = this.paginationState.value;
    return state.totalItems === 0 ? 0 : (state.currentPage - 1) * state.entriesPerPage + 1;
  }

  /**
   * Get end index for "Showing X to Y" display
   */
  getEndIndex(): number {
    const state = this.paginationState.value;
    const end = state.currentPage * state.entriesPerPage;
    return Math.min(end, state.totalItems);
  }

  /**
   * Reset pagination
   */
  reset(): void {
    this.paginationState.next({
      currentPage: 1,
      entriesPerPage: 10,
      totalItems: 0,
      totalPages: 1,
    });
  }
}
