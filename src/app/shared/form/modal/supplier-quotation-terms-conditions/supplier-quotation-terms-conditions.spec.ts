import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupplierQuotationTermsConditions } from './supplier-quotation-terms-conditions';

describe('SupplierQuotationTermsConditions', () => {
  let component: SupplierQuotationTermsConditions;
  let fixture: ComponentFixture<SupplierQuotationTermsConditions>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupplierQuotationTermsConditions]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SupplierQuotationTermsConditions);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
