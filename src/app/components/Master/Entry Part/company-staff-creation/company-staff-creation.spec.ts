import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CompanyStaffCreation } from './company-staff-creation';

describe('CompanyStaffCreation', () => {
  let component: CompanyStaffCreation;
  let fixture: ComponentFixture<CompanyStaffCreation>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyStaffCreation]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CompanyStaffCreation);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
