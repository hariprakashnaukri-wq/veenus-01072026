import { HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';


@Injectable({
  providedIn: 'root'
})
export class HeaderService {


  private getHeaders(
    menuId: number,
  ): HttpHeaders {
    return new HttpHeaders({
      MenuID: menuId.toString(),
    });
  }



}
