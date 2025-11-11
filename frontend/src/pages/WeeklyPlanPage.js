import React from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Calendar } from 'lucide-react';

const WeeklyPlanPage = () => {
  const activities = ['Irrigation', 'Marking Paint', 'Cutting', 'Weedicide Spray', 'Fungicide Spray', 'Divot Repair', 'Team Training', 'Machine & Store Maintenance', 'Blowing', 'Rest/Lunch'];
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const slots = ['8-9 AM', '9-10 AM', '10-11 AM', '11-12 PM', '12-1 PM', '1-2 PM', '2-3 PM'];

  return (
    <Layout>
      <div className="space-y-6" data-testid="weekly-plan-page">
        <div>
          <h1 className="text-3xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Weekly Work Plan</h1>
          <p className="text-gray-600 mt-1">Schedule and track daily activities</p>
        </div>

        <Card>
          <CardContent className="p-6">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="min-w-[120px]">Day</th>
                    {slots.map(slot => (<th key={slot} className="min-w-[140px]">{slot}</th>))}
                  </tr>
                </thead>
                <tbody>
                  {days.map(day => (
                    <tr key={day}>
                      <td className="font-medium">{day}</td>
                      {slots.map(slot => (
                        <td key={slot}>
                          <div className="text-xs text-gray-500">-</div>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-800"><Calendar className="w-4 h-4 inline mr-2" />Weekly plan templates and task logging coming soon. Managers can update task status with photo proof.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default WeeklyPlanPage;