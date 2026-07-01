import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MrnRequestTrackerComponent } from './mrn-request-tracker.component';

describe('MrnRequestTrackerComponent', () => {
  let component: MrnRequestTrackerComponent;
  let fixture: ComponentFixture<MrnRequestTrackerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MrnRequestTrackerComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(MrnRequestTrackerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
