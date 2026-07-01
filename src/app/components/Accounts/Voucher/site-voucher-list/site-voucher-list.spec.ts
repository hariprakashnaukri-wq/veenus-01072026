import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SiteVoucherList } from './site-voucher-list';

describe('SiteVoucherList', () => {
  let component: SiteVoucherList;
  let fixture: ComponentFixture<SiteVoucherList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SiteVoucherList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SiteVoucherList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
