// src/components/Reportes.tsx
// Componente de reportes avanzados con exportación a PDF y Excel

import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { Proforma } from '../types/types';
import { Download, FileSpreadsheet, FileText, Calendar } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import Swal from 'sweetalert2';

const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];

const Reportes: React.FC = () => {
  const [proformas, setProformas] = useState<Proforma[]>([]);
  const [loading, setLoading] = useState(false);
  const [fechaInicio, setFechaInicio] = useState(
    new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0]
  );
  const [fechaFin, setFechaFin] = useState(new Date().toISOString().split('T')[0]);

  // Cargar datos del reporte
  const cargarReporte = async () => {
    setLoading(true);
    try {
      const inicio = new Date(fechaInicio);
      inicio.setHours(0, 0, 0, 0);
      
      const fin = new Date(fechaFin);
      fin.setHours(23, 59, 59, 999);

      const q = query(
        collection(db, 'proformas'),
        where('fecha', '>=', inicio.toISOString()),
        where('fecha', '<=', fin.toISOString()),
        orderBy('fecha', 'desc')
      );

      const snapshot = await getDocs(q);
      const data: Proforma[] = [];
      snapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() } as Proforma);
      });

      setProformas(data);
    } catch (error) {
      console.error('Error al cargar reporte:', error);
      Swal.fire('Error', 'No se pudo cargar el reporte', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarReporte();
  }, [fechaInicio, fechaFin]);

  // Cálculos estadísticos
  const totalVentas = proformas.reduce((sum, p) => sum + p.total, 0);
  const totalSubtotal = proformas.reduce((sum, p) => sum + p.subtotal, 0);
  const totalIVA = proformas.reduce((sum, p) => sum + p.iva, 0);
  const cantidadProformas = proformas.length;
  const promedioVenta = cantidadProformas > 0 ? totalVentas / cantidadProformas : 0;

  // Ventas por día
  const ventasPorDia = proformas.reduce((acc: any, proforma) => {
    const fecha = new Date(proforma.fecha).toLocaleDateString('es-PE');
    if (acc[fecha]) {
      acc[fecha] += proforma.total;
    } else {
      acc[fecha] = proforma.total;
    }
    return acc;
  }, {});

  const chartDataDias = Object.entries(ventasPorDia)
    .map(([fecha, total]) => ({
      fecha,
      total: parseFloat((total as number).toFixed(2))
    }))
    .slice(-10); // Últimos 10 días

  // Ventas por producto
  const ventasPorProducto = proformas.reduce((acc: any, proforma) => {
    proforma.productos.forEach(prod => {
      if (acc[prod.nombre]) {
        acc[prod.nombre].total += prod.subtotal;
        acc[prod.nombre].cantidad += prod.cantidad;
      } else {
        acc[prod.nombre] = {
          total: prod.subtotal,
          cantidad: prod.cantidad
        };
      }
    });
    return acc;
  }, {});

  const chartDataProductos = Object.entries(ventasPorProducto)
    .map(([nombre, data]: [string, any]) => ({
      nombre,
      total: parseFloat(data.total.toFixed(2)),
      cantidad: data.cantidad
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 8); // Top 8 productos

  // Ventas por cliente
  const ventasPorCliente = proformas.reduce((acc: any, proforma) => {
    const cliente = proforma.cliente.nombre;
    if (acc[cliente]) {
      acc[cliente] += proforma.total;
    } else {
      acc[cliente] = proforma.total;
    }
    return acc;
  }, {});

  const chartDataClientes = Object.entries(ventasPorCliente)
    .map(([nombre, total]) => ({
      nombre,
      total: parseFloat((total as number).toFixed(2))
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5); // Top 5 clientes

  // Exportar a PDF
  const exportarPDF = () => {
    const doc = new jsPDF();

    // Título
    doc.setFontSize(18);
    doc.text('REPORTE DE VENTAS', 105, 20, { align: 'center' });

    // Período
    doc.setFontSize(12);
    doc.text(`Período: ${fechaInicio} al ${fechaFin}`, 20, 35);

    // Resumen estadístico
    doc.setFontSize(14);
    doc.text('Resumen General', 20, 50);
    doc.setFontSize(10);
    doc.text(`Total de Proformas: ${cantidadProformas}`, 20, 60);
    doc.text(`Total Ventas: $${totalVentas.toFixed(2)}`, 20, 67);
    doc.text(`Promedio por Venta: $${promedioVenta.toFixed(2)}`, 20, 74);
    doc.text(`Subtotal: $${totalSubtotal.toFixed(2)}`, 20, 81);
    doc.text(`IVA Total: $${totalIVA.toFixed(2)}`, 20, 88);

    // Tabla de productos más vendidos
    doc.setFontSize(14);
    doc.text('Productos Más Vendidos', 20, 105);

    const productosTabla = chartDataProductos.map(p => [
      p.nombre,
      p.cantidad.toString(),
      `$${p.total.toFixed(2)}`
    ]);

    (doc as any).autoTable({
      startY: 110,
      head: [['Producto', 'Cantidad', 'Total']],
      body: productosTabla,
      theme: 'grid',
      headStyles: { fillColor: [14, 165, 233] }
    });

    // Top clientes
    const clientesY = (doc as any).lastAutoTable.finalY + 15;
    doc.setFontSize(14);
    doc.text('Top Clientes', 20, clientesY);

    const clientesTabla = chartDataClientes.map(c => [
      c.nombre,
      `$${c.total.toFixed(2)}`
    ]);

    (doc as any).autoTable({
      startY: clientesY + 5,
      head: [['Cliente', 'Total Comprado']],
      body: clientesTabla,
      theme: 'grid',
      headStyles: { fillColor: [16, 185, 129] }
    });

    doc.save(`reporte_ventas_${fechaInicio}_${fechaFin}.pdf`);
    
    Swal.fire({
      icon: 'success',
      title: 'PDF Generado',
      text: 'El reporte se ha descargado correctamente',
      timer: 2000
    });
  };

  // Exportar a Excel
  const exportarExcel = () => {
    // Hoja 1: Resumen
    const resumen = [
      ['REPORTE DE VENTAS'],
      [`Período: ${fechaInicio} al ${fechaFin}`],
      [],
      ['Total Proformas', cantidadProformas],
      ['Total Ventas', `$${totalVentas.toFixed(2)}`],
      ['Promedio Venta', `$${promedioVenta.toFixed(2)}`],
      ['Subtotal', `$${totalSubtotal.toFixed(2)}`],
      ['IVA Total', `$${totalIVA.toFixed(2)}`],
    ];

    // Hoja 2: Detalle de ventas
    const detalleVentas = proformas.map(p => ({
      'Fecha': new Date(p.fecha).toLocaleString('es-PE'),
      'Cliente': p.cliente.nombre,
      'Contacto': p.cliente.contacto,
      'Productos': p.productos.map(prod => `${prod.nombre} (${prod.cantidad})`).join(', '),
      'Subtotal': p.subtotal.toFixed(2),
      'IVA': p.iva.toFixed(2),
      'Total': p.total.toFixed(2),
      'Vendedor': p.vendedorNombre
    }));

    // Hoja 3: Productos
    const productos = chartDataProductos.map(p => ({
      'Producto': p.nombre,
      'Cantidad Vendida': p.cantidad,
      'Total': `$${p.total.toFixed(2)}`
    }));

    // Hoja 4: Clientes
    const clientes = chartDataClientes.map(c => ({
      'Cliente': c.nombre,
      'Total Comprado': `$${c.total.toFixed(2)}`
    }));

    // Crear libro de Excel
    const wb = XLSX.utils.book_new();
    
    const wsResumen = XLSX.utils.aoa_to_sheet(resumen);
    XLSX.utils.book_append_sheet(wb, wsResumen, 'Resumen');

    const wsDetalle = XLSX.utils.json_to_sheet(detalleVentas);
    XLSX.utils.book_append_sheet(wb, wsDetalle, 'Detalle Ventas');

    const wsProductos = XLSX.utils.json_to_sheet(productos);
    XLSX.utils.book_append_sheet(wb, wsProductos, 'Productos');

    const wsClientes = XLSX.utils.json_to_sheet(clientes);
    XLSX.utils.book_append_sheet(wb, wsClientes, 'Clientes');

    // Descargar archivo
    XLSX.writeFile(wb, `reporte_ventas_${fechaInicio}_${fechaFin}.xlsx`);

    Swal.fire({
      icon: 'success',
      title: 'Excel Generado',
      text: 'El reporte se ha descargado correctamente',
      timer: 2000
    });
  };

  return (
    <div className="space-y-6">
      {/* Header con filtros */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200 mb-6">
          Reportes de Ventas
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Fecha Inicio
            </label>
            <input
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-gray-200"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Fecha Fin
            </label>
            <input
              type="date"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-gray-200"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={exportarPDF}
              disabled={loading || proformas.length === 0}
              className="flex-1 flex items-center justify-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition disabled:opacity-50"
            >
              <FileText size={20} />
              PDF
            </button>
            <button
              onClick={exportarExcel}
              disabled={loading || proformas.length === 0}
              className="flex-1 flex items-center justify-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition disabled:opacity-50"
            >
              <FileSpreadsheet size={20} />
              Excel
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      ) : proformas.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-12 text-center">
          <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500 dark:text-gray-400 text-lg">
            No hay datos para el período seleccionado
          </p>
        </div>
      ) : (
        <>
          {/* Tarjetas de estadísticas */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-6 rounded-xl shadow-lg">
              <p className="text-blue-100 text-sm">Proformas</p>
              <p className="text-3xl font-bold mt-1">{cantidadProformas}</p>
            </div>
            <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-6 rounded-xl shadow-lg">
              <p className="text-green-100 text-sm">Total Ventas</p>
              <p className="text-3xl font-bold mt-1">${totalVentas.toFixed(2)}</p>
            </div>
            <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white p-6 rounded-xl shadow-lg">
              <p className="text-purple-100 text-sm">Promedio</p>
              <p className="text-3xl font-bold mt-1">${promedioVenta.toFixed(2)}</p>
            </div>
            <div className="bg-gradient-to-br from-orange-500 to-orange-600 text-white p-6 rounded-xl shadow-lg">
              <p className="text-orange-100 text-sm">IVA Total</p>
              <p className="text-3xl font-bold mt-1">${totalIVA.toFixed(2)}</p>
            </div>
          </div>

          {/* Gráficos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Ventas por día */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
                Ventas por Día
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartDataDias}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="fecha" angle={-45} textAnchor="end" height={100} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="total" fill="#0ea5e9" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Top productos */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
                Productos Más Vendidos
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={chartDataProductos}
                    dataKey="total"
                    nameKey="nombre"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label
                  >
                    {chartDataProductos.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Top clientes */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
                Top 5 Clientes
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartDataClientes} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="nombre" type="category" width={100} />
                  <Tooltip />
                  <Bar dataKey="total" fill="#10b981" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Tabla resumen */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
                Resumen de Productos
              </h3>
              <div className="overflow-auto max-h-[300px]">
                <table className="w-full">
                  <thead className="bg-gray-50 dark:bg-gray-700 sticky top-0">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300">
                        Producto
                      </th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300">
                        Cant.
                      </th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {chartDataProductos.map((prod, idx) => (
                      <tr key={idx}>
                        <td className="px-4 py-2 text-sm text-gray-900 dark:text-gray-200">
                          {prod.nombre}
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400">
                          {prod.cantidad}
                        </td>
                        <td className="px-4 py-2 text-sm font-semibold text-primary-600 dark:text-primary-400">
                          ${prod.total.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Reportes;