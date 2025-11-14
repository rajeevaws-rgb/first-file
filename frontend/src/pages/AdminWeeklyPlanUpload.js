import React, { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import { API } from '@/App';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Upload, FileSpreadsheet, CheckCircle2, Download } from 'lucide-react';
import { toast } from 'sonner';
import { Progress } from '@/components/ui/progress';

const AdminWeeklyPlanUpload = () => {
  const [sites, setSites] = useState([]);
  const [selectedSite, setSelectedSite] = useState('');
  const [weekId, setWeekId] = useState('2025-W01');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    loadSites();
    // Set current week
    const now = new Date();
    const weekNum = getWeekNumber(now);
    setWeekId(`${now.getFullYear()}-W${String(weekNum).padStart(2, '0')}`);
  }, []);

  const loadSites = async () => {
    try {
      const response = await axios.get(`${API}/sites`);
      setSites(response.data);
      if (response.data.length > 0) setSelectedSite(response.data[0].id);
    } catch (error) {
      toast.error('Failed to load sites');
    }
  };

  const getWeekNumber = (date) => {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && selectedFile.name.endsWith('.xlsx')) {
      setFile(selectedFile);
    } else {
      toast.error('Please select a valid Excel file (.xlsx)');
    }
  };

  const handleUpload = async () => {
    if (!file || !selectedSite) {
      toast.error('Please select a site and file');
      return;
    }

    setUploading(true);
    setProgress(0);

    const formData = new FormData();
    formData.append('file', file);

    try {
      setProgress(30);
      const response = await axios.post(
        `${API}/admin/upload-weekly-plan?site_id=${selectedSite}&week_id=${weekId}`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      
      setProgress(100);
      toast.success(`✅ ${response.data.message}`);
      setFile(null);
    } catch (error) {
      toast.error('Upload failed: ' + (error.response?.data?.detail || error.message));
    } finally {
      setUploading(false);
    }
  };

  return (
    <Layout>
      <div className="space-y-6" data-testid="admin-weekly-plan-upload">
        <div>
          <h1 className="text-3xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Upload Weekly Plan</h1>
          <p className="text-gray-600 mt-1">Import master weekly plan from Excel</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Upload className="w-5 h-5 mr-2 text-blue-600" />
                Upload Excel Plan
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Select Site *</label>
                <Select value={selectedSite} onValueChange={setSelectedSite}>
                  <SelectTrigger data-testid="site-select">
                    <SelectValue placeholder="Choose site" />
                  </SelectTrigger>
                  <SelectContent>
                    {sites.map(s => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Week ID *</label>
                <Input
                  value={weekId}
                  onChange={(e) => setWeekId(e.target.value)}
                  placeholder="2025-W01"
                  data-testid="week-id-input"
                />
                <p className="text-xs text-gray-500">Format: YYYY-WXX (e.g., 2025-W01)</p>
              </div>

              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                <FileSpreadsheet className="w-12 h-12 mx-auto text-gray-400 mb-3" />
                <input
                  type="file"
                  accept=".xlsx"
                  onChange={handleFileChange}
                  className="hidden"
                  id="excel-upload"
                  data-testid="file-input"
                />
                <label htmlFor="excel-upload" className="cursor-pointer">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById('excel-upload').click()}
                  >
                    Select Excel File
                  </Button>
                </label>
                {file && (
                  <p className="mt-3 text-sm text-green-600 font-medium">
                    ✓ {file.name}
                  </p>
                )}
              </div>

              {uploading && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-center">Uploading...</p>
                  <Progress value={progress} />
                </div>
              )}

              <Button
                onClick={handleUpload}
                disabled={!file || !selectedSite || uploading}
                className="w-full"
                size="lg"
                data-testid="upload-btn"
              >
                <Upload className="w-4 h-4 mr-2" />
                Upload Weekly Plan
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Expected Excel Format</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-semibold text-blue-900 mb-2">📋 Excel Structure:</h3>
                <div className="text-sm text-blue-800 space-y-2">
                  <p><strong>Column A:</strong> Day (Sunday, Monday, etc.)</p>
                  <p><strong>Column B:</strong> 8 AM to 9 AM</p>
                  <p><strong>Column C:</strong> 9 AM to 10 AM</p>
                  <p><strong>Column D:</strong> 10 AM to 11 AM</p>
                  <p><strong>...</strong></p>
                  <p><strong>Column K:</strong> 5 PM to 6 PM</p>
                </div>
              </div>

              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h3 className="font-semibold text-green-900 mb-2">✅ Sample Activities:</h3>
                <div className="text-sm text-green-800 space-y-1">
                  <p>• IRRIGATION</p>
                  <p>• MARKING PAINT</p>
                  <p>• CUTTING</p>
                  <p>• WEEDICIDE SPRAY</p>
                  <p>• FERTILIZER & CHEMICAL</p>
                  <p>• DIVOT REPAIR</p>
                  <p>• MACHINE & STORE MT.</p>
                  <p>• LUNCH</p>
                </div>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <h3 className="font-semibold text-yellow-900 mb-2">⚠️ Important:</h3>
                <p className="text-sm text-yellow-800">
                  Upload creates 70 planned activities (7 days × 10 hours).
                  Managers will see these as reference when submitting actual work.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
};

export default AdminWeeklyPlanUpload;