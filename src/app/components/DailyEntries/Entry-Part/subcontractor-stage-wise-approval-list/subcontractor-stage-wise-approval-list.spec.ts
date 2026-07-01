import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorStageWiseApprovalList } from './subcontractor-stage-wise-approval-list';

describe('SubcontractorStageWiseApprovalList', () => {
  let component: SubcontractorStageWiseApprovalList;
  let fixture: ComponentFixture<SubcontractorStageWiseApprovalList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorStageWiseApprovalList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorStageWiseApprovalList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
