import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupplierBillApproval } from './supplier-bill-approval';

describe('SupplierBillApproval', () => {
  let component: SupplierBillApproval;
  let fixture: ComponentFixture<SupplierBillApproval>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupplierBillApproval]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SupplierBillApproval);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
