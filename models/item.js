const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    category: { type: String, required: true },
    price: { type: Number, required: true },
    condition: { type: String, required: true },
    description: String,
    location: String,
    imageUrl: String,
    status: { type: String, enum: ['active', 'inactive', 'sold'], default: 'active' },
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    sellerName: String,
  },
  { timestamps: true, toJSON: { virtuals: true } } // virtuals: true sends "id" to the browser
);

module.exports = mongoose.model('Item', itemSchema);