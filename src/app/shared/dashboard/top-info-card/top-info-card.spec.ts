import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TopInfoCardComponent } from './top-info-card';

describe('TopInfoCardComponent', () => {
  let component: TopInfoCardComponent;
  let fixture: ComponentFixture<TopInfoCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TopInfoCardComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TopInfoCardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
