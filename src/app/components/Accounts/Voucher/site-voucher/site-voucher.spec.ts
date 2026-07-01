import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SiteVoucher } from './site-voucher';

describe('SiteVoucher', () => {
  let component: SiteVoucher;
  let fixture: ComponentFixture<SiteVoucher>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SiteVoucher]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SiteVoucher);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
