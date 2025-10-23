import mongoose from 'mongoose';

/**
 * CourseBatch Schema
 * Represents scheduled batches for courses with defined start/end dates,
 * enrollment limits, and instructor assignments.
 */
const courseBatchSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true
    },
    
    batchName: {
      type: String,
      required: true,
      trim: true
    },
    
    batchCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },
    
    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    
    startDate: {
      type: Date,
      required: true,
      index: true
    },
    
    endDate: {
      type: Date,
      required: true,
      validate: {
        validator: function(value) {
          return value > this.startDate;
        },
        message: 'End date must be after start date'
      }
    },
    
    enrollmentStartDate: {
      type: Date,
      required: true,
      default: Date.now
    },
    
    enrollmentEndDate: {
      type: Date,
      required: true,
      validate: {
        validator: function(value) {
          return value <= this.startDate;
        },
        message: 'Enrollment must close before or on batch start date'
      }
    },
    
    maxStudents: {
      type: Number,
      required: true,
      min: [1, 'Batch must allow at least 1 student'],
      max: [500, 'Batch cannot exceed 500 students']
    },
    
    enrolledCount: {
      type: Number,
      default: 0,
      min: 0
    },
    
    status: {
      type: String,
      enum: ['upcoming', 'enrolling', 'ongoing', 'completed', 'cancelled'],
      default: 'enrolling',
      index: true
    },
    
    schedule: {
      days: [{
        type: String,
        enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
      }],
      timeSlot: {
        type: String,
        trim: true
      }
    },
    
    mode: {
      type: String,
      enum: ['online', 'offline', 'hybrid'],
      default: 'online'
    },
    
    location: {
      type: String,
      trim: true
    },
    
    meetingLink: {
      type: String,
      trim: true
    },
    
    price: {
      type: Number,
      required: true,
      min: 0
    },
    
    description: {
      type: String,
      trim: true
    },
    
    isActive: {
      type: Boolean,
      default: true
    },
    
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  { 
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Virtual: Check if enrollment is open
courseBatchSchema.virtual('isEnrollmentOpen').get(function() {
  const now = new Date();
  return (
    this.isActive &&
    this.status === 'enrolling' &&
    now >= this.enrollmentStartDate &&
    now <= this.enrollmentEndDate &&
    this.enrolledCount < this.maxStudents
  );
});

// Virtual: Check if batch is full
courseBatchSchema.virtual('isFull').get(function() {
  return this.enrolledCount >= this.maxStudents;
});

// Virtual: Seats remaining
courseBatchSchema.virtual('seatsRemaining').get(function() {
  return Math.max(0, this.maxStudents - this.enrolledCount);
});

// Virtual: Duration in days
courseBatchSchema.virtual('durationDays').get(function() {
  return Math.ceil((this.endDate - this.startDate) / (1000 * 60 * 60 * 24));
});

// Index for efficient queries
courseBatchSchema.index({ course: 1, status: 1 });
courseBatchSchema.index({ instructor: 1, status: 1 });
courseBatchSchema.index({ startDate: 1, endDate: 1 });
courseBatchSchema.index({ batchCode: 1 }, { unique: true });

// Auto-generate batch code if not provided
courseBatchSchema.pre('save', async function(next) {
  if (!this.batchCode) {
    const Course = mongoose.model('Course');
    const course = await Course.findById(this.course);
    if (course) {
      const count = await mongoose.model('CourseBatch').countDocuments({ course: this.course });
      const coursePrefix = course.title.substring(0, 3).toUpperCase();
      const timestamp = Date.now().toString().slice(-6);
      this.batchCode = `${coursePrefix}-${timestamp}-${count + 1}`;
    }
  }
  next();
});

// Update status based on dates
courseBatchSchema.methods.updateStatus = function() {
  const now = new Date();
  
  if (this.status === 'cancelled') {
    return this.status;
  }
  
  if (now < this.enrollmentStartDate) {
    this.status = 'upcoming';
  } else if (now >= this.enrollmentStartDate && now <= this.enrollmentEndDate) {
    this.status = 'enrolling';
  } else if (now > this.enrollmentEndDate && now < this.startDate) {
    this.status = 'upcoming';
  } else if (now >= this.startDate && now <= this.endDate) {
    this.status = 'ongoing';
  } else if (now > this.endDate) {
    this.status = 'completed';
  }
  
  return this.status;
};

// Increment enrolled count
courseBatchSchema.methods.incrementEnrollment = async function() {
  this.enrolledCount += 1;
  await this.save();
};

// Decrement enrolled count (for cancellations)
courseBatchSchema.methods.decrementEnrollment = async function() {
  if (this.enrolledCount > 0) {
    this.enrolledCount -= 1;
    await this.save();
  }
};

export default mongoose.model('CourseBatch', courseBatchSchema);
