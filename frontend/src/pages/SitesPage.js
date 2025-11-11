import React, { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import { API } from '@/App';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, MapPin, Edit, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';

const SitesPage = () => {
  const [sites, setSites] = useState([]);
  const [managers, setManagers] = useState([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSite, setEditingSite] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    type: 'main',
    region: 'north',
    address: '',
    manager_id: '',
    status: 'active'
  });

  useEffect(() => {
    loadSites();
    loadManagers();
  }, []);

  const loadSites = async () => {
    try {
      const response = await axios.get(`${API}/sites`);
      setSites(response.data);
    } catch (error) {
      toast.error('Failed to load sites');
    }
  };

  const loadManagers = async () => {
    try {
      const response = await axios.get(`${API}/users`);
      setManagers(response.data.filter(u => u.role === 'manager'));
    } catch (error) {
      console.error('Failed to load managers');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingSite) {
        await axios.put(`${API}/sites/${editingSite.id}`, formData);
        toast.success('Site updated successfully');
      } else {
        await axios.post(`${API}/sites`, formData);
        toast.success('Site created successfully');
      }
      setIsDialogOpen(false);
      resetForm();
      loadSites();
    } catch (error) {
      toast.error('Failed to save site');
    }
  };

  const handleEdit = (site) => {
    setEditingSite(site);
    setFormData({
      name: site.name,
      type: site.type,
      region: site.region,
      address: site.address,
      manager_id: site.manager_id || '',
      status: site.status
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this site?')) return;
    try {
      await axios.delete(`${API}/sites/${id}`);
      toast.success('Site deleted');
      loadSites();
    } catch (error) {
      toast.error('Failed to delete site');
    }
  };

  const resetForm = () => {
    setEditingSite(null);
    setFormData({ name: '', type: 'main', region: 'north', address: '', manager_id: '', status: 'active' });
  };

  return (
    <Layout>
      <div className="space-y-6" data-testid="sites-page">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Sites Management</h1>
            <p className="text-gray-600 mt-1">Manage all ground locations</p>
          </div>
          <Button onClick={() => setIsDialogOpen(true)} data-testid="add-site-btn"><Plus className="w-4 h-4 mr-2" /> Add Site</Button>
          <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) resetForm(); }}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>{editingSite ? 'Edit Site' : 'Add New Site'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Site Name *</label>
                    <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required data-testid="site-name-input" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Type *</label>
                    <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })}>
                      <SelectTrigger data-testid="site-type-select"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="main">Main Ground</SelectItem>
                        <SelectItem value="training">Training Ground</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Region *</label>
                    <Select value={formData.region} onValueChange={(value) => setFormData({ ...formData, region: value })}>
                      <SelectTrigger data-testid="site-region-select"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="north">North</SelectItem>
                        <SelectItem value="south">South</SelectItem>
                        <SelectItem value="east">East</SelectItem>
                        <SelectItem value="west">West</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Status *</label>
                    <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                      <SelectTrigger data-testid="site-status-select"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="maintenance">Maintenance</SelectItem>
                        <SelectItem value="closed">Closed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Address *</label>
                  <Input value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} required data-testid="site-address-input" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Assign Manager</label>
                  <Select value={formData.manager_id || 'unassigned'} onValueChange={(value) => setFormData({ ...formData, manager_id: value === 'unassigned' ? '' : value })}>
                    <SelectTrigger data-testid="site-manager-select"><SelectValue placeholder="Select manager" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unassigned">Unassigned</SelectItem>
                      {managers.map(m => (<SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex justify-end space-x-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                  <Button type="submit" data-testid="save-site-btn">Save Site</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardContent className="pt-6">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Site Name</th>
                    <th>Type</th>
                    <th>Region</th>
                    <th>Address</th>
                    <th>Manager</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sites.map((site) => (
                    <tr key={site.id} data-testid={`site-row-${site.id}`}>
                      <td className="font-medium">{site.name}</td>
                      <td><Badge variant="outline">{site.type}</Badge></td>
                      <td className="capitalize">{site.region}</td>
                      <td className="text-sm text-gray-600">{site.address}</td>
                      <td>{managers.find(m => m.id === site.manager_id)?.full_name || 'Unassigned'}</td>
                      <td><span className={`badge ${site.status === 'active' ? 'badge-success' : site.status === 'maintenance' ? 'badge-warning' : 'badge-danger'}`}>{site.status}</span></td>
                      <td>
                        <div className="flex space-x-2">
                          <Button variant="ghost" size="sm" onClick={() => handleEdit(site)} data-testid={`edit-site-${site.id}`}><Edit className="w-4 h-4" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => handleDelete(site.id)} data-testid={`delete-site-${site.id}`}><Trash2 className="w-4 h-4 text-red-600" /></Button>
                        </div>
                      </td>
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

export default SitesPage;