let chatWebhookUrl = '';
let priceChart;
let volumeChart;

async function boot() {
  try {
    const response = await fetch('/api/config');
    const config = await response.json();
    chatWebhookUrl = config.chatWebhookUrl || '';
  } catch (error) {
    console.error('No se pudo cargar la configuración de la web', error);
  }
  document.getElementById('load-chart').addEventListener('click', loadChart);
  document.getElementById('chat-form').addEventListener('submit', sendQuestion);
}

async function loadChart() {
  const symbol = document.getElementById('symbol').value.trim().toUpperCase();
  document.getElementById('data-status').textContent = `Esperando conexión de datos para ${symbol}`;
  // El endpoint de gráficos se conectará al flujo de consulta de n8n en la siguiente etapa.
}

async function loadChart() {
  const symbol = document.getElementById('symbol').value.trim().toUpperCase();
  const status = document.getElementById('data-status');
  status.textContent = `Consultando datos de ${symbol}...`;
  try {
    const response = await fetch(`/api/prices/${encodeURIComponent(symbol)}`);
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.detail || `HTTP ${response.status}`);
    if (!Array.isArray(payload) || payload.length === 0) throw new Error(`No hay datos guardados para ${symbol}`);
    const rows = payload.slice().sort((a, b) => new Date(a.trading_date) - new Date(b.trading_date));
    const labels = rows.map(row => row.trading_date);
    document.getElementById('chart-empty')?.remove();
    if (priceChart) priceChart.destroy();
    priceChart = new Chart(document.getElementById('price-chart'), { type: 'line', data: { labels, datasets: [
      { label: 'Cierre', data: rows.map(row => Number(row.close)), borderColor: '#2878d0', pointRadius: 0, tension: 0.2 },
      { label: 'SMA 20', data: rows.map(row => row.sma_20 == null ? null : Number(row.sma_20)), borderColor: '#ee9b35', pointRadius: 0, tension: 0.2 },
      { label: 'SMA 50', data: rows.map(row => row.sma_50 == null ? null : Number(row.sma_50)), borderColor: '#35a783', pointRadius: 0, tension: 0.2 }
    ] }, options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, scales: { x: { ticks: { maxTicksLimit: 8 } } } } });
    document.querySelector('#volume-chart').parentElement.querySelector('.empty')?.remove();
    if (volumeChart) volumeChart.destroy();
    volumeChart = new Chart(document.getElementById('volume-chart'), { type: 'bar', data: { labels, datasets: [{ label: 'Volumen', data: rows.map(row => Number(row.volume || 0)), backgroundColor: '#8ab9e8' }] }, options: { responsive: true, maintainAspectRatio: false, scales: { x: { ticks: { maxTicksLimit: 8 } } } } });
    status.textContent = `${rows.length} ruedas cargadas para ${symbol}`;
  } catch (error) {
    status.textContent = `No se pudieron cargar los gráficos: ${error.message}`;
    console.error(error);
  }
}

async function sendQuestion(event) {
  event.preventDefault();
  const input = document.getElementById('question');
  const question = input.value.trim();
  if (!question) return;
  addMessage(question, 'user');
  input.value = '';
  if (!chatWebhookUrl) {
    addMessage('No se pudo conectar el chat. Revisá que el workflow de n8n esté activo y que la URL del Webhook sea correcta.', 'assistant');
    return;
  }
  try {
    const response = await fetch(chatWebhookUrl, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symbol: document.getElementById('symbol').value.trim().toUpperCase(), question }),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    addMessage(data.answer || data.output || data.response || 'El flujo respondió sin texto.', 'assistant');
  } catch (error) {
    addMessage('No pude comunicarme con n8n. Verificá que el flujo esté activo y que la URL del webhook sea correcta.', 'assistant');
  }
}

function addMessage(text, role) {
  const message = document.createElement('div');
  message.className = `message ${role}`;
  if (role === 'assistant' && window.marked && window.DOMPurify) {
    message.innerHTML = DOMPurify.sanitize(marked.parse(String(text)));
  } else {
    message.textContent = text;
  }
  const container = document.getElementById('messages');
  container.appendChild(message);
  container.scrollTop = container.scrollHeight;
}

boot();





