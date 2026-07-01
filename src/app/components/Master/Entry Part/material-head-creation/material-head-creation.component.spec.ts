import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MaterialHeadCreationComponent } from './material-head-creation.component';

describe('MaterialHeadCreationComponent', () => {
  let component: MaterialHeadCreationComponent;
  let fixture: ComponentFixture<MaterialHeadCreationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaterialHeadCreationComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(MaterialHeadCreationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
