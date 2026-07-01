import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProjectInformation } from './project-information';

describe('ProjectInformation', () => {
  let component: ProjectInformation;
  let fixture: ComponentFixture<ProjectInformation>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectInformation]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProjectInformation);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
