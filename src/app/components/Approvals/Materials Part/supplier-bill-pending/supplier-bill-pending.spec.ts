import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupplierBillPending } from './supplier-bill-pending';

describe('SupplierBillPending', () => {
  let component: SupplierBillPending;
  let fixture: ComponentFixture<SupplierBillPending>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupplierBillPending]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SupplierBillPending);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
