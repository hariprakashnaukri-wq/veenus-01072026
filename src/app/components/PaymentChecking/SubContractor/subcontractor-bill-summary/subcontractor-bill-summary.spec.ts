import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorBillSummary } from './subcontractor-bill-summary';

describe('SubcontractorBillSummary', () => {
  let component: SubcontractorBillSummary;
  let fixture: ComponentFixture<SubcontractorBillSummary>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorBillSummary]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorBillSummary);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
