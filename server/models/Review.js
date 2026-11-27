const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    comment: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1500,
    },
    pros: { type: String, trim: true, default: '' },
    cons: { type: String, trim: true, default: '' },
  },
  {
    timestamps: true,
  }
);

reviewSchema.index({ company: 1, author: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);
