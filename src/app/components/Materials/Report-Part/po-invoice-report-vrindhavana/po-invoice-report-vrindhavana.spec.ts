import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PoInvoiceReportVrindhavana } from './po-invoice-report-vrindhavana';

describe('PoInvoiceReportVrindhavana', () => {
  let component: PoInvoiceReportVrindhavana;
  let fixture: ComponentFixture<PoInvoiceReportVrindhavana>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PoInvoiceReportVrindhavana]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PoInvoiceReportVrindhavana);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
