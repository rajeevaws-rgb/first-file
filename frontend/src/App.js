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
import AdminWeeklyPlanUpload from '@/pages/AdminWeeklyPlanUpload';
import ManagerWeeklyPlanView from '@/pages/ManagerWeeklyPlanView';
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

  // Strict role-based routing - Managers can ONLY access weekly-plan
  const isManager = user?.role === 'manager';
  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={!user ? <LoginPage /> : <Navigate to={isManager ? "/weekly-plan" : "/"} />} />
          
          {/* Manager Routes - ONLY Weekly Plan */}
          {isManager && (
            <>
              <Route path="/weekly-plan" element={<WeeklyPlanManagerView />} />
              <Route path="*" element={<Navigate to="/weekly-plan" />} />
            </>
          )}
          
          {/* Admin Routes - Full Access */}
          {!isManager && user && (
            <>
              <Route path="/" element={<AdminDashboard />} />
              <Route path="/sites" element={<SitesPage />} />
              <Route path="/inventory" element={<InventoryPage />} />
              <Route path="/fertilizer" element={<FertilizerPage />} />
              <Route path="/weekly-plan" element={<AdminWeeklyPlanUpload />} />
              <Route path="/maintenance" element={<MaintenancePage />} />
              <Route path="/vendors" element={<VendorsPage />} />
              <Route path="/purchase-orders" element={<PurchaseOrdersPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/users" element={<UsersPage />} />
              <Route path="/excel-import" element={isAdmin ? <ExcelImportPage /> : <Navigate to="/" />} />
            </>
          )}
          
          {/* Redirect to login if no user */}
          {!user && <Route path="*" element={<Navigate to="/login" />} />}
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" expand={true} richColors />
    </AuthContext.Provider>
  );
}

export default App;