import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MaterialApprovalComponent } from './material-approval.component';

describe('MaterialApprovalComponent', () => {
  let component: MaterialApprovalComponent;
  let fixture: ComponentFixture<MaterialApprovalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaterialApprovalComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(MaterialApprovalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
