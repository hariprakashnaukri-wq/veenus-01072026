import { ComponentFixture, TestBed } from '@angular/core/testing';

import { QtyRateFixingComponent } from './qty-rate-fixing.component';

describe('QtyRateFixingComponent', () => {
  let component: QtyRateFixingComponent;
  let fixture: ComponentFixture<QtyRateFixingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [QtyRateFixingComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(QtyRateFixingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
