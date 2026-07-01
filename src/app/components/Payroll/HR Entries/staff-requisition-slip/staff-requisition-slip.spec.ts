import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StaffRequisitionSlip } from './staff-requisition-slip';

describe('StaffRequisitionSlip', () => {
  let component: StaffRequisitionSlip;
  let fixture: ComponentFixture<StaffRequisitionSlip>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StaffRequisitionSlip]
    })
    .compileComponents();

    fixture = TestBed.createComponent(StaffRequisitionSlip);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
