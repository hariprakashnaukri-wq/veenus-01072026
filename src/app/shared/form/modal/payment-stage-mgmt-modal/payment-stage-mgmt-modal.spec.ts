import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PaymentStageMgmtModal } from './payment-stage-mgmt-modal';

describe('PaymentStageMgmtModal', () => {
  let component: PaymentStageMgmtModal;
  let fixture: ComponentFixture<PaymentStageMgmtModal>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PaymentStageMgmtModal]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PaymentStageMgmtModal);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
