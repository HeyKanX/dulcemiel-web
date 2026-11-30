import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, Validators } from '@angular/forms';
import { CarritoItem } from '../../../models/producto.model';
import { CarritoService } from '../../../servicios/carrito.service';
import { PedidosService } from '../../../peticiones/pedidos.service';

@Component({
  selector: 'app-checkout',
  template: `
    <a class="btn btn-link px-0 mb-3" routerLink="/carrito">Volver al carrito</a>

    <section class="checkout">
      <div class="panel">
        <h1>Checkout</h1>
        <p>Completa los datos de entrega para registrar tu pedido.</p>

        <div class="alert alert-danger" role="alert" *ngIf="error">{{ error }}</div>
        <div class="alert alert-success" *ngIf="success">{{ success }}</div>

        <form [formGroup]="form" class="delivery-form">
          <label class="form-label" for="checkout-nombre">Persona de contacto</label>
          <input id="checkout-nombre" class="form-control mb-2" formControlName="contacto_nombre" autocomplete="name" aria-describedby="checkout-nombre-ayuda" [attr.aria-invalid]="form.controls.contacto_nombre.invalid && form.controls.contacto_nombre.touched">
          <span id="checkout-nombre-ayuda" class="visually-hidden">{{ form.controls.contacto_nombre.invalid && form.controls.contacto_nombre.touched ? 'Ingresa el nombre de la persona que recibira el pedido.' : 'Campo obligatorio.' }}</span>

          <label class="form-label" for="checkout-telefono">Celular o telefono</label>
          <input id="checkout-telefono" class="form-control mb-2" formControlName="contacto_telefono" autocomplete="tel" aria-describedby="checkout-telefono-ayuda" [attr.aria-invalid]="form.controls.contacto_telefono.invalid && form.controls.contacto_telefono.touched">
          <span id="checkout-telefono-ayuda" class="visually-hidden">{{ form.controls.contacto_telefono.invalid && form.controls.contacto_telefono.touched ? 'Ingresa un numero de celular o telefono valido.' : 'Campo obligatorio; entre 6 y 20 caracteres.' }}</span>

          <label class="form-label" for="checkout-email">Email de contacto</label>
          <input id="checkout-email" class="form-control mb-2" type="email" formControlName="contacto_email" autocomplete="email" aria-describedby="checkout-email-ayuda" [attr.aria-invalid]="form.controls.contacto_email.invalid && form.controls.contacto_email.touched">
          <span id="checkout-email-ayuda" class="visually-hidden">{{ form.controls.contacto_email.invalid && form.controls.contacto_email.touched ? 'Ingresa un email valido o deja el campo vacio.' : 'Campo opcional.' }}</span>

          <label class="form-label" for="checkout-direccion">Direccion de entrega</label>
          <input id="checkout-direccion" class="form-control mb-2" formControlName="direccion_entrega" autocomplete="street-address" aria-describedby="checkout-direccion-ayuda" [attr.aria-invalid]="form.controls.direccion_entrega.invalid && form.controls.direccion_entrega.touched">
          <span id="checkout-direccion-ayuda" class="visually-hidden">{{ form.controls.direccion_entrega.invalid && form.controls.direccion_entrega.touched ? 'Ingresa la direccion de entrega.' : 'Campo obligatorio.' }}</span>

          <label class="form-label" for="checkout-distrito">Distrito o ciudad</label>
          <input id="checkout-distrito" class="form-control mb-2" formControlName="distrito" aria-describedby="checkout-distrito-ayuda" [attr.aria-invalid]="form.controls.distrito.invalid && form.controls.distrito.touched">
          <span id="checkout-distrito-ayuda" class="visually-hidden">{{ form.controls.distrito.invalid && form.controls.distrito.touched ? 'Ingresa el distrito o ciudad de entrega.' : 'Campo obligatorio.' }}</span>

          <label class="form-label" for="checkout-referencia">Referencia</label>
          <textarea id="checkout-referencia" class="form-control mb-2" rows="2" formControlName="referencia" aria-describedby="checkout-referencia-ayuda"></textarea>
          <span id="checkout-referencia-ayuda" class="visually-hidden">Campo opcional para indicar una referencia de entrega.</span>

          <label class="form-label" for="checkout-notas">Notas para el pedido</label>
          <textarea id="checkout-notas" class="form-control mb-3" rows="2" formControlName="notas" aria-describedby="checkout-notas-ayuda"></textarea>
          <span id="checkout-notas-ayuda" class="visually-hidden">Campo opcional para indicar notas del pedido.</span>
        </form>

        <ul class="list-group mb-3" *ngIf="items.length > 0">
          <li class="list-group-item d-flex justify-content-between align-items-center" *ngFor="let item of items">
            <span>{{ item.nombre }} x {{ item.cantidad }}</span>
            <strong>{{ item.cantidad * item.precio | currency:'PEN':'S/ ':'1.2-2' }}</strong>
          </li>
        </ul>

        <div class="total">
          <span>Total</span>
          <strong>{{ total | currency:'PEN':'S/ ':'1.2-2' }}</strong>
        </div>

        <button class="btn btn-primary btn-lg w-100 mt-3" type="button" [disabled]="items.length === 0 || loading" (click)="confirmar()">
          {{ loading ? 'Creando pedido...' : 'Confirmar pedido' }}
        </button>
      </div>
    </section>
  `,
  styleUrls: ['./checkout.component.scss']
})
export class CheckoutComponent implements OnInit {
  items: CarritoItem[] = [];
  loading = false;
  error = '';
  success = '';

  constructor(
    private fb: FormBuilder,
    private carritoService: CarritoService,
    private pedidosService: PedidosService,
    private router: Router
  ) {}

  form = this.fb.nonNullable.group({
    contacto_nombre: ['', Validators.required],
    contacto_telefono: ['', [Validators.required, Validators.pattern(/^[0-9+()\s-]{6,20}$/)]],
    contacto_email: ['', Validators.email],
    direccion_entrega: ['', Validators.required],
    distrito: ['', Validators.required],
    referencia: [''],
    notas: ['']
  });

  ngOnInit(): void {
    this.carritoService.itemsCarrito$.subscribe(items => this.items = items);
    this.carritoService.cargarCarrito();
  }

  get total(): number {
    return this.items.reduce((sum, item) => sum + item.cantidad * item.precio, 0);
  }

  confirmar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error = this.obtenerMensajeValidacion();
      return;
    }

    this.loading = true;
    this.error = '';
    this.success = '';

    this.pedidosService.crearPedido(this.form.getRawValue()).subscribe({
      next: response => {
        this.success = `Pedido ${response.pedido?.numero_pedido || ''} creado correctamente.`;
        this.carritoService.cargarCarrito();
        setTimeout(() => this.router.navigate(['/seguimiento']), 900);
      },
      error: err => {
        this.error = err.error?.message || 'No se pudo crear el pedido.';
        this.loading = false;
      }
    });
  }

  obtenerMensajeValidacion(): string {
    if (this.form.controls.contacto_nombre.invalid) {
      return 'Ingresa el nombre de la persona que recibira el pedido.';
    }
    if (this.form.controls.contacto_telefono.invalid) {
      return 'Ingresa un numero de celular o telefono valido.';
    }
    if (this.form.controls.contacto_email.invalid) {
      return 'Ingresa un email valido o deja el campo vacio.';
    }
    if (this.form.controls.direccion_entrega.invalid) {
      return 'Ingresa la direccion de entrega.';
    }
    if (this.form.controls.distrito.invalid) {
      return 'Ingresa el distrito o ciudad de entrega.';
    }
    return 'Revisa los datos de entrega antes de confirmar.';
  }
}
