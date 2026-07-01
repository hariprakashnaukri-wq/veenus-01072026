import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FinancialYearSettingsComponent } from './financial-year-settings.component';

describe('FinancialYearSettingsComponent', () => {
  let component: FinancialYearSettingsComponent;
  let fixture: ComponentFixture<FinancialYearSettingsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FinancialYearSettingsComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(FinancialYearSettingsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
