const mongoose = require('mongoose');
const Transaction = require('../models/transaction');
const Item = require('../models/item');
const User = require('../models/user');

async function findTransaction(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(404).json({ message: 'Transaction not found' });
    return null;
  }
  const t = await Transaction.findById(req.params.id);
  if (!t) {
    res.status(404).json({ message: 'Transaction not found' });
    return null;
  }
  return t;
}

// POST /api/transactions  { itemId, buyerEmail }  (seller marks the item sold)
exports.markSold = async (req, res) => {
  const { itemId, buyerEmail } = req.body;
  if (!mongoose.isValidObjectId(itemId) || !buyerEmail) {
    return res.status(400).json({ message: 'Item and buyer email are required' });
  }

  const item = await Item.findById(itemId);
  if (!item) return res.status(404).json({ message: 'Item not found' });
  if (item.sellerId.toString() !== req.userId) return res.status(403).json({ message: 'Not your item' });
  if (item.status === 'sold') return res.status(400).json({ message: 'Item is already sold' });

  const buyer = await User.findOne({ email: buyerEmail.trim() });
  if (!buyer) return res.status(404).json({ message: 'No student found with that email' });
  if (buyer.id === req.userId) return res.status(400).json({ message: 'You cannot sell to yourself' });

  await Transaction.create({ item: item._id, seller: req.userId, buyer: buyer._id });
  item.status = 'sold';
  await item.save();

  res.status(201).json({ message: 'Marked as sold. Waiting for the buyer to confirm.' });
};

// GET /api/transactions/my  (deals where I am the buyer or the seller)
exports.getMyTransactions = async (req, res) => {
  const list = await Transaction.find({
    $or: [{ buyer: req.userId }, { seller: req.userId }],
  })
    .populate('item', 'name price')
    .populate('buyer', 'name')
    .populate('seller', 'name')
    .sort({ createdAt: -1 });

  res.json(
    list.map((t) => {
      const iAmSeller = t.seller.id === req.userId;
      return {
        id: t.id,
        role: iAmSeller ? 'seller' : 'buyer',
        itemName: t.item ? t.item.name : 'Deleted item',
        price: t.item ? t.item.price : null,
        otherName: iAmSeller ? t.buyer.name : t.seller.name,
        status: t.status,
        rating: t.rating || null,
        review: t.review || '',
      };
    })
  );
};

// PATCH /api/transactions/:id/confirm  (buyer confirms the purchase)
exports.confirmPurchase = async (req, res) => {
  const t = await findTransaction(req, res);
  if (!t) return;
  if (t.buyer.toString() !== req.userId) return res.status(403).json({ message: 'Only the buyer can confirm' });
  if (t.status !== 'pending') return res.status(400).json({ message: 'Already confirmed' });

  t.status = 'completed';
  t.completedAt = new Date();
  await t.save();
  res.json({ message: 'Purchase confirmed' });
};

// PATCH /api/transactions/:id/reject  (buyer says "this is not my purchase")
exports.rejectPurchase = async (req, res) => {
  const t = await findTransaction(req, res);
  if (!t) return;
  if (t.buyer.toString() !== req.userId) return res.status(403).json({ message: 'Only the buyer can reject' });
  if (t.status !== 'pending') return res.status(400).json({ message: 'Already confirmed' });

  await Item.findByIdAndUpdate(t.item, { status: 'active' }); // item returns to the marketplace
  await t.deleteOne();
  res.json({ message: 'Sale rejected. The item is active again.' });
};

// POST /api/transactions/:id/review  { rating, comment }  (buyer rates the seller)
exports.addReview = async (req, res) => {
  const t = await findTransaction(req, res);
  if (!t) return;
  if (t.buyer.toString() !== req.userId) return res.status(403).json({ message: 'Only the buyer can review' });
  if (t.status !== 'completed') return res.status(400).json({ message: 'Confirm the purchase first' });
  if (t.rating) return res.status(400).json({ message: 'You already reviewed this deal' });

  const rating = Number(req.body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ message: 'Rating must be between 1 and 5' });
  }

  t.rating = rating;
  t.review = (req.body.comment || '').trim().slice(0, 500);
  await t.save();
  res.json({ message: 'Thank you for your review' });
};

// GET /api/transactions/seller/:sellerId  (public: rating and deal count)
exports.getSellerSummary = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.sellerId)) {
    return res.status(404).json({ message: 'Seller not found' });
  }
  const completed = await Transaction.find({ seller: req.params.sellerId, status: 'completed' })
    .populate('buyer', 'name')
    .sort({ completedAt: -1 });

  const rated = completed.filter((t) => t.rating);
  const average = rated.length ? rated.reduce((sum, t) => sum + t.rating, 0) / rated.length : 0;

  res.json({
    deals: completed.length,
    ratingCount: rated.length,
    avgRating: Number(average.toFixed(1)),
    reviews: rated.slice(0, 5).map((t) => ({
      rating: t.rating,
      comment: t.review,
      buyerName: t.buyer.name,
    })),
  });
};