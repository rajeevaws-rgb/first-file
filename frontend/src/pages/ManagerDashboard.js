import React from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Clipboard } from 'lucide-react';

const ManagerDashboard = () => {
  return (
    <Layout>
      <div className="space-y-6" data-testid="manager-dashboard">
        <div>
          <h1 className="text-3xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Manager Dashboard</h1>
          <p className="text-gray-600 mt-1">Your assigned sites and tasks</p>
        </div>

        <Card>
          <CardContent className="p-12 text-center">
            <Clipboard className="w-16 h-16 mx-auto text-gray-400 mb-4" />
            <h3 className="text-xl font-semibold mb-2">Manager Portal</h3>
            <p className="text-gray-600">View assigned sites, update task status, record stock usage, and upload photos.</p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default ManagerDashboard;