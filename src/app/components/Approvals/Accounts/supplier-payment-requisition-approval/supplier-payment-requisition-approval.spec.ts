import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupplierPaymentRequisitionApproval } from './supplier-payment-requisition-approval';

describe('SupplierPaymentRequisitionApproval', () => {
  let component: SupplierPaymentRequisitionApproval;
  let fixture: ComponentFixture<SupplierPaymentRequisitionApproval>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupplierPaymentRequisitionApproval]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SupplierPaymentRequisitionApproval);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
