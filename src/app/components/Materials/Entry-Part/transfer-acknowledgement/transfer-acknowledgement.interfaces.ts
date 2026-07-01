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

    export interface AcknowledgementMaterial {
        sno: number;
        originalId?: number;
        materialId: number;
        materialName: string;
        materialUnit: string;
        materialUnitId: number;
        transferQty: number;
        ackQty: number;
        ackRemarks?: string;
        reqMasDetId?: number;
        displayTransferQty?: string;
        displayAckQty?: string;
    }

    export interface AutoNumberResponse {
        success: boolean;
        entryAutoNo: string;
        message?: string;
    }

    export interface ApiResponse<T> {
        success: boolean;
        result: T;
        response?: T;
        message?: string;
    }

    export interface AcknowledgementPayload {
        id: number;
        ackNo: string;
        date: string;
        fromProjectId: number;
        toProjectId: number;
        toSiteId: number;
        transferMasId: number; // The logic links to MaterialTransferMas
        remarks: string;
        preparedBy: string; // usually ID or Name depending on backend
        goodsIssuedNote?: string;
        createdDt: string; // or date?
        // Add other fields as per API requirement usually
        materialAckTransLinks: MaterialAckLinkPayload[];
    }

    export interface MaterialAckLinkPayload {
        id: number;
        materialAckMasId: number;
        materialId: number;
        transferQty: number;
        ackQty: number;
        ackRemarks: string;
    }

    export interface TransferNoOption {
        id: number;
        detid: number;
        transferNo: string;
        fromProjectId?: number;
        toProjectId?: number;
        toSiteId?: number;
    }

    export interface MaterialDetailResponse {
        FromProjectId: number;
        FromProjectName: string;
        ToProjectId: number;
        ToProjectName: string;
        SiteId?: number;
        SiteName: string;
        TransNO: string;
        DcNo: string;
        VechicleNo: string;
        materialid: number;
        MaterialName: string;
        ScaleID: number;
        ScaleName: string;
        AckQty: number;
        AckRemarks: string;
        StockQty: number;
        AckDiffStatus: string;
        qty: number;
        transferQty: number;
        balqty: number | null;
        rate: number;
        Amount: number;
        ReqMasDetId: number;
        id: number;
    }

    export interface AckSavePayload {
    id: number;
    acknowledgeNo: string;
    entryDate: string;
    transferId: number;
    fromProjectId: number;
    toProjectId: number;
    toSiteId: number;
    createdBy: number;
    createdDt: string;
    frProjectName: string;
    toProjectName: string;
    toSiteName: string;
    transferNo: string;
    createdName: string;
    remarks?: string;  
    
    materialtransferDetDto: {
        id: number;
        materialTransferMasId: number;
        materialId: number;
        materialName: string;
        qty: number;
        stockQty: number;
        balQty: number;
        balTfrQty: number;
        rate: number;
        ackRemarks: string;
        remarks: string;
        ackQty: number;
        reqMasDetId: number;
        matReqNo: string;
        transReqDetId: number;
        scaleId: number;
        scaleName: string;
        transReqNo: string;
        ackDiffStatus: string;
        amount: number;
    }[];
    }

    export interface GetByIdACKDetail {
        id: number;
        materialTransferMasId: number;
        materialId: number;
        materialName: string;
        qty: number;
        stockQty: number;
        balQty: number;
        balTfrQty: number;
        rate: number;
        ackRemarks: string;
        remarks: string | null;
        ackQty: number;
        reqMasDetId: number;
        matReqNo: string | null;
        transReqDetId: number;
        scaleId: number;
        scaleName: string;
        transReqNo: string | null;
        ackDiffStatus: string | null;
        amount: number;
    }

    export interface GetByIdACKResponse {
        id: number;
        acknowledgeNo: string;
        entryDate: string;
        transferId: number;
        fromProjectId: number;
        toProjectId: number;
        toSiteId: number;
        dcno: string;
        echileNo: string;
        createdBy: number;
        createdDt: string;
        frProjectName: string;
        toProjectName: string;
        toSiteName: string;
        transferNo: string;
        createdName: string;
        remarks?: string;    
        materialtransferDetDto: GetByIdACKDetail[];
    }
