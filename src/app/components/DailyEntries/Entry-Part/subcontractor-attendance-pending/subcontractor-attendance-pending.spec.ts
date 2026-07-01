import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorAttendancePending } from './subcontractor-attendance-pending';

describe('SubcontractorAttendancePending', () => {
  let component: SubcontractorAttendancePending;
  let fixture: ComponentFixture<SubcontractorAttendancePending>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorAttendancePending]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorAttendancePending);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
