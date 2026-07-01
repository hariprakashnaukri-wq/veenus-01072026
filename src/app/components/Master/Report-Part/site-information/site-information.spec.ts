import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SiteInformation } from './site-information';

describe('SiteInformation', () => {
  let component: SiteInformation;
  let fixture: ComponentFixture<SiteInformation>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SiteInformation]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SiteInformation);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
