import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MaterialHeadInformation } from './material-head-information';

describe('MaterialHeadInformation', () => {
  let component: MaterialHeadInformation;
  let fixture: ComponentFixture<MaterialHeadInformation>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaterialHeadInformation]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MaterialHeadInformation);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
