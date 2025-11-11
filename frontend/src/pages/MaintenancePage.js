import React from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Wrench } from 'lucide-react';

const MaintenancePage = () => {
  return (
    <Layout>
      <div className="space-y-6" data-testid="maintenance-page">
        <div>
          <h1 className="text-3xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Maintenance Management</h1>
          <p className="text-gray-600 mt-1">Track assets, service schedules & maintenance jobs</p>
        </div>

        <Card>
          <CardContent className="p-12 text-center">
            <Wrench className="w-16 h-16 mx-auto text-gray-400 mb-4" />
            <h3 className="text-xl font-semibold mb-2">Maintenance Module</h3>
            <p className="text-gray-600">Asset register, service tracking, and job management features coming soon.</p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default MaintenancePage;