import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
})
export class LoginComponentUI {
  username = '';
  password = '';
  loading  = false;
  showPwd  = false;

  onLogin(): void {
    if (!this.username || !this.password) return;
    this.loading = true;
    setTimeout(() => {
      this.loading = false;
      console.log('Logged in as:', this.username);
    }, 1500);
  }
}
