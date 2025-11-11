import React, { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import { API } from '@/App';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Edit, Trash2, ShoppingCart } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';

const PurchaseOrdersPageFull = () => {
  const [pos, setPos] = useState([]);
  const [sites, setSites] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPO, setEditingPO] = useState(null);
  const [formData, setFormData] = useState({ site_id: 'select-site', vendor_id: 'select-vendor', items: [], tax_percent: 0, expected_delivery: '' });
  const [newItem, setNewItem] = useState({ item_id: 'select-material', description: '', qty: 0, rate: 0 });

  useEffect(() => {
    loadPOs();
    loadSites();
    loadVendors();
    loadMaterials();
  }, []);

  const loadPOs = async () => {
    try {
      const response = await axios.get(`${API}/purchase-orders`);
      setPos(response.data);
    } catch (error) {
      toast.error('Failed to load purchase orders');
    }
  };

  const loadSites = async () => {
    try {
      const response = await axios.get(`${API}/sites`);
      setSites(response.data);
    } catch (error) {
      console.error('Failed to load sites');
    }
  };

  const loadVendors = async () => {
    try {
      const response = await axios.get(`${API}/vendors`);
      setVendors(response.data);
    } catch (error) {
      console.error('Failed to load vendors');
    }
  };

  const loadMaterials = async () => {
    try {
      const response = await axios.get(`${API}/materials`);
      setMaterials(response.data);
    } catch (error) {
      console.error('Failed to load materials');
    }
  };

  const addItem = () => {
    if (newItem.item_id === 'select-material' || !newItem.qty || !newItem.rate) {
      toast.error('Please fill all item fields');
      return;
    }
    const material = materials.find(m => m.id === newItem.item_id);
    const itemWithAmount = { ...newItem, description: material?.name || newItem.description, amount: newItem.qty * newItem.rate };
    setFormData({ ...formData, items: [...formData.items, itemWithAmount] });
    setNewItem({ item_id: 'select-material', description: '', qty: 0, rate: 0 });
  };

  const removeItem = (index) => {
    const updatedItems = formData.items.filter((_, i) => i !== index);
    setFormData({ ...formData, items: updatedItems });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.items.length === 0) {
      toast.error('Please add at least one item');
      return;
    }
    try {
      if (editingPO) {
        await axios.put(`${API}/purchase-orders/${editingPO.id}`, formData);
        toast.success('PO updated');
      } else {
        await axios.post(`${API}/purchase-orders`, formData);
        toast.success('PO created');
      }
      setIsDialogOpen(false);
      resetForm();
      loadPOs();
    } catch (error) {
      toast.error('Failed to save PO');
    }
  };

  const handleEdit = (po) => {
    setEditingPO(po);
    setFormData({ site_id: po.site_id, vendor_id: po.vendor_id, items: po.items, tax_percent: po.tax_percent, expected_delivery: po.expected_delivery || '' });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this PO?')) return;
    try {
      await axios.delete(`${API}/purchase-orders/${id}`);
      toast.success('PO deleted');
      loadPOs();
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  const resetForm = () => {
    setEditingPO(null);
    setFormData({ site_id: 'select-site', vendor_id: 'select-vendor', items: [], tax_percent: 0, expected_delivery: '' });
    setNewItem({ item_id: 'select-material', description: '', qty: 0, rate: 0 });
  };

  return (
    <Layout>
      <div className="space-y-6" data-testid="purchase-orders-page">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Purchase Orders</h1>
            <p className="text-gray-600 mt-1">Create and track purchase orders</p>
          </div>
          <Button onClick={() => setIsDialogOpen(true)} data-testid="add-po-btn"><Plus className="w-4 h-4 mr-2" /> Create PO</Button>
          <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) resetForm(); }}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader><DialogTitle>{editingPO ? 'Edit Purchase Order' : 'Create New Purchase Order'}</DialogTitle></DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Site *</label>
                    <Select value={formData.site_id || 'select-site'} onValueChange={(value) => setFormData({ ...formData, site_id: value })}>
                      <SelectTrigger data-testid="po-site-select"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {sites.length > 0 ? sites.map(s => (<SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)) : <SelectItem value="select-site" disabled>No sites</SelectItem>}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Vendor *</label>
                    <Select value={formData.vendor_id || 'select-vendor'} onValueChange={(value) => setFormData({ ...formData, vendor_id: value })}>
                      <SelectTrigger data-testid="po-vendor-select"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {vendors.length > 0 ? vendors.map(v => (<SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)) : <SelectItem value="select-vendor" disabled>No vendors</SelectItem>}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="border rounded-lg p-4 space-y-3">
                  <h3 className="font-semibold text-sm">Add Items</h3>
                  <div className="grid grid-cols-5 gap-2">
                    <Select value={newItem.item_id} onValueChange={(value) => setNewItem({ ...newItem, item_id: value })}>
                      <SelectTrigger data-testid="po-item-select"><SelectValue placeholder="Material" /></SelectTrigger>
                      <SelectContent>
                        {materials.length > 0 ? materials.map(m => (<SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)) : <SelectItem value="select-material" disabled>No materials</SelectItem>}
                      </SelectContent>
                    </Select>
                    <Input placeholder="Description" value={newItem.description} onChange={(e) => setNewItem({ ...newItem, description: e.target.value })} data-testid="po-item-desc-input" />
                    <Input type="number" placeholder="Qty" value={newItem.qty} onChange={(e) => setNewItem({ ...newItem, qty: parseFloat(e.target.value) || 0 })} data-testid="po-item-qty-input" />
                    <Input type="number" placeholder="Rate" value={newItem.rate} onChange={(e) => setNewItem({ ...newItem, rate: parseFloat(e.target.value) || 0 })} data-testid="po-item-rate-input" />
                    <Button type="button" onClick={addItem} className="w-full" data-testid="add-item-btn">Add</Button>
                  </div>

                  {formData.items.length > 0 && (
                    <div className="mt-4">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="text-left p-2">Material</th>
                            <th className="text-left p-2">Description</th>
                            <th className="text-right p-2">Qty</th>
                            <th className="text-right p-2">Rate</th>
                            <th className="text-right p-2">Amount</th>
                            <th className="p-2"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {formData.items.map((item, idx) => (
                            <tr key={idx} className="border-b">
                              <td className="p-2">{materials.find(m => m.id === item.item_id)?.name || '-'}</td>
                              <td className="p-2">{item.description}</td>
                              <td className="text-right p-2">{item.qty}</td>
                              <td className="text-right p-2">₹{item.rate}</td>
                              <td className="text-right p-2">₹{item.amount}</td>
                              <td className="text-right p-2"><Button type="button" variant="ghost" size="sm" onClick={() => removeItem(idx)}><Trash2 className="w-4 h-4 text-red-600" /></Button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Tax %</label>
                    <Input type="number" value={formData.tax_percent} onChange={(e) => setFormData({ ...formData, tax_percent: parseFloat(e.target.value) || 0 })} data-testid="po-tax-input" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Expected Delivery</label>
                    <Input type="date" value={formData.expected_delivery} onChange={(e) => setFormData({ ...formData, expected_delivery: e.target.value })} data-testid="po-delivery-input" />
                  </div>
                </div>

                <div className="flex justify-end space-x-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                  <Button type="submit" data-testid="save-po-btn">Save PO</Button>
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
                    <th>PO ID</th>
                    <th>Site</th>
                    <th>Vendor</th>
                    <th>Items</th>
                    <th>Total Amount</th>
                    <th>Status</th>
                    <th>Expected Delivery</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pos.map((po) => (
                    <tr key={po.id} data-testid={`po-row-${po.id}`}>
                      <td className="font-medium">#{po.id.substring(0, 8)}</td>
                      <td>{sites.find(s => s.id === po.site_id)?.name || '-'}</td>
                      <td>{vendors.find(v => v.id === po.vendor_id)?.name || '-'}</td>
                      <td>{po.items?.length || 0} items</td>
                      <td className="font-medium">₹{po.total_amount?.toFixed(2) || 0}</td>
                      <td><Badge variant={po.status === 'paid' ? 'default' : po.status === 'delivered' ? 'outline' : 'secondary'}>{po.status}</Badge></td>
                      <td>{po.expected_delivery || '-'}</td>
                      <td>
                        <div className="flex space-x-2">
                          <Button variant="ghost" size="sm" onClick={() => handleEdit(po)} data-testid={`edit-po-${po.id}`}><Edit className="w-4 h-4" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => handleDelete(po.id)} data-testid={`delete-po-${po.id}`}><Trash2 className="w-4 h-4 text-red-600" /></Button>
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

export default PurchaseOrdersPageFull;