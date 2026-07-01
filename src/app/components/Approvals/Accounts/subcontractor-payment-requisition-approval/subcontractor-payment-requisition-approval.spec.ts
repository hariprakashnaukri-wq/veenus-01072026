import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorPaymentRequisitionApproval } from './subcontractor-payment-requisition-approval';

describe('SubcontractorPaymentRequisitionApproval', () => {
  let component: SubcontractorPaymentRequisitionApproval;
  let fixture: ComponentFixture<SubcontractorPaymentRequisitionApproval>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorPaymentRequisitionApproval]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorPaymentRequisitionApproval);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
