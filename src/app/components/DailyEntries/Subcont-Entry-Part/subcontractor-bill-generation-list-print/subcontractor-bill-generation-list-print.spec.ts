import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorBillGenerationListPrint } from './subcontractor-bill-generation-list-print';

describe('SubcontractorBillGenerationListPrint', () => {
  let component: SubcontractorBillGenerationListPrint;
  let fixture: ComponentFixture<SubcontractorBillGenerationListPrint>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorBillGenerationListPrint]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorBillGenerationListPrint);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
