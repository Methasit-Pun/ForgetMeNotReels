const form = document.getElementById('playlist-form');
const urlInput = document.getElementById('playlist-url');
const submitBtn = document.getElementById('submit-btn');
const statusMsg = document.getElementById('status-msg');
const feed = document.getElementById('feed');
const emptyMsg = document.getElementById('empty-msg');

function showStatus(text, type) {
  statusMsg.textContent = text;
  statusMsg.className = `status-msg ${type}`;
}

function formatDate(isoString) {
  if (!isoString) return '';
  try {
    return new Date(isoString).toLocaleDateString(undefined, {
      year: 'numeric', month: 'short', day: 'numeric',
    });
  } catch {
    return isoString;
  }
}

function renderVideos(videos) {
  feed.innerHTML = '';

  if (!videos || videos.length === 0) {
    emptyMsg.classList.remove('hidden');
    return;
  }

  emptyMsg.classList.add('hidden');

  for (const v of videos) {
    const a = document.createElement('a');
    a.className = 'card';
    a.href = v.url || `https://www.youtube.com/watch?v=${v.videoId}`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';

    const transcriptPreview = v.transcript && v.transcript !== '[transcript unavailable]'
      ? v.transcript.slice(0, 300)
      : v.transcript || '';

    a.innerHTML = `
      <img class="card-thumb" src="${v.thumbnail}" alt="${escapeHtml(v.title)}" loading="lazy" />
      <div class="card-body">
        <div class="card-title">${escapeHtml(v.title)}</div>
        ${transcriptPreview ? `<div class="card-transcript">${escapeHtml(transcriptPreview)}</div>` : ''}
        ${v.savedAt ? `<div class="card-date">Saved ${formatDate(v.savedAt)}</div>` : ''}
      </div>
    `;

    feed.appendChild(a);
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function loadVideos() {
  try {
    const res = await fetch('/api/videos');
    const data = await res.json();
    if (res.ok) {
      renderVideos(data);
    }
  } catch {
    // Silently fail on initial load
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const url = urlInput.value.trim();
  if (!url) return;

  submitBtn.disabled = true;
  showStatus('Fetching playlist and transcripts... this may take a minute.', 'loading');

  try {
    const res = await fetch('/api/playlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });

    const data = await res.json();

    if (res.ok) {
      showStatus(`Saved ${data.count} video${data.count !== 1 ? 's' : ''} to Google Sheets.`, 'success');
      urlInput.value = '';
      await loadVideos();
    } else {
      showStatus(data.error || 'Something went wrong.', 'error');
    }
  } catch {
    showStatus('Network error. Is the server running?', 'error');
  } finally {
    submitBtn.disabled = false;
  }
});

// Load existing videos on page open
loadVideos();
