import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SiteVoucherApprovalList } from './site-voucher-approval-list';

describe('SiteVoucherApprovalList', () => {
  let component: SiteVoucherApprovalList;
  let fixture: ComponentFixture<SiteVoucherApprovalList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SiteVoucherApprovalList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SiteVoucherApprovalList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
