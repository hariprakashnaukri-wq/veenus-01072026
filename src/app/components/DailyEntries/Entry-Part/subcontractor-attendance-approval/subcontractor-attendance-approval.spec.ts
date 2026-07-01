import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorAttendanceApproval } from './subcontractor-attendance-approval';

describe('SubcontractorAttendanceApproval', () => {
  let component: SubcontractorAttendanceApproval;
  let fixture: ComponentFixture<SubcontractorAttendanceApproval>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorAttendanceApproval]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorAttendanceApproval);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
