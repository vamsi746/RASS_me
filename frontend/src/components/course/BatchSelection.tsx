import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Calendar, 
  Users, 
  Clock, 
  MapPin, 
  Video, 
  CheckCircle, 
  XCircle,
  AlertCircle,
  ChevronRight
} from 'lucide-react';
import { CourseBatch } from '../../types';
import { batchService } from '../../services/batchService';

interface BatchSelectionProps {
  courseId: string;
  onBatchSelect: (batchId: string | null) => void;
  selectedBatchId: string | null;
}

const BatchSelection: React.FC<BatchSelectionProps> = ({
  courseId,
  onBatchSelect,
  selectedBatchId,
}) => {
  const [batches, setBatches] = useState<CourseBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchBatches();
  }, [courseId]);

  const fetchBatches = async () => {
    try {
      setLoading(true);
      const response = await batchService.getCourseBatches(courseId, true);
      setBatches(response.data);
    } catch (err: any) {
      console.error('Error fetching batches:', err);
      setError(err.response?.data?.message || 'Failed to load batches');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (batch: CourseBatch) => {
    switch (batch.status) {
      case 'enrolling':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-green-700 bg-green-100 rounded-full">
            <CheckCircle className="w-3 h-3" />
            Enrollment Open
          </span>
        );
      case 'upcoming':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-blue-700 bg-blue-100 rounded-full">
            <Clock className="w-3 h-3" />
            Upcoming
          </span>
        );
      case 'ongoing':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-purple-700 bg-purple-100 rounded-full">
            <Video className="w-3 h-3" />
            Ongoing
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-gray-700 bg-gray-100 rounded-full">
            <CheckCircle className="w-3 h-3" />
            Completed
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-red-700 bg-red-100 rounded-full">
            <XCircle className="w-3 h-3" />
            Cancelled
          </span>
        );
      default:
        return null;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const isEnrollmentAvailable = (batch: CourseBatch) => {
    const now = new Date();
    const enrollmentEnd = new Date(batch.enrollmentEndDate);
    return (
      batch.isActive &&
      batch.status === 'enrolling' &&
      now <= enrollmentEnd &&
      batch.enrolledCount < batch.maxStudents
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center bg-red-50 rounded-xl">
        <AlertCircle className="w-12 h-12 mx-auto mb-4 text-red-500" />
        <p className="text-red-700">{error}</p>
      </div>
    );
  }

  if (batches.length === 0) {
    return (
      <div className="p-8 text-center bg-gray-50 rounded-xl">
        <Calendar className="w-16 h-16 mx-auto mb-4 text-gray-400" />
        <h3 className="mb-2 text-lg font-semibold text-gray-700">No Batches Available</h3>
        <p className="text-gray-600">New batches will be announced soon. Check back later!</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">Available Batches</h2>
        <span className="text-sm text-gray-600">{batches.length} batch{batches.length !== 1 ? 'es' : ''}</span>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence>
          {batches.map((batch) => {
            const isAvailable = isEnrollmentAvailable(batch);
            const seatsRemaining = batch.maxStudents - batch.enrolledCount;
            const isSelected = selectedBatchId === batch._id;

            return (
              <motion.div
                key={batch._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                whileHover={{ y: -4 }}
                className={`relative p-6 bg-white border-2 rounded-2xl shadow-lg transition-all duration-300 cursor-pointer ${
                  isSelected
                    ? 'border-blue-600 ring-4 ring-blue-100'
                    : isAvailable
                    ? 'border-gray-200 hover:border-blue-400 hover:shadow-xl'
                    : 'border-gray-200 opacity-75 cursor-not-allowed'
                }`}
                onClick={() => isAvailable && onBatchSelect(batch._id)}
              >
                {isSelected && (
                  <div className="absolute top-4 right-4">
                    <CheckCircle className="w-6 h-6 text-blue-600 fill-blue-100" />
                  </div>
                )}

                <div className="mb-4">
                  {getStatusBadge(batch)}
                </div>

                <h3 className="mb-2 text-xl font-bold text-gray-900">{batch.batchName}</h3>
                <p className="mb-1 text-sm font-mono text-gray-500">{batch.batchCode}</p>

                {batch.description && (
                  <p className="mb-4 text-sm text-gray-600 line-clamp-2">{batch.description}</p>
                )}

                <div className="space-y-3 mb-4">
                  <div className="flex items-center gap-2 text-sm text-gray-700">
                    <Calendar className="w-4 h-4 text-blue-600" />
                    <span>
                      {formatDate(batch.startDate)} - {formatDate(batch.endDate)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-gray-700">
                    <Users className="w-4 h-4 text-blue-600" />
                    <span>
                      {batch.enrolledCount} / {batch.maxStudents} enrolled
                      {seatsRemaining > 0 && seatsRemaining <= 5 && (
                        <span className="ml-2 text-xs text-orange-600 font-medium">
                          ({seatsRemaining} left!)
                        </span>
                      )}
                    </span>
                  </div>

                  {batch.schedule?.timeSlot && (
                    <div className="flex items-center gap-2 text-sm text-gray-700">
                      <Clock className="w-4 h-4 text-blue-600" />
                      <span>{batch.schedule.timeSlot}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-sm text-gray-700">
                    {batch.mode === 'online' ? (
                      <Video className="w-4 h-4 text-blue-600" />
                    ) : (
                      <MapPin className="w-4 h-4 text-blue-600" />
                    )}
                    <span className="capitalize">{batch.mode}</span>
                    {batch.mode !== 'online' && batch.location && ` - ${batch.location}`}
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-200">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-gray-600">Instructor:</span>
                    <span className="text-sm font-semibold text-gray-900">{batch.instructor.name}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold text-blue-600">₹{batch.price.toLocaleString()}</span>
                    {isAvailable && (
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="flex items-center gap-1 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
                        onClick={(e) => {
                          e.stopPropagation();
                          onBatchSelect(batch._id);
                        }}
                      >
                        Select
                        <ChevronRight className="w-4 h-4" />
                      </motion.button>
                    )}
                  </div>
                </div>

                {!isAvailable && (
                  <div className="absolute inset-0 bg-white/60 backdrop-blur-sm rounded-2xl flex items-center justify-center">
                    <div className="px-4 py-2 bg-gray-900 text-white rounded-lg text-sm font-medium">
                      {batch.status === 'completed' ? 'Batch Completed' : 
                       batch.status === 'cancelled' ? 'Batch Cancelled' :
                       batch.enrolledCount >= batch.maxStudents ? 'Batch Full' :
                       'Enrollment Closed'}
                    </div>
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default BatchSelection;
