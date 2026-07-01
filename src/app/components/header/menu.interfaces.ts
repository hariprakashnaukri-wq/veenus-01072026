export interface MenuApiResponse {
  success: boolean;
  data: {
    contentType: string | null;
    serializerSettings: any | null;
    statusCode: number | null;
    value: {
      success: boolean;
      data: Module[];
    };
  };
}

export interface Module {
  moduleId: number;
  moduleName: string;
  moduleSqno: number;
  subModules: SubModule[];
}

export interface SubModule {
  subModuleId: number;
  subModuleName: string;
  subModuleSqno: number;
  menuTypes: MenuType[];
}
export interface MenuType {
  menuType: string; 
  menus: Menu[];
}

export interface Menu {
  menuId: number;
  menuName: string;
  menuSqno: number;
  actionName: string;
  controllerName: string;
  route?: string; 
}