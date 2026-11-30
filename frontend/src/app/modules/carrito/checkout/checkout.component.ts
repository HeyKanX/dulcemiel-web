import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { CarritoItem } from '../../../models/producto.model';
import { CarritoService } from '../../../servicios/carrito.service';
import { PedidosService } from '../../../peticiones/pedidos.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-checkout',
  template: `
    <a class="btn btn-link px-0 mb-3" routerLink="/carrito">Volver al carrito</a>

    <section class="checkout">
      <div class="panel">
        <h1>Checkout</h1>
        <p>Completa los datos de entrega para registrar tu pedido.</p>

        <div class="alert alert-danger" role="alert" *ngIf="error">{{ error }}</div>
        <div class="alert alert-success" role="status" *ngIf="success">{{ success }}</div>

        <section class="payment-coordination" *ngIf="whatsappUrl" aria-labelledby="payment-coordination-title">
          <h2 id="payment-coordination-title">Coordina tu pago</h2>
          <p>El pedido ya está registrado. Continúa por WhatsApp para coordinar el pago; el pago no se procesa en este sitio.</p>
          <a class="btn btn-success btn-lg w-100" [href]="whatsappUrl" target="_blank" rel="noopener noreferrer">
            Coordinar pago por WhatsApp (abre una nueva pestaña)
          </a>
          <a class="btn btn-link w-100 mt-2" routerLink="/seguimiento">Ir al seguimiento de pedidos</a>
        </section>

        <ng-container *ngIf="!whatsappUrl">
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
        </ng-container>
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
  whatsappUrl = '';

  constructor(
    private fb: FormBuilder,
    private carritoService: CarritoService,
    private pedidosService: PedidosService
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

    const itemsPedido = this.items.map(item => ({ nombre: item.nombre, cantidad: item.cantidad }));
    const totalPedido = this.total;

    this.pedidosService.crearPedido(this.form.getRawValue()).subscribe({
      next: response => {
        const numeroPedido = response.pedido?.numero_pedido || `ID ${response.pedido?.id || ''}`.trim();
        const totalRespuesta = Number(response.pedido?.total);
        const totalConfirmado = Number.isFinite(totalRespuesta) ? totalRespuesta : totalPedido;
        this.success = `Pedido ${numeroPedido} creado correctamente.`;
        this.whatsappUrl = this.crearEnlaceWhatsApp(numeroPedido, itemsPedido, totalConfirmado);
        this.loading = false;
        this.carritoService.cargarCarrito();
      },
      error: err => {
        this.error = err.error?.message || 'No se pudo crear el pedido.';
        this.loading = false;
      }
    });
  }

  private crearEnlaceWhatsApp(numeroPedido: string, items: Array<{ nombre: string; cantidad: number }>, total: number): string {
    const resumen = items.map(item => `- ${item.nombre} x ${item.cantidad}`).join('\n');
    const mensaje = [
      `Hola, quiero coordinar el pago del pedido ${numeroPedido}.`,
      'Productos:',
      resumen,
      `Total: S/ ${total.toFixed(2)}`
    ].join('\n');
    const numero = environment.whatsappBusinessNumber.replace(/\D/g, '');
    return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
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
