import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WorkorderDirectApprovalList } from './workorder-direct-approval-list';

describe('WorkorderDirectApprovalList', () => {
  let component: WorkorderDirectApprovalList;
  let fixture: ComponentFixture<WorkorderDirectApprovalList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WorkorderDirectApprovalList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(WorkorderDirectApprovalList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
