import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorNmrBillGeneration } from './subcontractor-nmr-bill-generation';

describe('SubcontractorNmrBillGeneration', () => {
  let component: SubcontractorNmrBillGeneration;
  let fixture: ComponentFixture<SubcontractorNmrBillGeneration>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorNmrBillGeneration]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorNmrBillGeneration);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
