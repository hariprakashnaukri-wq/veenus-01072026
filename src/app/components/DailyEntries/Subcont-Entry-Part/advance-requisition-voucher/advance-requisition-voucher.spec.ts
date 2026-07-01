import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdvanceRequisitionVoucher } from './advance-requisition-voucher';

describe('AdvanceRequisitionVoucher', () => {
  let component: AdvanceRequisitionVoucher;
  let fixture: ComponentFixture<AdvanceRequisitionVoucher>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdvanceRequisitionVoucher]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AdvanceRequisitionVoucher);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
