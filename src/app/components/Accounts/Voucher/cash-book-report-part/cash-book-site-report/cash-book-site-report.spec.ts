import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CashBookSiteReportComponent } from './cash-book-site-report';

describe('CashBookSiteReportComponent', () => {
  let component: CashBookSiteReportComponent;
  let fixture: ComponentFixture<CashBookSiteReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CashBookSiteReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CashBookSiteReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
