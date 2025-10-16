// src/components/VentasTable.tsx
// Tabla de ventas con actualización en tiempo real desde Firestore

import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { Proforma } from '../types/types';
import { Search, Calendar, Filter } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const VentasTable: React.FC = () => {
  const [proformas, setProformas] = useState<Proforma[]>([]);
  const [filteredProformas, setFilteredProformas] = useState<Proforma[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [fechaFiltro, setFechaFiltro] = useState(new Date().toISOString().split('T')[0]);

  // Cargar proformas en tiempo real desde Firestore
  useEffect(() => {
    const fechaInicio = new Date(fechaFiltro);
    fechaInicio.setHours(0, 0, 0, 0);
    
    const fechaFin = new Date(fechaFiltro);
    fechaFin.setHours(23, 59, 59, 999);

    const q = query(
      collection(db, 'proformas'),
      where('fecha', '>=', fechaInicio.toISOString()),
      where('fecha', '<=', fechaFin.toISOString()),
      orderBy('fecha', 'desc')
    );

    // Listener en tiempo real
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const proformasData: Proforma[] = [];
      snapshot.forEach((doc) => {
        proformasData.push({ id: doc.id, ...doc.data() } as Proforma);
      });
      setProformas(proformasData);
      setFilteredProformas(proformasData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [fechaFiltro]);

  // Filtrar por búsqueda
  useEffect(() => {
    if (searchTerm) {
      const filtered = proformas.filter(p =>
        p.cliente.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.productos.some(prod => prod.nombre.toLowerCase().includes(searchTerm.toLowerCase()))
      );
      setFilteredProformas(filtered);
    } else {
      setFilteredProformas(proformas);
    }
  }, [searchTerm, proformas]);

  // Calcular totales
  const totalVentas = filteredProformas.reduce((sum, p) => sum + p.total, 0);
  const cantidadProformas = filteredProformas.length;

  // Datos para gráficos
  const ventasPorProducto = filteredProformas.reduce((acc: any, proforma) => {
    proforma.productos.forEach(prod => {
      if (acc[prod.nombre]) {
        acc[prod.nombre] += prod.subtotal;
      } else {
        acc[prod.nombre] = prod.subtotal;
      }
    });
    return acc;
  }, {});

  const chartDataProductos = Object.entries(ventasPorProducto).map(([nombre, total]) => ({
    nombre,
    total: parseFloat((total as number).toFixed(2))
  }));

  // Ventas por hora (para gráfico de línea)
  const ventasPorHora = filteredProformas.reduce((acc: any, proforma) => {
    const hora = new Date(proforma.fecha).getHours();
    const horaKey = `${hora}:00`;
    if (acc[horaKey]) {
      acc[horaKey] += proforma.total;
    } else {
      acc[horaKey] = proforma.total;
    }
    return acc;
  }, {});

  const chartDataHoras = Object.entries(ventasPorHora)
    .map(([hora, total]) => ({
      hora,
      total: parseFloat((total as number).toFixed(2))
    }))
    .sort((a, b) => parseInt(a.hora) - parseInt(b.hora));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header con estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-primary-500 to-primary-600 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-primary-100 text-sm">Total Ventas</p>
              <p className="text-3xl font-bold mt-1">${totalVentas.toFixed(2)}</p>
            </div>
            <div className="bg-white/20 p-3 rounded-lg">
              <Calendar size={32} />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm">Proformas</p>
              <p className="text-3xl font-bold mt-1">{cantidadProformas}</p>
            </div>
            <div className="bg-white/20 p-3 rounded-lg">
              <Filter size={32} />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm">Promedio</p>
              <p className="text-3xl font-bold mt-1">
                ${cantidadProformas > 0 ? (totalVentas / cantidadProformas).toFixed(2) : '0.00'}
              </p>
            </div>
            <div className="bg-white/20 p-3 rounded-lg">
              <Search size={32} />
            </div>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Buscar
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-gray-200"
                placeholder="Buscar por cliente o producto..."
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Fecha
            </label>
            <input
              type="date"
              value={fechaFiltro}
              onChange={(e) => setFechaFiltro(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-gray-200"
            />
          </div>
        </div>
      </div>

      {/* Gráficos */}
      {filteredProformas.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Gráfico de ventas por hora */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
              Ventas por Hora
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartDataHoras}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="hora" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="total" stroke="#0ea5e9" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Gráfico de ventas por producto */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
              Ventas por Producto
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartDataProductos}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="nombre" angle={-45} textAnchor="end" height={100} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="total" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Tabla de proformas */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Cliente
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Productos
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Fecha/Hora
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Subtotal
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  IVA
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Total
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {filteredProformas.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                    No hay ventas registradas para esta fecha
                  </td>
                </tr>
              ) : (
                filteredProformas.map((proforma) => (
                  <tr key={proforma.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-200">
                        {proforma.cliente.nombre}
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">
                        {proforma.cliente.contacto}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 dark:text-gray-200">
                        {proforma.productos.map((p, idx) => (
                          <div key={idx}>
                            {p.nombre} (x{p.cantidad})
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {new Date(proforma.fecha).toLocaleString('es-PE')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-200">
                      ${proforma.subtotal.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-200">
                      ${proforma.iva.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm font-semibold text-primary-600 dark:text-primary-400">
                        ${proforma.total.toFixed(2)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default VentasTable;