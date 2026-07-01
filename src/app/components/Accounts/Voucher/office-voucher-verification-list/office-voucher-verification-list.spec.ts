import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OfficeVoucherVerificationList } from './office-voucher-verification-list';

describe('OfficeVoucherVerificationList', () => {
  let component: OfficeVoucherVerificationList;
  let fixture: ComponentFixture<OfficeVoucherVerificationList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OfficeVoucherVerificationList],
    }).compileComponents();

    fixture = TestBed.createComponent(OfficeVoucherVerificationList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
