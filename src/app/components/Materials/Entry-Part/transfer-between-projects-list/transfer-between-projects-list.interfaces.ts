export interface TransferListFilter {
    fromDate?: string;
    toDate?: string;
    projectId?: number;
    projectName?: string;
}

export interface TransferListItem {
    id: number;
    transferNo: string;
    entryDate: string;
    fromProjectName: string;
    toProjectName: string;
    against?: string;
    approvalNo?: string | number;
    dcNo?: string;
    vehicleName?: string;
    createdName?: string;
    preparedBy?: string;
    
    remarks?: string;
    materialTransLinks?: any[];
    // For data table
    [key: string]: any;
}
