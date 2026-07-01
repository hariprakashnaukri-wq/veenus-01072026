import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WorkorderDirectApprovalPending } from './workorder-direct-approval-pending';

describe('WorkorderDirectApprovalPending', () => {
  let component: WorkorderDirectApprovalPending;
  let fixture: ComponentFixture<WorkorderDirectApprovalPending>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WorkorderDirectApprovalPending]
    })
    .compileComponents();

    fixture = TestBed.createComponent(WorkorderDirectApprovalPending);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
