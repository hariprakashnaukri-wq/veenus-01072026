import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorCreation } from './subcontractor-creation';

describe('SubcontractorCreation', () => {
  let component: SubcontractorCreation;
  let fixture: ComponentFixture<SubcontractorCreation>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorCreation]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorCreation);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
