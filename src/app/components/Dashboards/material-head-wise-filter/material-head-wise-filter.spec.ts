import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MaterialHeadWiseFilter } from './material-head-wise-filter';

describe('MaterialHeadWiseFilter', () => {
  let component: MaterialHeadWiseFilter;
  let fixture: ComponentFixture<MaterialHeadWiseFilter>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaterialHeadWiseFilter]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MaterialHeadWiseFilter);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
