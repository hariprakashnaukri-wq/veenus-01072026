import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PendingQuoteApprovalPending } from './pending-quote-approval-pending';

describe('PendingQuoteApprovalPending', () => {
  let component: PendingQuoteApprovalPending;
  let fixture: ComponentFixture<PendingQuoteApprovalPending>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PendingQuoteApprovalPending]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PendingQuoteApprovalPending);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
