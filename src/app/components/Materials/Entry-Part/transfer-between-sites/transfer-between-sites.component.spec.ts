import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TransferBetweenSitesComponent } from './transfer-between-sites.component';

describe('TransferBetweenSitesComponent', () => {
  let component: TransferBetweenSitesComponent;
  let fixture: ComponentFixture<TransferBetweenSitesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TransferBetweenSitesComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(TransferBetweenSitesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
