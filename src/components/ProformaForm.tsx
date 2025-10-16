// src/components/ProformaForm.tsx
// Formulario para crear proformas con cálculo automático

import React, { useState, useEffect } from 'react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { useAuth } from '../context/AuthContext';
import { ProductoProforma, Cliente } from '../types/types';
import { Plus, Trash2, Save, Download } from 'lucide-react';
import Swal from 'sweetalert2';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

// Catálogo de productos (puedes cargarlos desde Firestore)
const PRODUCTOS_CATALOGO = [
  { id: '1', nombre: 'Laptop Dell Inspiron', precio: 800 },
  { id: '2', nombre: 'Mouse Logitech', precio: 25 },
  { id: '3', nombre: 'Teclado Mecánico', precio: 60 },
  { id: '4', nombre: 'Monitor 24"', precio: 200 },
  { id: '5', nombre: 'Webcam HD', precio: 45 },
  { id: '6', nombre: 'Auriculares Bluetooth', precio: 80 },
];

const ProformaForm: React.FC = () => {
  const { userData } = useAuth();
  
  // Estados del formulario
  const [cliente, setCliente] = useState<Cliente>({
    nombre: '',
    contacto: '',
    direccion: ''
  });

  const [productos, setProductos] = useState<ProductoProforma[]>([]);
  const [observaciones, setObservaciones] = useState('');
  const [loading, setLoading] = useState(false);

  // Constante para IVA (modificar aquí para cambiar el porcentaje)
  const IVA_PORCENTAJE = 12;

  // Cálculos automáticos
  const [subtotal, setSubtotal] = useState(0);
  const [iva, setIva] = useState(0);
  const [total, setTotal] = useState(0);

  // Calcular totales cuando cambien los productos
  useEffect(() => {
    const nuevoSubtotal = productos.reduce((sum, prod) => {
      const subtotalProducto = prod.cantidad * prod.precioUnitario;
      const descuento = (subtotalProducto * prod.descuento) / 100;
      return sum + (subtotalProducto - descuento);
    }, 0);

    const nuevoIva = (nuevoSubtotal * IVA_PORCENTAJE) / 100;
    const nuevoTotal = nuevoSubtotal + nuevoIva;

    setSubtotal(nuevoSubtotal);
    setIva(nuevoIva);
    setTotal(nuevoTotal);
  }, [productos]);

  // Agregar producto a la lista
  const agregarProducto = () => {
    const nuevoProducto: ProductoProforma = {
      id: Date.now().toString(),
      nombre: '',
      cantidad: 1,
      precioUnitario: 0,
      descuento: 0,
      subtotal: 0
    };
    setProductos([...productos, nuevoProducto]);
  };

  // Eliminar producto
  const eliminarProducto = (id: string) => {
    setProductos(productos.filter(p => p.id !== id));
  };

  // Actualizar producto
  const actualizarProducto = (id: string, campo: keyof ProductoProforma, valor: any) => {
    setProductos(productos.map(p => {
      if (p.id === id) {
        const productoActualizado = { ...p, [campo]: valor };
        // Recalcular subtotal del producto
        const subtotalProd = productoActualizado.cantidad * productoActualizado.precioUnitario;
        const descuento = (subtotalProd * productoActualizado.descuento) / 100;
        productoActualizado.subtotal = subtotalProd - descuento;
        return productoActualizado;
      }
      return p;
    }));
  };

  // Seleccionar producto del catálogo
  const seleccionarProductoCatalogo = (id: string, productoId: string) => {
    const productoCatalogo = PRODUCTOS_CATALOGO.find(p => p.id === productoId);
    if (productoCatalogo) {
      actualizarProducto(id, 'nombre', productoCatalogo.nombre);
      actualizarProducto(id, 'precioUnitario', productoCatalogo.precio);
    }
  };

  // Validar formulario
  const validarFormulario = (): boolean => {
    if (!cliente.nombre.trim()) {
      Swal.fire('Error', 'El nombre del cliente es obligatorio', 'error');
      return false;
    }
    if (!cliente.contacto.trim()) {
      Swal.fire('Error', 'El contacto del cliente es obligatorio', 'error');
      return false;
    }
    if (productos.length === 0) {
      Swal.fire('Error', 'Debes agregar al menos un producto', 'error');
      return false;
    }
    for (const prod of productos) {
      if (!prod.nombre || prod.cantidad <= 0 || prod.precioUnitario <= 0) {
        Swal.fire('Error', 'Todos los productos deben tener nombre, cantidad y precio válidos', 'error');
        return false;
      }
    }
    return true;
  };

  // Guardar proforma en Firestore
  const guardarProforma = async () => {
    if (!validarFormulario()) return;

    setLoading(true);
    try {
      const proforma = {
        cliente,
        productos,
        subtotal,
        iva,
        total,
        fecha: new Date().toISOString(),
        vendedorId: userData?.uid,
        vendedorNombre: userData?.nombre,
        observaciones
      };

      await addDoc(collection(db, 'proformas'), proforma);

      Swal.fire({
        icon: 'success',
        title: '¡Proforma guardada!',
        text: 'La proforma se ha guardado correctamente',
        timer: 2000
      });

      // Limpiar formulario
      setCliente({ nombre: '', contacto: '', direccion: '' });
      setProductos([]);
      setObservaciones('');
    } catch (error) {
      console.error('Error al guardar:', error);
      Swal.fire('Error', 'No se pudo guardar la proforma', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Exportar a PDF usando jsPDF
  const exportarPDF = () => {
    if (!validarFormulario()) return;

    const doc = new jsPDF();

    // Título
    doc.setFontSize(20);
    doc.text('PROFORMA', 105, 20, { align: 'center' });

    // Información del cliente
    doc.setFontSize(12);
    doc.text(`Cliente: ${cliente.nombre}`, 20, 40);
    doc.text(`Contacto: ${cliente.contacto}`, 20, 47);
    doc.text(`Dirección: ${cliente.direccion}`, 20, 54);
    doc.text(`Fecha: ${new Date().toLocaleDateString()}`, 20, 61);
    doc.text(`Vendedor: ${userData?.nombre}`, 20, 68);

    // Tabla de productos
    const productosTabla = productos.map(p => [
      p.nombre,
      p.cantidad.toString(),
      `${p.precioUnitario.toFixed(2)}`,
      `${p.descuento}%`,
      `${p.subtotal.toFixed(2)}`
    ]);

    (doc as any).autoTable({
      startY: 75,
      head: [['Producto', 'Cantidad', 'Precio Unit.', 'Desc.', 'Subtotal']],
      body: productosTabla,
      theme: 'grid',
      headStyles: { fillColor: [14, 165, 233] }
    });

    // Totales
    const finalY = (doc as any).lastAutoTable.finalY + 10;
    doc.text(`Subtotal: ${subtotal.toFixed(2)}`, 140, finalY);
    doc.text(`IVA (${IVA_PORCENTAJE}%): ${iva.toFixed(2)}`, 140, finalY + 7);
    doc.setFontSize(14);
    doc.text(`TOTAL: ${total.toFixed(2)}`, 140, finalY + 14);

    // Observaciones
    if (observaciones) {
      doc.setFontSize(10);
      doc.text(`Observaciones: ${observaciones}`, 20, finalY + 25);
    }

    doc.save(`proforma_${cliente.nombre}_${new Date().getTime()}.pdf`);
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200">
          Nueva Proforma
        </h2>
      </div>

      {/* Información del cliente */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-4">
          Información del Cliente
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Nombre del Cliente *
            </label>
            <input
              type="text"
              value={cliente.nombre}
              onChange={(e) => setCliente({ ...cliente, nombre: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-gray-200"
              placeholder="Juan Pérez"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Contacto *
            </label>
            <input
              type="text"
              value={cliente.contacto}
              onChange={(e) => setCliente({ ...cliente, contacto: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-gray-200"
              placeholder="999-999-999"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Dirección
            </label>
            <input
              type="text"
              value={cliente.direccion}
              onChange={(e) => setCliente({ ...cliente, direccion: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-gray-200"
              placeholder="Calle Principal 123"
            />
          </div>
        </div>
      </div>

      {/* Lista de productos */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300">
            Productos
          </h3>
          <button
            onClick={agregarProducto}
            className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition"
          >
            <Plus size={20} />
            Agregar Producto
          </button>
        </div>

        <div className="space-y-4">
          {productos.map((producto, index) => (
            <div key={producto.id} className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-6 gap-4 items-end">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Producto
                  </label>
                  <select
                    value=""
                    onChange={(e) => seleccionarProductoCatalogo(producto.id, e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-600 dark:text-gray-200 mb-2"
                  >
                    <option value="">Seleccionar del catálogo</option>
                    {PRODUCTOS_CATALOGO.map(p => (
                      <option key={p.id} value={p.id}>{p.nombre} - ${p.precio}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={producto.nombre}
                    onChange={(e) => actualizarProducto(producto.id, 'nombre', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-600 dark:text-gray-200"
                    placeholder="O escribe el nombre"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Cantidad
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={producto.cantidad}
                    onChange={(e) => actualizarProducto(producto.id, 'cantidad', parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-600 dark:text-gray-200"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Precio Unit.
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={producto.precioUnitario}
                    onChange={(e) => actualizarProducto(producto.id, 'precioUnitario', parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-600 dark:text-gray-200"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Desc. (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={producto.descuento}
                    onChange={(e) => actualizarProducto(producto.id, 'descuento', parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-600 dark:text-gray-200"
                  />
                </div>
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Subtotal
                    </label>
                    <input
                      type="text"
                      value={`${producto.subtotal.toFixed(2)}`}
                      readOnly
                      className="w-full px-3 py-2 bg-gray-200 dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded-lg dark:text-gray-200"
                    />
                  </div>
                  <button
                    onClick={() => eliminarProducto(producto.id)}
                    className="bg-red-500 text-white p-2 rounded-lg hover:bg-red-600 transition"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Observaciones */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Observaciones
        </label>
        <textarea
          value={observaciones}
          onChange={(e) => setObservaciones(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-gray-200"
          rows={3}
          placeholder="Notas adicionales..."
        />
      </div>

      {/* Totales */}
      <div className="bg-primary-50 dark:bg-primary-900/20 p-6 rounded-lg mb-6">
        <div className="space-y-2">
          <div className="flex justify-between text-gray-700 dark:text-gray-300">
            <span>Subtotal:</span>
            <span className="font-semibold">${subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-gray-700 dark:text-gray-300">
            <span>IVA ({IVA_PORCENTAJE}%):</span>
            <span className="font-semibold">${iva.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-xl font-bold text-primary-600 dark:text-primary-400 pt-2 border-t border-primary-200 dark:border-primary-700">
            <span>TOTAL:</span>
            <span>${total.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Botones de acción */}
      <div className="flex flex-col sm:flex-row gap-4">
        <button
          onClick={guardarProforma}
          disabled={loading}
          className="flex-1 flex items-center justify-center gap-2 bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700 transition disabled:opacity-50"
        >
          <Save size={20} />
          {loading ? 'Guardando...' : 'Guardar Proforma'}
        </button>
        <button
          onClick={exportarPDF}
          className="flex-1 flex items-center justify-center gap-2 bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition"
        >
          <Download size={20} />
          Exportar PDF
        </button>
      </div>
    </div>
  );
};

export default ProformaForm;