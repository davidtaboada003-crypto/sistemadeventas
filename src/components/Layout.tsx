// src/components/Layout.tsx
// Layout principal con sidebar responsive y navegación

import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  FileText, 
  BarChart3, 
  PieChart, 
  LogOut, 
  Menu, 
  X, 
  Sun, 
  Moon,
  User
} from 'lucide-react';
import Swal from 'sweetalert2';

interface LayoutProps {
  children: React.ReactNode;
  currentView: string;
  onViewChange: (view: string) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, currentView, onViewChange }) => {
  const { logout, userData } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  // Manejar cierre de sesión
  const handleLogout = async () => {
    const result = await Swal.fire({
      title: '¿Cerrar sesión?',
      text: '¿Estás seguro de que quieres salir?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#0ea5e9',
      cancelButtonColor: '#ef4444',
      confirmButtonText: 'Sí, salir',
      cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) {
      await logout();
    }
  };

  // Toggle modo oscuro
  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    document.documentElement.classList.toggle('dark');
  };

  // Opciones del menú
  const menuItems = [
    { id: 'proformas', label: 'Proformas', icon: FileText },
    { id: 'ventas', label: 'Ventas Diarias', icon: BarChart3 },
    { id: 'reportes', label: 'Reportes', icon: PieChart }
  ];

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-gray-900">
      {/* Sidebar para desktop */}
      <aside className="hidden md:flex md:flex-col md:w-64 bg-white dark:bg-gray-800 shadow-lg">
        <div className="p-6 border-b dark:border-gray-700">
          <h1 className="text-2xl font-bold text-primary-600 dark:text-primary-400">
            Sistema Ventas
          </h1>
          <div className="mt-4 flex items-center gap-3">
            <div className="bg-primary-100 dark:bg-primary-900 w-10 h-10 rounded-full flex items-center justify-center">
              <User className="w-6 h-6 text-primary-600 dark:text-primary-400" />
            </div>
            <div>
              <p className="font-semibold text-gray-800 dark:text-gray-200">
                {userData?.nombre}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                {userData?.rol}
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => onViewChange(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                  currentView === item.id
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                <Icon size={20} />
                <span className="font-medium">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t dark:border-gray-700 space-y-2">
          <button
            onClick={toggleDarkMode}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
          >
            {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            <span className="font-medium">
              {darkMode ? 'Modo Claro' : 'Modo Oscuro'}
            </span>
          </button>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition"
          >
            <LogOut size={20} />
            <span className="font-medium">Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      {/* Sidebar móvil */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div 
            className="absolute inset-0 bg-black bg-opacity-50"
            onClick={() => setSidebarOpen(false)}
          ></div>
          <aside className="absolute left-0 top-0 bottom-0 w-64 bg-white dark:bg-gray-800 shadow-lg flex flex-col">
            <div className="p-6 border-b dark:border-gray-700 flex justify-between items-center">
              <h1 className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                Sistema Ventas
              </h1>
              <button onClick={() => setSidebarOpen(false)}>
                <X className="text-gray-600 dark:text-gray-300" />
              </button>
            </div>

            <div className="p-4 border-b dark:border-gray-700 flex items-center gap-3">
              <div className="bg-primary-100 dark:bg-primary-900 w-10 h-10 rounded-full flex items-center justify-center">
                <User className="w-6 h-6 text-primary-600 dark:text-primary-400" />
              </div>
              <div>
                <p className="font-semibold text-gray-800 dark:text-gray-200">
                  {userData?.nombre}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                  {userData?.rol}
                </p>
              </div>
            </div>

            <nav className="flex-1 p-4 space-y-2">
              {menuItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onViewChange(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                      currentView === item.id
                        ? 'bg-primary-600 text-white'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    <Icon size={20} />
                    <span className="font-medium">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t dark:border-gray-700 space-y-2">
              <button
                onClick={toggleDarkMode}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
              >
                {darkMode ? <Sun size={20} /> : <Moon size={20} />}
                <span className="font-medium">
                  {darkMode ? 'Modo Claro' : 'Modo Oscuro'}
                </span>
              </button>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition"
              >
                <LogOut size={20} />
                <span className="font-medium">Cerrar Sesión</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Contenido principal */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header móvil */}
        <header className="md:hidden bg-white dark:bg-gray-800 shadow-sm p-4 flex items-center justify-between">
          <button onClick={() => setSidebarOpen(true)}>
            <Menu className="text-gray-600 dark:text-gray-300" size={24} />
          </button>
          <h1 className="text-lg font-bold text-primary-600 dark:text-primary-400">
            Sistema Ventas
          </h1>
          <div className="w-6"></div>
        </header>

        {/* Área de contenido */}
        <main className="flex-1 overflow-auto p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;