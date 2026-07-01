import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WorkorderDirectList } from './workorder-direct-list';

describe('WorkorderDirectList', () => {
  let component: WorkorderDirectList;
  let fixture: ComponentFixture<WorkorderDirectList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WorkorderDirectList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(WorkorderDirectList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
