import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PurchaseBillInvoice } from './purchase-bill-invoice';

describe('PurchaseBillInvoice', () => {
  let component: PurchaseBillInvoice;
  let fixture: ComponentFixture<PurchaseBillInvoice>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PurchaseBillInvoice]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PurchaseBillInvoice);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
