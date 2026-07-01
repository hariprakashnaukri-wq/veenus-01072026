export interface Consumption {
    usageNo: string;
    projectId: number;
    projectName: string;
    siteId: number;
    siteName: string;
    subContractorId: number;
    subContractorName: string;
    typeId?: number;
    typeName: string;
    date: string;
    materialName?: string;
    materialUnit?: string;
    materialStockQty?: number;
    consumptionQty?: number | string; // Can be string for display formatting
    materials: ConsumptionMaterial[];
    remarks: string;
    preparedBy: string;
}

export interface ConsumptionMaterial {
    sno: number;
    materialId?: number;
    materialName: string;
    materialUnit: string;
    materialUnitId?: number;
    materialStockQty: number; // Available stock
    consumptionQty: number | string; // Consumed qty - stored as string for display formatting
    rate?: number;
    remarks?: string;
    id?: number;
    originalId?: number;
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
    projectID: number;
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

export interface SubContractorMas {
    id: number;
    subContractorNo: string;
    subContractorName: string;
    payStatus: string | null;
    cityName: string;
    contactNo: string | null;
    gstno: string | null;
    typeOfWork: string | null;
    status: string | null;
}

export interface GetAllSubContractMasResponse {
    success: boolean;
    response: SubContractorMas[];
}

export interface ConsumptionListItem {
    id: number;
    usageNo: string;
    entryDt: string;
    projectId: number;
    projectName: string;
    siteId: number;
    siteName: string;
    subContractorId: number;
    subContractorName: string;
    type: string;
    remarks: string;
    preparedBy: string;
    materials?: any[];
}

export interface ConsumptionListResponse {
    success: boolean;
    result: ConsumptionListItem[];
    overallTotalAmount?: number;
}
