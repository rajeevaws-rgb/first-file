import React, { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import { API } from '@/App';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Package, TrendingDown, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';

const InventoryPage = () => {
  const [materials, setMaterials] = useState([]);
  const [sites, setSites] = useState([]);
  const [selectedSite, setSelectedSite] = useState('');
  const [stockBalance, setStockBalance] = useState([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isTxnDialogOpen, setIsTxnDialogOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', category: 'fertilizer', unit: 'kg', reorder_level: 0, rate_per_unit: 0 });
  const [txnData, setTxnData] = useState({ site_id: '', item_id: '', type: 'purchase', qty: 0, unit_cost: 0, date: new Date().toISOString().split('T')[0], note: '' });

  useEffect(() => {
    loadMaterials();
    loadSites();
  }, []);

  useEffect(() => {
    if (selectedSite) {
      loadStockBalance(selectedSite);
    }
  }, [selectedSite]);

  const loadMaterials = async () => {
    try {
      const response = await axios.get(`${API}/materials`);
      setMaterials(response.data);
    } catch (error) {
      toast.error('Failed to load materials');
    }
  };

  const loadSites = async () => {
    try {
      const response = await axios.get(`${API}/sites`);
      setSites(response.data);
      if (response.data.length > 0) setSelectedSite(response.data[0].id);
    } catch (error) {
      console.error('Failed to load sites');
    }
  };

  const loadStockBalance = async (siteId) => {
    try {
      const response = await axios.get(`${API}/stock-balance/${siteId}`);
      setStockBalance(response.data);
    } catch (error) {
      toast.error('Failed to load stock balance');
    }
  };

  const handleSubmitMaterial = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/materials`, formData);
      toast.success('Material added');
      setIsDialogOpen(false);
      setFormData({ name: '', category: 'fertilizer', unit: 'kg', reorder_level: 0, rate_per_unit: 0 });
      loadMaterials();
    } catch (error) {
      toast.error('Failed to add material');
    }
  };

  const handleSubmitTransaction = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/stock-transactions`, txnData);
      toast.success('Transaction recorded');
      setIsTxnDialogOpen(false);
      setTxnData({ site_id: selectedSite, item_id: '', type: 'purchase', qty: 0, unit_cost: 0, date: new Date().toISOString().split('T')[0], note: '' });
      loadStockBalance(selectedSite);
    } catch (error) {
      toast.error('Failed to record transaction');
    }
  };

  return (
    <Layout>
      <div className="space-y-6" data-testid="inventory-page">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Inventory Management</h1>
            <p className="text-gray-600 mt-1">Materials, stock tracking & transactions</p>
          </div>
          <div className="flex space-x-2">
            <Button onClick={() => setIsDialogOpen(true)} data-testid="add-material-btn"><Plus className="w-4 h-4 mr-2" /> Add Material</Button>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogContent>
                <DialogHeader><DialogTitle>Add New Material</DialogTitle></DialogHeader>
                <form onSubmit={handleSubmitMaterial} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Material Name *</label>
                    <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required data-testid="material-name-input" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Category *</label>
                      <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
                        <SelectTrigger data-testid="material-category-select"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="fertilizer">Fertilizer</SelectItem>
                          <SelectItem value="chemical">Chemical</SelectItem>
                          <SelectItem value="paint">Paint</SelectItem>
                          <SelectItem value="consumable">Consumable</SelectItem>
                          <SelectItem value="tool">Tool</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Unit *</label>
                      <Input value={formData.unit} onChange={(e) => setFormData({ ...formData, unit: e.target.value })} placeholder="kg, ltr, pcs" required data-testid="material-unit-input" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Reorder Level *</label>
                      <Input type="number" value={formData.reorder_level} onChange={(e) => setFormData({ ...formData, reorder_level: parseFloat(e.target.value) })} required data-testid="reorder-level-input" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Rate per Unit *</label>
                      <Input type="number" value={formData.rate_per_unit} onChange={(e) => setFormData({ ...formData, rate_per_unit: parseFloat(e.target.value) })} required data-testid="rate-input" />
                    </div>
                  </div>
                  <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                    <Button type="submit" data-testid="save-material-btn">Save Material</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
            <Button variant="outline" onClick={() => setIsTxnDialogOpen(true)} data-testid="record-txn-btn"><TrendingDown className="w-4 h-4 mr-2" /> Record Transaction</Button>
            <Dialog open={isTxnDialogOpen} onOpenChange={setIsTxnDialogOpen}>
              <DialogContent>
                <DialogHeader><DialogTitle>Record Stock Transaction</DialogTitle></DialogHeader>
                <form onSubmit={handleSubmitTransaction} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Site *</label>
                    <Select value={txnData.site_id || selectedSite || 'select-site'} onValueChange={(value) => setTxnData({ ...txnData, site_id: value })}>
                      <SelectTrigger data-testid="txn-site-select"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {sites.length > 0 ? sites.map(s => (<SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)) : <SelectItem value="select-site" disabled>No sites available</SelectItem>}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Material *</label>
                    <Select value={txnData.item_id || 'select-material'} onValueChange={(value) => setTxnData({ ...txnData, item_id: value })}>
                      <SelectTrigger data-testid="txn-item-select"><SelectValue placeholder="Select material" /></SelectTrigger>
                      <SelectContent>
                        {materials.length > 0 ? materials.map(m => (<SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)) : <SelectItem value="select-material" disabled>No materials available</SelectItem>}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Type *</label>
                      <Select value={txnData.type} onValueChange={(value) => setTxnData({ ...txnData, type: value })}>
                        <SelectTrigger data-testid="txn-type-select"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="opening">Opening Stock</SelectItem>
                          <SelectItem value="purchase">Purchase</SelectItem>
                          <SelectItem value="usage">Usage</SelectItem>
                          <SelectItem value="waste">Waste</SelectItem>
                          <SelectItem value="adjustment">Adjustment</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Date *</label>
                      <Input type="date" value={txnData.date} onChange={(e) => setTxnData({ ...txnData, date: e.target.value })} required data-testid="txn-date-input" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Quantity *</label>
                      <Input type="number" value={txnData.qty} onChange={(e) => setTxnData({ ...txnData, qty: parseFloat(e.target.value) })} required data-testid="txn-qty-input" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Unit Cost *</label>
                      <Input type="number" value={txnData.unit_cost} onChange={(e) => setTxnData({ ...txnData, unit_cost: parseFloat(e.target.value) })} required data-testid="txn-cost-input" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Note</label>
                    <Input value={txnData.note} onChange={(e) => setTxnData({ ...txnData, note: e.target.value })} placeholder="Optional note" data-testid="txn-note-input" />
                  </div>
                  <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="outline" onClick={() => setIsTxnDialogOpen(false)}>Cancel</Button>
                    <Button type="submit" data-testid="save-txn-btn">Record Transaction</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <Tabs defaultValue="materials" className="space-y-6">
          <TabsList>
            <TabsTrigger value="materials" data-testid="materials-tab">Materials</TabsTrigger>
            <TabsTrigger value="stock" data-testid="stock-tab">Stock Balance</TabsTrigger>
          </TabsList>

          <TabsContent value="materials">
            <Card>
              <CardContent className="pt-6">
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Material Name</th>
                        <th>Category</th>
                        <th>Unit</th>
                        <th>Reorder Level</th>
                        <th>Rate/Unit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {materials.map((material) => (
                        <tr key={material.id} data-testid={`material-row-${material.id}`}>
                          <td className="font-medium">{material.name}</td>
                          <td><Badge variant="outline" className="capitalize">{material.category}</Badge></td>
                          <td>{material.unit}</td>
                          <td>{material.reorder_level}</td>
                          <td>₹{material.rate_per_unit}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="stock">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Stock Balance</CardTitle>
                  <Select value={selectedSite} onValueChange={setSelectedSite}>
                    <SelectTrigger className="w-64" data-testid="stock-site-select"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {sites.map(s => (<SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Material</th>
                        <th>Opening</th>
                        <th>Purchase</th>
                        <th>Usage</th>
                        <th>Waste</th>
                        <th>Balance</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stockBalance.map((item, idx) => (
                        <tr key={idx} data-testid={`stock-row-${item.material.id}`}>
                          <td className="font-medium">{item.material.name}</td>
                          <td>{item.opening} {item.material.unit}</td>
                          <td>{item.purchase} {item.material.unit}</td>
                          <td>{item.usage} {item.material.unit}</td>
                          <td>{item.waste} {item.material.unit}</td>
                          <td className="font-bold">{item.balance} {item.material.unit}</td>
                          <td>
                            {item.balance <= item.material.reorder_level ? (
                              <span className="badge badge-danger flex items-center w-fit"><AlertTriangle className="w-3 h-3 mr-1" /> Low</span>
                            ) : (
                              <span className="badge badge-success">OK</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
};

export default InventoryPage;