import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import MecanicosList from './components/mecanicos/MecanicosList';
import OrdensList from './components/ordens/OrdensList';
import Dashboard from './components/relatorios/Dashboard';
import RelatorioPecas from './components/relatorios/RelatorioPecas';
import RelatorioComissao from './components/relatorios/RelatorioComissao';
import Usuarios from './components/configuracoes/Usuarios';
import './App.css';

// Rota para todos os usuários logados
function ProtectedRoute({ children }) {
  const { currentUser } = useAuth();
  return currentUser ? children : <Navigate to="/login" />;
}

// Rota apenas para administradores (gestores)
function AdminRoute({ children }) {
  const { currentUser, userProfile } = useAuth();
  
  if (!currentUser) {
    return <Navigate to="/login" />;
  }

  // Redireciona se não for gestor (nivelAcesso: 2)
  return userProfile?.nivelAcesso === 2 ? children : <Navigate to="/ordens" />;
}


function AppContent() {
  const { currentUser, userProfile } = useAuth();

  if (!currentUser) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    );
  }

  // Define a rota padrão baseada no nível de acesso
  const defaultPath = userProfile?.nivelAcesso === 2 ? "/dashboard" : "/ordens";

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      <main className="flex-1 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Routes>
            {/* Rotas de Gestor */}
            <Route path="/dashboard" element={
              <ProtectedRoute> {/* Alterado de AdminRoute para ProtectedRoute */}
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="/mecanicos" element={
              <AdminRoute>
                <MecanicosList />
              </AdminRoute>
            } />
            <Route path="/relatorios" element={
              <AdminRoute>
                <Dashboard />
              </AdminRoute>
            } />
            <Route path="/relatorios/pecas" element={
              <AdminRoute>
                <RelatorioPecas />
              </AdminRoute>
            } />
            <Route path="/relatorios/comissao" element={
              <AdminRoute>
                <RelatorioComissao />
              </AdminRoute>
            } />
            <Route path="/configuracoes/usuarios" element={
              <AdminRoute>
                <Usuarios />
              </AdminRoute>
            } />

            {/* Rota de Funcionário */}
            <Route path="/ordens" element={
              <ProtectedRoute>
                <OrdensList />
              </ProtectedRoute>
            } />
            
            {/* Redirecionamentos */}
            <Route path="/" element={<Navigate to={defaultPath} />} />
            <Route path="*" element={<Navigate to={defaultPath} />} />
          </Routes>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
}

export default App;

