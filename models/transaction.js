const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true, unique: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['pending', 'completed'], default: 'pending' },
    rating: { type: Number, min: 1, max: 5 }, // set by the buyer after completion
    review: String,
    completedAt: Date,
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

module.exports = mongoose.model('Transaction', transactionSchema);