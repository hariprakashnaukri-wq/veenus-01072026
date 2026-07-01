import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SiteRequestIssueSlipListComponent } from './site-request-issue-slip-list.component';

describe('SiteRequestIssueSlipListComponent', () => {
  let component: SiteRequestIssueSlipListComponent;
  let fixture: ComponentFixture<SiteRequestIssueSlipListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SiteRequestIssueSlipListComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SiteRequestIssueSlipListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
