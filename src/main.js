import './style.css';
import { postWhisper, addReaction, subscribeToWhispers } from './firebase.js';

// ── State ──
let currentMood = '🤫';
let whispers = [];
let currentFilter = 'latest';
let isPosting = false;
let lastPostTime = 0;
const COOLDOWN = 30000;

const COLORS = [
  '#8b5cf6','#d946ef','#06b6d4','#10b981',
  '#f59e0b','#ef4444','#6366f1','#14b8a6',
  '#f97316','#84cc16'
];

// ── DOM ──
const input      = document.getElementById('whisper-input');
const btn        = document.getElementById('whisper-btn');
const charCount  = document.getElementById('char-count');
const moodSel    = document.getElementById('mood-selector');
const feed       = document.getElementById('whisper-feed');
const loadingEl  = document.getElementById('loading');
const emptyEl    = document.getElementById('empty-state');
const totalEl    = document.getElementById('total-count');
const toastBox   = document.getElementById('toast-container');
const filterBtns = document.querySelectorAll('.filter-btn');

// ── Init ──
function init() {
  setupListeners();
  initParticles();

  subscribeToWhispers(
    (list) => {
      whispers = list;
      loadingEl.style.display = 'none';
      totalEl.textContent = list.length;
      render();
    },
    (err) => {
      console.error(err);
      loadingEl.innerHTML = `<p style="color:#ef4444">${escapeHtml(firebaseErrorText(err))}</p>`;
    }
  );
}

// ── Event Listeners ──
function setupListeners() {
  input.addEventListener('input', () => {
    charCount.textContent = `${input.value.length}/500`;
    btn.disabled = input.value.trim().length === 0;
    input.style.height = 'auto';
    input.style.height = input.scrollHeight + 'px';
  });

  moodSel.addEventListener('click', (e) => {
    const b = e.target.closest('.mood-btn');
    if (!b) return;
    moodSel.querySelectorAll('.mood-btn').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    currentMood = b.dataset.mood;
  });

  btn.addEventListener('click', handlePost);

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.ctrlKey) handlePost();
  });

  filterBtns.forEach(b => b.addEventListener('click', () => {
    filterBtns.forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    currentFilter = b.dataset.filter;
    render();
  }));
}

// ── Post ──
async function handlePost() {
  const text = input.value.trim();
  if (!text || isPosting) return;

  if (Date.now() - lastPostTime < COOLDOWN) {
    toast('Wait a moment before posting again 🤫', 'warning');
    return;
  }

  isPosting = true;
  btn.disabled = true;
  btn.classList.add('posting');

  try {
    const color = COLORS[Math.floor(Math.random() * COLORS.length)];
    await postWhisper(text, currentMood, color);
    input.value = '';
    charCount.textContent = '0/500';
    input.style.height = 'auto';
    lastPostTime = Date.now();
    toast('Your whisper is live! 🤫', 'success');
  } catch (err) {
    console.error(err);
    toast(firebaseErrorText(err), 'error');
  } finally {
    isPosting = false;
    btn.disabled = false;
    btn.classList.remove('posting');
  }
}

// ── Render ──
function render() {
  let sorted = [...whispers];
  if (currentFilter === 'popular') {
    sorted.sort((a, b) => {
      const sum = r => Object.values(r || {}).reduce((s, v) => s + v, 0);
      return sum(b.reactions) - sum(a.reactions);
    });
  }

  if (!sorted.length) {
    emptyEl.style.display = 'flex';
    feed.innerHTML = '';
    return;
  }
  emptyEl.style.display = 'none';
  feed.innerHTML = sorted.map((w, i) => card(w, i)).join('');

  feed.querySelectorAll('.reaction-btn').forEach(b => {
    b.addEventListener('click', async () => {
      if (b.classList.contains('reacted')) return;
      b.classList.add('reacted');
      try { await addReaction(b.dataset.id, b.dataset.reaction); }
      catch (e) { console.error(e); }
    });
  });
}

function card(w, i) {
  const time = timeAgo(w.createdAt?.toDate?.() || new Date());
  const r = w.reactions || {};
  return `
    <article class="whisper-card" style="--accent:${w.accentColor||'#8b5cf6'};--delay:${i*0.04}s">
      <div class="card-accent"></div>
      <div class="card-content">
        <div class="card-header">
          <span class="card-mood">${w.mood||'🤫'}</span>
          <span class="card-time">${time}</span>
        </div>
        <p class="card-text">${esc(w.text)}</p>
        <div class="card-reactions">
          ${rBtn('heart','❤️',r.heart||0,w.id)}
          ${rBtn('fire','🔥',r.fire||0,w.id)}
          ${rBtn('laugh','😂',r.laugh||0,w.id)}
          ${rBtn('clap','👏',r.clap||0,w.id)}
          ${rBtn('hundred','💯',r.hundred||0,w.id)}
        </div>
      </div>
    </article>`;
}

function rBtn(type, emoji, count, id) {
  return `<button class="reaction-btn" data-id="${id}" data-reaction="${type}">
    <span class="reaction-emoji">${emoji}</span>
    <span class="reaction-count">${count||''}</span>
  </button>`;
}

// ── Utilities ──
function esc(t) {
  const d = document.createElement('div');
  d.textContent = t;
  return d.innerHTML;
}

function timeAgo(date) {
  const s = Math.floor((Date.now() - date) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s/60)}m ago`;
  if (s < 86400) return `${Math.floor(s/3600)}h ago`;
  if (s < 604800) return `${Math.floor(s/86400)}d ago`;
  return date.toLocaleDateString();
}

function toast(msg, type = 'success') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  toastBox.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

function firebaseErrorText(err) {
  const code = err?.code || '';
  const message = err?.message || 'Unknown Firebase error';

  if (code.includes('permission-denied')) {
    return 'Firebase blocked the request. Check Firestore rules.';
  }
  if (code.includes('unavailable')) {
    return 'Firebase is temporarily unavailable. Try again.';
  }
  if (code.includes('failed-precondition')) {
    return 'Firestore needs setup or an index. Check the console.';
  }
  return message;
}

function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = value;
  return div.innerHTML;
}

// ── Particles ──
function initParticles() {
  const canvas = document.getElementById('particles');
  const ctx = canvas.getContext('2d');
  let w, h, dots = [];

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  for (let i = 0; i < 60; i++) {
    dots.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 2 + 0.5,
      dx: (Math.random() - 0.5) * 0.4,
      dy: (Math.random() - 0.5) * 0.4,
      o: Math.random() * 0.4 + 0.1
    });
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    dots.forEach(d => {
      d.x += d.dx; d.y += d.dy;
      if (d.x < 0) d.x = w;
      if (d.x > w) d.x = 0;
      if (d.y < 0) d.y = h;
      if (d.y > h) d.y = 0;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(139,92,246,${d.o})`;
      ctx.fill();
    });
    requestAnimationFrame(draw);
  }
  draw();
}

// ── Start ──
init();
