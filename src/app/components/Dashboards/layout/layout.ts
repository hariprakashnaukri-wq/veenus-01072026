import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProjectWiseFilter } from '../project-wise-filter/project-wise-filter';

import { SupplierWiseFilter } from "../supplier-wise-filter/supplier-wise-filter";
import { MaterialHeadWiseFilter } from '../material-head-wise-filter/material-head-wise-filter';

type Tab = 'project' | 'material-head' | 'material' | 'supplier';

@Component({
  selector: 'app-dashboard-layout',
  standalone: true,
  imports: [CommonModule, ProjectWiseFilter,MaterialHeadWiseFilter, SupplierWiseFilter],
  templateUrl: './layout.html',
})
export class DashboardLayout implements OnInit {

  activeTab: Tab = 'project';

  tabs: { id: Tab; label: string }[] = [
    { id: 'project', label: 'Project Wise' },
    { id: 'material-head', label: 'Material Head' },
    { id: 'supplier', label: 'Supplier Wise' },
  ];

  private readonly STORAGE_KEY = 'dashboard_active_tab';

  ngOnInit(): void {
    // Load saved tab from localStorage on component init
    const savedTab = localStorage.getItem(this.STORAGE_KEY) as Tab | null;

    if (savedTab && this.tabs.some(tab => tab.id === savedTab)) {
      this.activeTab = savedTab;
    }
  }

  setTab(tab: Tab): void {
    this.activeTab = tab;
    // Save to localStorage whenever tab changes
    localStorage.setItem(this.STORAGE_KEY, tab);
  }
}
