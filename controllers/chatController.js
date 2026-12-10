const mongoose = require('mongoose');
const Conversation = require('../models/conversation');
const Message = require('../models/message');
const Item = require('../models/item');

async function findMyConversation(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(404).json({ message: 'Chat not found' });
    return null;
  }
  const convo = await Conversation.findById(req.params.id);
  if (!convo) {
    res.status(404).json({ message: 'Chat not found' });
    return null;
  }
  const me = req.userId;
  if (convo.buyer.toString() !== me && convo.seller.toString() !== me) {
    res.status(403).json({ message: 'This is not your chat' });
    return null;
  }
  return convo;
}


exports.startChat = async (req, res) => {
  const { itemId } = req.body;
  if (!mongoose.isValidObjectId(itemId)) {
    return res.status(404).json({ message: 'Item not found' });
  }
  const item = await Item.findById(itemId);
  if (!item) return res.status(404).json({ message: 'Item not found' });

  if (item.sellerId.toString() === req.userId) {
    return res.status(400).json({ message: 'You cannot chat with yourself' });
  }

  let convo = await Conversation.findOne({ item: item._id, buyer: req.userId });
  if (!convo) {
    convo = await Conversation.create({ item: item._id, buyer: req.userId, seller: item.sellerId });
  }
  res.json({ id: convo.id });
};


exports.getMyChats = async (req, res) => {
  const convos = await Conversation.find({
    $or: [{ buyer: req.userId }, { seller: req.userId }],
  })
    .populate('item', 'name')
    .populate('buyer', 'name')
    .populate('seller', 'name')
    .sort({ lastMessageAt: -1 });

  res.json(
    convos.map((c) => {
      const iAmBuyer = c.buyer.id === req.userId;
      return {
        id: c.id,
        itemName: c.item ? c.item.name : 'Deleted item',
        otherName: iAmBuyer ? c.seller.name : c.buyer.name,
      };
    })
  );
};

exports.getMessages = async (req, res) => {
  const convo = await findMyConversation(req, res);
  if (!convo) return;

  const messages = await Message.find({ conversation: convo._id }).sort({ createdAt: 1 });
  res.json(
    messages.map((m) => ({
      id: m.id,
      text: m.text,
      mine: m.sender.toString() === req.userId,
      createdAt: m.createdAt,
    }))
  );
};


exports.sendMessage = async (req, res) => {
  const convo = await findMyConversation(req, res);
  if (!convo) return;

  const text = (req.body.text || '').trim();
  if (!text) return res.status(400).json({ message: 'Message cannot be empty' });
  if (text.length > 1000) return res.status(400).json({ message: 'Message is too long' });

  const message = await Message.create({ conversation: convo._id, sender: req.userId, text });
  convo.lastMessageAt = new Date();
  await convo.save();

  res.status(201).json({ id: message.id, text: message.text, mine: true, createdAt: message.createdAt });
};