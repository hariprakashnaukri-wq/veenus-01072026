import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WorkorderDirect } from './workorder-direct';

describe('WorkorderDirect', () => {
  let component: WorkorderDirect;
  let fixture: ComponentFixture<WorkorderDirect>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WorkorderDirect]
    })
    .compileComponents();

    fixture = TestBed.createComponent(WorkorderDirect);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
