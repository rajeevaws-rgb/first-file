import React, { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import { API } from '@/App';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';

const VendorsPageFull = () => {
  const [vendors, setVendors] = useState([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState(null);
  const [formData, setFormData] = useState({ name: '', contact_name: '', phone: '', email: '', address: '', payment_terms: '' });

  useEffect(() => {
    loadVendors();
  }, []);

  const loadVendors = async () => {
    try {
      const response = await axios.get(`${API}/vendors`);
      setVendors(response.data);
    } catch (error) {
      toast.error('Failed to load vendors');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingVendor) {
        await axios.put(`${API}/vendors/${editingVendor.id}`, formData);
        toast.success('Vendor updated');
      } else {
        await axios.post(`${API}/vendors`, formData);
        toast.success('Vendor created');
      }
      setIsDialogOpen(false);
      resetForm();
      loadVendors();
    } catch (error) {
      toast.error('Failed to save vendor');
    }
  };

  const handleEdit = (vendor) => {
    setEditingVendor(vendor);
    setFormData({ name: vendor.name, contact_name: vendor.contact_name, phone: vendor.phone, email: vendor.email || '', address: vendor.address, payment_terms: vendor.payment_terms || '' });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this vendor?')) return;
    try {
      await axios.delete(`${API}/vendors/${id}`);
      toast.success('Vendor deleted');
      loadVendors();
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  const resetForm = () => {
    setEditingVendor(null);
    setFormData({ name: '', contact_name: '', phone: '', email: '', address: '', payment_terms: '' });
  };

  return (
    <Layout>
      <div className="space-y-6" data-testid="vendors-page">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Vendors</h1>
            <p className="text-gray-600 mt-1">Manage supplier information</p>
          </div>
          <Button onClick={() => setIsDialogOpen(true)} data-testid="add-vendor-btn"><Plus className="w-4 h-4 mr-2" /> Add Vendor</Button>
          <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) resetForm(); }}>
            <DialogContent className="max-w-2xl">
              <DialogHeader><DialogTitle>{editingVendor ? 'Edit Vendor' : 'Add New Vendor'}</DialogTitle></DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Vendor Name *</label>
                    <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required data-testid="vendor-name-input" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Contact Person *</label>
                    <Input value={formData.contact_name} onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })} required data-testid="vendor-contact-input" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Phone *</label>
                    <Input value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} required data-testid="vendor-phone-input" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Email</label>
                    <Input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} data-testid="vendor-email-input" />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Address *</label>
                  <Textarea value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} required data-testid="vendor-address-input" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Payment Terms</label>
                  <Input value={formData.payment_terms} onChange={(e) => setFormData({ ...formData, payment_terms: e.target.value })} placeholder="e.g., Net 30 days" data-testid="vendor-terms-input" />
                </div>
                <div className="flex justify-end space-x-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                  <Button type="submit" data-testid="save-vendor-btn">Save Vendor</Button>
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
                    <th>Vendor Name</th>
                    <th>Contact Person</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th>Payment Terms</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {vendors.map((vendor) => (
                    <tr key={vendor.id} data-testid={`vendor-row-${vendor.id}`}>
                      <td className="font-medium">{vendor.name}</td>
                      <td>{vendor.contact_name}</td>
                      <td>{vendor.phone}</td>
                      <td className="text-sm text-gray-600">{vendor.email || '-'}</td>
                      <td>{vendor.payment_terms || '-'}</td>
                      <td>
                        <div className="flex space-x-2">
                          <Button variant="ghost" size="sm" onClick={() => handleEdit(vendor)} data-testid={`edit-vendor-${vendor.id}`}><Edit className="w-4 h-4" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => handleDelete(vendor.id)} data-testid={`delete-vendor-${vendor.id}`}><Trash2 className="w-4 h-4 text-red-600" /></Button>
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

export default VendorsPageFull;