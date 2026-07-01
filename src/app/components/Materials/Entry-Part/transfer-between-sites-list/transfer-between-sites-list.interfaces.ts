export interface ProjectApiResponse {//api response models 
    success: boolean;
    result: ProjectData[];
}
export interface ProjectData {//api data models
    projectName: string;
    id: number;
}

export interface TransferBetweenSitesFilter {
    projectId: number | null;
    projectName?: string;
}

export interface TransferBetweenSitesListItem {
    id: number;
    transferNo: string;
    projectName: string;
    fromSiteName: string; // Changed from siteName
    toSiteName: string;   // Added
    remarks: string;
    createdBy: number;
    createdName: string;
    createdDt: string;
    entryDt: string;
    subcontractName: string;
    transferMaterials: TransferMaterialLink[];
}

export interface TransferMaterialLink {
    id: number;
    transferMasID: number;
    materialID: number;
    materialName: string;
    stockQty: number;
    rate: number;
    unitName: string;
    createdBy: number;
    createdDt: string;
}
