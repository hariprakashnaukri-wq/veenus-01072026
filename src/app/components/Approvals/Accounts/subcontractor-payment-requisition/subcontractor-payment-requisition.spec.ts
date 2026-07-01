import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorPaymentRequisition } from './subcontractor-payment-requisition';

describe('SubcontractorPaymentRequisition', () => {
  let component: SubcontractorPaymentRequisition;
  let fixture: ComponentFixture<SubcontractorPaymentRequisition>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorPaymentRequisition]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorPaymentRequisition);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
