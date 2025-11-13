import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import '@/App.css';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';

// Import Pages
import LoginPage from '@/pages/LoginPage';
import AdminDashboard from '@/pages/AdminDashboard';
import SitesPage from '@/pages/SitesPage';
import InventoryPage from '@/pages/InventoryPage';
import FertilizerPage from '@/pages/FertilizerPage';
import WeeklyPlanPage from '@/pages/WeeklyPlanPageFull';
import WeeklyPlanManagerView from '@/pages/WeeklyPlanManagerView';
import ExcelImportPage from '@/pages/ExcelImportPage';
import MaintenancePage from '@/pages/MaintenancePageFull';
import VendorsPage from '@/pages/VendorsPageFull';
import UsersPage from '@/pages/UsersPage';
import PurchaseOrdersPage from '@/pages/PurchaseOrdersPageFull';
import ReportsPage from '@/pages/ReportsPage';
import SettingsPage from '@/pages/SettingsPage';
import ManagerDashboard from '@/pages/ManagerDashboard';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

// Auth Context
export const AuthContext = React.createContext();

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      // Verify token and load user
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    }
    setLoading(false);
  }, [token]);

  const login = (userData, authToken) => {
    setUser(userData);
    setToken(authToken);
    localStorage.setItem('token', authToken);
    localStorage.setItem('user', JSON.stringify(userData));
    axios.defaults.headers.common['Authorization'] = `Bearer ${authToken}`;
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    delete axios.defaults.headers.common['Authorization'];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={!user ? <LoginPage /> : <Navigate to="/" />} />
          <Route path="/" element={user ? (
            user.role === 'admin' || user.role === 'finance' || user.role === 'viewer' ? <AdminDashboard /> : <ManagerDashboard />
          ) : <Navigate to="/login" />} />
          <Route path="/sites" element={user ? <SitesPage /> : <Navigate to="/login" />} />
          <Route path="/inventory" element={user ? <InventoryPage /> : <Navigate to="/login" />} />
          <Route path="/fertilizer" element={user ? <FertilizerPage /> : <Navigate to="/login" />} />
          <Route path="/weekly-plan" element={user ? (user.role === 'manager' ? <WeeklyPlanManagerView /> : <WeeklyPlanPage />) : <Navigate to="/login" />} />
          <Route path="/maintenance" element={user ? <MaintenancePage /> : <Navigate to="/login" />} />
          <Route path="/vendors" element={user ? <VendorsPage /> : <Navigate to="/login" />} />
          <Route path="/purchase-orders" element={user ? <PurchaseOrdersPage /> : <Navigate to="/login" />} />
          <Route path="/reports" element={user ? <ReportsPage /> : <Navigate to="/login" />} />
          <Route path="/settings" element={user ? <SettingsPage /> : <Navigate to="/login" />} />
          <Route path="/users" element={user ? <UsersPage /> : <Navigate to="/login" />} />
          <Route path="/excel-import" element={user && user.role === 'admin' ? <ExcelImportPage /> : <Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" expand={true} richColors />
    </AuthContext.Provider>
  );
}

export default App;