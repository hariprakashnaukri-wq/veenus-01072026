export interface Inward {
    grnNo: string;
    projectId: number;
    projectName: string;
    siteId: number;
    siteName: string;
    type: string; // P, C, R etc
    dcNo?: string;
    invoiceNo?: string;
    grnDate: string;
    dcDate?: string;
    invoiceDate?: string;
    grnTime?: string;
    supplierId?: number;
    supplierName?: string;
    manualInwardNo?: string;
    purchaseType: string; // CREDIT, CASH
    refNo?: string; // "No" field in UI (could be PO No etc)
    vehicleNo?: string;
    freightCharges?: number;
    roundOff?: number;
    driverName?: string;
    labourCharges?: number;
    netAmount?: number;
    testReportsAttached: boolean;
    saveAndAmendment: boolean;
    remarks: string;
    receivedBy: string;
    materials: InwardMaterial[];
}

export interface InwardMaterial {
    sno: number;
    itemId: number;
    itemName: string;
    unit: string;
    scaleId?: number; // Add this
    poQty: number; // Order Qty
    balQty: number; // Balance Qty
    rate: number;
    inwardQty: string | number; // Current Inward
    amount: number;
    qtyPlus?: number;
    qtyMinus?: number;
    isChecked?: boolean;
    id?: number; // For update
    loadDetId?: number; 
}

export interface AutoNumberResponse {
    success: boolean;
    entryAutoNo: string;
}

export interface ProjectApiResponse {
    success: boolean;
    result: ProjectData[];
}
export interface ProjectData {
    projectName: string;
    id: number;
}

export interface SiteApiResponse {
    success: boolean;
    result: SiteData[];
}

export interface SiteData {
    id: number;
    siteName: string;
    projectID: number;
}

export interface SupplierApiResponse {
    success: boolean;
    response: SupplierData[];
}
export interface SupplierData {
    id: number;
    supplierName: string;
}


export interface OrderNoResponse {
    success: boolean;
    result: OrderNoData[];
}
export interface OrderNoData {
    id: number;
    orderNo: string;
}

// GetLoadDet API response
export interface LoadDetResponse {
    success: boolean;
    result: LoadDetItem[];
}

export interface LoadDetItem {
    Pur_ord_det_id: number;
    itemId: number;
    itemName: string;
    ScaleID: number;
    poQty: number;
    balQty: number;
    rate: number;
    inwardQty: number;
    amount: number;
    discper: number;
    discamt: number;
    VatPer: number;
    vatamt: number;
    netamt: number;
    ScaleName: string;
    qtyPlus: number;
    qtyMinus: number;
}
