export interface ProjectApiResponse {
    success: boolean;
    result: ProjectData[];
}

export interface ProjectData {
    projectName: string;
    id: number;
}

export interface TransferAdjustmentFilter {
    projectId: number | null;
    projectName?: string;
}

export interface TransferAdjustmentListItem {
    id: number;
    adjustmentNo: string;
    projectName: string;
    siteName: string;
    remarks: string;
    createdBy: number;
    createdName: string;
    createdDt: string;
    entryDt: string;
    type: string;
    materialTransferAdjustmentLink: TransferAdjustmentMaterialLink[];
}

export interface TransferAdjustmentMaterialLink {
    id: number;
    transferAdjustId: number;
    fromMaterialId: number;
    fromMaterialName: string;
    toMaterialId: number;
    toMaterialName: string;
    stockQty: number;
    qty: number;
    fromUnitName: string;
    toUnitName: string;
    remarks: string;
}
