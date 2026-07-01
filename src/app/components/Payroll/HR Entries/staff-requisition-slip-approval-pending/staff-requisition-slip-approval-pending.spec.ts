import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StaffRequisitionSlipApprovalPending } from './staff-requisition-slip-approval-pending';

describe('StaffRequisitionSlipApprovalPending', () => {
  let component: StaffRequisitionSlipApprovalPending;
  let fixture: ComponentFixture<StaffRequisitionSlipApprovalPending>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StaffRequisitionSlipApprovalPending]
    })
    .compileComponents();

    fixture = TestBed.createComponent(StaffRequisitionSlipApprovalPending);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
