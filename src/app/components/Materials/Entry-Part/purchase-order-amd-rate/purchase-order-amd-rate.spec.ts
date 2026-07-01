import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PurchaseOrderAmdRate } from './purchase-order-amd-rate';

describe('PurchaseOrderAmdRate', () => {
  let component: PurchaseOrderAmdRate;
  let fixture: ComponentFixture<PurchaseOrderAmdRate>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PurchaseOrderAmdRate]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PurchaseOrderAmdRate);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
