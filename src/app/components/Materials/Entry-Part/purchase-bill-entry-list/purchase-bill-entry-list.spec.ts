import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PurchaseBillEntryList } from './purchase-bill-entry-list';

describe('PurchaseBillEntryList', () => {
  let component: PurchaseBillEntryList;
  let fixture: ComponentFixture<PurchaseBillEntryList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PurchaseBillEntryList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PurchaseBillEntryList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
