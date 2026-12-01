let chatWebhookUrl = '';
let priceChart;
let volumeChart;
let macdChart;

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
  loadChart();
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
    if (macdChart) macdChart.destroy();
    macdChart = new Chart(document.getElementById('macd-chart'), { type: 'bar', data: { labels, datasets: [
      { type: 'bar', label: 'Histograma', data: rows.map(row => row.macd_histogram == null ? null : Number(row.macd_histogram)), backgroundColor: rows.map(row => Number(row.macd_histogram) >= 0 ? 'rgba(81, 213, 163, 0.55)' : 'rgba(239, 133, 133, 0.55)'), order: 3 },
      { type: 'line', label: 'MACD', data: rows.map(row => row.macd == null ? null : Number(row.macd)), borderColor: '#78aaff', pointRadius: 0, borderWidth: 2, tension: 0.2, order: 1 },
      { type: 'line', label: 'Señal', data: rows.map(row => row.macd_signal == null ? null : Number(row.macd_signal)), borderColor: '#ee9b35', pointRadius: 0, borderWidth: 2, tension: 0.2, order: 2 }
    ] }, options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, scales: { x: { ticks: { maxTicksLimit: 8 } }, y: { beginAtZero: true } } } });
    status.textContent = `${rows.length} ruedas cargadas para ${symbol}`;
    await loadSignals(symbol);
  } catch (error) {
    status.textContent = `No se pudieron cargar los gráficos: ${error.message}`;
    console.error(error);
    await loadSignals(symbol);
  }
}

async function loadSignals(symbol) {
  const list = document.getElementById('signals-list');
  const count = document.getElementById('signals-count');
  list.replaceChildren();
  const loading = document.createElement('p');
  loading.className = 'empty-state';
  loading.textContent = `Consultando señales de ${symbol}...`;
  list.appendChild(loading);

  try {
    const response = await fetch(`/api/signals/${encodeURIComponent(symbol)}`);
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.detail || `HTTP ${response.status}`);
    if (!Array.isArray(payload)) throw new Error('La respuesta de señales no es una lista');

    count.textContent = `${payload.length} señales`;
    list.replaceChildren();
    if (payload.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'empty-state';
      empty.textContent = `No hay cruces MACD guardados para ${symbol}.`;
      list.appendChild(empty);
      return;
    }

    for (const signal of payload) {
      const bullish = signal.signal_type === 'MACD_ALCISTA';
      const card = document.createElement('article');
      card.className = `signal-card ${bullish ? 'bullish' : 'bearish'}`;

      const heading = document.createElement('div');
      heading.className = 'signal-card-heading';
      const label = document.createElement('strong');
      label.textContent = bullish ? 'Cruce alcista' : 'Cruce bajista';
      const date = document.createElement('time');
      const dateText = String(signal.trading_date).slice(0, 10);
      date.dateTime = dateText;
      date.textContent = new Intl.DateTimeFormat('es-AR', {
        dateStyle: 'medium', timeZone: 'UTC'
      }).format(new Date(`${dateText}T00:00:00Z`));
      heading.append(label, date);

      const values = document.createElement('p');
      values.textContent = `MACD ${Number(signal.macd).toFixed(3)} · Señal ${Number(signal.macd_signal).toFixed(3)}`;
      card.append(heading, values);
      list.appendChild(card);
    }
  } catch (error) {
    count.textContent = 'Sin conexión';
    const message = document.createElement('p');
    message.className = 'empty-state error';
    message.textContent = `No se pudieron cargar las señales: ${error.message}`;
    list.replaceChildren(message);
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





