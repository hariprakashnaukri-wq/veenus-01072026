import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorAttendanceList } from './subcontractor-attendance-list';

describe('SubcontractorAttendanceList', () => {
  let component: SubcontractorAttendanceList;
  let fixture: ComponentFixture<SubcontractorAttendanceList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorAttendanceList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorAttendanceList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
