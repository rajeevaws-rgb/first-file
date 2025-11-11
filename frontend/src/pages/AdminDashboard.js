import React, { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import { API } from '@/App';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { MapPin, AlertCircle, Wrench, DollarSign, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const AdminDashboard = () => {
  const [stats, setStats] = useState({ total_sites: 0, total_cost_month: 0, open_alerts: 0, machines_due: 0 });
  const [sites, setSites] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [statsRes, sitesRes, alertsRes] = await Promise.all([
        axios.get(`${API}/dashboard/stats`),
        axios.get(`${API}/sites`),
        axios.get(`${API}/alerts?status=open`)
      ]);
      setStats(statsRes.data);
      setSites(sitesRes.data);
      setAlerts(alertsRes.data.slice(0, 5));
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    }
    setLoading(false);
  };

  const sitesByRegion = sites.reduce((acc, site) => {
    acc[site.region] = (acc[site.region] || 0) + 1;
    return acc;
  }, {});

  const regionData = Object.entries(sitesByRegion).map(([region, count]) => ({ name: region, value: count }));

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6" data-testid="admin-dashboard">
        <div>
          <h1 className="text-3xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Dashboard</h1>
          <p className="text-gray-600 mt-1">Overview of all ground operations</p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="stat-card" data-testid="stat-card-sites">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Sites</p>
                  <h3 className="text-3xl font-bold mt-2">{stats.total_sites}</h3>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                  <MapPin className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stat-card" data-testid="stat-card-cost">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Monthly Cost</p>
                  <h3 className="text-3xl font-bold mt-2">₹{stats.total_cost_month.toLocaleString()}</h3>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stat-card" data-testid="stat-card-alerts">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Open Alerts</p>
                  <h3 className="text-3xl font-bold mt-2">{stats.open_alerts}</h3>
                </div>
                <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                  <AlertCircle className="w-6 h-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stat-card" data-testid="stat-card-machines">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Machines Due</p>
                  <h3 className="text-3xl font-bold mt-2">{stats.machines_due}</h3>
                </div>
                <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
                  <Wrench className="w-6 h-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Sites by Region</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={regionData} cx="50%" cy="50%" labelLine={false} label={(entry) => entry.name} outerRadius={100} fill="#8884d8" dataKey="value">
                    {regionData.map((entry, index) => (<Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Alerts</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {alerts.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-8">No open alerts</p>
                ) : (
                  alerts.map((alert) => (
                    <div key={alert.id} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg" data-testid={`alert-item-${alert.id}`}>
                      <AlertCircle className={`w-5 h-5 mt-0.5 ${alert.severity === 'critical' ? 'text-red-600' : alert.severity === 'warning' ? 'text-orange-600' : 'text-blue-600'}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{alert.message}</p>
                        <p className="text-xs text-gray-500 mt-1">{new Date(alert.created_at).toLocaleDateString()}</p>
                      </div>
                      <Badge variant={alert.severity === 'critical' ? 'destructive' : 'default'}>{alert.type}</Badge>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Active Sites Table */}
        <Card>
          <CardHeader>
            <CardTitle>Active Sites</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Site Name</th>
                    <th>Type</th>
                    <th>Region</th>
                    <th>Status</th>
                    <th>Manager</th>
                  </tr>
                </thead>
                <tbody>
                  {sites.slice(0, 10).map((site) => (
                    <tr key={site.id} data-testid={`site-row-${site.id}`}>
                      <td className="font-medium">{site.name}</td>
                      <td><Badge variant="outline">{site.type}</Badge></td>
                      <td className="capitalize">{site.region}</td>
                      <td><span className={`badge ${site.status === 'active' ? 'badge-success' : site.status === 'maintenance' ? 'badge-warning' : 'badge-danger'}`}>{site.status}</span></td>
                      <td className="text-gray-500">{site.manager_id || 'Unassigned'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default AdminDashboard;