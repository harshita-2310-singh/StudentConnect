const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);


async function loadSellable() {
  const { data } = await api('/api/items/my');
  const active = data.filter((i) => i.status === 'active');
  document.getElementById('soldItem').innerHTML = active.length
    ? active.map((i) => `<option value="${i.id}">${esc(i.name)} (Rs. ${i.price})</option>`).join('')
    : '<option value="">No active items to sell</option>';
}


async function markSold() {
  const itemId = document.getElementById('soldItem').value;
  const buyerEmail = document.getElementById('buyerEmail').value;
  const { ok, data } = await api('/api/transactions', 'POST', { itemId, buyerEmail });
  alert(data.message);
  if (ok) {
    document.getElementById('buyerEmail').value = '';
    loadSellable();
    loadDeals();
  }
}

async function loadDeals() {
  const { data } = await api('/api/transactions/my');

  const sold = data.filter((t) => t.role === 'seller');
  document.getElementById('soldList').innerHTML = sold.length
    ? sold.map((t) => `
        <div class="deal">
          <b>${esc(t.itemName)}</b> sold to ${esc(t.otherName)}
          <span class="badge">${t.status === 'pending' ? 'Waiting for buyer' : 'Completed'}</span>
          ${t.rating ? `<p class="stars">${stars(t.rating)} <span>${esc(t.review)}</span></p>` : ''}
        </div>`).join('')
    : '<p>Nothing sold yet.</p>';

  const bought = data.filter((t) => t.role === 'buyer');
  document.getElementById('boughtList').innerHTML = bought.length
    ? bought.map((t) => {
        let action = '';
        if (t.status === 'pending') {
          action = `
            <div class="review-row">
              <button onclick="confirmDeal('${t.id}')">Confirm Purchase</button>
              <button class="danger" onclick="rejectDeal('${t.id}')">Not Mine</button>
            </div>`;
        } else if (!t.rating) {
          action = `
            <div class="review-row">
              <select id="r-${t.id}">
                <option value="5">5 ★</option><option value="4">4 ★</option>
                <option value="3">3 ★</option><option value="2">2 ★</option>
                <option value="1">1 ★</option>
              </select>
              <input type="text" id="c-${t.id}" placeholder="Write a short review" maxlength="500">
              <button onclick="submitReview('${t.id}')">Submit</button>
            </div>`;
        } else {
          action = `<p class="stars">${stars(t.rating)} <span>${esc(t.review)}</span></p>`;
        }
        return `
          <div class="deal">
            <b>${esc(t.itemName)}</b> bought from ${esc(t.otherName)}
            <span class="badge">${t.status === 'pending' ? 'Please confirm' : 'Completed'}</span>
            ${action}
          </div>`;
      }).join('')
    : '<p>Nothing bought yet.</p>';
}

async function confirmDeal(id) {
  const { data } = await api('/api/transactions/' + id + '/confirm', 'PATCH');
  alert(data.message);
  loadDeals();
}

async function rejectDeal(id) {
  if (!confirm('Reject this sale? The item will go back to the marketplace.')) return;
  const { data } = await api('/api/transactions/' + id + '/reject', 'PATCH');
  alert(data.message);
  loadDeals();
}

async function submitReview(id) {
  const rating = document.getElementById('r-' + id).value;
  const comment = document.getElementById('c-' + id).value;
  const { data } = await api('/api/transactions/' + id + '/review', 'POST', { rating, comment });
  alert(data.message);
  loadDeals();
}

loadSellable();
loadDeals();