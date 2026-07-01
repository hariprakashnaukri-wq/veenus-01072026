import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Module, MenuApiResponse, Menu } from './menu.interfaces';
import { environment } from '../../../environment/environment';
@Injectable({
  providedIn: 'root'
})
export class MenuService {
  private menusSubject = new BehaviorSubject<Module[]>([]);
  public menus$ = this.menusSubject.asObservable();

  constructor(private http: HttpClient) {
  }

  /**Fetch menus from API
  @param userId - User ID to fetch menus for
    */
  loadMenus(userId: number): Observable<Module[]> {
    const apiUrl = `${environment.apiBaseUrl}/api/Menu/GetMenus/${userId}`;
    return this.http.get<MenuApiResponse>(apiUrl).pipe(
      map(response => {
        if (response.success && response.data?.value?.success) {
          const modules = response.data.value.data;
          this.generateRoutes(modules);
          this.menusSubject.next(modules);
          return modules;
        }
        return [];
      })
    );
  }

  /*** Generate route paths for all menus*/
  private generateRoutes(modules: Module[]): void {
    modules.forEach(module => {
      module.subModules?.forEach(subModule => {
        subModule.menuTypes?.forEach(menuType => {
          menuType.menus?.forEach(menu => {
            menu.route = this.convertToRoute(menu.menuName);
          });
        });
      });
    });
  }

  /*** Convert menu name to route path
*Example: "Company Creation" → "/company-creation"
   */
  private convertToRoute(menuName: string): string {
    return '/' + menuName
      .toLowerCase()
      .replace(/\s+/g, '-')           // Replace spaces with hyphens
      .replace(/[()]/g, '')           // Remove parentheses
      .replace(/\[|\]/g, '')          // Remove brackets
      .replace(/\//g, '-')            // Replace slashes with hyphens
      .replace(/--+/g, '-')           // Replace multiple hyphens with single
      .replace(/^-|-$/g, '');         // Remove leading/trailing hyphens
  }

  /**
   * Get menus synchronously (from cached value)
   */
  getMenus(): Module[] {
    return this.menusSubject.value;
  }

  /**
   * Check if a module has only simple dropdown (no sections)
   */
  isSimpleDropdown(module: Module): boolean {
    // Simple dropdown if it has only one submodule with few items
    return module.subModules.length === 1 &&
           this.getTotalMenuCount(module) <= 4;
  }

  /**
   * Get total menu count in a module
   */
  private getTotalMenuCount(module: Module): number {
    let count = 0;
    module.subModules.forEach(subModule => {
      subModule.menuTypes.forEach(menuType => {
        count += menuType.menus.length;
      });
    });
    return count;
  }
}
