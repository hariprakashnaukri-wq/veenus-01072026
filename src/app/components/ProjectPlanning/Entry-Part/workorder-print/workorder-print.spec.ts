import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WorkorderPrint } from './workorder-print';

describe('WorkorderPrint', () => {
  let component: WorkorderPrint;
  let fixture: ComponentFixture<WorkorderPrint>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WorkorderPrint]
    })
    .compileComponents();

    fixture = TestBed.createComponent(WorkorderPrint);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
