import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorStageBillApprovalPending } from './subcontractor-stage-bill-approval-pending';

describe('SubcontractorStageBillApprovalPending', () => {
  let component: SubcontractorStageBillApprovalPending;
  let fixture: ComponentFixture<SubcontractorStageBillApprovalPending>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorStageBillApprovalPending]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorStageBillApprovalPending);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
