import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorStageBillApprovalList } from './subcontractor-stage-bill-approval-list';

describe('SubcontractorStageBillApprovalList', () => {
  let component: SubcontractorStageBillApprovalList;
  let fixture: ComponentFixture<SubcontractorStageBillApprovalList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorStageBillApprovalList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorStageBillApprovalList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
