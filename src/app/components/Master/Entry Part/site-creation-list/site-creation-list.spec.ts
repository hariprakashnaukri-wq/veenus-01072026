import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SiteCreationList } from './site-creation-list';

describe('SiteCreationList', () => {
  let component: SiteCreationList;
  let fixture: ComponentFixture<SiteCreationList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SiteCreationList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SiteCreationList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
