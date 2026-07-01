import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CompanyStaffCreationListComponent } from './company-staff-creation-list.component';

describe('CompanyStaffCreationListComponent', () => {
  let component: CompanyStaffCreationListComponent;
  let fixture: ComponentFixture<CompanyStaffCreationListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyStaffCreationListComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(CompanyStaffCreationListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
