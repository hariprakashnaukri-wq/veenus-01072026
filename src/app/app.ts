import { Component, Inject, OnDestroy } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Router, RouterOutlet, NavigationStart, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { SuccessModalService } from './shared/form/modal/success-modal/SucessModalService';
import { SuccessModalComponent } from './shared/form/modal/success-modal/success-modal';
import { ToastComponent } from "./shared/common/toast/toast.component";
import { NavigationHistoryService } from './services/navigation/navigation.history.service';
import { filter, Subscription } from 'rxjs';
import { clearLastResolvedMenuId } from '../interceptor/menu-interceptor';
import { MenuRightsService } from './services/menu/menu.rights.service';
import { MaintenanceBannerComponent } from "./shared/ui/maintenance-banner/maintenance-banner";

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule, SuccessModalComponent, ToastComponent],
  templateUrl: './app.html',
})
export class AppComponent implements OnDestroy {
  private routerSub: Subscription;

  constructor(
    public successModalService: SuccessModalService,
    private navigationHistoryService: NavigationHistoryService,
    private router: Router,
    @Inject(DOCUMENT) private document: Document,
    private menuRightsService: MenuRightsService
  ) {
    this.disableAutocompleteGlobally();

    this.routerSub = this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        clearLastResolvedMenuId();
        this.successModalService.hide();
      }
    });

    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  }

  onModalClose() {
    this.successModalService.hide();
  }

  ngOnDestroy(): void {
    this.routerSub.unsubscribe();
  }

  private disableAutocompleteGlobally() {
    const setAutocompleteOff = (nodes: NodeList) => {
      nodes.forEach(node => {
        if (node instanceof HTMLElement) {
          node.querySelectorAll('input, textarea').forEach(el => {
            el.setAttribute('autocomplete', 'off');
          });
          if (node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement) {
            node.setAttribute('autocomplete', 'off');
          }
        }
      });
    };

    const observer = new MutationObserver(mutations => {
      mutations.forEach(m => setAutocompleteOff(m.addedNodes));
    });

    observer.observe(this.document.body, { childList: true, subtree: true });
  }
}
