import React from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Settings } from 'lucide-react';

const SettingsPage = () => {
  return (
    <Layout>
      <div className="space-y-6" data-testid="settings-page">
        <div>
          <h1 className="text-3xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Settings</h1>
          <p className="text-gray-600 mt-1">Configure system preferences</p>
        </div>

        <Card>
          <CardContent className="p-12 text-center">
            <Settings className="w-16 h-16 mx-auto text-gray-400 mb-4" />
            <h3 className="text-xl font-semibold mb-2">Settings</h3>
            <p className="text-gray-600">Bilingual labels, roles, thresholds, and alert configuration.</p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default SettingsPage;