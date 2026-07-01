import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OfficeCashBookReportComponent } from './office-cash-book-report';

describe('OfficeCashBookReportComponent', () => {
  let component: OfficeCashBookReportComponent;
  let fixture: ComponentFixture<OfficeCashBookReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OfficeCashBookReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OfficeCashBookReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
