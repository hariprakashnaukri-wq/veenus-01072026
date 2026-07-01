import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorStageWiseRateFixingList } from './subcontractor-stage-wise-rate-fixing-list';

describe('SubcontractorStageWiseRateFixingList', () => {
  let component: SubcontractorStageWiseRateFixingList;
  let fixture: ComponentFixture<SubcontractorStageWiseRateFixingList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorStageWiseRateFixingList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorStageWiseRateFixingList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
