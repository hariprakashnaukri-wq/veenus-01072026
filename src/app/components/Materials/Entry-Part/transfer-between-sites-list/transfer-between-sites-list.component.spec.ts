import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TransferBetweenSitesListComponent } from './transfer-between-sites-list.component';

describe('TransferBetweenSitesListComponent', () => {
  let component: TransferBetweenSitesListComponent;
  let fixture: ComponentFixture<TransferBetweenSitesListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TransferBetweenSitesListComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(TransferBetweenSitesListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
