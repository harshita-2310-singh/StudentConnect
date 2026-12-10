const mongoose = require('mongoose');
const Item = require('../models/item');
const User = require('../models/user');
const cloudinary = require('../config/cloudinary');


function uploadToCloudinary(buffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'studentconnect' },
      (err, result) => (err ? reject(err) : resolve(result))
    );
    stream.end(buffer);
  });
}
async function findOwnItem(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(404).json({ message: 'Item not found' });
    return null;
  }
  const item = await Item.findById(req.params.id);
  if (!item) {
    res.status(404).json({ message: 'Item not found' });
    return null;
  }
  if (item.sellerId.toString() !== req.userId) {
    res.status(403).json({ message: 'Not your item' });
    return null;
  }
  return item;
}

exports.createItem = async (req, res) => {
  const { name, category, price, condition, description, location } = req.body;

  if (!name || !category || !price || !condition) {
    return res.status(400).json({ message: 'Name, category, price and condition are required' });
  }

  const seller = await User.findById(req.userId);
  if (!seller) return res.status(404).json({ message: 'User not found' });

 
  let imageUrl = '';
  if (req.file) {
    const result = await uploadToCloudinary(req.file.buffer);
    imageUrl = result.secure_url;
  }

  const item = await Item.create({
    name, category, price: Number(price), condition,
    description, location, imageUrl,
    sellerId: req.userId,
    sellerName: seller.name,
  });
  res.status(201).json(item);
};

exports.getItems = async (req, res) => {
  const { search, category, condition, minPrice, maxPrice } = req.query;

  const filter = { status: 'active' };

  if (search) {
    const safe = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.name = { $regex: safe, $options: 'i' };
  }
  if (category) filter.category = category;
  if (condition) filter.condition = condition;
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }

  const items = await Item.find(filter).sort({ createdAt: -1 });
  res.json(items);
};


exports.getItemById = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: 'Item not found' });
  }
  const item = await Item.findById(req.params.id);
  if (!item) return res.status(404).json({ message: 'Item not found' });
  res.json(item);
};

exports.getMyItems = async (req, res) => {
  const items = await Item.find({ sellerId: req.userId }).sort({ createdAt: -1 });
  res.json(items);
};

exports.updateItem = async (req, res) => {
  const item = await findOwnItem(req, res);
  if (!item) return;


  ['name', 'category', 'price', 'condition', 'description', 'location'].forEach((f) => {
    if (req.body[f] !== undefined) item[f] = f === 'price' ? Number(req.body[f]) : req.body[f];
  });
  if (req.file) {
    const result = await uploadToCloudinary(req.file.buffer);
    item.imageUrl = result.secure_url;
  }
  await item.save();
  res.json(item);
};

exports.updateStatus = async (req, res) => {
  const item = await findOwnItem(req, res);
  if (!item) return;

 
  if (item.status === 'sold') {
    return res.status(400).json({ message: 'Sold items cannot be changed' });
  }
  if (!['active', 'inactive'].includes(req.body.status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }
  item.status = req.body.status;
  await item.save();
  res.json(item);
};

exports.deleteItem = async (req, res) => {
  const item = await findOwnItem(req, res);
  if (!item) return;

  await item.deleteOne();
  res.json({ message: 'Item deleted' });
};