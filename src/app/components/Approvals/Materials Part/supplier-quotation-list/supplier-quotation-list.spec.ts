import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupplierQuotationList } from './supplier-quotation-list';

describe('SupplierQuotationList', () => {
  let component: SupplierQuotationList;
  let fixture: ComponentFixture<SupplierQuotationList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupplierQuotationList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SupplierQuotationList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
