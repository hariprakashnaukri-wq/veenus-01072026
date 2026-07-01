import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BillSummaryRateWorkComponent } from './bill-summary-rate-work';

describe('BillSummaryRateWorkComponent', () => {
  let component: BillSummaryRateWorkComponent;
  let fixture: ComponentFixture<BillSummaryRateWorkComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BillSummaryRateWorkComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(BillSummaryRateWorkComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

