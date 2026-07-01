import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MaterialCreationList } from './material-creation-list';

describe('MaterialCreationList', () => {
  let component: MaterialCreationList;
  let fixture: ComponentFixture<MaterialCreationList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaterialCreationList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MaterialCreationList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
