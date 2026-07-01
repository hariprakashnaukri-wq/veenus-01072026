import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdvReqVoucherApprovalList } from './adv-req-voucher-approval-list';

describe('AdvReqVoucherApprovalList', () => {
  let component: AdvReqVoucherApprovalList;
  let fixture: ComponentFixture<AdvReqVoucherApprovalList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdvReqVoucherApprovalList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AdvReqVoucherApprovalList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
