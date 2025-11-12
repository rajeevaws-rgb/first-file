import React, { useState } from 'react';
import Layout from '@/components/Layout';
import { API } from '@/App';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Upload, FileSpreadsheet, CheckCircle2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Progress } from '@/components/ui/progress';

const ExcelImportPage = () => {
  const [file, setFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && (selectedFile.name.endsWith('.xlsx') || selectedFile.name.endsWith('.xls'))) {
      setFile(selectedFile);
      setResults(null);
    } else {
      toast.error('Please select a valid Excel file (.xlsx or .xls)');
    }
  };

  const handleImport = async () => {
    if (!file) {
      toast.error('Please select a file first');
      return;
    }

    setImporting(true);
    setProgress(0);

    const formData = new FormData();
    formData.append('file', file);

    try {
      setProgress(20);
      const response = await axios.post(`${API}/import-excel`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      setProgress(100);
      setResults(response.data);
      toast.success('Excel imported successfully!');
    } catch (error) {
      toast.error('Failed to import Excel: ' + (error.response?.data?.detail || error.message));
      setResults({ error: error.response?.data?.detail || error.message });
    } finally {
      setImporting(false);
    }
  };

  return (
    <Layout>
      <div className="space-y-6" data-testid="excel-import-page">
        <div>
          <h1 className="text-3xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Excel Import</h1>
          <p className="text-gray-600 mt-1">Import ground data, plans, and rates from Excel</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center"><FileSpreadsheet className="w-5 h-5 mr-2 text-green-600" /> Upload Excel File</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
              <Upload className="w-12 h-12 mx-auto text-gray-400 mb-4" />
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileChange}
                className="hidden"
                id="excel-upload"
                data-testid="file-input"
              />
              <label htmlFor="excel-upload" className="cursor-pointer">
                <Button type="button" onClick={() => document.getElementById('excel-upload').click()} data-testid="select-file-btn">
                  Select Excel File
                </Button>
              </label>
              {file && (
                <p className="mt-4 text-sm text-gray-600">
                  Selected: <strong>{file.name}</strong> ({(file.size / 1024).toFixed(2)} KB)
                </p>
              )}
            </div>

            {file && !importing && !results && (
              <Button onClick={handleImport} className="w-full" size="lg" data-testid="import-btn">
                <Upload className="w-4 h-4 mr-2" /> Import Data
              </Button>
            )}

            {importing && (
              <div className="space-y-3">
                <p className="text-sm font-medium text-center">Importing data...</p>
                <Progress value={progress} className="w-full" />
              </div>
            )}

            {results && !results.error && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <CheckCircle2 className="w-6 h-6 text-green-600 mt-0.5" />
                  <div className="flex-1">
                    <h3 className="font-semibold text-green-900 mb-2">Import Successful!</h3>
                    <div className="space-y-1 text-sm text-green-800">
                      <p>✓ Sites imported: {results.sites_imported || 0}</p>
                      <p>✓ Materials imported: {results.materials_imported || 0}</p>
                      <p>✓ Stock transactions: {results.transactions_imported || 0}</p>
                      <p>✓ Fertilizer plans: {results.fertilizer_plans_imported || 0}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {results && results.error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <AlertCircle className="w-6 h-6 text-red-600 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-red-900 mb-1">Import Failed</h3>
                    <p className="text-sm text-red-800">{results.error}</p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Expected Excel Format</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <p><strong>Sheet 1: Ground Listing</strong> - Site Name, Type, Region, Address</p>
              <p><strong>Sheet 2: Stock Plan</strong> - Item Name, Category, Unit, Rate, Reorder Level</p>
              <p><strong>Sheet 3: Monthly Fertilizer (Main)</strong> - Site, Month, Item, Quantity</p>
              <p><strong>Sheet 4: Monthly Fertilizer (Training)</strong> - Site, Month, Item, Quantity</p>
              <p><strong>Sheet 5: Consumables</strong> - Item Name, Category, Unit, Rate</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default ExcelImportPage;