import React from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { FileText } from 'lucide-react';

const ReportsPage = () => {
  return (
    <Layout>
      <div className="space-y-6" data-testid="reports-page">
        <div>
          <h1 className="text-3xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Reports</h1>
          <p className="text-gray-600 mt-1">Generate and export reports</p>
        </div>

        <Card>
          <CardContent className="p-12 text-center">
            <FileText className="w-16 h-16 mx-auto text-gray-400 mb-4" />
            <h3 className="text-xl font-semibold mb-2">Reports Module</h3>
            <p className="text-gray-600">Export fertilizer usage, stock movement, maintenance cost, and PO summaries.</p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default ReportsPage;