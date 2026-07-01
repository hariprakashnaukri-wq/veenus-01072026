import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PoWoVerificationListComponent } from './po-wo-verification-pending';

describe('PoWoVerificationPending', () => {
  let component: PoWoVerificationListComponent;
  let fixture: ComponentFixture<PoWoVerificationListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PoWoVerificationListComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PoWoVerificationListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
