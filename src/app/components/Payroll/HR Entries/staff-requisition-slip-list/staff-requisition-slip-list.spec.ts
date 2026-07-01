import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StaffRequisitionSlipList } from './staff-requisition-slip-list';

describe('StaffRequisitionSlipList', () => {
  let component: StaffRequisitionSlipList;
  let fixture: ComponentFixture<StaffRequisitionSlipList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StaffRequisitionSlipList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(StaffRequisitionSlipList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
