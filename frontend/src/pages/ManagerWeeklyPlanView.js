import React, { useState, useEffect, useContext } from 'react';
import Layout from '@/components/Layout';
import { API, AuthContext } from '@/App';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Calendar, CheckCircle2, XCircle, Clock, Upload, Image as ImageIcon, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';

const ManagerWeeklyPlanView = () => {
  const { user } = useContext(AuthContext);
  const [sites, setSites] = useState([]);
  const [selectedSite, setSelectedSite] = useState('');
  const [weekId, setWeekId] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [weeklyPlan, setWeeklyPlan] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentTask, setCurrentTask] = useState(null);
  const [formData, setFormData] = useState({
    actual_activity: '',
    status: 'completed',
    notes: '',
    images: []
  });
  const [uploadingImage, setUploadingImage] = useState(false);

  const daysMap = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const hours = [
    '8-9 AM', '9-10 AM', '10-11 AM', '11 AM-12 PM',
    '12-1 PM', '1-2 PM', '2-3 PM', '3-4 PM', '4-5 PM', '5-6 PM'
  ];

  const activities = [
    'IRRIGATION',
    'MARKING PAINT',
    'CUTTING',
    'WEEDICIDE SPRAY',
    'FUNGICIDE SPRAY',
    'FERTILIZER & CHEMICAL',
    'DIVOT REPAIR',
    'MACHINE & STORE MT.',
    'BLOWING',
    'LUNCH',
    'DIVOTS / WEEDING'
  ];

  useEffect(() => {
    loadSites();
    const now = new Date();
    const weekNum = getWeekNumber(now);
    setWeekId(`${now.getFullYear()}-W${String(weekNum).padStart(2, '0')}`);
  }, []);

  useEffect(() => {
    if (selectedSite && weekId) {
      loadWeeklyPlan();
      loadSubmissions();
    }
  }, [selectedSite, weekId]);

  const getWeekNumber = (date) => {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  };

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

  const loadWeeklyPlan = async () => {
    try {
      const response = await axios.get(`${API}/manager/weekly-plan?site_id=${selectedSite}&week_id=${weekId}`);
      setWeeklyPlan(response.data || []);
    } catch (error) {
      console.error('Failed to load weekly plan');
    }
  };

  const loadSubmissions = async () => {
    try {
      const response = await axios.get(`${API}/admin/submissions?site_id=${selectedSite}&week_id=${weekId}`);
      setSubmissions(response.data || []);
    } catch (error) {
      console.error('Failed to load submissions');
    }
  };

  const getDayFromDate = (dateStr) => {
    const date = new Date(dateStr);
    return daysMap[date.getDay()];
  };

  const getTaskForSlot = (day, hour) => {
    return weeklyPlan.find(p => p.day === day && p.hour === hour);
  };

  const getSubmissionForSlot = (day, hour) => {
    return submissions.find(s => s.day === day && s.hour === hour);
  };

  const openTaskDialog = (day, hour) => {
    const plannedTask = getTaskForSlot(day, hour);
    const submission = getSubmissionForSlot(day, hour);

    if (!plannedTask) {
      toast.error('No planned activity for this slot');
      return;
    }

    setCurrentTask({ day, hour, planned: plannedTask });
    setFormData({
      actual_activity: submission?.actual_activity || plannedTask.planned_activity,
      status: submission?.status || 'completed',
      notes: submission?.notes || '',
      images: submission?.images || []
    });
    setIsDialogOpen(true);
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setUploadingImage(true);
    try {
      const uploadPromises = files.map(async (file) => {
        const formData = new FormData();
        formData.append('file', file);
        const response = await axios.post(`${API}/upload-image`, formData);
        return response.data.url;
      });

      const urls = await Promise.all(uploadPromises);
      setFormData(prev => ({ ...prev, images: [...prev.images, ...urls] }));
      toast.success(`${urls.length} photo(s) uploaded`);
    } catch (error) {
      toast.error('Failed to upload photos');
    }
    setUploadingImage(false);
  };

  const removePhoto = (index) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async () => {
    if (!formData.actual_activity) {
      toast.error('Please select actual activity');
      return;
    }

    try {
      await axios.post(`${API}/manager/submit-work`, {
        site_id: selectedSite,
        week_id: weekId,
        day: currentTask.day,
        hour: currentTask.hour,
        actual_activity: formData.actual_activity,
        status: formData.status,
        notes: formData.notes,
        images: formData.images
      }, {
        params: { user_id: user.id }
      });

      toast.success('✅ Work submitted successfully!');
      setIsDialogOpen(false);
      loadSubmissions();
    } catch (error) {
      toast.error('Failed to submit work');
    }
  };

  const currentDay = getDayFromDate(selectedDate);
  const tasksForDay = hours.map(hour => {
    const planned = getTaskForSlot(currentDay, hour);
    const submission = getSubmissionForSlot(currentDay, hour);
    return { hour, planned, submission };
  });

  const completedCount = tasksForDay.filter(t => t.submission?.status === 'completed').length;

  return (
    <Layout>
      <div className="space-y-6" data-testid="manager-weekly-plan">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>My Work Plan</h1>
            <p className="text-gray-600 mt-1">Daily work updates with photo proof</p>
          </div>
          <Badge variant="outline" className="text-lg px-4 py-2">
            {completedCount}/{hours.length} Completed
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Site</label>
            <Select value={selectedSite} onValueChange={setSelectedSite}>
              <SelectTrigger data-testid="site-select">
                <SelectValue placeholder="Select site" />
              </SelectTrigger>
              <SelectContent>
                {sites.map(s => (<SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Date</label>
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              data-testid="date-input"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Week</label>
            <Input value={weekId} readOnly className="bg-gray-50" />
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Calendar className="w-5 h-5 mr-2 text-green-600" />
              {currentDay}'s Schedule
            </CardTitle>
          </CardHeader>
          <CardContent>
            {weeklyPlan.length === 0 ? (
              <div className="text-center py-12">
                <AlertCircle className="w-12 h-12 mx-auto text-gray-400 mb-3" />
                <p className="text-gray-600">No weekly plan uploaded for this site.</p>
                <p className="text-sm text-gray-500 mt-1">Contact admin to upload weekly plan.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
                {tasksForDay.map(({ hour, planned, submission }) => (
                  <Card
                    key={hour}
                    className={`cursor-pointer transition-all hover:shadow-lg ${
                      submission?.status === 'completed' ? 'border-green-500 bg-green-50' :
                      submission?.status === 'partial' ? 'border-yellow-500 bg-yellow-50' :
                      submission?.status === 'not_done' ? 'border-red-500 bg-red-50' :
                      'border-gray-300 hover:border-green-500'
                    }`}
                    onClick={() => planned && openTaskDialog(currentDay, hour)}
                    data-testid={`task-card-${hour}`}
                  >
                    <CardContent className="p-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-gray-700">{hour}</span>
                          {submission?.status === 'completed' && <CheckCircle2 className="w-4 h-4 text-green-600" />}
                          {submission?.status === 'not_done' && <XCircle className="w-4 h-4 text-red-600" />}
                          {!submission && <Clock className="w-4 h-4 text-gray-400" />}
                        </div>
                        {planned ? (
                          <>
                            <p className="text-xs font-semibold text-gray-900 line-clamp-2">{planned.planned_activity}</p>
                            {submission && (
                              <>
                                {submission.images?.length > 0 && (
                                  <div className="flex items-center text-xs text-blue-600">
                                    <ImageIcon className="w-3 h-3 mr-1" />
                                    {submission.images.length}
                                  </div>
                                )}
                                <Badge variant={submission.status === 'completed' ? 'default' : 'destructive'} className="text-xs">
                                  {submission.status}
                                </Badge>
                              </>
                            )}
                          </>
                        ) : (
                          <p className="text-xs text-gray-400">No plan</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Update Work - {currentTask?.hour}</DialogTitle>
            </DialogHeader>
            {currentTask && (
              <div className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="text-xs font-medium text-blue-900">PLANNED ACTIVITY</p>
                  <p className="text-sm font-bold text-blue-700">{currentTask.planned.planned_activity}</p>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Actual Activity Done *</label>
                  <Select value={formData.actual_activity} onValueChange={(value) => setFormData({ ...formData, actual_activity: value })}>
                    <SelectTrigger data-testid="activity-select">
                      <SelectValue placeholder="Select activity" />
                    </SelectTrigger>
                    <SelectContent>
                      {activities.map(act => (<SelectItem key={act} value={act}>{act}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Status *</label>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant={formData.status === 'completed' ? 'default' : 'outline'}
                      onClick={() => setFormData({ ...formData, status: 'completed' })}
                      className="flex-1"
                      data-testid="status-completed"
                    >
                      <CheckCircle2 className="w-4 h-4 mr-2" />Completed
                    </Button>
                    <Button
                      type="button"
                      variant={formData.status === 'partial' ? 'default' : 'outline'}
                      onClick={() => setFormData({ ...formData, status: 'partial' })}
                      className="flex-1"
                    >
                      Partial
                    </Button>
                    <Button
                      type="button"
                      variant={formData.status === 'not_done' ? 'destructive' : 'outline'}
                      onClick={() => setFormData({ ...formData, status: 'not_done' })}
                      className="flex-1"
                    >
                      <XCircle className="w-4 h-4 mr-2" />Not Done
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Upload Photos</label>
                  <div className="border-2 border-dashed rounded-lg p-4">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageUpload}
                      className="hidden"
                      id="photo-upload"
                      data-testid="photo-input"
                    />
                    <label htmlFor="photo-upload" className="cursor-pointer">
                      <div className="text-center">
                        <Upload className="w-8 h-8 mx-auto text-gray-400 mb-2" />
                        <Button type="button" variant="outline" onClick={() => document.getElementById('photo-upload').click()} disabled={uploadingImage}>
                          {uploadingImage ? 'Uploading...' : 'Select Photos'}
                        </Button>
                      </div>
                    </label>
                  </div>

                  {formData.images.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 mt-3">
                      {formData.images.map((photo, idx) => (
                        <div key={idx} className="relative group">
                          <img src={photo} alt={`Photo ${idx + 1}`} className="w-full h-24 object-cover rounded-lg" />
                          <button
                            type="button"
                            onClick={() => removePhoto(idx)}
                            className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100"
                            data-testid={`remove-photo-${idx}`}
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Notes/Remarks</label>
                  <Textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Add any notes or issues..."
                    rows={3}
                    data-testid="notes-input"
                  />
                </div>

                <div className="flex justify-end space-x-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                  <Button onClick={handleSubmit} data-testid="submit-work-btn">Submit Work</Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
};

export default ManagerWeeklyPlanView;