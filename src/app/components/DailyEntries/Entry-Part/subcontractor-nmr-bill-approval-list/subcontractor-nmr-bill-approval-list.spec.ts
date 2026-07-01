import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorNmrBillApprovalList } from './subcontractor-nmr-bill-approval-list';

describe('SubcontractorNmrBillApprovalList', () => {
  let component: SubcontractorNmrBillApprovalList;
  let fixture: ComponentFixture<SubcontractorNmrBillApprovalList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorNmrBillApprovalList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorNmrBillApprovalList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
