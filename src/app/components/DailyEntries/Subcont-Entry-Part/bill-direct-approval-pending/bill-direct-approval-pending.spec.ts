import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BillDirectApprovalPending } from './bill-direct-approval-pending';

describe('BillDirectApprovalPending', () => {
  let component: BillDirectApprovalPending;
  let fixture: ComponentFixture<BillDirectApprovalPending>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BillDirectApprovalPending]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BillDirectApprovalPending);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
