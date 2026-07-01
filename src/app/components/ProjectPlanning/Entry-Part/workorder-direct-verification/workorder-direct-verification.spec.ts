import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WorkorderDirectVerification } from './workorder-direct-verification';

describe('WorkorderDirectVerification', () => {
  let component: WorkorderDirectVerification;
  let fixture: ComponentFixture<WorkorderDirectVerification>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WorkorderDirectVerification]
    })
    .compileComponents();

    fixture = TestBed.createComponent(WorkorderDirectVerification);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
