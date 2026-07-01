import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PurchaseOrderAmdComponent } from './purchase-order-amd';

describe('PurchaseOrderAmd', () => {
  let component: PurchaseOrderAmdComponent;
  let fixture: ComponentFixture<PurchaseOrderAmdComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PurchaseOrderAmdComponent]
    })
      .compileComponents();

    fixture = TestBed.createComponent(PurchaseOrderAmdComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
