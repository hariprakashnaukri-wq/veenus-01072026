import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SiteVoucherApprovalPending } from './site-voucher-approval-pending';

describe('SiteVoucherApprovalPending', () => {
  let component: SiteVoucherApprovalPending;
  let fixture: ComponentFixture<SiteVoucherApprovalPending>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SiteVoucherApprovalPending]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SiteVoucherApprovalPending);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
