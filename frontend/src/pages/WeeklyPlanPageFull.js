import React, { useState, useEffect, useContext } from 'react';
import Layout from '@/components/Layout';
import { API, AuthContext } from '@/App';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar, CheckCircle2, XCircle, Clock, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';

const WeeklyPlanPageFull = () => {
  const { user } = useContext(AuthContext);
  const [sites, setSites] = useState([]);
  const [selectedSite, setSelectedSite] = useState('select-site');
  const [selectedWeek, setSelectedWeek] = useState(getWeekStart(new Date()));
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);

  const activities = [
    'Irrigation', 'Marking Paint', 'Cutting', 'Weedicide Spray', 'Fungicide Spray',
    'Divot Repair', 'Team Training', 'Machine & Store Maintenance', 'Blowing', 'Fertilizer Application'
  ];

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const slots = ['8-10 AM', '10-12 PM', '12-2 PM', '2-4 PM', '4-6 PM'];

  useEffect(() => {
    loadSites();
  }, []);

  useEffect(() => {
    if (selectedSite && selectedSite !== 'select-site') {
      loadTasks();
    }
  }, [selectedSite, selectedWeek]);

  function getWeekStart(date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff)).toISOString().split('T')[0];
  }

  const loadSites = async () => {
    try {
      const response = await axios.get(`${API}/sites`);
      const userSites = user.role === 'manager' 
        ? response.data.filter(s => s.manager_id === user.id)
        : response.data;
      setSites(userSites);
      if (userSites.length > 0) setSelectedSite(userSites[0].id);
    } catch (error) {
      console.error('Failed to load sites');
    }
  };

  const loadTasks = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/weekly-task-logs?site_id=${selectedSite}&week_start=${selectedWeek}`);
      setTasks(response.data);
    } catch (error) {
      console.error('Failed to load tasks');
    }
    setLoading(false);
  };

  const getTaskForDaySlot = (day, slot) => {
    return tasks.find(t => t.day === day && t.slot === slot);
  };

  const updateTaskStatus = async (day, slot, activity, status, remarks = '') => {
    try {
      const existingTask = getTaskForDaySlot(day, slot);
      if (existingTask) {
        await axios.put(`${API}/weekly-task-logs/${existingTask.id}`, { status, remarks });
      } else {
        await axios.post(`${API}/weekly-task-logs`, {
          site_id: selectedSite,
          week_start: selectedWeek,
          day,
          slot,
          activity_key: activity,
          status,
          remarks
        });
      }
      toast.success('Task updated');
      loadTasks();
    } catch (error) {
      toast.error('Failed to update task');
    }
  };

  return (
    <Layout>
      <div className="space-y-6" data-testid="weekly-plan-page">
        <div>
          <h1 className="text-3xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Weekly Work Plan</h1>
          <p className="text-gray-600 mt-1">Schedule and track daily activities</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label className="text-sm font-medium mb-2 block">Select Site</label>
            <Select value={selectedSite} onValueChange={setSelectedSite}>
              <SelectTrigger data-testid="site-selector"><SelectValue /></SelectTrigger>
              <SelectContent>
                {sites.length > 0 ? sites.map(s => (<SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)) : <SelectItem value="select-site" disabled>No sites</SelectItem>}
              </SelectContent>
            </Select>
          </div>
          <div className="flex-1">
            <label className="text-sm font-medium mb-2 block">Week Starting</label>
            <input
              type="date"
              value={selectedWeek}
              onChange={(e) => setSelectedWeek(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg"
              data-testid="week-selector"
            />
          </div>
        </div>

        {selectedSite !== 'select-site' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center"><Calendar className="w-5 h-5 mr-2 text-blue-600" /> Weekly Schedule</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="data-table min-w-full">
                  <thead>
                    <tr>
                      <th className="sticky left-0 bg-gray-50 z-10 min-w-[100px]">Day</th>
                      {slots.map(slot => (<th key={slot} className="min-w-[180px]">{slot}</th>))}
                    </tr>
                  </thead>
                  <tbody>
                    {days.map(day => (
                      <tr key={day}>
                        <td className="sticky left-0 bg-white z-10 font-medium">{day}</td>
                        {slots.map(slot => {
                          const task = getTaskForDaySlot(day, slot);
                          return (
                            <td key={slot} className="p-2">
                              <div className="space-y-2">
                                <div className="flex items-center space-x-1">
                                  <Button
                                    size="sm"
                                    variant={task?.status === 'done' ? 'default' : 'outline'}
                                    onClick={() => updateTaskStatus(day, slot, 'Work', 'done')}
                                    className="flex-1"
                                    data-testid={`task-done-${day}-${slot}`}
                                  >
                                    <CheckCircle2 className="w-3 h-3 mr-1" />
                                    {task?.status === 'done' ? 'Done' : 'Mark'}
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant={task?.status === 'issue' ? 'destructive' : 'outline'}
                                    onClick={() => updateTaskStatus(day, slot, 'Work', 'issue')}
                                    className="flex-1"
                                    data-testid={`task-issue-${day}-${slot}`}
                                  >
                                    <XCircle className="w-3 h-3 mr-1" />
                                    {task?.status === 'issue' ? 'Issue' : 'Issue'}
                                  </Button>
                                </div>
                                {task && (
                                  <Badge variant={task.status === 'done' ? 'default' : task.status === 'issue' ? 'destructive' : 'secondary'}>
                                    {task.status}
                                  </Badge>
                                )}
                              </div>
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
        )}

        <Card>
          <CardContent className="p-6">
            <div className="flex items-start space-x-3 text-sm">
              <Calendar className="w-5 h-5 text-blue-600 mt-0.5" />
              <div>
                <p className="font-medium mb-1">Manager Instructions:</p>
                <ul className="list-disc list-inside space-y-1 text-gray-600">
                  <li>Click "Mark Done" when task is completed</li>
                  <li>Click "Issue" if there's a problem</li>
                  <li>Update daily before 11 PM to avoid alerts</li>
                  <li>Photo uploads coming soon</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default WeeklyPlanPageFull;