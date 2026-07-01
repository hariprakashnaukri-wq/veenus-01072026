import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VrindhavanaPoInvoice } from './vrindhavana-po-invoice';

describe('VrindhavanaPoInvoice', () => {
  let component: VrindhavanaPoInvoice;
  let fixture: ComponentFixture<VrindhavanaPoInvoice>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VrindhavanaPoInvoice]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VrindhavanaPoInvoice);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
