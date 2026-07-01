/* Icon mapping for Module names and menu items */

// Module Icons
export const MODULE_ICONS: { [key: string]: string } = {
  'home': 'home',
  'admin': 'admin_panel_settings',
  'main menu': 'menu',
  'materials': 'inventory_2',
  'daily entry': 'event',
  'accounts': 'account_balance',
  'payment': 'payment',
  'payroll': 'payments',
  'reports': 'assessment',
  'approvals': 'check_circle'
};

// Menu Item Icons Dropdown items
export const MENU_ITEM_ICONS: { [key: string]: string } = {
  // Admin - Entry Part
  'user creation': 'person_add',
  'menu creation': 'menu_book',
  'user entry log': 'assignment',
  'master file': 'folder',
  'mail setup': 'email',
  'change password': 'lock',
  'customer booking formula setup': 'calculate',
  'user group menu assign': 'group',
  'financial year settings': 'account_balance',
  'user device approval list': 'devices',

  // Admin - Management Report
  'daily activity report': 'analytics',
  'mrn - request tracker': 'track_changes',
  'po vs bill': 'receipt',
  'data backup': 'backup',

  // Main Menu - Master
  'company creation': 'add_business',
  'project creation': 'assignment',
  'site creation': 'location_city',
  'material head creation': 'inventory',
  'material creation': 'category',
  'supplier creation': 'local_shipping',
  'sub contractor creation': 'engineering',
  'company staff creation': 'group',
  'bank creation': 'account_balance',
  'subcontractor labour rate fixing': 'work',

  // Main Menu - Project Planning
  'boq excel upload': 'cloud_upload',
  'boq - master': 'list_alt',
  'boq master[saveas to project]': 'save',
  'boq - estimation': 'calculate',
  'boq - estimation[save as]': 'save_alt',
  'boq - material/labour rate update': 'trending_up',
  'boq - head to head [save as]': 'compare',
  'boq - revised': 'edit',
  'boq - revised approval': 'check_circle',
  'work order - boq': 'work_outline',
  'work order - approval list': 'approval',
  'work order - direct': 'direct_run',

  // Main Menu - Report Part
  'boq - revised report': 'description',
  'work order - rate fixing': 'build',
  'boq - comparison': 'compare_arrows',

  // Main Menu - Budget Analysis
  'data master': 'storage',
  'data master [saveas to project]': 'save',
  'data creation - projectwise': 'create',
  'datas report - project wise': 'bar_chart',
  'data creation saveas project - project': 'data_usage',
  'material projection - item wise': 'view_list',
  'material projection - overall': 'view_module',
  'material consumption - work done wise': 'timeline',
  'material adequacy [date wise]': 'date_range',
  'material adequacy [boq wise]': 'format_list_bulleted',
  'material adequacy [boq wise] - material rate': 'rate_review',
  'material adequacy abstract': 'summarize',

  // Materials - Entry Part
  'opening stock': 'inventory',
  'qty / rate fixing': 'calculate',
  'Qty / Rate Fixing Revised': 'edit',
  'mrn request (indent)': 'request_quote',
  'material transfer request': 'swap_horiz',
  'mrn - verification list': 'verified',
  'mrn - pre-approval list': 'approval',
  'mrn - approval list': 'approval',
  'inward': 'assignment_turned_in',
  'transfer between projects': 'swap_horiz',
  'transfer between sites': 'sync_alt',
  'transfer acknowledgement': 'check_circle',
  'consumption': 'inventory_2',
  'purchase order': 'shopping_cart',
  'purchase order approval': 'approval',
  'purchase bill entry': 'receipt',

  // Materials - Report Part
  'opening stock report': 'analytics',
  'mrn - request': 'assignment',
  'inward report list': 'assignment',

  // Daily Entry
  'daily entry': 'edit_note',
  'entry reports': 'assessment',

  // Accounts
  'account management': 'manage_accounts',
  'financial reports': 'account_balance_wallet',

  // Payment
  'payment verification': 'verified',
  'payment reports': 'receipt_long',

  // Payroll
  'salary management': 'attach_money',
  'payroll reports': 'bar_chart',

  // Reports
  'generate reports': 'description',
  'analytics': 'trending_up',

  // Approvals
  'pending approvals': 'pending',
  'approval history': 'history',

  // Dashboard
  'dash board': 'dashboard',
  'dashboard': 'dashboard'
};

/*Get icon for a Module name*/
export function getModuleIcon(moduleName: string): string {
  const key = moduleName.toLowerCase();
  return MODULE_ICONS[key] || 'folder';
}

/*Get icon for a menu item*/
export function getMenuIcon(menuName: string): string {
  const key = menuName.toLowerCase().trim();
  return MENU_ITEM_ICONS[key] || 'chevron_right';
}
