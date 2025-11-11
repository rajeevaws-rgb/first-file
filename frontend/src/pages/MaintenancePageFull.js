import React, { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import { API } from '@/App';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Edit, Trash2, Wrench, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';

const MaintenancePageFull = () => {
  const [assets, setAssets] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [sites, setSites] = useState([]);
  const [isAssetDialogOpen, setIsAssetDialogOpen] = useState(false);
  const [isJobDialogOpen, setIsJobDialogOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [editingJob, setEditingJob] = useState(null);
  const [assetFormData, setAssetFormData] = useState({ site_id: 'select-site', asset_type: '', make_model: '', serial_no: '', hours_meter: 0, last_service_date: '', service_interval_days: 30 });
  const [jobFormData, setJobFormData] = useState({ site_id: 'select-site', asset_id: 'select-asset', job_type: '', scheduled_date: new Date().toISOString().split('T')[0], labor_hours: 0, cost_parts: 0, cost_labour: 0, notes: '' });

  useEffect(() => {
    loadAssets();
    loadJobs();
    loadSites();
  }, []);

  const loadAssets = async () => {
    try {
      const response = await axios.get(`${API}/maintenance-assets`);
      setAssets(response.data);
    } catch (error) {
      toast.error('Failed to load assets');
    }
  };

  const loadJobs = async () => {
    try {
      const response = await axios.get(`${API}/maintenance-jobs`);
      setJobs(response.data);
    } catch (error) {
      toast.error('Failed to load jobs');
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

  const handleAssetSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingAsset) {
        await axios.put(`${API}/maintenance-assets/${editingAsset.id}`, assetFormData);
        toast.success('Asset updated');
      } else {
        await axios.post(`${API}/maintenance-assets`, assetFormData);
        toast.success('Asset created');
      }
      setIsAssetDialogOpen(false);
      resetAssetForm();
      loadAssets();
    } catch (error) {
      toast.error('Failed to save asset');
    }
  };

  const handleJobSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingJob) {
        await axios.put(`${API}/maintenance-jobs/${editingJob.id}`, jobFormData);
        toast.success('Job updated');
      } else {
        await axios.post(`${API}/maintenance-jobs`, jobFormData);
        toast.success('Job created');
      }
      setIsJobDialogOpen(false);
      resetJobForm();
      loadJobs();
    } catch (error) {
      toast.error('Failed to save job');
    }
  };

  const handleEditAsset = (asset) => {
    setEditingAsset(asset);
    setAssetFormData({ site_id: asset.site_id, asset_type: asset.asset_type, make_model: asset.make_model, serial_no: asset.serial_no, hours_meter: asset.hours_meter || 0, last_service_date: asset.last_service_date || '', service_interval_days: asset.service_interval_days });
    setIsAssetDialogOpen(true);
  };

  const handleEditJob = (job) => {
    setEditingJob(job);
    setJobFormData({ site_id: job.site_id, asset_id: job.asset_id || 'select-asset', job_type: job.job_type, scheduled_date: job.scheduled_date, labor_hours: job.labor_hours, cost_parts: job.cost_parts, cost_labour: job.cost_labour, notes: job.notes || '' });
    setIsJobDialogOpen(true);
  };

  const handleDeleteAsset = async (id) => {
    if (!window.confirm('Delete this asset?')) return;
    try {
      await axios.delete(`${API}/maintenance-assets/${id}`);
      toast.success('Asset deleted');
      loadAssets();
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  const handleDeleteJob = async (id) => {
    if (!window.confirm('Delete this job?')) return;
    try {
      await axios.delete(`${API}/maintenance-jobs/${id}`);
      toast.success('Job deleted');
      loadJobs();
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  const resetAssetForm = () => {
    setEditingAsset(null);
    setAssetFormData({ site_id: 'select-site', asset_type: '', make_model: '', serial_no: '', hours_meter: 0, last_service_date: '', service_interval_days: 30 });
  };

  const resetJobForm = () => {
    setEditingJob(null);
    setJobFormData({ site_id: 'select-site', asset_id: 'select-asset', job_type: '', scheduled_date: new Date().toISOString().split('T')[0], labor_hours: 0, cost_parts: 0, cost_labour: 0, notes: '' });
  };

  return (
    <Layout>
      <div className="space-y-6" data-testid="maintenance-page">
        <div>
          <h1 className="text-3xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Maintenance Management</h1>
          <p className="text-gray-600 mt-1">Track assets, service schedules & maintenance jobs</p>
        </div>

        <Tabs defaultValue="assets" className="space-y-6">
          <TabsList>
            <TabsTrigger value="assets" data-testid="assets-tab">Assets</TabsTrigger>
            <TabsTrigger value="jobs" data-testid="jobs-tab">Maintenance Jobs</TabsTrigger>
          </TabsList>

          <TabsContent value="assets">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Maintenance Assets</CardTitle>
                  <Button onClick={() => setIsAssetDialogOpen(true)} data-testid="add-asset-btn"><Plus className="w-4 h-4 mr-2" /> Add Asset</Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Asset Type</th>
                        <th>Make/Model</th>
                        <th>Serial No</th>
                        <th>Last Service</th>
                        <th>Next Due</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assets.map((asset) => (
                        <tr key={asset.id} data-testid={`asset-row-${asset.id}`}>
                          <td className="font-medium">{asset.asset_type}</td>
                          <td>{asset.make_model}</td>
                          <td>{asset.serial_no}</td>
                          <td>{asset.last_service_date || '-'}</td>
                          <td>{asset.next_due_date || '-'}</td>
                          <td><Badge variant={asset.status === 'ok' ? 'default' : asset.status === 'due' ? 'outline' : 'destructive'}>{asset.status}</Badge></td>
                          <td>
                            <div className="flex space-x-2">
                              <Button variant="ghost" size="sm" onClick={() => handleEditAsset(asset)} data-testid={`edit-asset-${asset.id}`}><Edit className="w-4 h-4" /></Button>
                              <Button variant="ghost" size="sm" onClick={() => handleDeleteAsset(asset.id)} data-testid={`delete-asset-${asset.id}`}><Trash2 className="w-4 h-4 text-red-600" /></Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            <Dialog open={isAssetDialogOpen} onOpenChange={(open) => { setIsAssetDialogOpen(open); if (!open) resetAssetForm(); }}>
              <DialogContent className="max-w-2xl">
                <DialogHeader><DialogTitle>{editingAsset ? 'Edit Asset' : 'Add New Asset'}</DialogTitle></DialogHeader>
                <form onSubmit={handleAssetSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Site *</label>
                    <Select value={assetFormData.site_id || 'select-site'} onValueChange={(value) => setAssetFormData({ ...assetFormData, site_id: value })}>
                      <SelectTrigger data-testid="asset-site-select"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {sites.length > 0 ? sites.map(s => (<SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)) : <SelectItem value="select-site" disabled>No sites</SelectItem>}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Asset Type *</label>
                      <Input value={assetFormData.asset_type} onChange={(e) => setAssetFormData({ ...assetFormData, asset_type: e.target.value })} placeholder="e.g., Mower, Sprinkler" required data-testid="asset-type-input" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Make/Model *</label>
                      <Input value={assetFormData.make_model} onChange={(e) => setAssetFormData({ ...assetFormData, make_model: e.target.value })} required data-testid="asset-model-input" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Serial Number *</label>
                      <Input value={assetFormData.serial_no} onChange={(e) => setAssetFormData({ ...assetFormData, serial_no: e.target.value })} required data-testid="asset-serial-input" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Hours Meter</label>
                      <Input type="number" value={assetFormData.hours_meter} onChange={(e) => setAssetFormData({ ...assetFormData, hours_meter: parseFloat(e.target.value) || 0 })} data-testid="asset-hours-input" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Last Service Date</label>
                      <Input type="date" value={assetFormData.last_service_date} onChange={(e) => setAssetFormData({ ...assetFormData, last_service_date: e.target.value })} data-testid="asset-service-date-input" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Service Interval (Days) *</label>
                      <Input type="number" value={assetFormData.service_interval_days} onChange={(e) => setAssetFormData({ ...assetFormData, service_interval_days: parseInt(e.target.value) })} required data-testid="asset-interval-input" />
                    </div>
                  </div>
                  <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="outline" onClick={() => setIsAssetDialogOpen(false)}>Cancel</Button>
                    <Button type="submit" data-testid="save-asset-btn">Save Asset</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </TabsContent>

          <TabsContent value="jobs">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Maintenance Jobs</CardTitle>
                  <Button onClick={() => setIsJobDialogOpen(true)} data-testid="add-job-btn"><Plus className="w-4 h-4 mr-2" /> Add Job</Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Job Type</th>
                        <th>Scheduled Date</th>
                        <th>Labor Hours</th>
                        <th>Parts Cost</th>
                        <th>Labor Cost</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {jobs.map((job) => (
                        <tr key={job.id} data-testid={`job-row-${job.id}`}>
                          <td className="font-medium">{job.job_type}</td>
                          <td>{job.scheduled_date}</td>
                          <td>{job.labor_hours}h</td>
                          <td>₹{job.cost_parts}</td>
                          <td>₹{job.cost_labour}</td>
                          <td><Badge variant={job.status === 'done' ? 'default' : job.status === 'in_progress' ? 'outline' : 'secondary'}>{job.status}</Badge></td>
                          <td>
                            <div className="flex space-x-2">
                              <Button variant="ghost" size="sm" onClick={() => handleEditJob(job)} data-testid={`edit-job-${job.id}`}><Edit className="w-4 h-4" /></Button>
                              <Button variant="ghost" size="sm" onClick={() => handleDeleteJob(job.id)} data-testid={`delete-job-${job.id}`}><Trash2 className="w-4 h-4 text-red-600" /></Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            <Dialog open={isJobDialogOpen} onOpenChange={(open) => { setIsJobDialogOpen(open); if (!open) resetJobForm(); }}>
              <DialogContent className="max-w-2xl">
                <DialogHeader><DialogTitle>{editingJob ? 'Edit Job' : 'Add New Job'}</DialogTitle></DialogHeader>
                <form onSubmit={handleJobSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Site *</label>
                    <Select value={jobFormData.site_id || 'select-site'} onValueChange={(value) => setJobFormData({ ...jobFormData, site_id: value })}>
                      <SelectTrigger data-testid="job-site-select"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {sites.length > 0 ? sites.map(s => (<SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)) : <SelectItem value="select-site" disabled>No sites</SelectItem>}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Job Type *</label>
                      <Input value={jobFormData.job_type} onChange={(e) => setJobFormData({ ...jobFormData, job_type: e.target.value })} placeholder="e.g., Routine Service, Repair" required data-testid="job-type-input" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Scheduled Date *</label>
                      <Input type="date" value={jobFormData.scheduled_date} onChange={(e) => setJobFormData({ ...jobFormData, scheduled_date: e.target.value })} required data-testid="job-date-input" />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Labor Hours</label>
                      <Input type="number" value={jobFormData.labor_hours} onChange={(e) => setJobFormData({ ...jobFormData, labor_hours: parseFloat(e.target.value) || 0 })} data-testid="job-hours-input" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Parts Cost</label>
                      <Input type="number" value={jobFormData.cost_parts} onChange={(e) => setJobFormData({ ...jobFormData, cost_parts: parseFloat(e.target.value) || 0 })} data-testid="job-parts-cost-input" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Labor Cost</label>
                      <Input type="number" value={jobFormData.cost_labour} onChange={(e) => setJobFormData({ ...jobFormData, cost_labour: parseFloat(e.target.value) || 0 })} data-testid="job-labor-cost-input" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Notes</label>
                    <Textarea value={jobFormData.notes} onChange={(e) => setJobFormData({ ...jobFormData, notes: e.target.value })} placeholder="Additional details..." data-testid="job-notes-input" />
                  </div>
                  <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="outline" onClick={() => setIsJobDialogOpen(false)}>Cancel</Button>
                    <Button type="submit" data-testid="save-job-btn">Save Job</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
};

export default MaintenancePageFull;