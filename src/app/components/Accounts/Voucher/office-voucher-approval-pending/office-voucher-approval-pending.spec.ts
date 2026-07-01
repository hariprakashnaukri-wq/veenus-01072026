import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OfficeVoucherApprovalPending } from './office-voucher-approval-pending';

describe('OfficeVoucherApprovalPending', () => {
  let component: OfficeVoucherApprovalPending;
  let fixture: ComponentFixture<OfficeVoucherApprovalPending>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OfficeVoucherApprovalPending]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OfficeVoucherApprovalPending);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
