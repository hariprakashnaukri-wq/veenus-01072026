import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorNmrBillGenerationList } from './subcontractor-nmr-bill-generation-list';

describe('SubcontractorNmrBillGenerationList', () => {
  let component: SubcontractorNmrBillGenerationList;
  let fixture: ComponentFixture<SubcontractorNmrBillGenerationList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorNmrBillGenerationList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorNmrBillGenerationList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
