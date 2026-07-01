import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PoInvoice } from './po-invoice';

describe('PoInvoice', () => {
  let component: PoInvoice;
  let fixture: ComponentFixture<PoInvoice>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PoInvoice]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PoInvoice);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
