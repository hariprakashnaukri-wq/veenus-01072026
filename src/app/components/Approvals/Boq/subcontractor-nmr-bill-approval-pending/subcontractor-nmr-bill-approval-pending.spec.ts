import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorNmrBillApprovalPending } from './subcontractor-nmr-bill-approval-pending';

describe('SubcontractorNmrBillApprovalPending', () => {
  let component: SubcontractorNmrBillApprovalPending;
  let fixture: ComponentFixture<SubcontractorNmrBillApprovalPending>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorNmrBillApprovalPending]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorNmrBillApprovalPending);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
