// success-modal.service.ts ← FINAL WORKING VERSION
import { Injectable, signal } from '@angular/core';

export interface SuccessModalConfig {
  title?: string;
  message?: string;
  ctaText?: string;
  onCTA?: () => void;
  autoHideDuration?: number;
  autoRedirectUrl?: string;
}

@Injectable({
  providedIn: 'root',
})
export class SuccessModalService {
  private _config = signal<SuccessModalConfig>({});
  private _visible = signal<boolean>(false);

  visible = this._visible.asReadonly();
  config = this._config.asReadonly();

  show(config: SuccessModalConfig = {}) {
    // Update config first
    this._config.set({
      title: config.title ?? 'Success!',
      message: config.message ?? 'Operation completed successfully.',
      ctaText: config.ctaText ?? 'Continue',
      onCTA: config.onCTA ?? (() => this.hide()),

      autoHideDuration: config.autoHideDuration ?? 3000,
      autoRedirectUrl: config.autoRedirectUrl ?? undefined,
    });

    // Then set visible — this will trigger the effect in the component
    this._visible.set(true);
  }

  hide() {
    this._visible.set(false);
    this._config.set({});
  }
}
