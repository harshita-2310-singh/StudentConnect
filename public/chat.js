let currentChatId = new URLSearchParams(window.location.search).get('id');
let chats = [];

async function loadChats() {
  const { data } = await api('/api/chats');
  chats = data;
  const list = document.getElementById('chatList');

  if (chats.length === 0) {
    list.innerHTML = '<p class="empty">No conversations yet. Open a product and click Contact Seller.</p>';
    return;
  }
  list.innerHTML = chats.map((c) => `
    <div class="chat-item ${c.id === currentChatId ? 'active' : ''}" onclick="openChat('${c.id}')">
      <b>${esc(c.itemName)}</b>
      <span>${esc(c.otherName)}</span>
    </div>`).join('');
}

async function loadMessages(forceScroll) {
  if (!currentChatId) return;
  const { ok, data } = await api('/api/chats/' + currentChatId + '/messages');
  if (!ok) return;

  const box = document.getElementById('chatMessages');

  const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 40;

  box.innerHTML = data.map((m) => `
    <div class="msg ${m.mine ? 'mine' : 'theirs'}">
      ${esc(m.text)}
      <small>${new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small>
    </div>`).join('');

  if (forceScroll || atBottom) box.scrollTop = box.scrollHeight;
}

function openChat(id) {
  currentChatId = id;
  window.history.replaceState(null, '', '/chat?id=' + id);

  const chat = chats.find((c) => c.id === id);
  document.getElementById('chatHeader').textContent = chat ? chat.itemName + ' with ' + chat.otherName : 'Chat';
  document.getElementById('chatForm').style.display = 'flex';

  loadChats();
  loadMessages(true);
}

document.getElementById('chatForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = document.getElementById('chatText');
  const text = input.value.trim();
  if (!text) return;

  const { ok } = await api('/api/chats/' + currentChatId + '/messages', 'POST', { text });
  if (ok) {
    input.value = '';
    loadMessages(true);
  }
});

(async () => {
  await loadChats();
  if (currentChatId) openChat(currentChatId);
  setInterval(() => loadMessages(false), 3000);
})();