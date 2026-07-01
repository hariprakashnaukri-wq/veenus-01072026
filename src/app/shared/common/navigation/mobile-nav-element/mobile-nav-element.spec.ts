import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MobileNavElement } from './mobile-nav-element';

describe('MobileNavElement', () => {
  let component: MobileNavElement;
  let fixture: ComponentFixture<MobileNavElement>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MobileNavElement]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MobileNavElement);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
