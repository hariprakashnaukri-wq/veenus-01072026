import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PaymentRequisitionViewModal } from './payment-requisition-view-modal';

describe('PaymentRequisitionViewModal', () => {
  let component: PaymentRequisitionViewModal;
  let fixture: ComponentFixture<PaymentRequisitionViewModal>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PaymentRequisitionViewModal]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PaymentRequisitionViewModal);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
