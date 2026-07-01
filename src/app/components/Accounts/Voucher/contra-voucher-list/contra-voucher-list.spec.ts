import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ContraVoucherList } from './contra-voucher-list';

describe('ContraVoucherList', () => {
  let component: ContraVoucherList;
  let fixture: ComponentFixture<ContraVoucherList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContraVoucherList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ContraVoucherList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
