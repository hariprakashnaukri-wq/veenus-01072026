import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdvReqVoucherApprovalPending } from './adv-req-voucher-approval-pending';

describe('AdvReqVoucherApprovalPending', () => {
  let component: AdvReqVoucherApprovalPending;
  let fixture: ComponentFixture<AdvReqVoucherApprovalPending>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdvReqVoucherApprovalPending]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AdvReqVoucherApprovalPending);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
