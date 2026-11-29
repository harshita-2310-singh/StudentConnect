require('dotenv').config();
const express = require('express');
const path = require('path');
const connectDB = require('./config/db');

connectDB();

const app = express();

app.use(express.json());
app.use(express.static('public'));


app.use('/api/auth', require('./routes/auth'));
app.use('/api/items', require('./routes/itemRoute'));
app.use('/api/chats', require('./routes/chatRoute'));  
                   

const page = (file) => (req, res) =>
  res.sendFile(path.join(__dirname, 'views', file));

app.get('/', page('market.html'));
app.get('/login', page('login.html'));
app.get('/register', page('register.html'));
app.get('/post-item', page('post-item.html'));
app.get('/profile', page('profile.html'));
app.get('/product', page('product.html'));
app.get('/chat', page('chat.html')); 
app.get('/transactions', page('transactions.html'));


app.use((err, req, res, next) => {
  console.log(err.message);
  res.status(500).json({ message: 'Something went wrong' });
});

app.use('/api/transactions', require('./routes/transactionRoute'));


const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log('Server running on http://localhost:' + PORT));