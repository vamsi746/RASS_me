import express from 'express';
import CourseBatch from '../models/CourseBatch.js';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

/**
 * @route   GET /api/batches
 * @desc    Get all batches (with filters)
 * @access  Public
 */
router.get('/', async (req, res) => {
  try {
    const { 
      course, 
      status, 
      instructor, 
      mode,
      enrollmentOpen 
    } = req.query;

    const filter = {};
    
    if (course) filter.course = course;
    if (status) filter.status = status;
    if (instructor) filter.instructor = instructor;
    if (mode) filter.mode = mode;
    if (enrollmentOpen === 'true') {
      filter.isActive = true;
      filter.status = 'enrolling';
      filter.enrollmentEndDate = { $gte: new Date() };
    }

    const batches = await CourseBatch.find(filter)
      .populate('course', 'title description thumbnail category level')
      .populate('instructor', 'name email profile.avatar')
      .sort({ startDate: 1 });

    res.json({
      success: true,
      count: batches.length,
      data: batches
    });
  } catch (error) {
    console.error('Error fetching batches:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching batches',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/batches/course/:courseId
 * @desc    Get all batches for a specific course
 * @access  Public
 */
router.get('/course/:courseId', async (req, res) => {
  try {
    const { courseId } = req.params;
    const { activeOnly } = req.query;

    const filter = { course: courseId };
    if (activeOnly === 'true') {
      filter.isActive = true;
      filter.status = { $in: ['enrolling', 'upcoming', 'ongoing'] };
    }

    const batches = await CourseBatch.find(filter)
      .populate('instructor', 'name email profile.avatar')
      .sort({ startDate: 1 });

    res.json({
      success: true,
      count: batches.length,
      data: batches
    });
  } catch (error) {
    console.error('Error fetching course batches:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching course batches',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/batches/:id
 * @desc    Get single batch by ID
 * @access  Public
 */
router.get('/:id', async (req, res) => {
  try {
    const batch = await CourseBatch.findById(req.params.id)
      .populate('course', 'title description thumbnail category level price modules')
      .populate('instructor', 'name email profile.avatar profile.bio')
      .populate('createdBy', 'name email');

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: 'Batch not found'
      });
    }

    // Update status based on current date
    batch.updateStatus();
    await batch.save();

    res.json({
      success: true,
      data: batch
    });
  } catch (error) {
    console.error('Error fetching batch:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching batch',
      error: error.message
    });
  }
});

/**
 * @route   POST /api/batches
 * @desc    Create a new batch
 * @access  Private (Admin only)
 */
router.post('/', authenticate, authorize('admin'), async (req, res) => {
  try {
    const {
      course,
      batchName,
      batchCode,
      instructor,
      startDate,
      endDate,
      enrollmentStartDate,
      enrollmentEndDate,
      maxStudents,
      schedule,
      mode,
      location,
      meetingLink,
      price,
      description
    } = req.body;

    // Validate course exists
    const courseExists = await Course.findById(course);
    if (!courseExists) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Create batch
    const batch = await CourseBatch.create({
      course,
      batchName,
      batchCode,
      instructor,
      startDate,
      endDate,
      enrollmentStartDate,
      enrollmentEndDate,
      maxStudents,
      schedule,
      mode,
      location,
      meetingLink,
      price: price || courseExists.price, // Use course price if not specified
      description,
      createdBy: req.user._id
    });

    await batch.populate('course', 'title description');
    await batch.populate('instructor', 'name email');

    res.status(201).json({
      success: true,
      message: 'Batch created successfully',
      data: batch
    });
  } catch (error) {
    console.error('Error creating batch:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating batch',
      error: error.message
    });
  }
});

/**
 * @route   PUT /api/batches/:id
 * @desc    Update a batch
 * @access  Private (Admin only)
 */
router.put('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const batch = await CourseBatch.findById(req.params.id);

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: 'Batch not found'
      });
    }

    // Prevent editing if batch has started
    if (batch.status === 'ongoing' || batch.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot edit batch that has already started or completed'
      });
    }

    // Update allowed fields
    const allowedUpdates = [
      'batchName',
      'instructor',
      'startDate',
      'endDate',
      'enrollmentStartDate',
      'enrollmentEndDate',
      'maxStudents',
      'schedule',
      'mode',
      'location',
      'meetingLink',
      'price',
      'description',
      'isActive'
    ];

    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        batch[field] = req.body[field];
      }
    });

    await batch.save();
    await batch.populate('course', 'title description');
    await batch.populate('instructor', 'name email');

    res.json({
      success: true,
      message: 'Batch updated successfully',
      data: batch
    });
  } catch (error) {
    console.error('Error updating batch:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating batch',
      error: error.message
    });
  }
});

/**
 * @route   DELETE /api/batches/:id
 * @desc    Delete a batch (soft delete - mark as cancelled)
 * @access  Private (Admin only)
 */
router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const batch = await CourseBatch.findById(req.params.id);

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: 'Batch not found'
      });
    }

    // Check if batch has enrollments
    const enrollmentCount = await Enrollment.countDocuments({ batch: batch._id });

    if (enrollmentCount > 0) {
      // Soft delete - mark as cancelled
      batch.status = 'cancelled';
      batch.isActive = false;
      await batch.save();

      return res.json({
        success: true,
        message: `Batch cancelled. ${enrollmentCount} students were enrolled.`,
        data: batch
      });
    } else {
      // Hard delete if no enrollments
      await CourseBatch.findByIdAndDelete(req.params.id);

      return res.json({
        success: true,
        message: 'Batch deleted successfully'
      });
    }
  } catch (error) {
    console.error('Error deleting batch:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting batch',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/batches/:id/students
 * @desc    Get all students enrolled in a batch
 * @access  Private (Admin, Instructor)
 */
router.get('/:id/students', authenticate, authorize('admin', 'instructor'), async (req, res) => {
  try {
    const batch = await CourseBatch.findById(req.params.id);

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: 'Batch not found'
      });
    }

    // Check if instructor is authorized for this batch
    if (req.user.role === 'instructor' && batch.instructor.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this batch students'
      });
    }

    const enrollments = await Enrollment.find({ batch: req.params.id })
      .populate('student', 'name email profile.avatar profile.phone')
      .populate('course', 'title')
      .sort({ enrolledAt: -1 });

    res.json({
      success: true,
      count: enrollments.length,
      data: enrollments
    });
  } catch (error) {
    console.error('Error fetching batch students:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching batch students',
      error: error.message
    });
  }
});

/**
 * @route   POST /api/batches/:id/check-availability
 * @desc    Check if batch is available for enrollment
 * @access  Public
 */
router.post('/:id/check-availability', async (req, res) => {
  try {
    const batch = await CourseBatch.findById(req.params.id);

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: 'Batch not found'
      });
    }

    batch.updateStatus();
    await batch.save();

    const isAvailable = batch.isEnrollmentOpen;
    const reasons = [];

    if (!batch.isActive) reasons.push('Batch is inactive');
    if (batch.status !== 'enrolling') reasons.push(`Batch status: ${batch.status}`);
    if (new Date() < batch.enrollmentStartDate) reasons.push('Enrollment has not started yet');
    if (new Date() > batch.enrollmentEndDate) reasons.push('Enrollment has closed');
    if (batch.isFull) reasons.push('Batch is full');

    res.json({
      success: true,
      available: isAvailable,
      seatsRemaining: batch.seatsRemaining,
      reasons: reasons.length > 0 ? reasons : undefined,
      batch: {
        batchName: batch.batchName,
        startDate: batch.startDate,
        endDate: batch.endDate,
        enrollmentEndDate: batch.enrollmentEndDate,
        maxStudents: batch.maxStudents,
        enrolledCount: batch.enrolledCount
      }
    });
  } catch (error) {
    console.error('Error checking batch availability:', error);
    res.status(500).json({
      success: false,
      message: 'Error checking batch availability',
      error: error.message
    });
  }
});

export default router;
