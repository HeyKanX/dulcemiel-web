import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';
import { CheckoutComponent } from '../../../src/app/modules/carrito/checkout/checkout.component';
import { CarritoService } from '../../../src/app/servicios/carrito.service';
import { PedidosService } from '../../../src/app/peticiones/pedidos.service';
import { environment } from '../../../src/environments/environment';

describe('TC-F-026: CheckoutComponent payment coordination', () => {
  let fixture: ComponentFixture<CheckoutComponent>;
  let component: CheckoutComponent;
  let crearPedido: jasmine.Spy;

  beforeEach(async () => {
    const carrito = {
      itemsCarrito$: of([{ id: 1, producto_id: 2, cantidad: 2, precio_unitario: 12.5, precio: 12.5, nombre: 'Miel QA', imagen_url: null }]),
      cargarCarrito: jasmine.createSpy('cargarCarrito')
    };
    crearPedido = jasmine.createSpy('crearPedido').and.returnValue(of({
      pedido: { id: 23, numero_pedido: 'PED-QA-23', total: '25.00' }
    }));

    await TestBed.configureTestingModule({
      imports: [CommonModule, ReactiveFormsModule, RouterTestingModule],
      declarations: [CheckoutComponent],
      providers: [
        { provide: CarritoService, useValue: carrito },
        { provide: PedidosService, useValue: { crearPedido } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CheckoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('shows an accessible WhatsApp handoff after creating the order and keeps personal data out of its message', () => {
    component.form.setValue({
      contacto_nombre: 'Cliente QA',
      contacto_telefono: '51999111222',
      contacto_email: 'qa@example.test',
      direccion_entrega: 'Calle privada 123',
      distrito: 'Lima',
      referencia: '',
      notas: ''
    });

    component.confirmar();
    fixture.detectChanges();

    expect(crearPedido).toHaveBeenCalled();
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('a.btn-success');
    expect(link).not.toBeNull();
    expect(link.textContent).toContain('Coordinar pago por WhatsApp');
    expect(link.target).toBe('_blank');
    expect(link.rel).toContain('noopener');

    const url = new URL(link.href);
    expect(url.hostname).toBe('wa.me');
    expect(url.pathname).toBe(`/${environment.whatsappBusinessNumber}`);
    const message = url.searchParams.get('text') || '';
    expect(message).toContain('PED-QA-23');
    expect(message).toContain('Miel QA x 2');
    expect(message).toContain('Total: S/ 25.00');
    expect(message).not.toContain('51999111222');
    expect(message).not.toContain('Calle privada 123');
  });

  it('does not create an order or expose WhatsApp when required delivery data is invalid', () => {
    component.confirmar();
    fixture.detectChanges();

    expect(crearPedido).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('a.btn-success')).toBeNull();
    expect(component.error).toContain('nombre');
  });
});
