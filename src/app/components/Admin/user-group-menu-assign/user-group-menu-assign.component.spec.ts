import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UserGroupMenuAssignComponent } from './user-group-menu-assign.component';

describe('UserGroupMenuAssignComponent', () => {
  let component: UserGroupMenuAssignComponent;
  let fixture: ComponentFixture<UserGroupMenuAssignComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserGroupMenuAssignComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(UserGroupMenuAssignComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
