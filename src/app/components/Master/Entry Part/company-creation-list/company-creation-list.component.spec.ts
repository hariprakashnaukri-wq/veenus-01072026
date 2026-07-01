import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CompanyCreationListComponent } from './company-creation-list.component';

describe('CompanyCreationListComponent', () => {
  let component: CompanyCreationListComponent;
  let fixture: ComponentFixture<CompanyCreationListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyCreationListComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(CompanyCreationListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
