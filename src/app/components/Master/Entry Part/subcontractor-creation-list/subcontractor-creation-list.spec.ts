import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorList } from './subcontractor-creation-list';

describe('SubcontractorCreationList', () => {
  let component: SubcontractorList;
  let fixture: ComponentFixture<SubcontractorList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
