import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ContraVoucher } from './contra-voucher';

describe('ContraVoucher', () => {
  let component: ContraVoucher;
  let fixture: ComponentFixture<ContraVoucher>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContraVoucher]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ContraVoucher);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
