export interface TransferBetweenSites {
    transferNo: string;
    projectId: number;
    projectName: string;
    fromSiteId: number;
    fromSiteName: string;
    toSiteId: number;
    toSiteName: string;
    subContractorId: number;
    subContractorName: string;
    transferType: 'Transfer' | 'TransferAndUsage'; // NEW
    date: string;

    // For temp binding if needed
    materialName?: string;
    materialUnit?: string;
    materialStockQty?: number;
    materialQty?: number;
    materialBalQty?: number; // Calculated field

    materials: TransferMaterial[];
    remarks: string;
    preparedBy: string;
}

export interface TransferMaterial {
    sno: number;
    materialId?: number;
    materialName: string;
    materialUnit: string;
    materialUnitId?: number;
    materialStockQty: number;
    qty: number;
    balQty?: number; // Calculated: StockQty - Qty
    rate?: number; // Keep if needed for backend
    amount?: number;
    transferSiteId?: number;
    originalId?: number;
    createdBy?: number;
    createdDt?: string;
    updatedBy?: number;
    updatedDt?: string;
    displayQty?: string; // For input field display
    reqOrdDetId?: number;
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
    projectID?: number; // Optional as per list API
}

export interface SiteToSiteResponse {
    success: boolean;
    result: TransferBetweenSites[]; // Or List Item Interface
}

export interface SiteToSiteListItem {
    id: number;
    transferNo: string;
    entryDt: string;
    fromSiteid: number;
    toSiteId: number;
    remarks: string;
    fromProjectId: number;
    subContractId: number;
    transferType: number;
    frProjectName: string;
    frSiteName: string;
    toSiteName: string;
    subcontractName: string;
    createdName: string;
    materialSiteLink: any[];
}

export interface SubContractorApiResponse {
    success: boolean;
    result: SubContractorData[];
}

export interface SubContractorData {
    id: number;
    name?: string;
    subcontractName?: string; // API returns subcontractName
}

export interface MaterialSubHeadApiResponse {
    success: boolean;
    result: MaterialSubHeadData[];
}

export interface MaterialSubHeadData {
    id: number;
    materialSubName: string;
}

export interface MaterialdataApiResponse {
    success: boolean;
    result: any;
}

export interface MaterialData {
    id: number;
    materialName: string;
    scaleID: number;
    scaleName: string;
    materialSubID: number;
    materialSubName: string | null;
    opStock: number;
    rate: number;
    materialCode: string | null;
    materialHeadID: number;
    hsnCode: string | null;
    sgstPer: number;
    cgstPer: number;
    igstPer: number;
    active: boolean | null;
    createdBy: number;
    createdDt: string;
    materialHeadName: string | null;
    createdName: string | null;
}


export interface ScaleNameResponse {
    success: boolean;
    unitName: string;
    unitId?: number;
}

export interface ModalMaterialApiResponse {
    success: boolean;
    result: ModalMaterialData[];
}

export interface ModalMaterialData {
    id: number;
    materialName: string;
    scaleName: string;
    rate: number;
    selected?: boolean;
}
