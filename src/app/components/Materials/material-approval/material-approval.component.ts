import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

@Component({
  selector: 'app-material-approval',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './material-approval.component.html',
})
export class MaterialApprovalComponent {
  isStockModalOpen = false;

  stockList = [
    { itemName: 'CEMENT', unit: 'BAG', stockQty: 113, projectName: 'TEST', siteName: 'TEST', lastTransDate: 'No Usage', idleDays: 'Dead Stock' },
    { itemName: 'CEMENT', unit: 'BAG', stockQty: 8, projectName: 'TEST', siteName: 'TEST 2', lastTransDate: 'No Usage', idleDays: 'Dead Stock' },
    { itemName: 'CEMENT', unit: 'BAG', stockQty: 1, projectName: 'TEST PROJECT B', siteName: 'SITE B', lastTransDate: 'No Usage', idleDays: 'Dead Stock' }
  ];

  openStockModal() {
    this.isStockModalOpen = true;
  }

  closeStockModal() {
    this.isStockModalOpen = false;
  }
}
