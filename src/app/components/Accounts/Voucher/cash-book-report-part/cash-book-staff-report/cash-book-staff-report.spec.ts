import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CashBookStaffReportComponent } from './cash-book-staff-report';

describe('CashBookStaffReportComponent', () => {
  let component: CashBookStaffReportComponent;
  let fixture: ComponentFixture<CashBookStaffReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CashBookStaffReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CashBookStaffReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
