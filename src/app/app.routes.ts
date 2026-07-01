import { OfficeVoucherVerificationPending } from './components/Accounts/Voucher/office-voucher-verification-pending/office-voucher-verification-pending';
import { Routes } from '@angular/router';

// ─── Guards ───────────────────────────────────────────────────────────────────
import { authGuard } from './guards/auth-guard';
import { loginGuard } from './guards/login-guard';

// ─── Layout / Shell ───────────────────────────────────────────────────────────
import { LayoutComponent } from './wrappers/layout/layout';
import { LoginComponent } from './components/Auth/login/login.component';

// ─── [HOME] Dashboard ─────────────────────────────────────────────────────────
import { DashboardLayout } from './components/Dashboards/layout/layout';

// ─── [ADMIN] Entry Part ───────────────────────────────────────────────────────
import { UserCreationComponent } from './components/Admin/user-creation/user-creation.component';
import { MenuCreationComponent } from './components/Admin/menu-creation/menu-creation.component';
import { UserEntryLogList } from './components/Admin/user-entry-log-list/user-entry-log-list';
import { UserEntryLogComponent } from './components/Admin/user-entry-log/user-entry-log.component';
import { MasterFileComponent } from './components/Admin/master-file/master-file.component';
import { MailSetupComponent } from './components/Admin/mail-setup/mail-setup.component';
import { MailSetupList } from './components/Admin/mail-setup-list/mail-setup-list';
import { ChangePasswordComponent } from './components/Admin/change-password/change-password.component';
import { UserGroupMenuAssignComponent } from './components/Admin/user-group-menu-assign/user-group-menu-assign.component';
import { FinancialYearSettingsComponent } from './components/Admin/financial-year-settings/financial-year-settings.component';

// ─── [ADMIN] Management Reports ───────────────────────────────────────────────
import { PoVsBillComponent } from './components/po-vs-bill/po-vs-bill.component';

// ─── [MASTERS] Entry Part ─────────────────────────────────────────────────────
import { CompanyCreationComponent } from './components/Master/Entry Part/company-creation/company-creation.component';
import { CompanyCreationListComponent } from './components/Master/Entry Part/company-creation-list/company-creation-list.component';
import { ProjectCreationComponent } from './components/Master/Entry Part/project-creation/project-creation.component';
import { ProjectCreationListComponent } from './components/Master/Entry Part/project-creation-list/project-creation-list.component';
import { SiteCreationComponent } from './components/Master/Entry Part/site-creation/site-creation.component';
import { SiteCreationListComponent } from './components/Master/Entry Part/site-creation-list/site-creation-list';
import { MaterialHeadCreationComponent } from './components/Master/Entry Part/material-head-creation/material-head-creation.component';
import { MaterialCreation } from './components/Master/Entry Part/material-creation/material-creation';
import { MaterialCreationList } from './components/Master/Entry Part/material-creation-list/material-creation-list';
import { SupplierCreation } from './components/Master/Entry Part/supplier-creation/supplier-creation';
import { SupplierCreationListComponent } from './components/Master/Entry Part/supplier-creation-list/supplier-creation-list';
import { SubcontractorCreation } from './components/Master/Entry Part/subcontractor-creation/subcontractor-creation';
import { SubcontractorList } from './components/Master/Entry Part/subcontractor-creation-list/subcontractor-creation-list';
import { CompanyStaffCreation } from './components/Master/Entry Part/company-staff-creation/company-staff-creation';
import { CompanyStaffCreationListComponent } from './components/Master/Entry Part/company-staff-creation-list/company-staff-creation-list.component';
import { BankCreation } from './components/Master/Entry Part/bank-creation/bank-creation';
import { BankCreationList } from './components/Master/Entry Part/bank-creation-list/bank-creation-list';
import { SubcontractorLabourRateFixing } from './components/Master/Entry Part/subcontractor-labour-rate-fixing/subcontractor-labour-rate-fixing';
import { SubcontractorLabourRateFixingList } from './components/Master/Entry Part/subcontractor-labour-rate-fixing-list/subcontractor-labour-rate-fixing-list';
import { SiteRequestIssueSlipComponent } from './components/Materials/Entry-Part/site-request-issue-slip/site-request-issue-slip.component';
import { SiteRequestIssueSlipListComponent } from './components/Materials/Entry-Part/site-request-issue-slip-list/site-request-issue-slip-list.component';
import { SiteRequestVerificationListComponent } from './components/Materials/Entry-Part/site-request-verification-list/site-request-verification-list.component';
import { SiteRequestApprovalListComponent } from './components/Materials/Entry-Part/site-request-approval-list/site-request-approval-list.component';
import { SiteRequestVerificationPendingComponent } from './components/Approvals/Materials Part/site-request-verification-pending/site-request-verification-pending.component';
import { SiteRequestApprovalPendingComponent } from './components/Approvals/Materials Part/site-request-approval-pending/site-request-approval-pending.component';
import { LabourInformation } from './components/Master/Entry Part/labour-information/labour-information';
import { LabourInformationList } from './components/Master/Entry Part/labour-information-list/labour-information-list';

// ─── [MASTERS] Report Part ────────────────────────────────────────────────────
import { ProjectInformation } from './components/Master/Report-Part/project-information/project-information';
import { SiteInformation } from './components/Master/Report-Part/site-information/site-information';
import { MaterialHeadInformation } from './components/Master/Report-Part/material-head-information/material-head-information';
import { MaterialCreationInfoReport } from './components/Master/Report-Part/material-creation-info-report/material-creation-info-report';
import { SupplierinfoReport } from './components/Master/Report-Part/supplierinfo-report/supplierinfo-report';
import { SubcontractorinfoReport } from './components/Master/Report-Part/subcontractorinfo-report/subcontractorinfo-report';
import { CompanyStaffInfoReport } from './components/Master/Report-Part/company-staff-info-report/company-staff-info-report';
import { BankinfoReport } from './components/Master/Report-Part/bankinfo-report/bankinfo-report';

// ─── [PROJECT PLANNING] Entry Part ───────────────────────────────────────────
import { WorkorderDirect } from './components/ProjectPlanning/Entry-Part/workorder-direct/workorder-direct';
import { WorkorderDirectList } from './components/ProjectPlanning/Entry-Part/workorder-direct-list/workorder-direct-list';
import { WorkorderDirectPrint } from './components/ProjectPlanning/Entry-Part/workorder-direct-print/workorder-direct-print';
import { WorkorderDirectVerification } from './components/ProjectPlanning/Entry-Part/workorder-direct-verification/workorder-direct-verification';
import { WorkorderDirectApprovalList } from './components/ProjectPlanning/Entry-Part/workorder-direct-approval-list/workorder-direct-approval-list';
import { WorkorderDirectApprovalPending } from './components/Approvals/Boq/workorder-direct-approval-pending/workorder-direct-approval-pending';
import { ProjectBoqEstimationComponent } from './components/Master/Project-Planning-Part/project-boq-estimation/project-boq-estimation.component';
import { ProjectBoqEstimationListComponent } from './components/Master/Project-Planning-Part/project-boq-estimation-list/project-boq-estimation-list.component';

// ─── [PROJECT PLANNING - REPORT] ───────────────────────────────────────────
import { ProjectBoqEstimationReportComponent } from './components/Master/Project-Planning-Report-Part/project-boq-estimation-report/project-boq-estimation-report.component';


// ─── [MATERIALS] Entry Part ───────────────────────────────────────────────────
import { OpeningStockComponent } from './components/Materials/Entry-Part/opening-stock/opening-stock.component';
import { OpeningStockListComponent } from './components/Materials/Entry-Part/opening-stock-list/opening-stock-list.component';
import { QtyRateFixingComponent } from './components/Materials/Entry-Part/qty-rate-fixing/qty-rate-fixing.component';
import { QtyRateFixingListComponent } from './components/Materials/Entry-Part/qty-rate-fixing-list/qty-rate-fixing-list.component';
import { MaterialTransferRequestComponent } from './components/Materials/Entry-Part/material-transfer-request/material-transfer-request.component';
import { MaterialTransferRequestListComponent } from './components/Materials/Entry-Part/material-transfer-request-list/material-transfer-request-list';
import { MaterialTransferApprovalComponent } from './components/Approvals/Materials Part/tr-approval-pending/transfer-request-approval-pending';
import { MaterialTransferToBeApprovalComponent } from './components/Approvals/Materials Part/tr-tobe-approval-pending/tr-tobe-approval-pending';
import { MaterialRequestComponent } from './components/Materials/Entry-Part/material-request/material-request.component';
import { MaterialRequestListComponent } from './components/Materials/Entry-Part/material-request-list/material-request-list.component';
import { MrnVerificationListComponent } from './components/Materials/Entry-Part/mrn-verification-list/mrn-verification-list.component';
import { MrnVerificationPending } from './components/Approvals/Materials Part/mrn-verification-pending/mrn-verification-pending';
import { MrnPreApprovalComponent } from './components/Materials/Entry-Part/mrn-pre-approval/mrn-pre-approval.component';
import { MrnPreApprovalRequestComponent } from './components/Materials/Entry-Part/mrn-pre-approval-form/mrn-pre-approval-form';
import { MrnPreApprovalNotificationComponent } from './components/Approvals/Materials Part/mrn-pre-approval/mrn-pre-approval.component';
import { MrnApprovalComponent } from './components/Materials/Entry-Part/mrn-approval/mrn-approval.component';
import { MrnFinalApprovalRequestComponent } from './components/Materials/Entry-Part/mrn-approval-form/mrn-approval-form';
import { MrnApprovalNotificationComponent } from './components/Approvals/Materials Part/mrn-approval/mrn-approval.component';
import { MrnDecisionPending } from './components/Approvals/Materials Part/mrn-decision-pending/mrn-decision-pending';
import { MrnRequestVerificationComponent } from './components/Materials/Entry-Part/mrn-request-verification/mrn-request-verification.component';
import { MrnPettyCash } from './components/Approvals/Materials Part/mrn-petty-cash/mrn-petty-cash';
import { InwardComponent } from './components/Materials/Entry-Part/inward/inward.component';
import { InwardListComponent } from './components/Materials/Entry-Part/inward-list/inward-list.component';
import { InwardPending } from './components/Approvals/Materials Part/inward-pending/inward-pending';
import { InwardPendingWo } from './components/Approvals/Materials Part/inward-pending-wo/inward-pending-wo';
import { TransferBetweenProjectsComponent } from './components/Materials/Entry-Part/transfer-between-projects/transfer-between-projects.component';
import { TransferBetweenProjectsListComponent } from './components/Materials/Entry-Part/transfer-between-projects-list/transfer-between-projects-list.component';
import { TransferBetweenSitesComponent } from './components/Materials/Entry-Part/transfer-between-sites/transfer-between-sites.component';
import { TransferBetweenSitesListComponent } from './components/Materials/Entry-Part/transfer-between-sites-list/transfer-between-sites-list.component';
import { TransferAcknowledgementComponent } from './components/Materials/Entry-Part/transfer-acknowledgement/transfer-acknowledgement.component';
import { TransferAcknowledgementListComponent } from './components/Materials/Entry-Part/transfer-acknowledgement-list/transfer-acknowledgement-list.component';
import { TransferAcknowledgementPendingComponent } from './components/Approvals/Materials Part/transfer-acknowledgement-pending/transfer-acknowledgement-pending.component';
import { TransferAcknowledgementDifferenceComponent } from './components/Approvals/Materials Part/transfer-acknowledgement-difference/transfer-acknowledgement-difference.component';
import { TransferVerificationPendingComponent } from './components/Approvals/Materials Part/tr-verification-pending/transfer-request-verification-pending';
import { TransferPendingView } from './components/Approvals/Materials Part/transfer-pending-view/transfer-pending-view';
import { TransferRequestPendingView } from './components/Approvals/Materials Part/transfer-request-pending-view/transfer-request-pending-view';
import { ConsumptionComponent } from './components/Materials/Entry-Part/consumption/consumption.component';
import { ConsumptionListComponent } from './components/Materials/Entry-Part/consumption-list/consumption-list.component';
import { MaterialReturnComponent } from './components/Materials/Entry-Part/material-return/material-return.component';
import { MaterialReturnListComponent } from './components/Materials/Entry-Part/material-return-list/material-return-list.component';
import { MaterialTransferAdjustmentComponent } from './components/Materials/Entry-Part/material-transfer-adjustment/material-transfer-adjustment.component';
import { MaterialTransferAdjustmentListComponent } from './components/Materials/Entry-Part/material-transfer-adjustment-list/material-transfer-adjustment-list.component';
import { MaterialApprovalComponent } from './components/Materials/material-approval/material-approval.component';
import { PurchaseOrder } from './components/Materials/Entry-Part/purchase-order/purchase-order';
import { PurchaseOrderListComponent } from './components/Materials/Entry-Part/purchase-order-list/purchase-order-list';
import { PurchaseOrderApproval } from './components/Materials/Entry-Part/purchase-order-approval/purchase-order-approval';
import { PurchaseOrderAmdComponent } from './components/Materials/Entry-Part/purchase-order-amd/purchase-order-amd';
import { PurchaseOrderAmdRate } from './components/Materials/Entry-Part/purchase-order-amd-rate/purchase-order-amd-rate';
import { PurchaseOrderAmdList } from './components/Materials/Entry-Part/purchase-order-amd-list/purchase-order-amd-list';
import { PoQtyAmendmentApprovalPendingComponent } from './components/Approvals/Materials Part/po-qty-amendment/po-qty-amendment';
import { PoRateAmendmentApprovalPendingComponent } from './components/Approvals/Materials Part/po-rate-amendment/po-rate-amendment';
import { PendingPOListComponent } from './components/Approvals/Materials Part/pending-po/pending-po';
import { PendingCashPo } from './components/Approvals/Materials Part/pending-cash-po/pending-cash-po';
import { PoWoVerificationListComponent } from './components/Approvals/Materials Part/po-wo-verification-pending/po-wo-verification-pending';
import { PoWoApprovalListComponent } from './components/Approvals/Materials Part/po-wo-approval-pending/po-wo-approval-pending';
import { PurchaseBillEntry } from './components/Materials/Entry-Part/purchase-bill-entry/purchase-bill-entry';
import { PurchaseBillEntryListComponent } from './components/Materials/Entry-Part/purchase-bill-entry-list/purchase-bill-entry-list';
import { PurchaseBillEntryDirectComponent } from './components/Materials/Entry-Part/purchase-bill-entry-direct/purchase-bill-entry-direct.component';
import { PurchaseBillEntryDirectListComponent } from './components/Materials/Entry-Part/purchase-bill-entry-direct-list/purchase-bill-entry-direct-list.component';
import { PurchaseBillEntryApproval } from './components/Materials/Entry-Part/purchase-bill-entry-approval/purchase-bill-entry-approval';
import { SupplierBillPending } from './components/Approvals/Materials Part/supplier-bill-pending/supplier-bill-pending';
import { SupplierBillApproval } from './components/Approvals/Materials Part/supplier-bill-approval/supplier-bill-approval';
import { RentalWorkorder } from './components/Materials/Entry-Part/rental-workorder/rental-workorder';
import { RentalWorkOrderListComponent } from './components/Materials/Entry-Part/rental-workorder-list/rental-workorder-list';
import { RentalWorkorderApproval } from './components/Materials/Entry-Part/rental-workorder-approval/rental-workorder-approval';
import { PendingRwo } from './components/Approvals/Materials Part/pending-rwo/pending-rwo';
import { WorkorderPrint } from './components/ProjectPlanning/Entry-Part/workorder-print/workorder-print';
// ─── [MATERIALS] Report Part ──────────────────────────────────────────────────
import { OpeningStockReportComponent } from './components/Materials/Report-Part/opening-stock-report/opening-stock-report.component';
import { QtyRateFixingReportComponent } from './components/Materials/Report-Part/qty-rate-fixing-report/qty-rate-fixing-report.component';
import { MrnReport } from './components/Materials/Report-Part/mrn-report/mrn-report';
import { MRNApprovalReport } from './components/Materials/Report-Part/mrnapproval-report/mrnapproval-report';
import { PoInvoice } from './components/Materials/Report-Part/po-invoice/po-invoice';
import { TransferBetweenProjectReport } from './components/Materials/Report-Part/transfer-between-project-report/transfer-between-project-report';
import { TransferBetweenSiteReport } from './components/Materials/Report-Part/transfer-between-site-report/transfer-between-site-report';
import { ExpenseReportComponent } from './components/Materials/Report-Part/expense-report/expense-report.component';
import { StockReportComponent } from './components/Materials/Report-Part/stock-report/stock-report';
import { InwardReportComponent } from './components/Materials/Report-Part/inward-report/inward-report.component';
import { PurchaseBillReportComponent } from './components/Materials/Report-Part/purchase-bill-report/purchase-bill-report.component';
import { PendingApprovalReportComponent } from './components/Materials/Report-Part/pending-approval-report/pending-approval-report.component';
import { PendingInwardDetailsReportComponent } from './components/Materials/Report-Part/pending-inward-details-report/pending-inward-details-report.component';
import { PendingTransferDetailsReportComponent } from './components/Materials/Report-Part/pending-transfer-details-report/pending-transfer-details-report.component';
import { PendingTransferAcknowledgementReportComponent } from './components/Materials/Report-Part/pending-transfer-acknowledgement-report/pending-transfer-acknowledgement-report.component';
import { PendingPoReportComponent } from './components/Materials/Report-Part/pending-po-report/pending-po-report.component';
import { PendingBillDetailsReportComponent } from './components/Materials/Report-Part/pending-bill-details-report/pending-bill-details-report.component';
import { MaterialRateListReportComponent } from './components/Materials/Report-Part/material-rate-list-report/material-rate-list-report.component';
import { SupplierBillSummaryReportComponent } from './components/Materials/Report-Part/supplier-bill-summary-report/supplier-bill-summary-report.component';

// ─── [DAILY ENTRIES] Labour – Entry Part ─────────────────────────────────────
import { SubcontractorAttendanceComponent } from './components/DailyEntries/Entry-Part/subcontractor-attendance/subcontractor-attendance';
import { SubcontractorAttendanceList } from './components/DailyEntries/Entry-Part/subcontractor-attendance-list/subcontractor-attendance-list';
import { SubcontractorAttendanceApproval } from './components/DailyEntries/Entry-Part/subcontractor-attendance-approval/subcontractor-attendance-approval';
import { SubcontractorAttendancePending } from './components/DailyEntries/Entry-Part/subcontractor-attendance-pending/subcontractor-attendance-pending';
import { SubcontractorNmrBillGeneration } from './components/DailyEntries/Entry-Part/subcontractor-nmr-bill-generation/subcontractor-nmr-bill-generation';
import { SubcontractorNmrBillGenerationList } from './components/DailyEntries/Entry-Part/subcontractor-nmr-bill-generation-list/subcontractor-nmr-bill-generation-list';
import { NmrVerificationListComponent } from './components/DailyEntries/Entry-Part/subcontractor-nmr-bill-verification-list/subcontractor-nmr-bill-verification-list';
import { NmrApprovalListComponent } from './components/DailyEntries/Entry-Part/subcontractor-nmr-bill-approval-list/subcontractor-nmr-bill-approval-list';
import { SubcontractorNmrBillApprovalPending } from './components/Approvals/Boq/subcontractor-nmr-bill-approval-pending/subcontractor-nmr-bill-approval-pending';

// ─── [DAILY ENTRIES] Labour – Report Part ────────────────────────────────────
import { SubcontractorNmrAttendanceReportComponent } from './components/DailyEntries/Labour-Report-Part/subcontractor-nmr-attendance-report/subcontractor-nmr-attendance-report.component';
import { SubcontractorNmrWeeklyReportComponent } from './components/DailyEntries/Labour-Report-Part/subcontractor-nmr-weekly-report/subcontractor-nmr-weekly-report.component';
import { WeeklyPaymentAllReportComponent } from './components/DailyEntries/Labour-Report-Part/weekly-payment-all-report/weekly-payment-all-report.component';
import { DailyWorkDoneComponent } from './components/DailyEntries/Subcont-Entry-Part/daily-work-done/daily-work-done.component';
import { DailyWorkDoneNewComponent } from './components/DailyEntries/Subcont-Entry-Part/daily-work-done-new/daily-work-done-new.component';
import { DailyWorkDoneApprovalListComponent } from './components/Approvals/Daily-Entries/daily-work-done-approval-list/daily-work-done-approval-list.component';
import { DailyWorkDoneApprovalPending } from './components/Approvals/Daily-Entries/daily-work-done-approval-pending/daily-work-done-approval-pending';


// ─── [DAILY ENTRIES] SubContractor – Entry Part ───────────────────────────────
import { SubcontractorStageWiseRateFixing } from './components/DailyEntries/Entry-Part/stage-wise-rate-fixing/stage-wise-rate-fixing';
import { SubcontractorStageWiseRateFixingList } from './components/DailyEntries/Entry-Part/subcontractor-stage-wise-rate-fixing-list/subcontractor-stage-wise-rate-fixing-list';
import { SubcontractorStageWiseVerificationPending } from './components/DailyEntries/Entry-Part/subcontractor-stage-wise-verification-pending/subcontractor-stage-wise-verification-pending';
import { SubcontractorStageWiseApprovalList } from './components/DailyEntries/Entry-Part/subcontractor-stage-wise-approval-list/subcontractor-stage-wise-approval-list';
import { BillGenerationDirect } from './components/DailyEntries/Subcont-Entry-Part/bill-generation-direct/bill-generation-direct';
import { BillDirectList } from './components/DailyEntries/Subcont-Entry-Part/bill-direct-list/bill-direct-list';
import { BillDirectApprovalList } from './components/DailyEntries/Subcont-Entry-Part/bill-direct-approval-list/bill-direct-approval-list';
import { BillDirectApprovalPending } from './components/DailyEntries/Subcont-Entry-Part/bill-direct-approval-pending/bill-direct-approval-pending';
import { BillDirectPrint } from './components/DailyEntries/Subcont-Entry-Part/bill-direct-print/bill-direct-print';
import { SubcontractorBillDirectVerificationPending } from './components/Approvals/Boq/subcontractor-bill-direct-verification-pending/subcontractor-bill-direct-verification-pending';
import { StageWiseBillGeneration } from './components/DailyEntries/Entry-Part/stage-wise-bill-generation/stage-wise-bill-generation';
import { SubcontractorStageBillGenerationList } from './components/DailyEntries/Entry-Part/subcontractor-stage-bill-generation-list/subcontractor-stage-bill-generation-list';
import { SubcontractorStageBillVerificationPending } from './components/DailyEntries/Entry-Part/subcontractor-stage-bill-verification-pending/subcontractor-stage-bill-verification-pending';
import { SubcontractorStageBillApprovalListComponent } from './components/DailyEntries/Entry-Part/subcontractor-stage-bill-approval-list/subcontractor-stage-bill-approval-list';
import { SubcontractorStageBillApprovalPending } from './components/DailyEntries/Entry-Part/subcontractor-stage-bill-approval-pending/subcontractor-stage-bill-approval-pending';
import { BillSummaryNmrWorkComponent } from './components/DailyEntries/Subcont-Report-Part/bill-summary-nmr-work/bill-summary-nmr-work';
import { BillSummaryRateWorkComponent } from './components/DailyEntries/Subcont-Report-Part/bill-summary-rate-work/bill-summary-rate-work';
import { DailyWorkDoneDprNewReportComponent } from './components/DailyEntries/Subcont-Report-Part/daily-work-done-dpr-new-report/daily-work-done-dpr-new-report.component';

// ─── [ACCOUNTS] Voucher ───────────────────────────────────────────────────────
import { SiteVoucher } from './components/Accounts/Voucher/site-voucher/site-voucher';
import { OfficeVoucherApprovalList } from './components/Accounts/Voucher/office-voucher-approval-list/office-voucher-approval-list';
import { OfficeVoucherVerificationList } from './components/Accounts/Voucher/office-voucher-verification-list/office-voucher-verification-list';
import { OfficeVoucherApprovalPending } from './components/Accounts/Voucher/office-voucher-approval-pending/office-voucher-approval-pending';
// ─── Misc / Shared ────────────────────────────────────────────────────────────
import { UploadComponent } from './components/upload/upload.component';
import { DataBackupComponent } from './components/data-backup/data-backup.component';
import { FormInputComponent } from './shared/form/form-input/form-input';
import { DemoFormComponent } from './shared/demo-one/demo-one';
import { BoqEstimationRevisedComponent } from './components/Master/Project-Planning-Part/boq-estimation-revised/boq-estimation-revised.component';
import { BoqEstimationRevisedListComponent } from './components/Master/Project-Planning-Part/boq-estimation-revised-list/boq-estimation-revised-list.component';
import { BoqRevisedApprovalPendingComponent } from './components/Approvals/Boq/boq-revised-approval-pending/boq-revised-approval-pending';
import { BoqRevisionApprovedListComponent } from './components/Approvals/Boq/boq-revision-approved-list/boq-revision-approved-list';
import { mobileReportGuard } from './guards/mobile-guard';
import { WorkorderBoq } from './components/ProjectPlanning/Entry-Part/workorder-boq/workorder-boq';
import { WorkorderBoqList } from './components/ProjectPlanning/Entry-Part/workorder-boq-list/workorder-boq-list';
import { WorkorderBoqVerificationPending } from './components/ProjectPlanning/Entry-Part/workorder-boq-verification-pending/workorder-boq-verification-pending';
import { SiteVoucherList } from './components/Accounts/Voucher/site-voucher-list/site-voucher-list';
import { SiteVoucherApprovalList } from './components/Accounts/Voucher/site-voucher-approval-list/site-voucher-approval-list';
import { StaffVoucher } from './components/Accounts/Voucher/staff-voucher/staff-voucher';
import { BillGenerationBOQ } from './components/DailyEntries/Subcont-Entry-Part/bill-generation/bill-generation';

import { SubcontractorBillGenerationList } from './components/DailyEntries/Subcont-Entry-Part/subcontractor-bill-generation-list/subcontractor-bill-generation-list';
import { SubcontractorBillGenerationListPrint } from './components/DailyEntries/Subcont-Entry-Part/subcontractor-bill-generation-list-print/subcontractor-bill-generation-list-print';
import { SubcontractorBillGenerationVerificationPending } from './components/DailyEntries/Subcont-Entry-Part/subcontractor-bill-generation-verification-pending/subcontractor-bill-generation-verification-pending';

import { SubcontractorBillGenerationApprovalList } from './components/DailyEntries/Subcont-Entry-Part/subcontractor-bill-generation-approval-list/subcontractor-bill-generation-approval-list';

import { SupplierQuotation } from './components/Approvals/Materials Part/supplier-quotation/supplier-quotation';
import { StaffAttendance } from './components/Payroll/HR Entries/staff-attendance/staff-attendance';
import { PunchInOutList } from './components/Payroll/HR Entries/staff-punch-in-out-list/staff-punch-in-out-list';
import { PendingQuoteComponent } from './components/Approvals/Materials Part/pending-quote-list/pending-quote-list';
import { SupplierQuotationList } from './components/Approvals/Materials Part/supplier-quotation-list/supplier-quotation-list';
import { PendingQuoteVerificationPending } from './components/Approvals/Materials Part/pending-quote-verification-pending/pending-quote-verification-pending';
import { PendingQuoteApprovalPending } from './components/Approvals/Materials Part/pending-quote-approval-pending/pending-quote-approval-pending';
import { StaffVoucherList } from './components/Accounts/Voucher/staff-voucher-list/staff-voucher-list';
import { DailyActivitiesSummaryComponent } from './components/Admin/Management Report/daily-activity-report/daily-activity-report';
import { WorkOrderReportComponent } from './components/Master/Project-Planning-Report-Part/work-order-report/work-order-report.component';
import { StoreTransferPendingComponent } from './components/Approvals/Materials Part/store-transfer-pending/store-transfer-pending';
import { PunchInOutReportComponent } from './components/Payroll/HR Reports/punch-in-out-report/punch-in-out-report.component';
import { AdvanceRequisitionVoucher } from './components/DailyEntries/Subcont-Entry-Part/advance-requisition-voucher/advance-requisition-voucher';
import { HolidayEntry } from './components/Payroll/HR Entries/holiday-entry/holiday-entry';
import { HolidayEntryList } from './components/Payroll/HR Entries/holiday-entry-list/holiday-entry-list';
import { AdvanceReqVoucherList } from './components/DailyEntries/Subcont-Entry-Part/advance-requisition-voucher-list/advance-requisition-voucher-list';
import { MaterialRequestTrackerReport } from './components/Admin/Management Report/material-request-tracker-report/material-request-tracker-report';
import { MaterialPoVsBillReport } from './components/Admin/Management Report/material-po-vs-bill-report/material-po-vs-bill-report';
import { AdvReqVoucherApprovalList } from './components/DailyEntries/Subcont-Entry-Part/adv-req-voucher-approval-list/adv-req-voucher-approval-list';
import { AdvReqVoucherApprovalPending } from './components/DailyEntries/Subcont-Entry-Part/adv-req-voucher-approval-pending/adv-req-voucher-approval-pending';
import { SupplierPaymentRequisition } from './components/Approvals/Accounts/supplier-payment-requisition/supplier-payment-requisition';
import { SupplierPaymentRequisitionApproval } from './components/Approvals/Accounts/supplier-payment-requisition-approval/supplier-payment-requisition-approval';
import { BoqRevisedReportComponent } from './components/Master/Project-Planning-Part/boq-revised-report/boq-revised-report.component';
import { StaffAttendanceListComponent } from './components/Payroll/HR Entries/staff-attendance-list/staff-attendance-list';
import { OfficeVoucherList } from './components/Accounts/Voucher/office-voucher-list/office-voucher-list';
import { OfficeVoucher } from './components/Accounts/Voucher/office-voucher/office-voucher';
import { StaffRequisitionSlip } from './components/Payroll/HR Entries/staff-requisition-slip/staff-requisition-slip';
import { StaffRequisitionList } from './components/Payroll/HR Entries/staff-requisition-slip-list/staff-requisition-slip-list';
import { StaffRequisitionVerificationPending } from './components/Payroll/HR Entries/staff-requisition-slip-verification-pending/staff-requisition-slip-verification-pending';
import { StaffRequisitionApprovalPending } from './components/Payroll/HR Entries/staff-requisition-slip-approval-pending/staff-requisition-slip-approval-pending';
import { StaffRequisitionApprovalList } from './components/Payroll/HR Entries/staff-requisition-slip-approval-list/staff-requisition-slip-approval-list';
import { SiteVoucherApprovalPending } from './components/Accounts/Voucher/site-voucher-approval-pending/site-voucher-approval-pending';
import { SupplierPaymentPending } from './components/Approvals/Accounts/supplier-payment-pending/supplier-payment-pending';
import { InwardListReportComponent } from './components/Materials/Report-Part/inward-list-report/inward-list-report';
import { MaterialQtyFixingComparisonComponent } from './components/Materials/Report-Part/material-qty-fixing-comparison-report/material-qty-fixing-comparison-report';
import { PurchaseOrderReportComponent } from './components/Materials/Report-Part/purchase-order-report/purchase-order-report';
import { CashBookSiteReportComponent } from './components/Accounts/Voucher/cash-book-report-part/cash-book-site-report/cash-book-site-report';
import { OfficeCashBookReportComponent } from './components/Accounts/Voucher/cash-book-report-part/office-cash-book-report/office-cash-book-report';
import { CashBookStaffReportComponent } from './components/Accounts/Voucher/cash-book-report-part/cash-book-staff-report/cash-book-staff-report';

// PAYROLL
// HR REPORTS
import { StaffAttendanceReportComponent } from './components/Payroll/HR Reports/staff-attendance-report/staff-attendance-report.component';
import { PunchInOutWorkingsReportComponent } from './components/Payroll/HR Reports/punch-in-out-workings-report/punch-in-out-workings-report.component';
import { ContraVoucher } from './components/Accounts/Voucher/contra-voucher/contra-voucher';
import { ContraVoucherList } from './components/Accounts/Voucher/contra-voucher-list/contra-voucher-list';
import { SubcontractorStageWiseApprovalPending } from './components/DailyEntries/Entry-Part/subcontractor-stage-wise-approval-pending/subcontractor-stage-wise-approval-pending';
import { SubcontractorPaymentRequisition } from './components/Approvals/Accounts/subcontractor-payment-requisition/subcontractor-payment-requisition';
import { SubcontractorPaymentRequisitionApproval } from './components/Approvals/Accounts/subcontractor-payment-requisition-approval/subcontractor-payment-requisition-approval';
import { SubcontractorPaymentPending } from './components/Approvals/Accounts/subcontractor-payment-pending/subcontractor-payment-pending';
import { MaintenancePageComponent } from './components/Maintenance/maintenance-page.component/maintenance-page.component';
import { maintenanceGuard } from './guards/maintenance-guard';
import { StaffRequisitionReportComponent } from './components/Payroll/HR Reports/staff-requisition-report/staff-requisition-report';

import { AdvRequisitionPaymentPending } from './components/DailyEntries/Subcont-Entry-Part/adv-requisition-payment-pending/adv-requisition-payment-pending';

// ─── [BUDGET ANALYSIS] Data Master ────────────────────────────────────────────
import { DataMasterMaterialComponent } from './components/Budget-Analysis/Data-Master/data-master-material/data-master-material.component';
import { DataMasterLabourComponent } from './components/Budget-Analysis/Data-Master/data-master-labour/data-master-labour.component';
import { DataMasterLabourWorkComponent } from './components/Budget-Analysis/Data-Master/data-master-labour-work/data-master-labour-work.component';
import { DataMasterOthersComponent } from './components/Budget-Analysis/Data-Master/data-master-others/data-master-others.component';
import { DataMasterMachineryComponent } from './components/Budget-Analysis/Data-Master/data-master-machinery/data-master-machinery.component';
import { DataMasterOverheadComponent } from './components/Budget-Analysis/Data-Master/data-master-overhead/data-master-overhead.component';
import { DailyWorkDoneListComponent } from './components/DailyEntries/Subcont-Entry-Part/daily-work-done-list/daily-work-done-list.component';
import { DailyWorkDoneNewListComponent } from './components/DailyEntries/Subcont-Entry-Part/daily-work-done-new-list/daily-work-done-new-list.component';
import { mobileSessionRestrictionGuard } from './guards/mobile-session-restriction';
import { SubcontractorLabourAttendanceComponent } from './components/DailyEntries/Labour-Entry-Part/subcontractor-labour-attendance/subcontractor-labour-attendance';
import { SubcontractorLabourAttendanceList } from './components/DailyEntries/Labour-Entry-Part/subcontractor-labour-attendance-list/subcontractor-labour-attendance-list';
import { SubcontractorLabourAttendanceApprovalList } from './components/Approvals/Daily-Entries/subcontractor-labour-attendance-approval-list/subcontractor-labour-attendance-approval-list';
import { SubcontractorLabourAttendancePending } from './components/Approvals/Daily-Entries/subcontractor-labour-attendance-pending/subcontractor-labour-attendance-pending';
import { SupplierLedgerReportComponent } from './components/Accounts/Voucher/ledger-reports/supplier-ledger-report/supplier-ledger-report';
import { SubContractorLedgerReportComponent } from './components/Accounts/Voucher/ledger-reports/subcontractor-ledger-report/subcontractor-ledger-report';
import { SubcontractorBillGenerationApprovalPending } from './components/DailyEntries/Subcont-Entry-Part/subcontractor-bill-generation-approval-pending/subcontractor-bill-generation-approval-pending';
import { SupplierPaymentOutstanding } from './components/PaymentChecking/Supplier/supplier-payment-outstanding/supplier-payment-outstanding';
import { SupplierBillSummary } from './components/PaymentChecking/Supplier/supplier-bill-summary/supplier-bill-summary';
import { SubcontractorPaymentOutstanding } from './components/PaymentChecking/SubContractor/subcontractor-payment-outstanding/subcontractor-payment-outstanding';
import { SubcontractorBillSummary } from './components/PaymentChecking/SubContractor/subcontractor-bill-summary/subcontractor-bill-summary';
import { BOQExcelUpload } from './components/ProjectPlanning/Entry-Part/boq-excel-upload/boq-excel-upload';
import { VrindhavanaPoInvoice } from './components/Materials/Report-Part/vrindhavana-po-invoice/vrindhavana-po-invoice';
import { PoInvoiceReportVrindhavana } from './components/Materials/Report-Part/po-invoice-report-vrindhavana/po-invoice-report-vrindhavana';
import { PoBillInvoiceReportVrindhavana } from './components/Materials/Report-Part/purchase-bill-invoice/purchase-bill-invoice';
import { AdvanceReqVoucherPrint } from './components/DailyEntries/Subcont-Entry-Part/advance-requisition-voucher-print/advance-requisition-voucher-print';
import { OfficeVoucherPrint } from './components/Accounts/Voucher/office-voucher-print/office-voucher-print';
import { InwardPrint } from './components/Materials/Report-Part/inward-print/inward-print';
import { BoqEstimationSaveAsOptionComponent } from './components/Master/Project-Planning-Part/boq-estimation-save-as-option/boq-estimation-save-as-option.component';
import { QuotePrint } from './components/Materials/Report-Part/quote-print/quote-print';
import { BoqHeadToHeadSaveAsOptionComponent } from './components/Master/Project-Planning-Part/boq-head-to-head-save-as-option/boq-head-to-head-save-as-option.component';

// ════════════════════════════════════════════════════════════════════════════════
// ROUTES
// ════════════════════════════════════════════════════════════════════════════════

export const routes: Routes = [

  // ── Public ──────────────────────────────────────────────────────────────────
  {
    path: 'maintenance',
    component: MaintenancePageComponent,
  },
  {
    path: 'login',
    component: LoginComponent,
    canActivate: [loginGuard],
  },

  // ── Mobile report access (token via query param) ───────────────────────
  {
    path: 'mobile-mrn-report',
    component: MrnReport,
    canActivate: [mobileReportGuard, maintenanceGuard]
  },
  {
    path: 'mobile-inward-report',
    component: InwardReportComponent,
    canActivate: [mobileReportGuard, maintenanceGuard],
    runGuardsAndResolvers: 'always'
  },
  {
    path: 'mobile-stock-report',
    component: StockReportComponent,
    canActivate: [mobileReportGuard, maintenanceGuard]
  },
  {
    path: 'mobile-nmr-weekly-report',
    component: SubcontractorNmrWeeklyReportComponent,
    canActivate: [mobileReportGuard, maintenanceGuard]
  },
  { path: 'mobile-pending-quote-list-comparison', canActivate: [mobileReportGuard, maintenanceGuard], component: PendingQuoteComponent },
  { path: 'mobile-pending-quote-verification-comparison', canActivate: [mobileReportGuard, maintenanceGuard], component: PendingQuoteVerificationPending },
  { path: 'mobile-pending-quote-approval-comparison', canActivate: [mobileReportGuard, maintenanceGuard], component: PendingQuoteApprovalPending },

  // ── Protected (requires auth) ────────────────────────────────────────────────
  {
    path: '',
    component: LayoutComponent,
    canActivate: [authGuard, mobileSessionRestrictionGuard],
    children: [

      // ── Maintenance shell: single guard covers ALL children ──────────────────
      {
        path: '',
        canActivate: [maintenanceGuard],
        children: [

          // ┌───────────────────────────────────────────────────────────────────┐
          // │  MODULE: HOME                                                      │
          // └───────────────────────────────────────────────────────────────────┘
          { path: 'dashboard', component: DashboardLayout },
          { path: 'dashboard1', component: DashboardLayout },

          // ┌───────────────────────────────────────────────────────────────────┐
          // │  MODULE: ADMIN                                                     │
          // └───────────────────────────────────────────────────────────────────┘
          { path: 'work-order-report', component: WorkOrderReportComponent },
          { path: 'store-transfer-pending', component: StoreTransferPendingComponent },
          { path: 'user-creation', component: UserCreationComponent },
          { path: 'menu-rights-allocation', component: MenuCreationComponent },
          { path: 'user-entry-log', component: UserEntryLogComponent },
          { path: 'user-entry-log-list', component: UserEntryLogList },
          { path: 'master-file', component: MasterFileComponent },
          { path: 'mail-setup', component: MailSetupComponent },
          { path: 'mail-setup-list', component: MailSetupList },
          { path: 'change-password', component: ChangePasswordComponent },
          { path: 'user-group-menu-assign', component: UserGroupMenuAssignComponent },
          { path: 'financial-year-settings', component: FinancialYearSettingsComponent },
          { path: 'daily-activity-report', component: DailyActivitiesSummaryComponent },
          { path: 'mrn-request-tracker-report', component: MaterialRequestTrackerReport },
          { path: 'po-vs-bill', component: PoVsBillComponent },

          // ┌───────────────────────────────────────────────────────────────────┐
          // │  MODULE: MASTERS                                                   │
          // └───────────────────────────────────────────────────────────────────┘
          { path: 'company-creation', component: CompanyCreationComponent },
          { path: 'company-creation-list', component: CompanyCreationListComponent },
          { path: 'project-creation', component: ProjectCreationComponent },
          { path: 'project-creation-list', component: ProjectCreationListComponent },
          { path: 'site-creation', component: SiteCreationComponent },
          { path: 'site-creation-list', component: SiteCreationListComponent },
          { path: 'material-head-creation', component: MaterialHeadCreationComponent },
          { path: 'material-creation', component: MaterialCreation },
          { path: 'material-creation-list', component: MaterialCreationList },
          { path: 'supplier-creation', component: SupplierCreation },
          { path: 'supplier-creation-list', component: SupplierCreationListComponent },
          { path: 'subcontractor-creation', component: SubcontractorCreation },
          { path: 'subcontractor-creation-list', component: SubcontractorList },
          { path: 'company-staff-creation', component: CompanyStaffCreation },
          { path: 'company-staff-creation-list', component: CompanyStaffCreationListComponent },
          { path: 'bank-creation', component: BankCreation },
          { path: 'bank-creation-list', component: BankCreationList },
          { path: 'subcontractor-labour-rate-fixing', component: SubcontractorLabourRateFixing },
          { path: 'subcontractor-labour-rate-fixing-list', component: SubcontractorLabourRateFixingList },
          { path: 'project-info-report', component: ProjectInformation },
          { path: 'site-info-report', component: SiteInformation },
          { path: 'material-head-info-report', component: MaterialHeadInformation },
          { path: 'material-creation-info-report', component: MaterialCreationInfoReport },
          { path: 'supplier-info-report', component: SupplierinfoReport },
          { path: 'subcontractor-info-report', component: SubcontractorinfoReport },
          { path: 'company-staff-info-report', component: CompanyStaffInfoReport },
          { path: 'bank-info-report', component: BankinfoReport },
          { path: 'project-boq-estimation', component: ProjectBoqEstimationComponent },
          { path: 'project-boq-estimation-list', component: ProjectBoqEstimationListComponent },
          { path: 'boq-revised', component: BoqEstimationRevisedComponent },
          { path: 'boq-revised-list', component: BoqEstimationRevisedListComponent },
          { path: 'boq-revised-approval-pending', component: BoqRevisedApprovalPendingComponent },
          { path: 'boq-revised-approved-list', component: BoqRevisionApprovedListComponent },
          { path: 'project-boq-estimation-report', component: ProjectBoqEstimationReportComponent },
          { path: 'labour-information', component: LabourInformation },
          { path: 'labour-information-list', component: LabourInformationList },

          // ┌───────────────────────────────────────────────────────────────────┐
          // │  MODULE: APPROVALS                                                 │
          // └───────────────────────────────────────────────────────────────────┘
          { path: 'supplier-quotation', component: SupplierQuotation },
          { path: 'supplier-quotation-list', component: SupplierQuotationList },
          { path: 'pending-quote-list', component: PendingQuoteComponent },
          { path: 'pending-quote-verification-pending', component: PendingQuoteVerificationPending },
          { path: 'pending-quote-approval-pending', component: PendingQuoteApprovalPending },

          { path: 'supplier-payment-requisition-list', component: SupplierPaymentRequisition },
          { path: 'supplier-payment-requisition-approval', component: SupplierPaymentRequisitionApproval },
          { path: 'supplier-payment-pending', component: SupplierPaymentPending },

          { path: 'subcontractor-payment-requisition-list', component: SubcontractorPaymentRequisition },
          { path: 'subcontractor-payment-requisition-approval', component: SubcontractorPaymentRequisitionApproval },
          { path: 'subcontractor-payment-pending', component: SubcontractorPaymentPending },

          { path: 'supplier-ledger-report', component: SupplierLedgerReportComponent },
          { path: 'subcontractor-ledger-report', component: SubContractorLedgerReportComponent },

          // ┌───────────────────────────────────────────────────────────────────┐
          // │  MODULE: PROJECT PLANNING                                          │
          // └───────────────────────────────────────────────────────────────────┘
          { path: 'workorder-direct', component: WorkorderDirect },
          { path: 'workorder-direct-list', component: WorkorderDirectList },
          { path: 'workorder-direct-print', component: WorkorderDirectPrint },
          { path: 'workorder-direct-verification-pending', component: WorkorderDirectVerification },

          { path: 'workorder-boq', component: WorkorderBoq },
          { path: 'workorder-boq-list', component: WorkorderBoqList },
          { path: 'workorder-boq-verification-pending', component: WorkorderBoqVerificationPending },

          { path: 'workorder-direct-approval-list', component: WorkorderDirectApprovalList },
          { path: 'workorder-direct-approval-pending', component: WorkorderDirectApprovalPending },

          // Projet Planning Module Reports
          { path: 'supplier-payment-outstanding', component: SupplierPaymentOutstanding },
          { path: 'supplier-bill-summary', component: SupplierBillSummary },
          { path: 'subcontractor-payment-outstanding', component: SubcontractorPaymentOutstanding },
          { path: 'subcontractor-bill-summary', component: SubcontractorBillSummary },

          { path: 'excel-upload', component: BOQExcelUpload },

          // ┌───────────────────────────────────────────────────────────────────┐
          // │  MODULE: MATERIALS                                                 │
          // └───────────────────────────────────────────────────────────────────┘
          { path: 'opening-stock', component: OpeningStockComponent },
          { path: 'opening-stock-list', component: OpeningStockListComponent },
          { path: 'qty-rate-fixing', component: QtyRateFixingComponent },
          { path: 'qty-rate-fixing-list', component: QtyRateFixingListComponent },
          { path: 'material-transfer-request', component: MaterialTransferRequestComponent },
          { path: 'material-transfer-request-list', component: MaterialTransferRequestListComponent },
          { path: 'tr-verification-pending', component: TransferVerificationPendingComponent },
          { path: 'mtr-approval-pending', component: MaterialTransferApprovalComponent },
          { path: 'mtr-tobe-approval-pending', component: MaterialTransferToBeApprovalComponent },
          { path: 'site-request-issue-slip', component: SiteRequestIssueSlipComponent },
          { path: 'site-request-issue-slip-list', component: SiteRequestIssueSlipListComponent },
          { path: 'site-request-verification-list', component: SiteRequestVerificationListComponent },
          { path: 'site-request-approval-list', component: SiteRequestApprovalListComponent },
          { path: 'site-request-verification-pending', component: SiteRequestVerificationPendingComponent },
          { path: 'site-request-approval-pending', component: SiteRequestApprovalPendingComponent },
          { path: 'material-request', component: MaterialRequestComponent },
          { path: 'material-request-list', component: MaterialRequestListComponent },
          { path: 'mrn-request-verification', component: MrnRequestVerificationComponent },
          { path: 'mrn-verification-list', component: MrnVerificationListComponent },
          { path: 'mrn-verification-pending', component: MrnVerificationPending },
          { path: 'mrn-pre-approval-list', component: MrnPreApprovalComponent },
          { path: 'mrn-pre-approval-request', component: MrnPreApprovalRequestComponent },
          { path: 'mrn-pre-approval-pending', component: MrnPreApprovalNotificationComponent },
          { path: 'mrn-approval-list', component: MrnApprovalComponent },
          { path: 'mrn-approval-form', component: MrnFinalApprovalRequestComponent },
          { path: 'mrn-approval-pending', component: MrnApprovalNotificationComponent },
          { path: 'mrn-decision-pending', component: MrnDecisionPending },
          { path: 'mrn-petty-cash', component: MrnPettyCash },
          { path: 'material-approval', component: MaterialApprovalComponent },
          { path: 'inward', component: InwardComponent },
          { path: 'inward-list', component: InwardListComponent },
          { path: 'inward-pending', component: InwardPending },
          { path: 'inward-pending-wo', component: InwardPendingWo },
          { path: 'transfer-between-projects', component: TransferBetweenProjectsComponent },
          { path: 'transfer-between-projects-list', component: TransferBetweenProjectsListComponent },
          { path: 'transfer-between-sites', component: TransferBetweenSitesComponent },
          { path: 'transfer-between-sites-list', component: TransferBetweenSitesListComponent },
          { path: 'transfer-acknowledgement', component: TransferAcknowledgementComponent },
          { path: 'transfer-acknowledgement-list', component: TransferAcknowledgementListComponent },
          { path: 'transfer-acknowledgement-pending', component: TransferAcknowledgementPendingComponent },
          { path: 'transfer-acknowledgement-difference', component: TransferAcknowledgementDifferenceComponent },
          { path: 'transfer-pending-view', component: TransferPendingView },
          { path: 'transfer-request-pending-view', component: TransferRequestPendingView },
          { path: 'consumption', component: ConsumptionComponent },
          { path: 'consumption-list', component: ConsumptionListComponent },
          { path: 'material-return', component: MaterialReturnComponent },
          { path: 'material-return-list', component: MaterialReturnListComponent },
          { path: 'material-transfer-adjustment', component: MaterialTransferAdjustmentComponent },
          { path: 'material-transfer-adjustment-list', component: MaterialTransferAdjustmentListComponent },
          { path: 'purchase-order', component: PurchaseOrder },
          { path: 'purchase-order-list', component: PurchaseOrderListComponent },

          { path: 'purchase-order-approval', component: PurchaseOrderApproval },
          { path: 'purchase-order-amd', component: PurchaseOrderAmdComponent },
          { path: 'purchase-order-amd-rate', component: PurchaseOrderAmdRate },
          { path: 'purchase-order-amd-list', component: PurchaseOrderAmdList },
          { path: 'po-qty-amd-approval', component: PoQtyAmendmentApprovalPendingComponent },
          { path: 'po-rate-amd-approval', component: PoRateAmendmentApprovalPendingComponent },
          { path: 'pending-po', component: PendingPOListComponent },
          { path: 'pending-cash-po', component: PendingCashPo },
          { path: 'powo-verification-pending', component: PoWoVerificationListComponent },
          { path: 'powo-approval-pending', component: PoWoApprovalListComponent },
          { path: 'purchase-bill-entry', component: PurchaseBillEntry },
          { path: 'purchase-bill-entry-list', component: PurchaseBillEntryListComponent },
          { path: 'purchase-bill-entry-direct', component: PurchaseBillEntryDirectComponent },
          { path: 'purchase-bill-entry-direct-list', component: PurchaseBillEntryDirectListComponent },
          { path: 'purchase-bill-entry-approval', component: PurchaseBillEntryApproval },
          { path: 'supplier-bill-pending', component: SupplierBillPending },
          { path: 'supplier-bill-approval', component: SupplierBillApproval },
          { path: 'rental-workorder', component: RentalWorkorder },
          { path: 'rental-workorder-list', component: RentalWorkOrderListComponent },
          { path: 'rental-workorder-approval', component: RentalWorkorderApproval },
          { path: 'pending-rwo', component: PendingRwo },
          { path: 'opening-stock-report', component: OpeningStockReportComponent },
          { path: 'qty-rate-fixing-report', component: QtyRateFixingReportComponent },
          { path: 'mrn-report', component: MrnReport },
          { path: 'mrn-approval-report', component: MRNApprovalReport },


          // client specified
          { path: 'po-invoice', component: PoInvoice },
          { path: 'po-invoice-report', component: PoInvoice },
          // { path: 'po-vrindhavana-invoice-report', component: VrindhavanaPoInvoice },
          { path: 'po-invoice-report-vrindhavana', component: PoInvoiceReportVrindhavana },
          { path: 'purchase-bill-invoice', component: PoBillInvoiceReportVrindhavana },

          { path: 'transfer-between-projects-report', component: TransferBetweenProjectReport },
          { path: 'transfer-between-sites-report', component: TransferBetweenSiteReport },
          { path: 'expense-report', component: ExpenseReportComponent },
          { path: 'stock-report', component: StockReportComponent },
          { path: 'inward-report', component: InwardReportComponent },
          { path: 'purchase-bill-report', component: PurchaseBillReportComponent },
          { path: 'pending-approval-report', component: PendingApprovalReportComponent },
          { path: 'pending-inward-details-report', component: PendingInwardDetailsReportComponent },
          { path: 'pending-transfer-details-report', component: PendingTransferDetailsReportComponent },
          { path: 'pending-transfer-acknowledgement-report', component: PendingTransferAcknowledgementReportComponent },
          { path: 'pending-po-report', component: PendingPoReportComponent },
          { path: 'pending-bill-details-report', component: PendingBillDetailsReportComponent },
          { path: 'material-rate-list-report', component: MaterialRateListReportComponent },
          { path: 'supplier-bill-summary-report', component: SupplierBillSummaryReportComponent },
          { path: 'bill-summary-nmr-work-report', component: BillSummaryNmrWorkComponent },
          { path: 'bill-summary-rate-work-report', component: BillSummaryRateWorkComponent },
          { path: 'daily-work-done-dpr-new-report', component: DailyWorkDoneDprNewReportComponent },

          // ┌───────────────────────────────────────────────────────────────────┐
          // │  MODULE: DAILY ENTRIES                                             │
          // └───────────────────────────────────────────────────────────────────┘
          { path: 'subcontractor-attendance', component: SubcontractorAttendanceComponent },
          { path: 'subcontractor-attendance-list', component: SubcontractorAttendanceList },
          { path: 'subcontractor-attendance-approval-list', component: SubcontractorAttendanceApproval },
          { path: 'subcontractor-attendance-approval-pending', component: SubcontractorAttendancePending },
          { path: 'subcontractor-nmr-bill-generation', component: SubcontractorNmrBillGeneration },
          { path: 'subcontractor-nmr-bill-generation-list', component: SubcontractorNmrBillGenerationList },
          { path: 'subcontractor-nmr-bill-verification-pending', component: NmrVerificationListComponent },
          { path: 'subcontractor-nmr-bill-approval-list', component: NmrApprovalListComponent },
          { path: 'subcontractor-nmr-bill-approval-pending', component: SubcontractorNmrBillApprovalPending },
          { path: 'subcontractor-nmr-attendance-report', component: SubcontractorNmrAttendanceReportComponent },
          { path: 'subcontractor-nmr-weekly-report', component: SubcontractorNmrWeeklyReportComponent },
          { path: 'weekly-payment-all-report', component: WeeklyPaymentAllReportComponent },
          { path: 'subcontractor-stage-wise-rate-fixing', component: SubcontractorStageWiseRateFixing },
          { path: 'subcontractor-stage-wise-rate-fixing-list', component: SubcontractorStageWiseRateFixingList },
          { path: 'subcontractor-stage-wise-verification-pending', component: SubcontractorStageWiseVerificationPending },
          { path: 'subcontractor-stage-wise-approval-pending', component: SubcontractorStageWiseApprovalPending },
          { path: 'subcontractor-stage-wise-approval-list', component: SubcontractorStageWiseApprovalList },

          { path: 'subcontractor-bill-direct-generation', component: BillGenerationDirect },
          { path: 'subcontractor-bill-direct-list', component: BillDirectList },
          { path: 'subcontractor-bill-direct-approval-list', component: BillDirectApprovalList },
          { path: 'subcontractor-bill-direct-verification-pending', component: SubcontractorBillDirectVerificationPending },
          { path: 'subcontractor-bill-direct-approval-pending', component: BillDirectApprovalPending },
          { path: 'subcontractor-stage-bill-generation', component: StageWiseBillGeneration },
          { path: 'subcontractor-stage-bill-generation-list', component: SubcontractorStageBillGenerationList },
          { path: 'subcontractor-stage-bill-verification-pending', component: SubcontractorStageBillVerificationPending },
          { path: 'subcontractor-stage-bill-approval-list', component: SubcontractorStageBillApprovalListComponent },
          { path: 'subcontractor-stage-bill-approval-pending', component: SubcontractorStageBillApprovalPending },
          { path: 'subcontractor-bill-generation', component: BillGenerationBOQ },
          { path: 'subcontractor-bill-generation-list', component: SubcontractorBillGenerationList },
          { path: 'subcontractor-bill-generation-verification-pending', component: SubcontractorBillGenerationVerificationPending },
          { path: 'subcontractor-bill-generation-approval-list', component: SubcontractorBillGenerationApprovalList },
          { path: 'subcontractor-bill-generation-approval-pending', component: SubcontractorBillGenerationApprovalPending },
          { path: 'daily-work-done', component: DailyWorkDoneComponent },
          { path: 'daily-work-done-new', component: DailyWorkDoneNewComponent },
          { path: 'daily-work-done-approval-list', component: DailyWorkDoneApprovalListComponent },
          { path: 'daily-work-done-approval-pending', component: DailyWorkDoneApprovalPending },

          { path: 'adv-requisition-payment-pending', component: AdvRequisitionPaymentPending },
          { path: 'adv-req-voucher', component: AdvanceRequisitionVoucher },
          { path: 'adv-req-voucher-list', component: AdvanceReqVoucherList },
          { path: 'adv-req-voucher-approval-list', component: AdvReqVoucherApprovalList },
          { path: 'adv-req-voucher-approval-pending', component: AdvReqVoucherApprovalPending },

          { path: 'subcontractor-labour-attendance', component: SubcontractorLabourAttendanceComponent },
          { path: 'subcontractor-labour-attendance-list', component: SubcontractorLabourAttendanceList },
          { path: 'subcontractor-labour-attendance-approval-list', component: SubcontractorLabourAttendanceApprovalList },
          { path: 'subcontractor-labour-attendance-pending', component: SubcontractorLabourAttendancePending },

          { path: 'subcontractor-nmr-weekly-report', component: SubcontractorLabourAttendancePending },


          // ┌───────────────────────────────────────────────────────────────────┐
          // │  MODULE: ACCOUNTS                                                  │
          // └───────────────────────────────────────────────────────────────────┘
          { path: 'site-voucher', component: SiteVoucher },
          { path: 'site-voucher-list', component: SiteVoucherList },
          { path: 'site-voucher-approval-list', component: SiteVoucherApprovalList },
          { path: 'site-voucher-approval-pending', component: SiteVoucherApprovalPending },
          { path: 'staff-voucher', component: StaffVoucher },
          { path: 'staff-voucher-list', component: StaffVoucherList },
          { path: 'office-voucher-verification-list', component: OfficeVoucherVerificationList },
          { path: 'office-voucher-approval-pending', component: OfficeVoucherApprovalPending }, // -
          { path: 'office-voucher-approval-list', component: OfficeVoucherApprovalList }, // -

          // ┌───────────────────────────────────────────────────────────────────┐
          // │  MODULE: PAYROLL                                                   │
          // └───────────────────────────────────────────────────────────────────┘
          { path: 'inward-list-report', component: InwardListReportComponent },
          { path: 'material-qty-fixing-comparison', component: MaterialQtyFixingComparisonComponent },
          { path: 'staff-attendance', component: StaffAttendance },
          { path: 'staff-punch-in-out-list', component: PunchInOutList },
          { path: 'holiday-entry', component: HolidayEntry },
          { path: 'holiday-entry-list', component: HolidayEntryList },
          { path: 'staff-requisition-slip', component: StaffRequisitionSlip },
          { path: 'staff-requisition-list', component: StaffRequisitionList },
          { path: 'staff-requisition-verification-pending', component: StaffRequisitionVerificationPending },
          { path: 'staff-requisition-approval-pending', component: StaffRequisitionApprovalPending },
          { path: 'staff-requisition-approval-list', component: StaffRequisitionApprovalList },
          { path: 'office-voucher', component: OfficeVoucher },
          { path: 'office-voucher-list', component: OfficeVoucherList },
          { path: 'office-voucher-verification-pending', component: OfficeVoucherVerificationPending },
          { path: 'staff-attendance-report', component: StaffAttendanceReportComponent },
          { path: 'punch-in-out-workings-report', component: PunchInOutWorkingsReportComponent },
          { path: 'punch-in-out-report', component: PunchInOutReportComponent },
          { path: 'staff-requisition-report', component: StaffRequisitionReportComponent },

          // ┌───────────────────────────────────────────────────────────────────┐
          // │  MISC / SHARED                                                     │
          // └───────────────────────────────────────────────────────────────────┘
          { path: 'boq-revised-report', component: BoqRevisedReportComponent },
          { path: 'staff-attendance-list', component: StaffAttendanceListComponent },
          { path: 'po-vs-bill-report', component: MaterialPoVsBillReport },
          { path: 'upload', component: UploadComponent },
          { path: 'data-backup', component: DataBackupComponent },
          { path: 'form-input', component: FormInputComponent },
          { path: 'demo', component: DemoFormComponent },
          { path: 'office-cash-book-report', component: OfficeCashBookReportComponent },
          { path: 'cash-book-site-report', component: CashBookSiteReportComponent },
          { path: 'cash-book-staff-report', component: CashBookStaffReportComponent },
          { path: 'purchase-order-report', component: PurchaseOrderReportComponent },
          { path: 'contra-voucher', component: ContraVoucher },
          { path: 'contra-voucher-list', component: ContraVoucherList },
          { path: 'daily-work-done-list', component: DailyWorkDoneListComponent },
          { path: 'daily-work-done-new-list', component: DailyWorkDoneNewListComponent },

          // ┌───────────────────────────────────────────────────────────────────┐
          // │  MODULE: BUDGET ANALYSIS - DATA MASTER                            │
          // └───────────────────────────────────────────────────────────────────┘
          { path: 'data-master-material', component: DataMasterMaterialComponent },
          { path: 'data-master-labour', component: DataMasterLabourComponent },
          { path: 'data-master-labour-work', component: DataMasterLabourWorkComponent },
          { path: 'data-master-others', component: DataMasterOthersComponent },
          { path: 'data-master-machinery', component: DataMasterMachineryComponent },
          { path: 'data-master-overhead', component: DataMasterOverheadComponent },
          { path: 'boq-head-to-head-save-as-option', component: BoqHeadToHeadSaveAsOptionComponent },

          // ┌───────────────────────────────────────────────────────────────────┐
          // │  MODULE: REPORTS                                                 │
          // └───────────────────────────────────────────────────────────────────┘
          { path: 'advance-pending-list', component: DataMasterOverheadComponent },
          { path: 'adv-req-voucher-print', component: AdvanceReqVoucherPrint },
          { path: 'office-voucher-print', component: OfficeVoucherPrint },
          { path: 'inward-print', component: InwardPrint },
          { path: 'boq-estimation-save-as-option', component: BoqEstimationSaveAsOptionComponent },
          { path: 'quote-print', component: QuotePrint },
          { path: 'workorder-print', component: WorkorderPrint },
          { path: 'bill-direct-print', component: BillDirectPrint },
          { path: 'subcontractor-bill-generation-list-print', component: SubcontractorBillGenerationListPrint },
 

          // ── Fallbacks ──────────────────────────────────────────────────────
          { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
          { path: '**', redirectTo: '/dashboard' },

        ] // end maintenanceGuard shell children
      }

    ],
  },
];
