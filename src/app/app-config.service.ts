import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AppConfigService {

  private get config(): any {
    return (window as any).__APP_CONFIG__ || {};
  }

  get companyName(): string {
    return this.config.app?.companyName || 'App';
  }

  get clientType(): string {
    return (this.companyName[0] || 'A').toUpperCase();
  }

  get logoUrl(): string {
    return this.config.app?.logoUrl;
  }

  get faviconUrl(): string {
    return this.config.app?.faviconUrl;
  }

  get appTitle(): string {
    return this.config.app?.appTitle;
  }

  get companySubtitle(): string {
    return this.config.app?.companySubtitle || '';
  }

  get loginTitle(): string {
    return this.config.app?.loginTitle || '';
  }

  get loginDescription(): string {
    return this.config.app?.loginDescription || '';
  }

  get loginInvertCurve(): string {
    return this.config.app?.loginInvertCurve || '';
  }

  get veenusLogo(): string {
    return this.config.app?.veenusLogo || '';
  }

  get baseHref(): string {
    if (this.config.isProduction) {
      return this.config.production?.baseHref || '';
    } else {
      return this.config.local?.baseHref || '';
    }
  }

  get showCompanyDropdownInQuoteApproval(): boolean {
    return this.config.clientRequirements?.showCompanyDropdownInQuoteApproval ?? true;
  }

  get showCompanyDropdownInPOFlow(): boolean {
    return this.config.clientRequirements?.ShowCompanyDropdownInPOFlow ?? true;
  }

  get showBoqFlowInMaterialRequest(): boolean {
    return this.config.clientRequirements?.showBoqFlowInMaterialRequest ?? false;
  }

  get showListScreenReqNo(): boolean {
    return this.config.clientRequirements?.showListScreenReqNo ?? false;
  }

  get showVrindhavanaPoInvoice(): boolean {
    return this.config.clientRequirements?.showVrindhavanaPoInvoice ?? false;
  }

  get POBillEntryComapnyAPICall(): boolean {
    return this.config.clientRequirements?.POBillEntryComapnyAPICall ?? false;
  }
}
