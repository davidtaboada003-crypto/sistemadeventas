// src/App.tsx
// Componente principal de la aplicación

import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './components/Login';
import Layout from './components/Layout';
import ProformaForm from './components/ProformaForm';
import VentasTable from './components/VentasTable';
import Reportes from './components/Reportes';

// Componente interno que usa el contexto de autenticación
const AppContent: React.FC = () => {
  const { currentUser } = useAuth();
  const [currentView, setCurrentView] = useState('proformas');

  // Si no hay usuario autenticado, mostrar login
  if (!currentUser) {
    return <Login />;
  }

  // Renderizar vista según selección
  const renderView = () => {
    switch (currentView) {
      case 'proformas':
        return <ProformaForm />;
      case 'ventas':
        return <VentasTable />;
      case 'reportes':
        return <Reportes />;
      default:
        return <ProformaForm />;
    }
  };

  return (
    <Layout currentView={currentView} onViewChange={setCurrentView}>
      {renderView()}
    </Layout>
  );
};

// Componente principal
const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;