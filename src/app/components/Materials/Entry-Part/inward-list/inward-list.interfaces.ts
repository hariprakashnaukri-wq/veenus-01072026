export interface InwardList {
    inwardNo: string;
    projectName: string;
    siteName: string;
    date: string;
    inwType: string;
    dcNo: number;
    invoiceNo: number;
    supplierName: string;
    manualInwNo: number;
    purType: string;
    selectedNo:string
}


interface InwardListMaterial {
    id: number;
    qty: number;
    amount: number;
    rate: number;
    balQty: number;
    materiaUnit: string;
}

interface InwardListMaterialApiResponse {
    success: boolean;
    result: InwardListMaterial[];
}

interface InwardListMaterialData {
    id: number;
    materialName: string;
}