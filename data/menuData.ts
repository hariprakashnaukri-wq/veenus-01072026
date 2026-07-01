import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../src/environment/environment';

export interface Menu {
  menuId: number;
  menuName: string;
  menuSqno: number;
  pathname: string;
  actionName: string;
  controllerName: string;
}

export interface MenuType {
  menuType: string;
  menus: Menu[];
}

export interface SubModule {
  subModuleId: number;
  subModuleName: string;
  subModuleSqno: number;
  menuTypes: MenuType[];
}

export interface Module {
  moduleId: number;
  moduleName: string;
  moduleSqno: number;
  subModules: SubModule[];
}

export interface MenuResponse {
  success: boolean;
  data: Module[];
}

export let MENU_DATA: MenuResponse = {
  success: true,
  data: [],
};

@Injectable({
  providedIn: 'root',
})
export class Menudata {

  constructor(private http: HttpClient) {}
  private apiUrl = `${environment.apiBaseUrl}/api/Menu/GetMenusBySP`;
  // private apiUrl = `${environment.apiBaseUrl}/api/Menu/GetMenus/`;
  getMenubyId(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}`).pipe(
      map((res: any) => {
        const modules = res?.data?.value;
        console.log('modules :', modules);
        MENU_DATA.data = modules.data;
        return modules;
      })
    );
  }
}
