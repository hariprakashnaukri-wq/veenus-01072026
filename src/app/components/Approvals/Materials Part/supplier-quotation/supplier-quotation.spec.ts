import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupplierQuotation } from './supplier-quotation';

describe('SupplierQuotation', () => {
  let component: SupplierQuotation;
  let fixture: ComponentFixture<SupplierQuotation>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupplierQuotation]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SupplierQuotation);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
