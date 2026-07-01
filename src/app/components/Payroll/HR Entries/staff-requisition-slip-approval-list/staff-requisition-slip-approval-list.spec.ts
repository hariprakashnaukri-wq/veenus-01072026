import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StaffRequisitionSlipApprovalList } from './staff-requisition-slip-approval-list';

describe('StaffRequisitionSlipApprovalList', () => {
  let component: StaffRequisitionSlipApprovalList;
  let fixture: ComponentFixture<StaffRequisitionSlipApprovalList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StaffRequisitionSlipApprovalList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(StaffRequisitionSlipApprovalList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
