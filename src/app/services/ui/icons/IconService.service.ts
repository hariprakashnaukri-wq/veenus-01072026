// Create this as a service: icon.service.ts

import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class IconService {
  getModuleIcon(moduleName: string): string {
    if (!moduleName) return 'fas fa-cube';

    const name = moduleName.toLowerCase().trim();

    const directMap: { [key: string]: string } = {
      home: 'fas fa-home-alt',
      admin: 'fas fa-user-cog',
      'main menu': 'fas fa-th-large',
      materials: 'fas fa-box-open',
      'daily entries': 'fas fa-calendar-check',
      accounts: 'fas fa-file-invoice',
      'payment checking': 'fas fa-credit-card',
      payroll: 'fas fa-money-check-alt',
      reports: 'fas fa-chart-line',
      approvals: 'fas fa-check-double',
      marketing: 'fas fa-bullhorn',
      customers: 'fas fa-user-friends',
      inventory: 'fas fa-warehouse',
      sales: 'fas fa-shopping-cart',
      purchase: 'fas fa-shopping-bag',
      production: 'fas fa-industry',
      hr: 'fas fa-users-cog',
      settings: 'fas fa-cog',
      dashboard: 'fas fa-tachometer-alt',
      analytics: 'fas fa-chart-pie',
    };

    // Check direct match first
    if (directMap[name]) {
      return directMap[name];
    }

    // Keyword-based matching for dynamic modules
    const keywordMap: { keyword: string; icon: string }[] = [
      { keyword: 'user', icon: 'fas fa-user-circle' },
      { keyword: 'customer', icon: 'fas fa-user-friends' },
      { keyword: 'client', icon: 'fas fa-handshake' },
      { keyword: 'product', icon: 'fas fa-box-open' },
      { keyword: 'item', icon: 'fas fa-boxes' },
      { keyword: 'material', icon: 'fas fa-layer-group' },
      { keyword: 'inventory', icon: 'fas fa-warehouse' },
      { keyword: 'stock', icon: 'fas fa-cubes' },
      { keyword: 'sale', icon: 'fas fa-shopping-cart' },
      { keyword: 'order', icon: 'fas fa-clipboard-list' },
      { keyword: 'purchase', icon: 'fas fa-shopping-bag' },
      { keyword: 'invoice', icon: 'fas fa-file-invoice-dollar' },
      { keyword: 'payment', icon: 'fas fa-credit-card' },
      { keyword: 'transaction', icon: 'fas fa-exchange-alt' },
      { keyword: 'finance', icon: 'fas fa-coins' },
      { keyword: 'accounting', icon: 'fas fa-calculator' },
      { keyword: 'account', icon: 'fas fa-file-invoice' },
      { keyword: 'report', icon: 'fas fa-chart-bar' },
      { keyword: 'analytics', icon: 'fas fa-chart-line' },
      { keyword: 'dashboard', icon: 'fas fa-tachometer-alt' },
      { keyword: 'employee', icon: 'fas fa-id-badge' },
      { keyword: 'staff', icon: 'fas fa-users' },
      { keyword: 'hr', icon: 'fas fa-users-cog' },
      { keyword: 'payroll', icon: 'fas fa-money-check-alt' },
      { keyword: 'salary', icon: 'fas fa-wallet' },
      { keyword: 'attendance', icon: 'fas fa-calendar-check' },
      { keyword: 'leave', icon: 'fas fa-calendar-times' },
      { keyword: 'production', icon: 'fas fa-industry' },
      { keyword: 'manufacturing', icon: 'fas fa-cogs' },
      { keyword: 'warehouse', icon: 'fas fa-warehouse' },
      { keyword: 'delivery', icon: 'fas fa-truck' },
      { keyword: 'shipping', icon: 'fas fa-shipping-fast' },
      { keyword: 'supplier', icon: 'fas fa-truck-loading' },
      { keyword: 'vendor', icon: 'fas fa-store' },
      { keyword: 'contract', icon: 'fas fa-file-contract' },
      { keyword: 'document', icon: 'fas fa-file-alt' },
      { keyword: 'approval', icon: 'fas fa-check-circle' },
      { keyword: 'workflow', icon: 'fas fa-project-diagram' },
      { keyword: 'notification', icon: 'fas fa-bell' },
      { keyword: 'alert', icon: 'fas fa-exclamation-triangle' },
      { keyword: 'message', icon: 'fas fa-envelope' },
      { keyword: 'communication', icon: 'fas fa-comments' },
      { keyword: 'marketing', icon: 'fas fa-bullhorn' },
      { keyword: 'campaign', icon: 'fas fa-ad' },
      { keyword: 'setting', icon: 'fas fa-cog' },
      { keyword: 'config', icon: 'fas fa-sliders-h' },
      { keyword: 'master', icon: 'fas fa-database' },
      { keyword: 'setup', icon: 'fas fa-wrench' },
      { keyword: 'log', icon: 'fas fa-history' },
      { keyword: 'audit', icon: 'fas fa-clipboard-check' },
      { keyword: 'security', icon: 'fas fa-shield-alt' },
      { keyword: 'permission', icon: 'fas fa-key' },
      { keyword: 'role', icon: 'fas fa-user-tag' },
      { keyword: 'branch', icon: 'fas fa-code-branch' },
      { keyword: 'location', icon: 'fas fa-map-marker-alt' },
      { keyword: 'department', icon: 'fas fa-building' },
      { keyword: 'category', icon: 'fas fa-tags' },
      { keyword: 'type', icon: 'fas fa-tag' },
      { keyword: 'project', icon: 'fas fa-project-diagram' },
      { keyword: 'planning', icon: 'fas fa-tasks' },
      { keyword: 'create', icon: 'fas fa-plus-circle' },
    ];

    // Find first matching keyword
    for (const mapping of keywordMap) {
      if (name.includes(mapping.keyword)) {
        return mapping.icon;
      }
    }

    // Default fallback icon
    return 'fas fa-circle';
  }

  getModuleColorClass(moduleName: string): string {
    const name = moduleName.toLowerCase().trim();

    const colorMap: { [key: string]: string } = {
      home: 'text-blue-500',
      admin: 'text-red-500',
      accounts: 'text-green-500',
      reports: 'text-purple-500',
      customers: 'text-indigo-500',
      materials: 'text-orange-500',
      payroll: 'text-teal-500',
    };

    // Check for keyword matches
    if (name.includes('report') || name.includes('analytic')) return 'text-purple-500';
    if (name.includes('customer') || name.includes('client')) return 'text-indigo-500';
    if (name.includes('payment') || name.includes('finance')) return 'text-green-500';
    if (name.includes('user') || name.includes('employee')) return 'text-blue-500';

    return colorMap[name] || 'text-gray-500';
  }
}
