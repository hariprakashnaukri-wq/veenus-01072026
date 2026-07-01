export interface ProjectApiResponse {
    success: boolean;
    result: ProjectData[];
    message?: string;
}

export interface ProjectData {
    projectName: string;
    id: number;
}

export interface SiteApiResponse {
    success: boolean;
    result: SiteData[];
    message?: string;
}

 export interface SiteData {
    id: number;
    siteName: string;
    projectID: number;
}

export interface Inward{
    projectName: string;
    inwType: string;
    dcNo: number;   
      invoiceNo: number;
     date: string;
    siteName: string;
   
    supplierName: string;
    manualInwNo: number;
    purType: string;

    
} 



