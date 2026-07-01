import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorStageBillGenerationList } from './subcontractor-stage-bill-generation-list';

describe('SubcontractorStageBillGenerationList', () => {
  let component: SubcontractorStageBillGenerationList;
  let fixture: ComponentFixture<SubcontractorStageBillGenerationList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorStageBillGenerationList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorStageBillGenerationList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
