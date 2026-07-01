export interface MaterialReturn {
    returnNo: string;
    projectId: number;
    projectName: string;
    siteId: number;
    siteName: string;
    toSupplierId: number;
    toSupplierName: string;
    date: string;
    materialName?: string;
    materialUnit?: string;
    stockQty?: number;
    returnQty?: number | string;
    materials: MaterialReturnItem[];
    remarks: string;
    preparedBy: string;
}

export interface MaterialReturnItem {
    sno: number;
    materialId?: number;
    materialName: string;
    materialUnit: string;
    materialUnitId?: number;
    stockInId: number;
    grnNo: string;
    stockQty: number;
    returnQty: number | string;
    rate?: number;
    amount?: number;
    remarks?: string;
    id?: number;
}

export interface AutoNumberResponse {
    success: boolean;
    entryAutoNo?: string;
    response?: string;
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
}

export interface SupplierData {
    id: number;
    supplierName: string;
}

export interface SupplierApiResponse {
    success: boolean;
    result: SupplierData[];
}

export interface MaterialData {
    id: number;
    materialName: string;
}

export interface MaterialApiResponse {
    success: boolean;
    result: MaterialData[];
}

export interface ScaleNameResponse {
    success: boolean;
    unitName: string;
    unitId?: number;
}

export interface StockItem {
    stockInId: number;
    transNo: string;
}

export interface StockApiResponse {
    success: boolean;
    result: StockItem[];
}

export interface StockDetailResponse {
    success: boolean;
    result: {
        stockQty: number;
    };
}

export interface MaterialReturnListItem {
    id: number;
    returnNo: string;
    entryDt: string;
    projectid: number;
    projectName: string;
    siteid: number;
    siteName: string;
    toSuplierID: number;
    toSupplierName: string;
    remarks: string;
    createdName: string;
    matReturnLink?: any[];
}

export interface MaterialReturnListResponse {
    success: boolean;
    result: MaterialReturnListItem[];
}
