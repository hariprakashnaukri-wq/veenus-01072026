import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorLabourRateFixingList } from './subcontractor-labour-rate-fixing-list';

describe('SubcontractorLabourRateFixingList', () => {
  let component: SubcontractorLabourRateFixingList;
  let fixture: ComponentFixture<SubcontractorLabourRateFixingList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorLabourRateFixingList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorLabourRateFixingList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
