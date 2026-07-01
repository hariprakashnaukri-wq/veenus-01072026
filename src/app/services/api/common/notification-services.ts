import { Injectable } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environment/environment';
import { notificationMenuIdMap, SKIP_MENU_ID } from '../../../../interceptor/menu-interceptor';
import { SKIP_AUTH } from '../../../../interceptor/auth-interceptor';


export interface MenuItem {
  SQNO: number;
  menuId: number;
  ENTRYTYPE: string;
  APPROVAL_CODE: string;
  PATH_NAME: string;
  COUNT: number;
}

export interface NotificationData {
  mdPart: MenuItem[];
  material: MenuItem[];
  [key: string]: MenuItem[]; // For future submodules
}

export interface NotificationResponse {
  success: boolean;
  result: NotificationData;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  // private apiUrl = 'http://192.168.0.250:8080/cms_dev_api/api/Menu/GetMaterialCount';
  // private apiUrl = 'http://192.168.0.250:8080/cms_dev_api/api/Menu/GetCounts';
  private apiUrl = `${environment.apiBaseUrl}/api/Menu/GetCounts`;
  private notificationCountSubject = new BehaviorSubject<number>(0);
  public notificationCount$ = this.notificationCountSubject.asObservable();

  constructor(private http: HttpClient) { }

  getNotificationData(): Observable<NotificationData> {
    return this.http.get<NotificationResponse>(this.apiUrl, {
      context: new HttpContext()
        .set(SKIP_MENU_ID, true)
    }).pipe(

      map(response => {
        if (response.success) {
          const totalCount = this.calculateTotalCount(response.result);
          this.notificationCountSubject.next(totalCount);

          Object.keys(response.result).forEach(key => {
            const items = response.result[key];
            if (Array.isArray(items)) {
              items.forEach(item => {
                if (item.PATH_NAME && item.menuId) {
                  notificationMenuIdMap.set(
                    item.PATH_NAME.trim().toLowerCase(),
                    item.menuId
                  );
                }
              });
            }
          });

          return response.result;
        }
        return { mdPart: [], material: [] };
      })
    );
  }


  private calculateTotalCount(data: NotificationData): number {
    let total = 0;
    Object.keys(data).forEach(key => {
      if (Array.isArray(data[key])) {
        data[key].forEach(item => {
          total += item.COUNT || 0;
        });
      }
    });
    return total;
  }

  refreshNotificationCount(userId: number, type: string = 'A'): void {
    this.getNotificationData().subscribe();
  }
}
