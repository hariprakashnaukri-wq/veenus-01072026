import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface MobileRestrictedConfig {
  /** Called when the user clicks Download in the overlay */
  onDownload: () => void;
}

@Injectable({
  providedIn: 'root',
})
export class MobileRestrictedService {
  private _visible   = new BehaviorSubject<boolean>(false);
  private _config    = new BehaviorSubject<MobileRestrictedConfig | null>(null);
  private _generating = new BehaviorSubject<boolean>(false);
  private _success   = new BehaviorSubject<boolean>(false);
  private _error     = new BehaviorSubject<string>('');

  readonly visible$    : Observable<boolean>                       = this._visible.asObservable();
  readonly config$     : Observable<MobileRestrictedConfig | null> = this._config.asObservable();
  readonly isGenerating$: Observable<boolean>                      = this._generating.asObservable();
  readonly success$    : Observable<boolean>                       = this._success.asObservable();
  readonly error$      : Observable<string>                        = this._error.asObservable();

  // ── Show / hide ───────────────────────────────────────────────────────────

  show(config: MobileRestrictedConfig): void {
    this._config.next(config);
    this._generating.next(false);
    this._success.next(false);
    this._error.next('');
    this._visible.next(true);
  }

  hide(): void {
    this._visible.next(false);
    this._config.next(null);
    this._generating.next(false);
    this._success.next(false);
    this._error.next('');
  }

  // ── State updates (called by the consumer after the API responds) ─────────

  setGenerating(value: boolean): void {
    this._generating.next(value);
  }

  markSuccess(): void {
    this._generating.next(false);
    this._error.next('');
    this._success.next(true);
  }

  markError(message: string): void {
    this._generating.next(false);
    this._success.next(false);
    this._error.next(message || 'Failed to generate report. Please try again.');
  }

  // ── Internal: called by the overlay component only ────────────────────────

  triggerDownload(): void {
    this._config.value?.onDownload();
  }
}
