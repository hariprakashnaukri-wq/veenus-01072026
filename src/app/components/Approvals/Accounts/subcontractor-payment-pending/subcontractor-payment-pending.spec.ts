import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorPaymentPending } from './subcontractor-payment-pending';

describe('SubcontractorPaymentPending', () => {
  let component: SubcontractorPaymentPending;
  let fixture: ComponentFixture<SubcontractorPaymentPending>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorPaymentPending]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorPaymentPending);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
