import React, { useContext, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '@/App';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { LayoutDashboard, MapPin, Package, Sprout, Calendar, Wrench, Users, ShoppingCart, FileText, Settings, LogOut, Menu, ChevronRight, Upload } from 'lucide-react';

const Layout = ({ children }) => {
  const { user, logout } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Admin menu items
  const adminMenuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
    { icon: MapPin, label: 'Sites', path: '/sites' },
    { icon: Package, label: 'Inventory', path: '/inventory' },
    { icon: Sprout, label: 'Fertilizer', path: '/fertilizer' },
    { icon: Calendar, label: 'Weekly Plan', path: '/weekly-plan' },
    { icon: Wrench, label: 'Maintenance', path: '/maintenance' },
    { icon: Upload, label: 'Excel Import', path: '/excel-import' },
    { icon: Users, label: 'Users', path: '/users' },
    { icon: Users, label: 'Vendors', path: '/vendors' },
    { icon: ShoppingCart, label: 'Purchase Orders', path: '/purchase-orders' },
    { icon: FileText, label: 'Reports', path: '/reports' },
    { icon: Settings, label: 'Settings', path: '/settings' }
  ];

  // Manager menu items - ONLY Weekly Plan
  const managerMenuItems = [
    { icon: Calendar, label: 'My Work Plan', path: '/weekly-plan' }
  ];

  const menuItems = user?.role === 'manager' ? managerMenuItems : adminMenuItems;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const NavContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-6 border-b">
        <div className="flex items-center space-x-3">
          <img src="/logo.png" alt="ST&GE" className="w-10 h-10 object-contain" />
          <div>
            <h2 className="font-bold text-lg" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Smart Grounds</h2>
            <p className="text-xs text-gray-500">ST&GE Pvt. Ltd</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${
                isActive
                  ? 'bg-green-50 text-green-700 font-medium'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
              data-testid={`nav-${item.path}`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-sm">{item.label}</span>
              {isActive && <ChevronRight className="w-4 h-4 ml-auto" />}
            </Link>
          );
        })}
      </div>

      <div className="p-4 border-t">
        <div className="flex items-center space-x-3 mb-3 px-4 py-2 bg-gray-50 rounded-lg">
          <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
            {user?.full_name?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm truncate">{user?.full_name}</p>
            <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
          </div>
        </div>
        <Button variant="outline" onClick={handleLogout} className="w-full" data-testid="logout-btn">
          <LogOut className="w-4 h-4 mr-2" /> Logout
        </Button>
      </div>
    </div>
  );

  return (
    <div className="app-container relative">
      {/* Watermark Logo */}
      <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-0 opacity-5">
        <img src="/logo.png" alt="Watermark" className="w-96 h-96 object-contain" />
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 bg-white border-r h-screen sticky top-0 z-10">
        <NavContent />
      </aside>

      {/* Mobile Menu */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="w-64 p-0">
          <NavContent />
        </SheetContent>
      </Sheet>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-screen relative z-10">
        {/* Header with Logo */}
        <header className="bg-white border-b px-4 py-3 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center space-x-3">
            <Button variant="ghost" size="sm" onClick={() => setMobileMenuOpen(true)} className="lg:hidden">
              <Menu className="w-5 h-5" />
            </Button>
            <h1 className="font-bold text-lg hidden sm:block" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>ST&GE Inventory System</h1>
          </div>
          <img src="/logo.png" alt="ST&GE Logo" className="h-12 object-contain" data-testid="header-logo" />
        </header>

        {/* Main Content Area */}
        <main className="flex-1 p-4 lg:p-8 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;