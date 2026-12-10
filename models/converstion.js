const mongoose = require('mongoose');

// One conversation per item and buyer
const conversationSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

conversationSchema.index({ item: 1, buyer: 1 }, { unique: true });

module.exports = mongoose.model('Conversation', conversationSchema);