export const MENU_ROUTE_MAP: Record<string, string> = {
  // Dashboard & Core
  Dashboard: 'dashboard',
  'Master File': 'master-file',

  // Login & User Management
  'Change Password': 'change-password',
  'User Creation': 'user-creation',
  'Menu Rights Allocation': 'menu-creation',
  'User Group Menu Assign': 'user-group-menu-assign',
  'User Entry Log': 'user-entry-log',

  // Settings
  'Mail Setup': 'mail-setup',
  'Financial Year Settings': 'financial-year-settings',
  'Data Backup': 'data-backup',

  // Reports & Trackers
  'Daily Activity Report': 'daily-activity-report',
  'MRN Request Tracker': 'mrn-request-tracker',
  'PO vs Bill': 'po-vs-bill',
  'Opening Stock Report': 'opening-stock-report',

  // Company & Staff
  'Company Creation': 'company-creation',
  'Company Creation List': 'company-creation-list',
  'Company Staff Creation': 'company-staff-creation',
  'Company Staff Creation List': 'company-staff-creation-list',

  // Project & Site
  'Project Creation': 'project-creation',
  'Project Creation List': 'project-creation-list',
  'Site Creation': 'site-creation',
  'Bank Creation': 'bank-creation',

  'SubContractor Labour Rate Fixing': 'subcontractor-labour-rate-fixing',

  // Supplier & Subcontractor
  'Supplier Creation': 'supplier-creation',
  'Supplier Creation List': 'supplier-creation-list',

  'Sub Contractor Creation': 'subcontractor-creation',
  'Subcontractor Creation List': 'subcontractor-creation-list',

  // Material Heads
  'Material Head Creation': 'material-head-creation',

  'Material Creation': 'material-creation',

  // Opening Stock
  'Opening Stock': 'opening-stock',
  'Opening Stock List': 'opening-stock-list',

  // Qty Rate Fixing
  'Qty Rate Fixing': 'qty-rate-fixing',
  'Qty Rate Fixing List': 'qty-rate-fixing-list',

  // Material Request & MRN Flow
  'MRN Request (Indent)': 'material-request',
  'Material Request List': 'material-request-list',
  'MRN Verification List': 'mrn-verification-list',
  'MRN - Pre-Approval List': 'mrn-pre-approval-list',
  'MRN Approval List': 'mrn-approval-list',
  'MRN Request Verification': 'mrn-request-verification',

  // Material Approval
  'Material Approval': 'material-approval',

  // Inward & Transfers
  Inward: 'inward',
  'Inward List': 'inward-list',
  'Material Transfer Request': 'material-transfer-request',
  'Transfer Between Projects': 'transfer-between-projects',
  'Transfer Between Projects List': 'transfer-between-projects-list',
  'Transfer Between Sites': 'transfer-between-sites',
  'Transfer Between Sites List': 'transfer-between-sites-list',
  'Transfer Acknowledgement': 'transfer-acknowledgement',
  'Transfer Acknowledgement List': 'transfer-acknowledgement-list',

  // Consumption
  Consumption: 'consumption',
  'Consumption List': 'consumption-list',

  // Purchase
  'Purchase Order': 'purchase-order',
  'Purchase Order List': 'purchase-order-list',
  'Purchase Order Approval': 'purchase-order-approval',
  'Purchase Bill Entry': 'purchase-bill-entry',
  'Purchase Bill Entry List': 'purchase-bill-entry-list',

  // Upload (for any file uploads)
  Upload: 'upload',
};

// Reverse map: route → human readable title
export const ROUTE_TO_TITLE_MAP = Object.fromEntries(
  Object.entries(MENU_ROUTE_MAP).map(([title, route]) => [route, title])
) as Record<string, string>;

export const NORMALIZED_MENU_ROUTE_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(MENU_ROUTE_MAP).map(([key, route]) => [
    key.toLowerCase().replace(/[–—-]/g, ' ').replace(/[()]/g, '').replace(/\s+/g, ' ').trim(),
    route,
  ])
);
