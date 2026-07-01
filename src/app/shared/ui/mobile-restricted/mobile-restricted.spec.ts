import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MobileRestricted } from './mobile-restricted';

describe('MobileRestricted', () => {
  let component: MobileRestricted;
  let fixture: ComponentFixture<MobileRestricted>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MobileRestricted]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MobileRestricted);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
