export interface ProjectData {
    id: number;
    projectName: string;
}

export interface SiteData {
    id: number;
    siteName: string;
}

export interface MaterialData {
    materialId: number;
    materialName: string;
    stockQty?: number;
    qty?: number;
}

export interface SubContractorData {
    id: number;
    subcontractName: string;
    name?: string;
}

export interface TransferMaterial {
    sno: number;
    originalId?: number; // For edit mode
    materialId: number;
    materialName: string;
    materialUnit: string;
    materialUnitId: number;
    materialStockQty: number; // For display and validation
    qty: number; // Transfer Qty
    balQty: number; // Balance Qty
    rate?: number;
    amount?: number; // Added amount
    remarks?: string; // Item-level remarks
    ackRemarks?: string;
    displayQty?: string; // Display value for qty input
    displayRate?: string; // Display value for rate input
    reqMasDetId?: number;
transReqDetId?: number;
}

export interface AutoNumberResponse {
    success: boolean;
    entryAutoNo: string;
    message?: string;
}

export interface ApiResponse<T> {
    success: boolean;
    result: T;
    message?: string;
}

export interface TransferProjectPayload {
    id: number;
    transferNo: string;
    fromProjectId: number;
    toProjectId: number;
    fromSiteid: number;
    ackStatus: string | null;
    matReqMasId: number;
    remarks: string;
    vehicleName: string;
    driverName: string | null;
    transportAmount: number;
    totalAmount: number;
    entryType: string; // 'R' or 'A'
    entryDate: string;
    dcNo: string;
    createdBy: number;
    createdDt: string;
    frProjectName: string;
    toProjectName: string;
    frSiteName: string;
    reqOrdNo: string | null;
    approveNo: string | null;
    createdName: string | null;
    materialName: string | null;
    scaleName: string | null;
    qty: number;
    approvedBy: number;
    approveStatus: string | null;
    approveDate: string | null;
    verifyStatus: string | null;
    verifyBy: number;
    verifyDate: string | null;
    materialTransLinks: MaterialTransLinkPayload[];
}

export interface MaterialTransLinkPayload {
    id: number;
    materialTransferMasId: number;
    materialId: number;
    materialName: string;
    qty: number;
    rate: number;
    ackRemarks: string;
    ackQty: number;
    reqMasDetId: number;
    ackDiffStatus: string;
}
