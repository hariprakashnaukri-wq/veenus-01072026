import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BillSummaryNmrWorkComponent } from './bill-summary-nmr-work';

describe('BillSummaryNmrWorkComponent', () => {
  let component: BillSummaryNmrWorkComponent;
  let fixture: ComponentFixture<BillSummaryNmrWorkComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BillSummaryNmrWorkComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(BillSummaryNmrWorkComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
