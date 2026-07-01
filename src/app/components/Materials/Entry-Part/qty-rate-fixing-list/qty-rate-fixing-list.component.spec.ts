import { ComponentFixture, TestBed } from '@angular/core/testing';

import { QtyRateFixingListComponent } from './qty-rate-fixing-list.component';

describe('QtyRateFixingListComponent', () => {
  let component: QtyRateFixingListComponent;
  let fixture: ComponentFixture<QtyRateFixingListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [QtyRateFixingListComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(QtyRateFixingListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
