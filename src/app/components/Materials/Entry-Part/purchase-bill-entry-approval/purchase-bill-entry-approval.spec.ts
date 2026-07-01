import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PurchaseBillEntryApproval } from './purchase-bill-entry-approval';

describe('PurchaseBillEntryApproval', () => {
  let component: PurchaseBillEntryApproval;
  let fixture: ComponentFixture<PurchaseBillEntryApproval>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PurchaseBillEntryApproval]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PurchaseBillEntryApproval);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
