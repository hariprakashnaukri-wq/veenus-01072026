import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MaterialCreation } from './material-creation';

describe('MaterialCreation', () => {
  let component: MaterialCreation;
  let fixture: ComponentFixture<MaterialCreation>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaterialCreation]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MaterialCreation);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
