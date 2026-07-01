import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StaffRequisitionSlipVerificationPending } from './staff-requisition-slip-verification-pending';

describe('StaffRequisitionSlipVerificationPending', () => {
  let component: StaffRequisitionSlipVerificationPending;
  let fixture: ComponentFixture<StaffRequisitionSlipVerificationPending>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StaffRequisitionSlipVerificationPending]
    })
    .compileComponents();

    fixture = TestBed.createComponent(StaffRequisitionSlipVerificationPending);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
