import React from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Users } from 'lucide-react';

const VendorsPage = () => {
  return (
    <Layout>
      <div className="space-y-6" data-testid="vendors-page">
        <div>
          <h1 className="text-3xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Vendors</h1>
          <p className="text-gray-600 mt-1">Manage supplier information</p>
        </div>

        <Card>
          <CardContent className="p-12 text-center">
            <Users className="w-16 h-16 mx-auto text-gray-400 mb-4" />
            <h3 className="text-xl font-semibold mb-2">Vendor Management</h3>
            <p className="text-gray-600">Add vendors, contact details, and payment terms.</p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default VendorsPage;