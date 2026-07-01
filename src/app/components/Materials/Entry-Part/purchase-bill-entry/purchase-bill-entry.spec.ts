import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PurchaseBillEntry } from './purchase-bill-entry';

describe('PurchaseBillEntry', () => {
  let component: PurchaseBillEntry;
  let fixture: ComponentFixture<PurchaseBillEntry>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PurchaseBillEntry]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PurchaseBillEntry);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
