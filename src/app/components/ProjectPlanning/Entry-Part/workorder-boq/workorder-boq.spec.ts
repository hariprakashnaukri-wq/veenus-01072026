import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WorkorderBoq } from './workorder-boq';

describe('WorkorderBoq', () => {
  let component: WorkorderBoq;
  let fixture: ComponentFixture<WorkorderBoq>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WorkorderBoq]
    })
    .compileComponents();

    fixture = TestBed.createComponent(WorkorderBoq);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
