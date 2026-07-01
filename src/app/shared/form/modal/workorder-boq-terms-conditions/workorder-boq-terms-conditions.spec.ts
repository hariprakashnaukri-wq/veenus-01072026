import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WorkorderBoqTermsConditions } from './workorder-boq-terms-conditions';

describe('WorkorderBoqTermsConditions', () => {
  let component: WorkorderBoqTermsConditions;
  let fixture: ComponentFixture<WorkorderBoqTermsConditions>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WorkorderBoqTermsConditions]
    })
    .compileComponents();

    fixture = TestBed.createComponent(WorkorderBoqTermsConditions);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
