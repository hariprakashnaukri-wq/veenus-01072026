import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupplierPaymentOutstanding } from './supplier-payment-outstanding';

describe('SupplierPaymentOutstanding', () => {
  let component: SupplierPaymentOutstanding;
  let fixture: ComponentFixture<SupplierPaymentOutstanding>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupplierPaymentOutstanding]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SupplierPaymentOutstanding);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
