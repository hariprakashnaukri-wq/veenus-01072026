import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PendingCashPo } from './pending-cash-po';

describe('PendingCashPo', () => {
  let component: PendingCashPo;
  let fixture: ComponentFixture<PendingCashPo>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PendingCashPo]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PendingCashPo);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
