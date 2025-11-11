import React, { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import { API } from '@/App';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Sprout } from 'lucide-react';
import { toast } from 'sonner';

const FertilizerPage = () => {
  const [sites, setSites] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [plans, setPlans] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [siteType, setSiteType] = useState('main');

  useEffect(() => {
    loadSites();
    loadMaterials();
  }, []);

  useEffect(() => {
    loadPlans();
  }, [selectedMonth, siteType]);

  const loadSites = async () => {
    try {
      const response = await axios.get(`${API}/sites`);
      setSites(response.data);
    } catch (error) {
      console.error('Failed to load sites');
    }
  };

  const loadMaterials = async () => {
    try {
      const response = await axios.get(`${API}/materials`);
      setMaterials(response.data.filter(m => m.category === 'fertilizer' || m.category === 'chemical'));
    } catch (error) {
      console.error('Failed to load materials');
    }
  };

  const loadPlans = async () => {
    try {
      const response = await axios.get(`${API}/fertilizer-plans?month=${selectedMonth}`);
      setPlans(response.data);
    } catch (error) {
      toast.error('Failed to load plans');
    }
  };

  const filteredSites = sites.filter(s => s.type === siteType);

  const getPlanForSiteAndMaterial = (siteId, materialId) => {
    return plans.find(p => p.site_id === siteId && p.item_id === materialId);
  };

  const updatePlan = async (siteId, materialId, plannedQty) => {
    try {
      const existingPlan = getPlanForSiteAndMaterial(siteId, materialId);
      if (existingPlan) {
        await axios.put(`${API}/fertilizer-plans/${existingPlan.id}`, { planned_qty: plannedQty });
      } else {
        await axios.post(`${API}/fertilizer-plans`, {
          site_id: siteId,
          month: selectedMonth,
          item_id: materialId,
          planned_qty: plannedQty,
          planned_dates: []
        });
      }
      loadPlans();
    } catch (error) {
      toast.error('Failed to update plan');
    }
  };

  return (
    <Layout>
      <div className="space-y-6" data-testid="fertilizer-page">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Fertilizer Planner</h1>
            <p className="text-gray-600 mt-1">Plan and track fertilizer application</p>
          </div>
          <div className="flex items-center space-x-3">
            <Input type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className="w-40" data-testid="month-selector" />
          </div>
        </div>

        <Tabs value={siteType} onValueChange={setSiteType}>
          <TabsList>
            <TabsTrigger value="main" data-testid="main-grounds-tab">Main Grounds</TabsTrigger>
            <TabsTrigger value="training" data-testid="training-grounds-tab">Training Grounds</TabsTrigger>
          </TabsList>

          <TabsContent value={siteType} className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center"><Sprout className="w-5 h-5 mr-2 text-green-600" /> {siteType === 'main' ? 'Main' : 'Training'} Ground Fertilizer Plan - {selectedMonth}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th className="sticky left-0 bg-gray-50 z-10">Site</th>
                        {materials.map(m => (<th key={m.id} className="min-w-[120px]">{m.name}<br /><span className="text-xs text-gray-500">({m.unit})</span></th>))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSites.map(site => (
                        <tr key={site.id} data-testid={`fertilizer-site-${site.id}`}>
                          <td className="sticky left-0 bg-white z-10 font-medium">{site.name}</td>
                          {materials.map(material => {
                            const plan = getPlanForSiteAndMaterial(site.id, material.id);
                            return (
                              <td key={material.id}>
                                <Input
                                  type="number"
                                  value={plan?.planned_qty || 0}
                                  onChange={(e) => updatePlan(site.id, material.id, parseFloat(e.target.value) || 0)}
                                  className="w-full"
                                  data-testid={`plan-${site.id}-${material.id}`}
                                />
                              </td>
                            );
                          })}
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

export default FertilizerPage;