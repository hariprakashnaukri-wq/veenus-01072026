import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorLabourRateFixing } from './subcontractor-labour-rate-fixing';

describe('SubcontractorLabourRateFixing', () => {
  let component: SubcontractorLabourRateFixing;
  let fixture: ComponentFixture<SubcontractorLabourRateFixing>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorLabourRateFixing]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorLabourRateFixing);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
