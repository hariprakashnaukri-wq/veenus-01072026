import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PendingQuoteVerificationPending } from './pending-quote-verification-pending';

describe('PendingQuoteVerificationPending', () => {
  let component: PendingQuoteVerificationPending;
  let fixture: ComponentFixture<PendingQuoteVerificationPending>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PendingQuoteVerificationPending]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PendingQuoteVerificationPending);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
