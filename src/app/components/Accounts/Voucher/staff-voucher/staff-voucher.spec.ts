import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StaffVoucher } from './staff-voucher';

describe('StaffVoucher', () => {
  let component: StaffVoucher;
  let fixture: ComponentFixture<StaffVoucher>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StaffVoucher]
    })
    .compileComponents();

    fixture = TestBed.createComponent(StaffVoucher);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
