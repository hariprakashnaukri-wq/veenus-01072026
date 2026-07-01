import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorStageWiseApprovalPending } from './subcontractor-stage-wise-approval-pending';

describe('SubcontractorStageWiseApprovalPending', () => {
  let component: SubcontractorStageWiseApprovalPending;
  let fixture: ComponentFixture<SubcontractorStageWiseApprovalPending>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorStageWiseApprovalPending]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorStageWiseApprovalPending);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
