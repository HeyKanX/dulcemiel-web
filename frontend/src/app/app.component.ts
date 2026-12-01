import { Component, OnInit } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { NavbarComponent } from './components/navbar/navbar.component';
import { AuthService } from './autenticaciones/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule, NavbarComponent],
  template: `
    <a class="skip-link" href="#main-content">Saltar al contenido principal</a>
    <app-navbar *ngIf="!isAdminArea"></app-navbar>
    <main id="main-content" tabindex="-1" [class]="isAdminArea ? 'admin-main' : 'public-main'">
      <router-outlet (activate)="focusMainHeading()"></router-outlet>
    </main>
  `,
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit {
  title = 'IHC - Sistema de Compras';

  constructor(private authService: AuthService, private router: Router) {}

  ngOnInit() {
    // Verificar si hay token al cargar la app
    this.authService.verificarToken();
  }

  focusMainHeading(): void {
    const main = document.getElementById('main-content');
    if (!main) return;

    const focusHeading = (): boolean => {
      const heading = main.querySelector<HTMLElement>('h1');
      if (!heading) return false;

      heading.setAttribute('tabindex', '-1');
      heading.focus();
      return true;
    };

    window.requestAnimationFrame(() => {
      if (focusHeading()) return;

      // Some routed views (such as order detail) render their heading only
      // after an API request completes. Wait for that content before moving focus.
      const observer = new MutationObserver(() => {
        if (focusHeading()) observer.disconnect();
      });
      observer.observe(main, { childList: true, subtree: true });
    });
  }

  get isAdminArea(): boolean {
    return this.router.url.startsWith('/dashboard');
  }
}
