import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { tap } from 'rxjs';
import { environment } from '../../../../environment/environment';

export interface UserProfile {
  userId: string;
  userName: string;
  userType: string;
  employeeName: string;
  exipiryTime: string | null;
}

const PROFILE_KEY = 'user_profile';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private profileUrl = `${environment.apiBaseUrl}/api/Admin/profile`;

  // Reactive signal so any component can read it
  profile = signal<UserProfile | null>(this.loadFromStorage());

  constructor(private http: HttpClient) {}

  fetchProfile() {
    return this.http.get<UserProfile>(this.profileUrl).pipe(
      tap(res => {
        this.profile.set(res);
        localStorage.setItem(PROFILE_KEY, JSON.stringify(res));
      })
    );
  }

  clearProfile() {
    this.profile.set(null);
    localStorage.removeItem(PROFILE_KEY);
  }

  get displayName(): string {
    return this.profile()?.employeeName?.trim() || 'User';
  }

  get initials(): string {
    const name = this.displayName;
    return name
      .split(' ')
      .map(w => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  }

  private loadFromStorage(): UserProfile | null {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
}
