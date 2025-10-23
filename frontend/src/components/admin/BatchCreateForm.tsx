import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Calendar,
  Users,
  Clock,
  Video,
  MapPin,
  DollarSign,
  Info,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';
import { Course, User } from '../../types';
import { batchService } from '../../services/batchService';
import { courseAPI, userAPI } from '../../services/api';

interface BatchCreateFormProps {
  onClose: () => void;
  onSuccess: () => void;
}

const BatchCreateForm: React.FC<BatchCreateFormProps> = ({ onClose, onSuccess }) => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [instructors, setInstructors] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    course: '',
    batchName: '',
    batchCode: '',
    instructor: '',
    startDate: '',
    endDate: '',
    enrollmentStartDate: '',
    enrollmentEndDate: '',
    maxStudents: 30,
    mode: 'online',
    location: '',
    meetingLink: '',
    price: 0,
    description: '',
    schedule: {
      days: [] as string[],
      timeSlot: '',
    },
  });

  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setInitialLoading(true);
      setError(null);
      
      const [coursesRes, usersRes] = await Promise.all([
        courseAPI.getAllCourses(),
        userAPI.getAllUsers(),
      ]);
      
      setCourses(coursesRes.data);
      // Filter instructors on frontend
      const instructorList = usersRes.data.filter((u: User) => u.role === 'instructor');
      setInstructors(instructorList);
      
      if (coursesRes.data.length === 0) {
        setError('No courses available. Please create a course first.');
      } else if (instructorList.length === 0) {
        setError('No instructors available. Please add instructors first.');
      }
    } catch (err: any) {
      console.error('Error fetching data:', err);
      const errorMessage = err.response?.data?.message || err.message || 'Failed to load courses and instructors';
      setError(`Error loading data: ${errorMessage}. Please check if the backend server is running on port 8000.`);
    } finally {
      setInitialLoading(false);
    }
  };

  const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const handleDayToggle = (day: string) => {
    setFormData((prev) => ({
      ...prev,
      schedule: {
        ...prev.schedule,
        days: prev.schedule.days.includes(day)
          ? prev.schedule.days.filter((d) => d !== day)
          : [...prev.schedule.days, day],
      },
    }));
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.course) errors.course = 'Course is required';
    if (!formData.batchName) errors.batchName = 'Batch name is required';
    if (!formData.instructor) errors.instructor = 'Instructor is required';
    if (!formData.startDate) errors.startDate = 'Start date is required';
    if (!formData.endDate) errors.endDate = 'End date is required';
    if (!formData.enrollmentStartDate) errors.enrollmentStartDate = 'Enrollment start date is required';
    if (!formData.enrollmentEndDate) errors.enrollmentEndDate = 'Enrollment end date is required';

    // Date validations
    const now = new Date();
    const startDate = new Date(formData.startDate);
    const endDate = new Date(formData.endDate);
    const enrollStart = new Date(formData.enrollmentStartDate);
    const enrollEnd = new Date(formData.enrollmentEndDate);

    if (endDate <= startDate) {
      errors.endDate = 'End date must be after start date';
    }

    if (enrollEnd >= startDate) {
      errors.enrollmentEndDate = 'Enrollment must close before batch starts';
    }

    if (enrollStart >= enrollEnd) {
      errors.enrollmentStartDate = 'Enrollment start must be before enrollment end';
    }

    if (formData.maxStudents < 1) {
      errors.maxStudents = 'Must allow at least 1 student';
    }

    if (formData.maxStudents > 500) {
      errors.maxStudents = 'Cannot exceed 500 students';
    }

    if (formData.mode === 'offline' && !formData.location) {
      errors.location = 'Location is required for offline mode';
    }

    if (formData.mode === 'online' && !formData.meetingLink) {
      errors.meetingLink = 'Meeting link is required for online mode';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const batchData: any = {
        ...formData,
        schedule: formData.schedule.days.length > 0 ? formData.schedule : undefined,
      };

      await batchService.createBatch(batchData);
      setSuccess(true);
      
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1500);
    } catch (err: any) {
      console.error('Error creating batch:', err);
      setError(err.response?.data?.message || 'Failed to create batch');
    } finally {
      setLoading(false);
    }
  };

  const handleCourseChange = (courseId: string) => {
    const selectedCourse = courses.find((c) => c._id === courseId);
    setFormData((prev) => ({
      ...prev,
      course: courseId,
      price: selectedCourse?.price || 0,
    }));
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full my-8"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Create New Batch</h2>
            <p className="text-sm text-gray-600 mt-1">Schedule a new course batch with enrollment details</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        {/* Success Message */}
        <AnimatePresence>
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mx-6 mt-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3"
            >
              <CheckCircle className="w-5 h-5 text-green-600" />
              <p className="text-green-800 font-medium">Batch created successfully!</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error Message */}
        {error && (
          <div className="mx-6 mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-red-800 font-medium">Error</p>
                <p className="text-red-700 text-sm mt-1">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {initialLoading && (
          <div className="p-12 flex flex-col items-center justify-center">
            <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-gray-600">Loading courses and instructors...</p>
          </div>
        )}

        {/* Form */}
        {!initialLoading && (
          <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[calc(100vh-250px)] overflow-y-auto">
          {/* Course & Batch Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Course <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.course}
                onChange={(e) => handleCourseChange(e.target.value)}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
                  validationErrors.course ? 'border-red-500' : 'border-gray-300'
                }`}
              >
                <option value="">Select a course</option>
                {courses.map((course) => (
                  <option key={course._id} value={course._id}>
                    {course.title}
                  </option>
                ))}
              </select>
              {validationErrors.course && (
                <p className="mt-1 text-sm text-red-600">{validationErrors.course}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Batch Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.batchName}
                onChange={(e) => setFormData({ ...formData, batchName: e.target.value })}
                placeholder="e.g., Weekend Batch - January 2025"
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
                  validationErrors.batchName ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {validationErrors.batchName && (
                <p className="mt-1 text-sm text-red-600">{validationErrors.batchName}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Batch Code (Optional)
              </label>
              <input
                type="text"
                value={formData.batchCode}
                onChange={(e) => setFormData({ ...formData, batchCode: e.target.value.toUpperCase() })}
                placeholder="Auto-generated if left empty"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <p className="mt-1 text-xs text-gray-500">Leave empty to auto-generate</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Instructor <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.instructor}
                onChange={(e) => setFormData({ ...formData, instructor: e.target.value })}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
                  validationErrors.instructor ? 'border-red-500' : 'border-gray-300'
                }`}
              >
                <option value="">Select an instructor</option>
                {instructors.map((instructor) => (
                  <option key={instructor._id} value={instructor._id}>
                    {instructor.name}
                  </option>
                ))}
              </select>
              {validationErrors.instructor && (
                <p className="mt-1 text-sm text-red-600">{validationErrors.instructor}</p>
              )}
            </div>
          </div>

          {/* Dates */}
          <div className="border-t border-gray-200 pt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-600" />
              Batch Schedule
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Batch Start Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
                    validationErrors.startDate ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {validationErrors.startDate && (
                  <p className="mt-1 text-sm text-red-600">{validationErrors.startDate}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Batch End Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
                    validationErrors.endDate ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {validationErrors.endDate && (
                  <p className="mt-1 text-sm text-red-600">{validationErrors.endDate}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Enrollment Opens <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={formData.enrollmentStartDate}
                  onChange={(e) => setFormData({ ...formData, enrollmentStartDate: e.target.value })}
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
                    validationErrors.enrollmentStartDate ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {validationErrors.enrollmentStartDate && (
                  <p className="mt-1 text-sm text-red-600">{validationErrors.enrollmentStartDate}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Enrollment Closes <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={formData.enrollmentEndDate}
                  onChange={(e) => setFormData({ ...formData, enrollmentEndDate: e.target.value })}
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
                    validationErrors.enrollmentEndDate ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {validationErrors.enrollmentEndDate && (
                  <p className="mt-1 text-sm text-red-600">{validationErrors.enrollmentEndDate}</p>
                )}
              </div>
            </div>
          </div>

          {/* Capacity & Mode */}
          <div className="border-t border-gray-200 pt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-600" />
              Capacity & Delivery Mode
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Maximum Students <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  value={formData.maxStudents}
                  onChange={(e) => setFormData({ ...formData, maxStudents: parseInt(e.target.value) })}
                  min="1"
                  max="500"
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
                    validationErrors.maxStudents ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {validationErrors.maxStudents && (
                  <p className="mt-1 text-sm text-red-600">{validationErrors.maxStudents}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Delivery Mode <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.mode}
                  onChange={(e) => setFormData({ ...formData, mode: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="online">Online</option>
                  <option value="offline">Offline</option>
                  <option value="hybrid">Hybrid</option>
                </select>
              </div>

              {(formData.mode === 'offline' || formData.mode === 'hybrid') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Location <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="e.g., Bangalore, Karnataka"
                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
                      validationErrors.location ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {validationErrors.location && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.location}</p>
                  )}
                </div>
              )}

              {(formData.mode === 'online' || formData.mode === 'hybrid') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Meeting Link <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="url"
                    value={formData.meetingLink}
                    onChange={(e) => setFormData({ ...formData, meetingLink: e.target.value })}
                    placeholder="https://zoom.us/j/..."
                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
                      validationErrors.meetingLink ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {validationErrors.meetingLink && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.meetingLink}</p>
                  )}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Price (₹)
                </label>
                <input
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })}
                  min="0"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
                <p className="mt-1 text-xs text-gray-500">Defaults to course price</p>
              </div>
            </div>
          </div>

          {/* Schedule */}
          <div className="border-t border-gray-200 pt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-indigo-600" />
              Weekly Schedule (Optional)
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Select Days</label>
                <div className="flex flex-wrap gap-2">
                  {weekDays.map((day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => handleDayToggle(day)}
                      className={`px-4 py-2 rounded-lg border-2 transition-all ${
                        formData.schedule.days.includes(day)
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'bg-white border-gray-300 text-gray-700 hover:border-indigo-400'
                      }`}
                    >
                      {day.substring(0, 3)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Time Slot</label>
                <input
                  type="text"
                  value={formData.schedule.timeSlot}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      schedule: { ...formData.schedule, timeSlot: e.target.value },
                    })
                  }
                  placeholder="e.g., 6:00 PM - 8:00 PM"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="border-t border-gray-200 pt-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description (Optional)
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              placeholder="Add any additional information about this batch..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
        </form>
        )}

        {/* Footer */}
        {!initialLoading && (
          <div className="flex items-center justify-between p-6 border-t border-gray-200 bg-gray-50 rounded-b-2xl">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Info className="w-4 h-4" />
            <span>Fields marked with <span className="text-red-500">*</span> are required</span>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading || success}
              className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Creating...
                </>
              ) : success ? (
                <>
                  <CheckCircle className="w-4 h-4" />
                  Created!
                </>
              ) : (
                'Create Batch'
              )}
            </button>
          </div>
        </div>
        )}
      </motion.div>
    </div>
  );
};

export default BatchCreateForm;
