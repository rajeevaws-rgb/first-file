import React from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { ShoppingCart } from 'lucide-react';

const PurchaseOrdersPage = () => {
  return (
    <Layout>
      <div className="space-y-6" data-testid="purchase-orders-page">
        <div>
          <h1 className="text-3xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Purchase Orders</h1>
          <p className="text-gray-600 mt-1">Create and track purchase orders</p>
        </div>

        <Card>
          <CardContent className="p-12 text-center">
            <ShoppingCart className="w-16 h-16 mx-auto text-gray-400 mb-4" />
            <h3 className="text-xl font-semibold mb-2">Purchase Orders</h3>
            <p className="text-gray-600">PO creation, approval workflow, and invoice tracking.</p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default PurchaseOrdersPage;