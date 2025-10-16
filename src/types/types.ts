// src/types/types.ts
// Definición de tipos para TypeScript

// Producto en la proforma
export interface ProductoProforma {
  id: string;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  descuento: number; // Porcentaje de descuento (0-100)
  subtotal: number;
}

// Cliente
export interface Cliente {
  nombre: string;
  contacto: string;
  direccion: string;
}

// Proforma completa
export interface Proforma {
  id?: string;
  cliente: Cliente;
  productos: ProductoProforma[];
  subtotal: number;
  iva: number; // 12% por defecto
  total: number;
  fecha: string;
  vendedorId: string;
  vendedorNombre: string;
  observaciones?: string;
}

// Producto del catálogo
export interface Producto {
  id: string;
  nombre: string;
  precio: number;
  descripcion?: string;
  stock?: number;
}

// Filtros para reportes
export interface FiltrosReporte {
  fechaInicio: string;
  fechaFin: string;
  cliente?: string;
  producto?: string;
}