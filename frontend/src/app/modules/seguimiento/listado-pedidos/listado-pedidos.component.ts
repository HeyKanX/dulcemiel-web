import { Component, OnInit } from '@angular/core';
import { Pedido } from '../../../models/producto.model';
import { PedidosService } from '../../../peticiones/pedidos.service';

@Component({
  selector: 'app-listado-pedidos',
  template: `
    <section class="page-header">
      <div>
        <h1 id="orders-heading">Mis pedidos</h1>
        <p>Consulta el estado de tus compras.</p>
      </div>
    </section>

    <div class="alert alert-danger" role="alert" aria-live="assertive" *ngIf="error">{{ error }}</div>

    <div class="text-center py-5" role="status" aria-live="polite" *ngIf="loading">
      <div class="spinner-border text-primary"></div>
      <span class="visually-hidden">Cargando tus pedidos.</span>
    </div>

    <section class="table-responsive" aria-labelledby="orders-heading" *ngIf="!loading && pedidos.length > 0">
      <table class="table table-hover align-middle bg-white" aria-describedby="orders-table-caption">
        <caption id="orders-table-caption" class="visually-hidden">Pedidos de tu cuenta, con fecha, total, estado y acceso al detalle.</caption>
        <thead>
          <tr>
            <th scope="col">Pedido</th>
            <th scope="col">Fecha</th>
            <th scope="col">Total</th>
            <th scope="col">Estado</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let pedido of pedidos">
            <td>{{ pedido.numero_pedido }}</td>
            <td>{{ pedido.fecha_pedido | date:'short' }}</td>
            <td>{{ pedido.total | currency:'PEN':'S/ ':'1.2-2' }}</td>
            <td><span class="badge" [ngClass]="estadoClase(pedido.estado)">{{ pedido.estado }}</span></td>
            <td class="text-end"><a class="btn btn-sm btn-outline-primary" [routerLink]="['/seguimiento', pedido.id]"
              [attr.aria-label]="'Ver detalle del pedido ' + pedido.numero_pedido">Detalle</a></td>
          </tr>
        </tbody>
      </table>
    </section>

    <div class="empty-state" *ngIf="!loading && pedidos.length === 0">
      <h2>Aun no tienes pedidos</h2>
      <a class="btn btn-primary" routerLink="/productos">Comprar ahora</a>
    </div>
  `,
  styleUrls: ['./listado-pedidos.component.scss']
})
export class ListadoPedidosComponent implements OnInit {
  pedidos: Pedido[] = [];
  loading = true;
  error = '';

  constructor(private pedidosService: PedidosService) {}

  ngOnInit(): void {
    this.pedidosService.obtenerPedidosUsuario().subscribe({
      next: response => {
        this.pedidos = response.data || [];
        this.loading = false;
      },
      error: err => {
        this.error = err.error?.message || 'No se pudieron cargar los pedidos.';
        this.loading = false;
      }
    });
  }

  estadoClase(estado: string): string {
    const clases: Record<string, string> = {
      pendiente: 'text-bg-warning',
      procesando: 'text-bg-info',
      enviado: 'text-bg-primary',
      entregado: 'text-bg-success',
      cancelado: 'text-bg-danger'
    };
    return clases[estado] || 'text-bg-secondary';
  }
}
