const itemId = new URLSearchParams(window.location.search).get('id');
let currentItem = null;
function myId() {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).id;
  } catch (err) {
    return null;
  }
}

async function loadProduct() {
  const box = document.getElementById('product');
  const { ok, data: item } = await api('/api/items/' + itemId);
  if (!ok) {
    box.innerHTML = '<p>Item not found.</p>';
    return;
  }
  currentItem = item;

  let action = '<button onclick="contactSeller()">Contact Seller</button>';
  if (item.status !== 'active') action = '<p>This item is no longer available.</p>';
  else if (myId() === item.sellerId) action = '<p>This is your own listing.</p>';

  box.innerHTML = `
    <div class="product-img">
      ${item.imageUrl
        ? `<img src="${esc(item.imageUrl)}" alt="item">`
        : '<div class="noimg">No image</div>'}
    </div>
    <div class="product-info">
      <h2>${esc(item.name)}</h2>
      <p class="price">Rs. ${item.price}</p>
      <span class="badge">${esc(item.status)}</span>
      <p><b>Category:</b> ${esc(item.category)}</p>
      <p><b>Condition:</b> ${esc(item.condition)}</p>
      <p><b>Location:</b> ${esc(item.location)}</p>
      <p><b>Description:</b> ${esc(item.description)}</p>
      <p><b>Seller:</b> ${esc(item.sellerName)}</p>
      <p id="sellerRating"></p>
      <div class="actions">${action}</div>
    </div>`;

      const s = await api('/api/transactions/seller/' + item.sellerId);
  if (s.ok) {
    document.getElementById('sellerRating').innerHTML = s.data.ratingCount
      ? `<b>Seller rating:</b> <span class="stars">★ ${s.data.avgRating}</span> (${s.data.ratingCount} reviews) | ${s.data.deals} successful deals`
      : `<b>Seller rating:</b> No reviews yet | ${s.data.deals} successful deals`;
  }
}
async function contactSeller() {
  if (!token) {
    window.location.href = '/login';
    return;
  }
  const { ok, data } = await api('/api/chats', 'POST', { itemId: currentItem.id });
  if (ok) window.location.href = '/chat?id=' + data.id;
  else alert(data.message);
}

loadProduct();