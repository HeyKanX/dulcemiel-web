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
    window.requestAnimationFrame(() => {
      const heading = document.querySelector<HTMLElement>('#main-content h1');
      if (heading) {
        heading.setAttribute('tabindex', '-1');
        heading.focus();
      }
    });
  }

  get isAdminArea(): boolean {
    return this.router.url.startsWith('/dashboard');
  }
}
