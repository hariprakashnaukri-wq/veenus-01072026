import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BillDirectPrint } from './bill-direct-print';

describe('BillDirectPrint', () => {
  let component: BillDirectPrint;
  let fixture: ComponentFixture<BillDirectPrint>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BillDirectPrint]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BillDirectPrint);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
