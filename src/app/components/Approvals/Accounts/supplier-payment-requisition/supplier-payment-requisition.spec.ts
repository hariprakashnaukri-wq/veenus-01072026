import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupplierPaymentRequisition } from './supplier-payment-requisition';

describe('SupplierPaymentRequisition', () => {
  let component: SupplierPaymentRequisition;
  let fixture: ComponentFixture<SupplierPaymentRequisition>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupplierPaymentRequisition]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SupplierPaymentRequisition);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
