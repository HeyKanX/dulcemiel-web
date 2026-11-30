import { Component } from '@angular/core';
import { AbstractControl, FormBuilder, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../autenticaciones/auth.service';

function passwordMatch(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password')?.value;
  const passwordConfirm = control.get('passwordConfirm')?.value;
  return password && passwordConfirm && password !== passwordConfirm ? { passwordMismatch: true } : null;
}

@Component({
  selector: 'app-register',
  template: `
    <section class="auth-shell fade-in">
      <div class="auth-panel">
        <h1>Crear cuenta</h1>
        <p>Registrate para guardar tu carrito y hacer pedidos.</p>

        <div class="alert alert-danger" role="alert" *ngIf="error">{{ error }}</div>
        <div class="alert alert-success" *ngIf="success">{{ success }}</div>

        <form [formGroup]="form" (ngSubmit)="submit()">
          <div class="mb-3">
            <label class="form-label" for="registro-nombre">Nombre</label>
            <input id="registro-nombre" class="form-control" formControlName="nombre" autocomplete="name" aria-describedby="registro-nombre-ayuda" [attr.aria-invalid]="form.controls.nombre.invalid && form.controls.nombre.touched">
            <small id="registro-nombre-ayuda" class="visually-hidden">{{ form.controls.nombre.invalid && form.controls.nombre.touched ? 'Ingresa un nombre de al menos dos caracteres.' : 'Nombre obligatorio.' }}</small>
          </div>

          <div class="mb-3">
            <label class="form-label" for="registro-email">Email</label>
            <input id="registro-email" class="form-control" type="email" formControlName="email" autocomplete="email" aria-describedby="registro-email-ayuda" [attr.aria-invalid]="form.controls.email.invalid && form.controls.email.touched">
            <small id="registro-email-ayuda" class="visually-hidden">{{ form.controls.email.invalid && form.controls.email.touched ? 'Ingresa un email valido.' : 'Email obligatorio.' }}</small>
          </div>

          <div class="mb-3">
            <label class="form-label" for="registro-password">Contrasena</label>
            <input id="registro-password" class="form-control" type="password" formControlName="password" autocomplete="new-password" aria-describedby="registro-password-ayuda" [attr.aria-invalid]="form.controls.password.invalid && form.controls.password.touched">
            <small id="registro-password-ayuda" class="visually-hidden">{{ form.controls.password.invalid && form.controls.password.touched ? 'Ingresa una contrasena de al menos seis caracteres.' : 'Contrasena obligatoria.' }}</small>
          </div>

          <div class="mb-3">
            <label class="form-label" for="registro-password-confirm">Confirmar contrasena</label>
            <input id="registro-password-confirm" class="form-control" type="password" formControlName="passwordConfirm" autocomplete="new-password" aria-describedby="registro-password-confirm-ayuda" [attr.aria-invalid]="form.controls.passwordConfirm.touched && (form.controls.passwordConfirm.invalid || form.hasError('passwordMismatch'))">
            <small id="registro-password-confirm-ayuda" class="text-danger" *ngIf="form.touched && form.hasError('passwordMismatch'); else passwordConfirmHelp">
              Las contrasenas no coinciden.
            </small>
            <ng-template #passwordConfirmHelp><small id="registro-password-confirm-ayuda" class="visually-hidden">{{ form.controls.passwordConfirm.invalid && form.controls.passwordConfirm.touched ? 'Confirma la contrasena.' : 'Repite la contrasena.' }}</small></ng-template>
          </div>

          <button class="btn btn-primary w-100" type="submit" [disabled]="form.invalid || loading">
            {{ loading ? 'Creando...' : 'Registrarme' }}
          </button>
        </form>

        <a class="d-block mt-3" routerLink="/auth/login">Ya tengo una cuenta</a>
      </div>
    </section>
  `,
  styleUrls: ['./register.component.scss']
})
export class RegisterComponent {
  loading = false;
  error = '';
  success = '';

  form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    passwordConfirm: ['', Validators.required]
  }, { validators: passwordMatch });

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {}

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.error = '';
    this.success = '';

    this.authService.register(this.form.getRawValue()).subscribe({
      next: () => {
        this.success = 'Cuenta creada. Ahora puedes iniciar sesion.';
        setTimeout(() => this.router.navigate(['/auth/login']), 900);
      },
      error: (err) => {
        this.error = err.error?.message || 'No se pudo registrar el usuario.';
        this.loading = false;
      }
    });
  }
}
