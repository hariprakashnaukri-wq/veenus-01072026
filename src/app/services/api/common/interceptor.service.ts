import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, firstValueFrom, Observable } from 'rxjs';
import { filter, map, tap } from 'rxjs/operators';
import { environment } from '../../../../environment/environment';

export interface Menu {
  menuId: number;
  menuName: string;
  menuSqno: number;
  pathname: string;
}

export interface MenuType {
  menuType: string;
  menus: Menu[];
}

export interface SubModule {
  subModuleId: number;
  subModuleName: string;
  menuTypes: MenuType[];
}

export interface Module {
  moduleId: number;
  moduleName: string;
  subModules: SubModule[];
}

export interface MenuResponse {
  success: boolean;
  data: Module[];
}


export let MENU_DATA: { success: boolean; data: Module[] } = {
  success: true,
  data: [],
};

@Injectable({ providedIn: 'root' })
export class MenuStateService {

  private menuDataLoaded$ = new BehaviorSubject<boolean>(false);

  private apiUrl = `${environment.apiBaseUrl}/api/Menu/GetMenusBySP`;

  constructor(private http: HttpClient) { }

  loadMenuData(userId: number): Observable<Module[]> {
    return this.http.get<any>(`${this.apiUrl}${userId}`).pipe(
      map(res => this.extractModules(res)),
      tap(modules => {
        if (modules?.length) {
          MENU_DATA.data = modules;
          this.menuDataLoaded$.next(true);
          console.log(`✅ Menu loaded: ${modules.length} modules`);
        }
      })
    );
  }

  private extractModules(res: any): Module[] {
    if (!res) return [];

    // Most common structure from your file
    if (res?.success && res?.data?.value?.success && Array.isArray(res.data.value.data)) {
      return res.data.value.data;
    }

    // Fallbacks
    if (res?.data?.value?.data) return res.data.value.data;
    if (res?.data?.data) return res.data.data;
    if (Array.isArray(res?.data)) return res.data;

    console.warn('Unexpected menu response structure', res);
    return [];
  }

  async waitForMenuData(): Promise<void> {
    if (this.isMenuLoaded()) return;
    await firstValueFrom(this.menuDataLoaded$.pipe(filter(v => v === true)));
  }

  isMenuLoaded(): boolean {
    return this.menuDataLoaded$.value && MENU_DATA.data.length > 0;
  }

  getMenuData() {
    return MENU_DATA;
  }

  resolveMenuIdByPath(pathname: string): string | null {
    if (!this.isMenuLoaded()) return null;

    const clean = pathname.replace(/^\/|\/$/g, '').split('?')[0].toLowerCase();

    for (const mod of MENU_DATA.data) {
      for (const sub of mod.subModules || []) {
        for (const type of sub.menuTypes || []) {
          for (const menu of type.menus || []) {
            if (menu.pathname?.toLowerCase() === clean) {
              return menu.menuId.toString();
            }
          }
        }
      }
    }
    return null;
  }

  clearMenuData(): void {
    MENU_DATA.data = [];
    this.menuDataLoaded$.next(false);
  }
}
