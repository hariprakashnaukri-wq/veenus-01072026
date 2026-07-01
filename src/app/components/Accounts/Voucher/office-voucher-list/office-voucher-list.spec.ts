import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OfficeVoucherList } from './office-voucher-list';

describe('OfficeVoucherList', () => {
  let component: OfficeVoucherList;
  let fixture: ComponentFixture<OfficeVoucherList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OfficeVoucherList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OfficeVoucherList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
