import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorPaymentOutstanding } from './subcontractor-payment-outstanding';

describe('SubcontractorPaymentOutstanding', () => {
  let component: SubcontractorPaymentOutstanding;
  let fixture: ComponentFixture<SubcontractorPaymentOutstanding>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorPaymentOutstanding]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorPaymentOutstanding);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
