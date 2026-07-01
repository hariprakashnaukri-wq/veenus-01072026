import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupplierPaymentPending } from './supplier-payment-pending';

describe('SupplierPaymentPending', () => {
  let component: SupplierPaymentPending;
  let fixture: ComponentFixture<SupplierPaymentPending>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupplierPaymentPending]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SupplierPaymentPending);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
