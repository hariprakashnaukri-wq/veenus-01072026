import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PurchaseOrderAmdList } from './purchase-order-amd-list';

describe('PurchaseOrderAmdList', () => {
  let component: PurchaseOrderAmdList;
  let fixture: ComponentFixture<PurchaseOrderAmdList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PurchaseOrderAmdList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PurchaseOrderAmdList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
