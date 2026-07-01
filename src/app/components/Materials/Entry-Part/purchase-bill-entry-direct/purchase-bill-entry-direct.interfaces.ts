export interface PurchaseBillDirect {
    billNo: string;
    projectId: number;
    projectName: string;
    siteId: number;
    siteName: string;
    supplierId: number;
    supplierName: string;
    entryDate: string;
    against: string; // 'Direct' or 'General'
    billingType: string; // 'Company', etc.
    invoiceNo: string;
    invoiceDate: string;
    dcNo: string;
    dcDate: string;
    // Footers
    freightCharges: number;
    labourCharges: number;
    otherCharges: number;
    tcsPercent: number;
    tcsAmount: number;
    tdsPercent: number;
    tdsAmount: number;
    sGstPercent: number;
    sGstAmount: number;
    cGstPercent: number;
    cGstAmount: number;
    iGstPercent: number;
    iGstAmount: number;
    discountAmount: number;
    roundOff: number;
    totalAmount: number; // Sum of items amount
    netAmount: number; // After taxes/charges
    advanceAmount: number;
    deductionAmount: number;
    netPayAmount: number;
    remarks: string;
    preparedBy: string;
    eWayBillNo: string;

    purOrdDetId: number; 
     workOrdDetId: number;
     reqOrdDetId: number; 
    materials: PurchaseBillDirectMaterial[];
}

export interface PurchaseBillDirectMaterial {
    sno: number;
    itemId?: number;
    itemName: string;
    description: string;
    qty: number;
    unit: string;
    secQty: number;
    secUnit: string;
    rate: number;
    amount: number;

    discPercent: number;
    discAmount: number;

    sGstPercent: number;
    sGstAmount: number;

    cGstPercent: number;
    cGstAmount: number;

    iGstPercent: number;
    iGstAmount: number;

    netAmt: number;

    poBalanceQty?: number;
    detId?: number; // Added for API updates
    scaleId?: number;
    isChecked?: boolean;

}

export interface ProjectData {
    id: number;
    projectName: string;
}

export interface SiteData {
    id: number;
    siteName: string;
    projectID: number;
}

export interface SupplierData {
    id: number;
    supplierName: string;
}

export interface ItemData {
    id: number;
    itemName: string;
    unit: string;
}
