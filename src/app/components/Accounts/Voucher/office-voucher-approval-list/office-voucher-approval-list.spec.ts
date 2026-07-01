import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OfficeVoucherApprovalList } from './office-voucher-approval-list';

describe('OfficeVoucherApprovalList', () => {
  let component: OfficeVoucherApprovalList;
  let fixture: ComponentFixture<OfficeVoucherApprovalList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OfficeVoucherApprovalList],
    }).compileComponents();

    fixture = TestBed.createComponent(OfficeVoucherApprovalList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
