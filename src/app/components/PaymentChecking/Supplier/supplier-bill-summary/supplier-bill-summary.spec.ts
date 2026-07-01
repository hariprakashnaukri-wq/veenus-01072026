import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupplierBillSummary } from './supplier-bill-summary';

describe('SupplierBillSummary', () => {
  let component: SupplierBillSummary;
  let fixture: ComponentFixture<SupplierBillSummary>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupplierBillSummary]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SupplierBillSummary);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
