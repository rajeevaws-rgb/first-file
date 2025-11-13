import React, { useState, useEffect, useContext } from 'react';
import Layout from '@/components/Layout';
import { API, AuthContext } from '@/App';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar, CheckCircle2, XCircle, Clock, Upload, Image as ImageIcon, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const WeeklyPlanManagerView = () => {
  const { user } = useContext(AuthContext);
  const [sites, setSites] = useState([]);
  const [selectedSite, setSelectedSite] = useState('select-site');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [tasks, setTasks] = useState([]);
  const [isTaskDialogOpen, setIsTaskDialogOpen] = useState(false);
  const [currentTask, setCurrentTask] = useState(null);
  const [taskForm, setTaskForm] = useState({ status: 'pending', remarks: '', photos: [] });
  const [uploadingImage, setUploadingImage] = useState(false);

  const timeSlots = [
    '8-9 AM', '9-10 AM', '10-11 AM', '11 AM-12 PM',
    '12-1 PM', '1-2 PM', '2-3 PM', '3-4 PM', '4-5 PM', '5-6 PM'
  ];

  const activities = [
    'Irrigation', 'Marking Paint', 'Cutting', 'Weedicide Spray', 'Fungicide Spray',
    'Divot Repair', 'Team Training', 'Machine Maintenance', 'Blowing', 'Fertilizer Application'
  ];

  useEffect(() => {
    loadSites();
  }, []);

  useEffect(() => {
    if (selectedSite && selectedSite !== 'select-site') {
      loadTasks();
    }
  }, [selectedSite, selectedDate]);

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
    try {
      const response = await axios.get(`${API}/daily-tasks?site_id=${selectedSite}&date=${selectedDate}`);
      setTasks(response.data || []);
    } catch (error) {
      console.error('Failed to load tasks');
    }
  };

  const getTaskForSlot = (slot) => {
    return tasks.find(t => t.time_slot === slot);
  };

  const openTaskDialog = (slot) => {
    const existingTask = getTaskForSlot(slot);
    setCurrentTask({ slot, existing: existingTask });
    setTaskForm({
      status: existingTask?.status || 'pending',
      remarks: existingTask?.remarks || '',
      photos: existingTask?.photos || [],
      activity: existingTask?.activity || ''
    });
    setIsTaskDialogOpen(true);
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setUploadingImage(true);
    try {
      const uploadPromises = files.map(async (file) => {
        const formData = new FormData();
        formData.append('file', file);
        const response = await axios.post(`${API}/upload-image`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        return response.data.url;
      });

      const urls = await Promise.all(uploadPromises);
      setTaskForm({ ...taskForm, photos: [...taskForm.photos, ...urls] });
      toast.success(`${urls.length} image(s) uploaded`);
    } catch (error) {
      toast.error('Failed to upload images');
    }
    setUploadingImage(false);
  };

  const removePhoto = (index) => {
    const newPhotos = taskForm.photos.filter((_, i) => i !== index);
    setTaskForm({ ...taskForm, photos: newPhotos });
  };

  const saveTask = async () => {
    if (!taskForm.activity) {
      toast.error('Please select an activity');
      return;
    }

    try {
      const taskData = {
        site_id: selectedSite,
        date: selectedDate,
        time_slot: currentTask.slot,
        activity: taskForm.activity,
        status: taskForm.status,
        remarks: taskForm.remarks,
        photos: taskForm.photos
      };

      if (currentTask.existing) {
        await axios.put(`${API}/daily-tasks/${currentTask.existing.id}`, taskData);
      } else {
        await axios.post(`${API}/daily-tasks`, taskData);
      }

      toast.success('Task updated successfully');
      setIsTaskDialogOpen(false);
      loadTasks();
    } catch (error) {
      toast.error('Failed to save task');
    }
  };

  const isTaskOverdue = () => {
    const now = new Date();
    const taskDate = new Date(selectedDate);
    return taskDate < now && selectedDate !== now.toISOString().split('T')[0];
  };

  const incompleteTasks = tasks.filter(t => t.status === 'pending').length;
  const totalSlots = timeSlots.length;

  return (
    <Layout>
      <div className="space-y-6" data-testid="manager-weekly-plan">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Daily Work Updates</h1>
            <p className="text-gray-600 mt-1">Track and update your daily activities</p>
          </div>
          {incompleteTasks > 0 && isTaskOverdue() && (
            <Badge variant="destructive" className="text-sm">
              <AlertTriangle className="w-4 h-4 mr-1" />
              {incompleteTasks} Pending Tasks!
            </Badge>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Select Site</label>
            <Select value={selectedSite} onValueChange={setSelectedSite}>
              <SelectTrigger data-testid="site-selector"><SelectValue /></SelectTrigger>
              <SelectContent>
                {sites.length > 0 ? sites.map(s => (<SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)) : <SelectItem value="select-site" disabled>No sites</SelectItem>}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium mb-2 block">Select Date</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg"
              data-testid="date-selector"
            />
          </div>
        </div>

        {selectedSite !== 'select-site' && (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center"><Calendar className="w-5 h-5 mr-2 text-blue-600" /> Hourly Task Schedule</span>
                  <Badge variant="outline">{tasks.filter(t => t.status === 'done').length}/{totalSlots} Completed</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {timeSlots.map(slot => {
                    const task = getTaskForSlot(slot);
                    return (
                      <Card key={slot} className={`cursor-pointer hover:shadow-lg transition-shadow ${
                        task?.status === 'done' ? 'border-green-500 bg-green-50' :
                        task?.status === 'issue' ? 'border-red-500 bg-red-50' :
                        'border-gray-300'
                      }`} onClick={() => openTaskDialog(slot)} data-testid={`task-slot-${slot}`}>
                        <CardContent className="pt-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-semibold text-sm">{slot}</span>
                            {task?.status === 'done' && <CheckCircle2 className="w-5 h-5 text-green-600" />}
                            {task?.status === 'issue' && <XCircle className="w-5 h-5 text-red-600" />}
                            {!task?.status && <Clock className="w-5 h-5 text-gray-400" />}
                          </div>
                          {task ? (
                            <>
                              <p className="text-xs text-gray-700 mb-1">{task.activity}</p>
                              {task.photos && task.photos.length > 0 && (
                                <div className="flex items-center text-xs text-blue-600">
                                  <ImageIcon className="w-3 h-3 mr-1" />
                                  {task.photos.length} photo(s)
                                </div>
                              )}
                              <Badge variant={task.status === 'done' ? 'default' : task.status === 'issue' ? 'destructive' : 'secondary'} className="mt-2">
                                {task.status}
                              </Badge>
                            </>
                          ) : (
                            <p className="text-xs text-gray-500">Click to update</p>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-yellow-50 border-yellow-200">
              <CardContent className="p-4">
                <div className="flex items-start space-x-3 text-sm">
                  <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-yellow-900">⏰ Reminder:</p>
                    <p className="text-yellow-800">Please update all tasks before 11 PM daily to avoid alerts!</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        <Dialog open={isTaskDialogOpen} onOpenChange={setIsTaskDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Update Task - {currentTask?.slot}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Activity *</label>
                <Select value={taskForm.activity} onValueChange={(value) => setTaskForm({ ...taskForm, activity: value })}>
                  <SelectTrigger data-testid="activity-select"><SelectValue placeholder="Select activity" /></SelectTrigger>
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
                    variant={taskForm.status === 'done' ? 'default' : 'outline'}
                    onClick={() => setTaskForm({ ...taskForm, status: 'done' })}
                    className="flex-1"
                    data-testid="status-done-btn"
                  >
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Done
                  </Button>
                  <Button
                    type="button"
                    variant={taskForm.status === 'issue' ? 'destructive' : 'outline'}
                    onClick={() => setTaskForm({ ...taskForm, status: 'issue' })}
                    className="flex-1"
                    data-testid="status-issue-btn"
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Issue
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Remarks</label>
                <Textarea
                  value={taskForm.remarks}
                  onChange={(e) => setTaskForm({ ...taskForm, remarks: e.target.value })}
                  placeholder="Add any notes or issues..."
                  rows={3}
                  data-testid="remarks-input"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Upload Photos</label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageUpload}
                    className="hidden"
                    id="photo-upload"
                    data-testid="photo-upload-input"
                  />
                  <label htmlFor="photo-upload" className="cursor-pointer">
                    <div className="text-center">
                      <Upload className="w-8 h-8 mx-auto text-gray-400 mb-2" />
                      <Button type="button" variant="outline" onClick={() => document.getElementById('photo-upload').click()} disabled={uploadingImage}>
                        {uploadingImage ? 'Uploading...' : 'Select Photos'}
                      </Button>
                      <p className="text-xs text-gray-500 mt-2">Upload photos as proof of work</p>
                    </div>
                  </label>
                </div>

                {taskForm.photos.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 mt-3">
                    {taskForm.photos.map((photo, idx) => (
                      <div key={idx} className="relative group">
                        <img src={photo} alt={`Photo ${idx + 1}`} className="w-full h-24 object-cover rounded-lg" />
                        <button
                          type="button"
                          onClick={() => removePhoto(idx)}
                          className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                          data-testid={`remove-photo-${idx}`}
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsTaskDialogOpen(false)}>Cancel</Button>
                <Button onClick={saveTask} data-testid="save-task-btn">Save Task</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
};

export default WeeklyPlanManagerView;