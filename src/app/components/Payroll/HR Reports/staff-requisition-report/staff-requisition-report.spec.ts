import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StaffRequisitionReport } from './staff-requisition-report';

describe('StaffRequisitionReport', () => {
  let component: StaffRequisitionReport;
  let fixture: ComponentFixture<StaffRequisitionReport>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StaffRequisitionReport]
    })
    .compileComponents();

    fixture = TestBed.createComponent(StaffRequisitionReport);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
