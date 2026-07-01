import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProjectWiseFilter } from './project-wise-filter';

describe('ProjectWiseFilter', () => {
  let component: ProjectWiseFilter;
  let fixture: ComponentFixture<ProjectWiseFilter>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectWiseFilter]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProjectWiseFilter);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
