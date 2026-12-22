const SUPABASE_URL = 'https://ozgheebarlnrkoljwrel.supabase.co';
const SUPABASE_KEY = 'sb_publishable_L4nBdPRNrgPWZ4SUgHTSWA_2qBvUor8';
const TABLE = 'layanan_suntik';
const INFO_TABLE = 'app_info';
const PIN_TABLE = 'admin_pin';
const PREMIUM_TABLE = 'premium_apps';
const PREMIUM_BUCKET = 'premium-logos';
const PIN_STORAGE_KEY = 'admin_verified';

const CLICK_SOUND_URL = 'https://assets.mixkit.co/active_storage/sfx/275/275-preview.mp3';

const PROVIDER_META = {
  fayupedia: { label: 'Fayupedia', color: '#0ea5e9' },
  smmnusantara: { label: 'Smmnusantara', color: '#8b5cf6' },
  alluneed: { label: 'Alluneed', color: '#10b981' }
};

const VALID_PROVIDERS = ['fayupedia', 'smmnusantara', 'alluneed'];

async function sb(path, options = {}) {
  const res = await fetch(SUPABASE_URL + '/rest/v1/' + path, {
    ...options,
    headers: {
      'apikey': SUPABASE_KEY,
      'Authorization': 'Bearer ' + SUPABASE_KEY,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation',
      ...(options.headers || {})
    }
  });
  if (!res.ok) throw new Error(await res.text());
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

const KNOWN_TYPE_META = {
  whatsapp: { label: 'WhatsApp', icon: 'ri-whatsapp-line' },
  tiktok: { label: 'TikTok', icon: 'ri-tiktok-line' },
  instagram: { label: 'Instagram', icon: 'ri-instagram-line' },
  telegram: { label: 'Telegram', icon: 'ri-telegram-line' },
  facebook: { label: 'Facebook', icon: 'ri-facebook-line' },
  roblox: { label: 'Roblox', icon: 'ri-gamepad-line' },
  youtube: { label: 'YouTube', icon: 'ri-youtube-line' },
  twitter: { label: 'Twitter', icon: 'ri-twitter-line' },
  spotify: { label: 'Spotify', icon: 'ri-spotify-line' },
  shopee: { label: 'Shopee', icon: 'ri-shopping-bag-3-line' }
};

const COLOR_PALETTE = [
  { bg: '#dcfce7', fg: '#15803d', bar: '#22c55e' },
  { bg: '#e0f2fe', fg: '#0369a1', bar: '#0ea5e9' },
  { bg: '#fce7f3', fg: '#be185d', bar: '#ec4899' },
  { bg: '#ede9fe', fg: '#6d28d9', bar: '#8b5cf6' },
  { bg: '#fef3c7', fg: '#b45309', bar: '#f59e0b' },
  { bg: '#fee2e2', fg: '#b91c1c', bar: '#ef4444' },
  { bg: '#cffafe', fg: '#0e7490', bar: '#06b6d4' },
  { bg: '#f3e8ff', fg: '#7e22ce', bar: '#a855f7' },
  { bg: '#ffedd5', fg: '#c2410c', bar: '#f97316' },
  { bg: '#ccfbf1', fg: '#0f766e', bar: '#14b8a6' },
  { bg: '#e0e7ff', fg: '#4338ca', bar: '#6366f1' },
  { bg: '#f1f5f9', fg: '#0f172a', bar: '#475569' }
];

const PAGE_SUBTITLES = {
  suntik: 'Manage Suntik Services',
  premium: 'Manage Premium Apps',
  produk: 'Manage Produk Web',
  ebook: 'Manage Ebook Digital',
  appbug: 'Manage Aplikasi Bug',
  info: 'Manage Info Banner'
};

const state = {
  data: [],
  premium: [],
  produk: [],
  ebook: [],
  search: '',
  filterType: 'all',
  editingId: null,
  editingPremiumId: null,
  editingProdukId: null,
  editingEbookId: null,
  currentPage: 'suntik',
  premiumLogoFile: null,
  premiumLogoPreviewUrl: null,
  produkLogoFile: null,
  produkLogoPreviewUrl: null,
  ebookLogoFile: null,
  ebookLogoPreviewUrl: null
};

const $ = (id) => document.getElementById(id);

const clickAudio = new Audio(CLICK_SOUND_URL);
clickAudio.volume = 0.30;
clickAudio.preload = 'auto';

function playClick() {
  try {
    clickAudio.currentTime = 0;
    clickAudio.play().catch(() => {});
  } catch (e) {}
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('button, .tab, .card, .premium-card, .premium-action-btn, .admin-nav-item, .premium-quick-force, .appbug-tab, .filter-pill, .order-card');
  if (el) playClick();
}, true);

document.addEventListener('touchstart', () => {
  if (clickAudio.paused) clickAudio.load();
}, { once: true });

document.addEventListener('pointerdown', () => {
  if (clickAudio.paused) clickAudio.load();
}, { once: true });

function showToast(msg, type = '') {
  const t = $('toast');
  t.textContent = msg;
  t.className = 'toast show ' + type;
  clearTimeout(t._tid);
  t._tid = setTimeout(() => { t.className = 'toast ' + type; }, 2200);
}




function escapeHtml(s) {
  if (s === null || s === undefined) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}





async function cekStatusGambar(url) {
  if (!url) return null;
  try {
    const res = await fetch(url, { method: 'GET', cache: 'no-store' });
    const cc = (res.headers.get('cache-control') || '').toLowerCase();
    const len = Number(res.headers.get('content-length') || 0);
    const sizeKb = len ? Math.round(len / 1024) : 0;
    const isCached = cc.includes('max-age=') && !cc.includes('no-cache');
    return { isCached, sizeKb, cc };
  } catch (e) {
    return null;
  }
}

async function isiCacheBadgeDiList(root) {
  const scope = root || document;
  const badges = scope.querySelectorAll('.cache-status-badge');
  badges.forEach(async (el) => {
    if (el.dataset._checked === '1') return;
    el.dataset._checked = '1';
    const url = el.dataset.url;
    if (!url) {
      el.textContent = 'Tidak ada gambar';
      el.className = 'cache-status-badge no-image';
      return;
    }
    el.textContent = 'Cek...';
    el.className = 'cache-status-badge checking';
    const res = await cekStatusGambar(url);
    if (!res) {
      el.textContent = 'Gagal cek';
      el.className = 'cache-status-badge error';
      return;
    }
    const { isCached, sizeKb } = res;
    let text, cls;
    if (isCached && sizeKb <= 100) {
      text = `✅ Cache · ${sizeKb} KB`;
      cls = 'cache-status-badge ok';
    } else if (isCached && sizeKb > 100) {
      text = `⚠ Cache · ${sizeKb} KB (>100KB)`;
      cls = 'cache-status-badge warn';
    } else if (!isCached && sizeKb <= 100) {
      text = `❌ No-cache · ${sizeKb} KB`;
      cls = 'cache-status-badge bad';
    } else {
      text = `❌ No-cache · ${sizeKb} KB (>100KB)`;
      cls = 'cache-status-badge bad warn';
    }
    el.className = cls;
el.innerHTML = `${text} <span class="cache-open-btn" data-url="${escapeHtml(url)}">Buka</span> <span class="cache-compress-btn" data-url="${escapeHtml(url)}">Kompres</span>`;
const btn = el.querySelector('.cache-open-btn');
if (btn) {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    window.open(url, '_blank', 'noopener');
  });
}
const cmp = el.querySelector('.cache-compress-btn');
if (cmp) {
  cmp.addEventListener('click', (e) => {
    e.stopPropagation();
    window.open('https://imagecompressor.11zon.com/id/image-compressor/compress-image-to-50kb-online', '_blank', 'noopener');
  });
}
    
  });
}

function formatPrice(n) {
  const num = Number(n) || 0;
  return 'Rp ' + num.toLocaleString('id-ID');
}

function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) { h = (h << 5) - h + str.charCodeAt(i); h |= 0; }
  return Math.abs(h);
}

function getTypeMeta(type) {
  const key = (type || 'other').toLowerCase().trim();
  const color = COLOR_PALETTE[hashString(key) % COLOR_PALETTE.length];
  if (KNOWN_TYPE_META[key]) return { ...KNOWN_TYPE_META[key], color };
  return {
    label: key.charAt(0).toUpperCase() + key.slice(1),
    icon: 'ri-price-tag-3-line',
    color
  };
}

function getProviderMeta(provider) {
  const key = (provider || 'fayupedia').toLowerCase().trim();
  return PROVIDER_META[key] || { label: key, color: '#64748b' };
}

const PAGE_ELEMENT_IDS = {
  suntik: 'pageSuntik',
  premium: 'pagePremium',
  produk: 'pageProduk',
  ebook: 'pageEbook',
  appbug: 'pageAppBug',
  info: 'pageInfo'
};

function switchPage(page) {
  state.currentPage = page;
  document.querySelectorAll('.admin-page').forEach(p => p.classList.remove('active'));
  const target = document.getElementById(PAGE_ELEMENT_IDS[page] || ('page' + page));
  if (target) target.classList.add('active');

  document.querySelectorAll('.admin-nav-item').forEach(n => {
    n.classList.toggle('active', n.dataset.page === page);
  });

  $('brandSubtitle').textContent = PAGE_SUBTITLES[page] || '';

  if (page === 'premium') loadPremiumApps();
  if (page === 'produk') loadProdukList();
  if (page === 'ebook') loadEbookList();
  if (page === 'appbug') {
    if (typeof window.initAppBug === 'function') window.initAppBug();
    if (target) target.classList.add('active');
  }
  if (page === 'info') loadInfoPanel();
}

function openSheet() {
  $('overlay').classList.add('show');
  $('sheet').classList.add('show');
  document.body.style.overflow = 'hidden';
}
function closeSheet() {
  $('overlay').classList.remove('show');
  $('sheet').classList.remove('show');
  document.body.style.overflow = '';
  state.editingId = null;
}

function resetForm() {
  $('fieldId').value = '';
  $('fieldName').value = '';
  $('fieldServiceId').value = '';
  $('fieldPrice').value = '';
  $('fieldType').value = '';
  $('fieldProvider').value = 'fayupedia';
  $('fieldMin').value = '';
  $('fieldMax').value = '';
  $('fieldDescription').value = '';
  $('fieldIsCustomComment').checked = false;
  $('fieldIsPolling').checked = false;
  $('pollingOptionsList').innerHTML = '';
  $('pollingOptionsField').style.display = 'none';
  $('sheetTitle').textContent = 'Add Service';
}

function fillForm(item) {
  $('fieldId').value = item.id;
  $('fieldName').value = item.nama_layanan || '';
  $('fieldServiceId').value = item.id_layanan || '';
  $('fieldPrice').value = item.harga || '';
  $('fieldType').value = item.type || '';
  $('fieldProvider').value = item.provider || 'fayupedia';
  $('fieldMin').value = item.minimal || '';
  $('fieldMax').value = item.maksimal || '';
  $('fieldDescription').value = item.deskripsi || '';
  $('fieldIsCustomComment').checked = item.is_custom_comment === true;
  $('fieldIsPolling').checked = item.is_polling === true;

  const list = $('pollingOptionsList');
  list.innerHTML = '';
  const opts = Array.isArray(item.polling_options) ? item.polling_options : [];
  if (opts.length > 0) opts.forEach(o => addPollingOptionRow(o.label || '', o.service_id || ''));

  togglePollingField();
  $('sheetTitle').textContent = 'Edit Service';
}

function togglePollingField() {
  const isPolling = $('fieldIsPolling').checked;
  $('pollingOptionsField').style.display = isPolling ? 'block' : 'none';
  if (isPolling && $('pollingOptionsList').children.length === 0) {
    addPollingOptionRow('A', '');
    addPollingOptionRow('B', '');
  }
}

function addPollingOptionRow(label = '', serviceId = '') {
  const list = $('pollingOptionsList');
  const row = document.createElement('div');
  row.className = 'polling-option-row';
  row.innerHTML = `
    <input type="text" class="po-label" placeholder="A" maxlength="2" value="${escapeHtml(label)}">
    <input type="text" class="po-service" placeholder="ID order provider" value="${escapeHtml(serviceId)}">
    <button type="button" class="po-remove"><i class="ri-delete-bin-line"></i></button>
  `;
  row.querySelector('.po-remove').addEventListener('click', () => row.remove());
  list.appendChild(row);
}

function getPollingOptions() {
  const rows = $('pollingOptionsList').querySelectorAll('.polling-option-row');
  const result = [];
  rows.forEach(r => {
    const label = r.querySelector('.po-label').value.trim().toUpperCase();
    const sid = r.querySelector('.po-service').value.trim();
    if (label && sid) result.push({ label, service_id: sid });
  });
  return result;
}

function getTypeCounts() {
  const counts = { all: state.data.length };
  state.data.forEach(d => {
    const t = (d.type || 'other').toLowerCase().trim();
    counts[t] = (counts[t] || 0) + 1;
  });
  return counts;
}

function renderTabs() {
  const counts = getTypeCounts();
  const types = Object.keys(counts).filter(t => t !== 'all');
  types.sort((a, b) => (counts[b] || 0) - (counts[a] || 0));

  let html = `
    <button class="tab ${state.filterType === 'all' ? 'active' : ''}" data-type="all">
      <i class="ri-apps-2-line"></i><span>All</span><span class="tab-count">${counts.all}</span>
    </button>
  `;

  types.forEach(type => {
    const meta = getTypeMeta(type);
    const active = state.filterType === type ? 'active' : '';
    html += `
      <button class="tab ${active}" data-type="${escapeHtml(type)}">
        <i class="${meta.icon}" style="color:${active ? '#fff' : meta.color.bar}"></i>
        <span>${escapeHtml(meta.label)}</span>
        <span class="tab-count">${counts[type]}</span>
      </button>
    `;
  });

  $('tabs').innerHTML = html;
  $('tabs').querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      state.filterType = tab.dataset.type;
      renderTabs();
      render();
    });
  });
}

function renderStats(shownCount) {
  $('statTotal').textContent = state.data.length;
  const uniqueTypes = new Set(state.data.map(d => (d.type || 'other').toLowerCase().trim()));
  $('statTypes').textContent = uniqueTypes.size;
  $('statShown').textContent = shownCount;
}

function render() {
  const container = $('listContainer');
  let items = state.data.slice();

  if (state.search) {
    const q = state.search.toLowerCase();
    items = items.filter(d => (d.nama_layanan || '').toLowerCase().includes(q));
  }
  if (state.filterType !== 'all') {
    items = items.filter(d => (d.type || 'other').toLowerCase().trim() === state.filterType);
  }

  renderStats(items.length);

  if (items.length === 0) {
    container.innerHTML = '<div class="empty"><i class="ri-inbox-line"></i><p>No services found</p></div>';
    return;
  }

  container.innerHTML = items.map(item => {
    const min = item.minimal !== null && item.minimal !== undefined ? item.minimal : '-';
    const max = item.maksimal !== null && item.maksimal !== undefined ? item.maksimal : '-';
    const type = (item.type || 'other').toLowerCase().trim();
    const meta = getTypeMeta(type);
    const prov = (item.provider || 'fayupedia').toLowerCase().trim();
    const provMeta = getProviderMeta(prov);
    const desc = item.deskripsi ? escapeHtml(item.deskripsi) : '';

    let flagHtml = '';
    if (item.is_custom_comment) flagHtml += '<span class="badge-flag flag-custom"><i class="ri-chat-1-line"></i>Komentar</span>';
    if (item.is_polling) {
      const optCount = Array.isArray(item.polling_options) ? item.polling_options.length : 0;
      flagHtml += `<span class="badge-flag flag-polling"><i class="ri-list-ordered"></i>Polling ${optCount} opsi</span>`;
    }

    return `
      <div class="card" data-id="${item.id}" data-type="${escapeHtml(type)}">
        <style>.card[data-id="${item.id}"]::before { background: ${meta.color.bar}; }</style>
        <div class="card-header">
          <div class="card-title">
            <h3>${escapeHtml(item.nama_layanan || '-')}</h3>
            <div class="card-meta">
              <span class="badge" style="background:${meta.color.bg};color:${meta.color.fg};">
                <i class="${meta.icon}"></i>${escapeHtml(meta.label)}
              </span>
              <span class="badge badge-provider" style="color:${provMeta.color};border-color:${provMeta.color};">
                <i class="ri-server-line"></i>${escapeHtml(provMeta.label)}
              </span>
              <span class="badge badge-id"><i class="ri-hashtag"></i>${escapeHtml(item.id_layanan || '-')}</span>
              <span class="badge badge-price"><i class="ri-money-dollar-circle-line"></i>${formatPrice(item.harga)}</span>
              ${flagHtml}
            </div>
          </div>
          <div class="card-actions">
            <button class="card-btn edit" data-action="edit" data-id="${item.id}" title="Edit"><i class="ri-edit-line"></i></button>
            <button class="card-btn delete" data-action="delete" data-id="${item.id}" title="Delete"><i class="ri-delete-bin-line"></i></button>
          </div>
        </div>
        ${desc ? `<div class="card-body"><div class="row"><i class="ri-file-text-line"></i><span>${desc}</span></div></div>` : ''}
        <div class="card-range">
          <div class="range-item"><span>Min</span><strong>${escapeHtml(String(min))}</strong></div>
          <div class="range-item"><span>Max</span><strong>${escapeHtml(String(max))}</strong></div>
        </div>
      </div>
    `;
  }).join('');
}

async function loadData() {
  const container = $('listContainer');
  container.innerHTML = '<div class="loading"><div class="spinner"></div><div>Loading data...</div></div>';
  try {
    const data = await sb(TABLE + '?select=*&order=id.asc');
    state.data = data || [];
    renderTabs();
    render();
  } catch (err) {
    container.innerHTML = '<div class="empty"><i class="ri-error-warning-line"></i><p>Failed to load: ' + escapeHtml(err.message) + '</p></div>';
    showToast('Failed to load data', 'error');
  }
}

async function handleSave() {
  const nama_layanan = $('fieldName').value.trim();
  const id_layanan = $('fieldServiceId').value.trim();
  const hargaRaw = $('fieldPrice').value.trim();
  const typeRaw = $('fieldType').value.trim();
  const providerRaw = $('fieldProvider').value.trim();
  const minRaw = $('fieldMin').value.trim();
  const maxRaw = $('fieldMax').value.trim();
  const deskripsi = $('fieldDescription').value.trim();
  const is_custom_comment = $('fieldIsCustomComment').checked;
  const is_polling = $('fieldIsPolling').checked;
  const polling_options = is_polling ? getPollingOptions() : [];

  if (!nama_layanan) return showToast('Service name is required', 'error');
  if (!id_layanan && !is_polling) return showToast('Order ID is required', 'error');
  if (!hargaRaw) return showToast('Price is required', 'error');
  if (!typeRaw) return showToast('Type is required', 'error');
  if (!providerRaw) return showToast('Provider is required', 'error');

  const provider = providerRaw.toLowerCase();
  if (!VALID_PROVIDERS.includes(provider)) return showToast('Provider tidak valid', 'error');

  const harga = Number(hargaRaw);
  if (isNaN(harga) || harga < 0) return showToast('Invalid price', 'error');

  const type = typeRaw.toLowerCase();
  const minimal = minRaw ? Number(minRaw) : 1;
  const maksimal = maxRaw ? Number(maxRaw) : 1000;
  if (isNaN(minimal) || minimal < 1) return showToast('Invalid minimum', 'error');
  if (isNaN(maksimal) || maksimal < minimal) return showToast('Maximum must be >= minimum', 'error');
  if (is_polling && polling_options.length === 0) return showToast('Polling harus punya minimal 1 opsi lengkap', 'error');

  const payload = {
    nama_layanan,
    id_layanan: id_layanan || (polling_options[0]?.service_id || ''),
    harga,
    type,
    provider,
    minimal,
    maksimal,
    deskripsi,
    is_custom_comment,
    is_polling,
    polling_options
  };

  const btn = $('saveBtn');
  btn.disabled = true;
  const originalHtml = btn.innerHTML;
  btn.innerHTML = '<i class="ri-loader-4-line"></i> Saving...';

  try {
    if (state.editingId) {
      await sb(TABLE + '?id=eq.' + state.editingId, { method: 'PATCH', body: JSON.stringify(payload) });
      showToast('Service updated', 'success');
    } else {
      await sb(TABLE, { method: 'POST', body: JSON.stringify(payload) });
      showToast('Service added', 'success');
    }
    closeSheet();
    await loadData();
  } catch (err) {
    console.error(err);
    showToast('Save failed: ' + (err.message || 'unknown'), 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalHtml;
  }
}

async function handleDelete(id) {
  if (!confirm('Delete this service?')) return;
  try {
    await sb(TABLE + '?id=eq.' + id, { method: 'DELETE' });
    showToast('Service deleted', 'success');
    await loadData();
  } catch (err) {
    showToast('Delete failed: ' + err.message, 'error');
  }
}

function handleEdit(id) {
  const item = state.data.find(d => d.id === id);
  if (!item) return;
  state.editingId = id;
  fillForm(item);
  openSheet();
}

/* ============ PREMIUM ============ */
function openPremiumSheet() {
  $('overlay').classList.add('show');
  $('premiumSheet').classList.add('show');
  document.body.style.overflow = 'hidden';
}
function closePremiumSheet() {
  $('overlay').classList.remove('show');
  $('premiumSheet').classList.remove('show');
  document.body.style.overflow = '';
  state.editingPremiumId = null;
}

function setPremiumLogoPreview(src) {
  const preview = $('premiumLogoPreview');
  if (!preview) return;
  if (src) {
    preview.innerHTML = `<img src="${escapeHtml(src)}" alt="Logo" onerror="this.style.display='none';this.parentElement.innerHTML='<i class=\\'ri-image-line\\'></i>'" />`;
    preview.classList.add('has-image');
  } else {
    preview.innerHTML = `<i class="ri-image-line"></i>`;
    preview.classList.remove('has-image');
  }
}

function resetPremiumLogoState() {
  state.premiumLogoFile = null;
  state.premiumLogoPreviewUrl = null;
  const fileInput = $('premiumLogoFile');
  if (fileInput) fileInput.value = '';
  setPremiumLogoPreview(null);
}

function setPremiumLogoPreviewFromUrl(url) {
  state.premiumLogoFile = null;
  state.premiumLogoPreviewUrl = null;
  const fileInput = $('premiumLogoFile');
  if (fileInput) fileInput.value = '';
  setPremiumLogoPreview(url || null);
}

function initPremiumLogoUploader() {
  const uploadBtn = $('premiumLogoUploadBtn');
  const fileInput = $('premiumLogoFile');
  const preview   = $('premiumLogoPreview');
  const urlInput  = $('premiumFieldLogoUrl');

  if (!uploadBtn || !fileInput || !preview || !urlInput) return;
  if (uploadBtn.dataset._bound === '1') return;
  uploadBtn.dataset._bound = '1';

  uploadBtn.addEventListener('click', (e) => {
    e.preventDefault();
    fileInput.click();
  });

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      showToast('Ukuran maks 2MB', 'error');
      fileInput.value = '';
      return;
    }

    if (!file.type.match('image.*')) {
      showToast('File harus gambar', 'error');
      fileInput.value = '';
      return;
    }

    state.premiumLogoFile = file;

    const reader = new FileReader();
    reader.onload = (ev) => {
      state.premiumLogoPreviewUrl = ev.target.result;
      setPremiumLogoPreview(ev.target.result);
      urlInput.value = '';
      showToast('Logo siap diupload');
    };
    reader.readAsDataURL(file);
  });

  urlInput.addEventListener('input', (e) => {
    if (state.premiumLogoFile) return;
    const val = e.target.value.trim();
    setPremiumLogoPreview(val || null);
  });
}

function resetPremiumForm() {
  $('premiumFieldId').value = '';
  $('premiumFieldName').value = '';
  $('premiumFieldDescription').value = '';
  $('premiumFieldLogoUrl').value = '';
  $('premiumFieldPremkuId').value = '';
  $('premiumFieldSortOrder').value = '';
  $('premiumFieldHargaJual').value = '';
  $('premiumFieldHargaModal').value = '';
  $('premiumFieldStatus').value = 'available';
  $('premiumFieldIsActive').value = 'true';
  $('premiumFieldForceSoldOut').checked = false;
  $('premiumFieldForceReason').value = '';
  $('premiumForceReasonField').style.display = 'none';
  $('premiumSheetTitle').textContent = 'Tambah Aplikasi Premium';
  resetPremiumLogoState();
}

function fillPremiumForm(item) {
  $('premiumFieldId').value = item.id;
  $('premiumFieldName').value = item.name || '';
  $('premiumFieldDescription').value = item.description || '';
  $('premiumFieldLogoUrl').value = item.logo_url || '';
  $('premiumFieldPremkuId').value = item.premku_id || '';
  $('premiumFieldSortOrder').value = item.sort_order || 0;
  $('premiumFieldHargaJual').value = item.harga_jual || '';
  $('premiumFieldHargaModal').value = item.harga_modal || '';
  $('premiumFieldStatus').value = item.status || 'available';
  $('premiumFieldIsActive').value = item.is_active === false ? 'false' : 'true';
  $('premiumFieldForceSoldOut').checked = item.force_sold_out === true;
  $('premiumFieldForceReason').value = item.force_sold_out_reason || '';
  $('premiumForceReasonField').style.display = item.force_sold_out ? 'block' : 'none';
  $('premiumSheetTitle').textContent = 'Edit Aplikasi Premium';
  setPremiumLogoPreviewFromUrl(item.logo_url || null);
}

function toggleForceReason() {
  const checked = $('premiumFieldForceSoldOut').checked;
  $('premiumForceReasonField').style.display = checked ? 'block' : 'none';
}

async function loadPremiumApps() {
  const list = $('premiumList');
  list.innerHTML = '<div class="premium-loading"><div class="premium-spinner"></div><span>Memuat aplikasi premium...</span></div>';
  try {
    const data = await sb(PREMIUM_TABLE + '?select=*&order=sort_order.asc,id.asc');
    state.premium = data || [];
    $('premiumCountBadge').textContent = state.premium.length;
    renderPremiumList();
  } catch (err) {
    list.innerHTML = '<div class="premium-empty"><i class="ri-error-warning-line"></i><p>Gagal memuat: ' + escapeHtml(err.message) + '</p></div>';
    showToast('Gagal memuat aplikasi premium', 'error');
  }
}

function renderPremiumList() {
  const list = $('premiumList');
  if (state.premium.length === 0) {
    list.innerHTML = `
      <div class="premium-empty">
        <i class="ri-vip-crown-line"></i>
        <p>Belum ada aplikasi premium</p>
        <span>Klik "Tambah Aplikasi" untuk mulai</span>
      </div>
    `;
    return;
  }

  list.innerHTML = state.premium.map(item => {
    const statusMeta = {
      available: { label: 'Tersedia', color: '#10b981', bg: '#d1fae5', icon: 'ri-checkbox-circle-fill' },
      sold_out: { label: 'Habis', color: '#ef4444', bg: '#fee2e2', icon: 'ri-close-circle-fill' },
      coming_soon: { label: 'Segera', color: '#f59e0b', bg: '#fef3c7', icon: 'ri-time-fill' }
    }[item.status] || { label: item.status, color: '#64748b', bg: '#f1f5f9', icon: 'ri-question-fill' };

    const isForce = item.force_sold_out === true;
    const isInactive = item.is_active === false;

    let indicatorHtml = '';
    if (isForce) indicatorHtml += `<div class="premium-indicator force"><i class="ri-lock-2-fill"></i> Force Sold Out</div>`;
    if (isInactive) indicatorHtml += `<div class="premium-indicator inactive"><i class="ri-eye-off-fill"></i> Disembunyikan</div>`;

    const logo = item.logo_url || '';
    const logoHtml = logo
      ? `<img src="${escapeHtml(logo)}" alt="${escapeHtml(item.name)}" onerror="this.style.display='none';this.parentElement.innerHTML='<i class=\\'ri-apps-line\\'></i>'" />`
      : `<i class="ri-apps-line"></i>`;

    const cacheBadgeId = 'cacheBadgePremium_' + item.id;

    return `
      <div class="premium-card ${isForce ? 'is-force' : ''} ${isInactive ? 'is-inactive' : ''}" data-id="${item.id}">
        <div class="premium-card-header">
          <div class="premium-logo">${logoHtml}</div>
          <div class="premium-card-info">
            <div class="premium-name">${escapeHtml(item.name || '-')}</div>
            <div class="premium-desc">${escapeHtml(item.description || '-')}</div>
            <div class="cache-status-badge" id="${cacheBadgeId}" data-url="${escapeHtml(logo)}"></div>
          </div>
          <div class="premium-card-actions">
            <button class="premium-action-btn edit" data-action="edit-premium" data-id="${item.id}" title="Edit"><i class="ri-edit-line"></i></button>
            <button class="premium-action-btn delete" data-action="delete-premium" data-id="${item.id}" title="Hapus"><i class="ri-delete-bin-line"></i></button>
          </div>
        </div>
        <div class="premium-card-body">
          <div class="premium-meta-row">
            <span class="premium-status-pill" style="color:${statusMeta.color};background:${statusMeta.bg};border-color:${statusMeta.color}33;">
              <i class="${statusMeta.icon}"></i>${statusMeta.label}
            </span>
            <span class="premium-meta-tag"><i class="ri-hashtag"></i>${escapeHtml(item.premku_id)}</span>
            <span class="premium-meta-tag"><i class="ri-sort-asc"></i>${escapeHtml(item.sort_order)}</span>
          </div>
          <div class="premium-price-row">
            <div class="premium-price-block">
              <span class="premium-price-label">Jual</span>
              <span class="premium-price-value">${formatPrice(item.harga_jual)}</span>
            </div>
            <div class="premium-price-block modal">
              <span class="premium-price-label">Modal</span>
              <span class="premium-price-value modal">${formatPrice(item.harga_modal)}</span>
            </div>
          </div>
          ${indicatorHtml ? `<div class="premium-indicators">${indicatorHtml}</div>` : ''}
        </div>
        <label class="premium-quick-force">
          <div class="premium-quick-force-left">
            <i class="ri-shield-keyhole-line"></i>
            <span>Force Sold Out</span>
          </div>
          <input type="checkbox" class="premium-force-toggle" data-id="${item.id}" ${isForce ? 'checked' : ''}>
        </label>
      </div>
    `;
  }).join('');

  list.querySelectorAll('[data-action="edit-premium"]').forEach(btn => {
    btn.addEventListener('click', () => handleEditPremium(Number(btn.dataset.id)));
  });
  list.querySelectorAll('[data-action="delete-premium"]').forEach(btn => {
    btn.addEventListener('click', () => handleDeletePremium(Number(btn.dataset.id)));
  });
  list.querySelectorAll('.premium-force-toggle').forEach(cb => {
    cb.addEventListener('change', () => handleQuickForceToggle(Number(cb.dataset.id), cb.checked));
  });
  isiCacheBadgeDiList(list);
}

async function handleQuickForceToggle(id, checked) {
  try {
    await sb(PREMIUM_TABLE + '?id=eq.' + id, {
      method: 'PATCH',
      body: JSON.stringify({ force_sold_out: checked, updated_at: new Date().toISOString() })
    });
    showToast(checked ? 'Pembelian ditutup (Force Sold Out ON)' : 'Pembelian dibuka kembali', 'success');
    await loadPremiumApps();
  } catch (err) {
    showToast('Gagal ubah: ' + err.message, 'error');
    await loadPremiumApps();
  }
}

async function handleDeletePremium(id) {
  if (!confirm('Hapus aplikasi premium ini?')) return;
  try {
    await sb(PREMIUM_TABLE + '?id=eq.' + id, { method: 'DELETE' });
    showToast('Aplikasi dihapus', 'success');
    await loadPremiumApps();
  } catch (err) {
    showToast('Gagal hapus: ' + err.message, 'error');
  }
}

function handleEditPremium(id) {
  const item = state.premium.find(d => d.id === id);
  if (!item) return;
  state.editingPremiumId = id;
  fillPremiumForm(item);
  openPremiumSheet();
}

async function uploadPremiumLogoIfAny() {
  if (!state.premiumLogoFile) return null;

  const file = state.premiumLogoFile;
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
  const fileName = `logo_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const uploadUrl = SUPABASE_URL + '/storage/v1/object/' + PREMIUM_BUCKET + '/' + fileName;

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', uploadUrl, true);
    xhr.setRequestHeader('apikey', SUPABASE_KEY);
    xhr.setRequestHeader('Authorization', 'Bearer ' + SUPABASE_KEY);
    xhr.setRequestHeader('Content-Type', file.type || 'image/jpeg');
    xhr.setRequestHeader('x-upsert', 'true');
xhr.setRequestHeader('cache-control', 'public, max-age=31536000, immutable');

xhr.onload = function() {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(SUPABASE_URL + '/storage/v1/object/public/' + PREMIUM_BUCKET + '/' + fileName);
      } else {
        reject(new Error('Upload gagal (' + xhr.status + '): ' + xhr.responseText));
      }
    };
    xhr.onerror = function() { reject(new Error('Network error upload')); };
    xhr.ontimeout = function() { reject(new Error('Timeout upload')); };
    xhr.send(file);
  });
}

async function savePremium() {
  const name = $('premiumFieldName').value.trim();
  const description = $('premiumFieldDescription').value.trim();
  const logo_url = $('premiumFieldLogoUrl').value.trim();
  const premku_id = Number($('premiumFieldPremkuId').value);
  const sort_order = Number($('premiumFieldSortOrder').value) || 0;
  const harga_jual = Number($('premiumFieldHargaJual').value);
  const harga_modal = Number($('premiumFieldHargaModal').value) || 0;
  const status = $('premiumFieldStatus').value;
  const is_active = $('premiumFieldIsActive').value === 'true';
  const force_sold_out = $('premiumFieldForceSoldOut').checked;
  const force_sold_out_reason = $('premiumFieldForceReason').value.trim();

  if (!name) return showToast('Nama aplikasi wajib diisi', 'error');
  if (!premku_id || premku_id < 1) return showToast('Premku ID wajib diisi', 'error');
  if (isNaN(harga_jual) || harga_jual < 0) return showToast('Harga jual tidak valid', 'error');
  if (isNaN(harga_modal) || harga_modal < 0) return showToast('Harga modal tidak valid', 'error');
  if (force_sold_out && !force_sold_out_reason) return showToast('Alasan force sold out wajib diisi', 'error');

  const btn = $('savePremiumBtn');
  btn.disabled = true;
  const originalHtml = btn.innerHTML;

  let uploadedLogoUrl = logo_url;

  if (state.premiumLogoFile) {
    try {
      btn.innerHTML = '<i class="ri-loader-4-line"></i> Upload logo...';
      uploadedLogoUrl = await uploadPremiumLogoIfAny();
    } catch (uploadErr) {
      showToast('Upload logo gagal: ' + uploadErr.message, 'error');
      btn.disabled = false;
      btn.innerHTML = originalHtml;
      return;
    }
  }

  const payload = {
    name,
    description,
    logo_url: uploadedLogoUrl || '',
    premku_id,
    sort_order,
    harga_jual,
    harga_modal,
    status,
    is_active,
    force_sold_out,
    force_sold_out_reason: force_sold_out ? force_sold_out_reason : '',
    updated_at: new Date().toISOString()
  };

  try {
    btn.innerHTML = '<i class="ri-loader-4-line"></i> Menyimpan...';

    if (state.editingPremiumId) {
      await sb(PREMIUM_TABLE + '?id=eq.' + state.editingPremiumId, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
      showToast('Aplikasi diperbarui', 'success');
    } else {
      await sb(PREMIUM_TABLE, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      showToast('Aplikasi ditambahkan', 'success');
    }

    resetPremiumLogoState();
    closePremiumSheet();
    await loadPremiumApps();
  } catch (err) {
    showToast('Gagal simpan: ' + (err.message || 'unknown'), 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalHtml;
  }
}

/* ============ PRODUK ============ */
const PRODUK_SUPABASE_URL = 'https://jpzeirjjuewlvbqjlkty.supabase.co';
const PRODUK_SUPABASE_KEY = 'sb_publishable_jPYXfcEodW3wLV2Gp8-9bA_-v9kzf1V';
const PRODUK_TABLE = 'products';
const EBOOK_TABLE = 'ebook_products';
const EBOOK_BUCKET = 'ebook-logos';
const PRODUK_BUCKET = 'products';
const TIPE_CUSTOM_TABLE = 'produk_tipe_custom';

const APPBUG_TABLE_PRODUCTS = 'app_products';
const APPBUG_TABLE_VARIANTS = 'app_product_variants';
const APPBUG_BUCKET = 'app-logos';



async function sbProduk(path, options = {}) {
  const res = await fetch(PRODUK_SUPABASE_URL + '/rest/v1/' + path, {
    ...options,
    headers: {
      'apikey': PRODUK_SUPABASE_KEY,
      'Authorization': 'Bearer ' + PRODUK_SUPABASE_KEY,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation',
      ...(options.headers || {})
    }
  });
  if (!res.ok) throw new Error(await res.text());
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

async function fetchTipeCustom() {
  try {
    const data = await sbProduk(TIPE_CUSTOM_TABLE + '?select=*&is_active=eq.true&order=urutan.asc,nama_tipe.asc');
    return Array.isArray(data) ? data : [];
  } catch (e) {
    console.error('Fetch tipe custom gagal:', e);
    return [];
  }
}

async function loadTipeCustomToDropdown() {
  const select = $('produkFieldTipe');
  if (!select) return;
  const current = select.value;
  const list = await fetchTipeCustom();
  select.innerHTML = '<option value="">-- Pilih Tipe --</option>' +
    list.map(t => '<option value="' + t.nama_tipe + '">' + t.label + '</option>').join('');
  if (current) select.value = current;
}

function openTipeCustomSheet() {
  $('overlay').classList.add('show');
  $('tipeCustomSheet').classList.add('show');
  document.body.style.overflow = 'hidden';
  $('tipeCustomKey').value = '';
  $('tipeCustomLabel').value = '';
  $('tipeCustomHandler').value = 'wa';
  $('tipeCustomUrutan').value = '0';
  $('tipeCustomStatus').textContent = '';
  $('tipeCustomStatus').style.color = '';
  renderHandlerConfig();
}

function closeTipeCustomSheet() {
  $('overlay').classList.remove('show');
  $('tipeCustomSheet').classList.remove('show');
  document.body.style.overflow = '';
}

async function saveTipeCustom() {
  const key = ($('tipeCustomKey').value || '').toLowerCase().trim().replace(/\s+/g, '_');
  const label = ($('tipeCustomLabel').value || '').trim();
  const handler = $('tipeCustomHandler').value;
  const urutan = Number($('tipeCustomUrutan').value) || 0;
  const status = $('tipeCustomStatus');

  if (!key || !label) {
    status.textContent = 'Nama tipe dan label wajib diisi';
    status.style.color = '#ef4444';
    return;
  }

  const config = collectHandlerConfig();
  if (config === null) return;

  const btn = $('saveTipeCustomBtn');
  btn.disabled = true;
  const orig = btn.innerHTML;
  btn.innerHTML = '<i class="ri-loader-4-line"></i> Menyimpan...';

  try {
    await sbProduk(TIPE_CUSTOM_TABLE, {
      method: 'POST',
      body: JSON.stringify({
        nama_tipe: key,
        label: label,
        handler: handler,
        handler_config: config,
        urutan: urutan,
        is_active: true
      })
    });
    status.textContent = 'Berhasil ditambahkan!';
    status.style.color = '#10b981';
    await loadTipeCustomToDropdown();
    $('produkFieldTipe').value = key;
    setTimeout(() => closeTipeCustomSheet(), 800);
  } catch (err) {
    status.textContent = 'Gagal: ' + err.message;
    status.style.color = '#ef4444';
  } finally {
    btn.disabled = false;
    btn.innerHTML = orig;
  }
}

function renderHandlerConfig() {
  const handler = $('tipeCustomHandler').value;
  const wrap = $('handlerConfigFields');
  if (!wrap) return;
  wrap.innerHTML = '';

  if (handler === 'wa') {
    wrap.innerHTML = `
      <div class="field"><label><i class="ri-phone-line"></i> Nomor WhatsApp</label>
        <input type="tel" id="cfgWaNomor" placeholder="6283183469343" value="6283183469343"></div>
      <div class="field"><label><i class="ri-chat-line"></i> Template Pesan</label>
        <textarea id="cfgWaTemplate" rows="3">Halo admin, saya mau beli {nama_produk}\nUsername: {username}</textarea></div>
    `;
  } else if (handler === 'custom_url') {
    wrap.innerHTML = `
      <div class="field"><label><i class="ri-link"></i> URL Tujuan</label>
        <input type="url" id="cfgUrlTarget" placeholder="https://contoh.com/form"></div>
      <div class="field"><label><i class="ri-external-link-line"></i> Buka di</label>
        <select id="cfgUrlOpen"><option value="new_tab">Tab Baru</option><option value="same_tab">Tab Sama</option></select></div>
    `;
  } else if (handler === 'form_custom' || handler === 'form_api') {
    wrap.innerHTML = `
      <div class="field"><label><i class="ri-list-check"></i> Field Form (pisah koma)</label>
        <input type="text" id="cfgFormFields" placeholder="user_id, server_id"></div>
      <div class="field"><label><i class="ri-server-line"></i> Endpoint API (opsional)</label>
        <input type="url" id="cfgFormApi" placeholder="https://api.provider.com/order"></div>
      <div class="field"><label><i class="ri-code-line"></i> Method</label>
        <select id="cfgApiMethod"><option value="POST">POST</option><option value="GET">GET</option></select></div>
      <div class="field"><label><i class="ri-key-line"></i> API Key (opsional)</label>
        <input type="text" id="cfgApiKey" placeholder="x-api-key value"></div>
      <div class="field"><label><i class="ri-braces-line"></i> Payload Template JSON</label>
        <textarea id="cfgApiPayload" rows="4" placeholder='{"action":"order","user_id":"{user_id}","produk_id":"{produk_id}"}'></textarea></div>
      <div class="field"><label><i class="ri-whatsapp-line"></i> Nomor WA Fallback</label>
        <input type="tel" id="cfgWaNomor" placeholder="6283183469343" value="6283183469343"></div>
      <div class="field"><label><i class="ri-chat-line"></i> Template WA Fallback</label>
        <textarea id="cfgWaTemplate" rows="3">Order {produk_nama}\nUsername: {username}</textarea></div>
    `;
  } else if (handler === 'api_custom') {
    wrap.innerHTML = `
      <div class="field"><label><i class="ri-server-line"></i> Endpoint API</label>
        <input type="url" id="cfgApiEndpoint" placeholder="https://api.provider.com/order"></div>
      <div class="field"><label><i class="ri-code-line"></i> Method</label>
        <select id="cfgApiMethod"><option value="POST">POST</option><option value="GET">GET</option></select></div>
      <div class="field"><label><i class="ri-key-line"></i> API Key (opsional)</label>
        <input type="text" id="cfgApiKey" placeholder="x-api-key value"></div>
    `;
  } else if (handler === 'suntik') {
    wrap.innerHTML = `
      <div class="field"><label><i class="ri-filter-line"></i> Filter Kategori (opsional)</label>
        <input type="text" id="cfgSuntikKategori" placeholder="tiktok / instagram / all" value="all"></div>
    `;
  } else if (handler === 'instan' || handler === 'premium') {
    wrap.innerHTML = '<div class="hint-text" style="padding:10px; background:var(--surface-2); border-radius:8px;"><i class="ri-information-line"></i> Handler ini tidak butuh config tambahan.</div>';
  }
}

function collectHandlerConfig() {
  const handler = $('tipeCustomHandler').value;
  const config = {};

  if (handler === 'wa') {
    config.nomor = $('cfgWaNomor')?.value.trim() || '6283183469343';
    config.template = $('cfgWaTemplate')?.value.trim() || '';
  } else if (handler === 'custom_url') {
    config.url = $('cfgUrlTarget')?.value.trim() || '';
    config.open = $('cfgUrlOpen')?.value || 'new_tab';
  } else if (handler === 'form_custom' || handler === 'form_api') {
    const fieldsRaw = $('cfgFormFields')?.value || '';
    config.fields = fieldsRaw.split(',').map(f => f.trim()).filter(Boolean);

    const endpoint = $('cfgFormApi')?.value.trim() || '';
    const apiKey = $('cfgApiKey')?.value.trim() || '';
    const method = $('cfgApiMethod')?.value || 'POST';
    const payloadRaw = $('cfgApiPayload')?.value.trim() || '';

    let payload = {};
    if (payloadRaw) {
      try {
        payload = JSON.parse(payloadRaw);
      } catch (e) {
        $('tipeCustomStatus').textContent = 'Payload JSON tidak valid';
        $('tipeCustomStatus').style.color = '#ef4444';
        return null;
      }
    }

    if (handler === 'form_api') {
      config.api = { endpoint, method, api_key: apiKey, payload_template: payload };
      config.fallback_wa = {
        nomor: $('cfgWaNomor')?.value.trim() || '6283183469343',
        template: $('cfgWaTemplate')?.value.trim() || ''
      };
    } else {
      config.api = endpoint;
    }
  } else if (handler === 'api_custom') {
    config.endpoint = $('cfgApiEndpoint')?.value.trim() || '';
    config.method = $('cfgApiMethod')?.value || 'POST';
    config.api_key = $('cfgApiKey')?.value.trim() || '';
  } else if (handler === 'suntik') {
    config.kategori = $('cfgSuntikKategori')?.value.trim() || 'all';
  }

  return config;
}

function setProdukLogoPreview(src) {
  const preview = $('produkLogoPreview');
  if (!preview) return;
  if (src) {
    preview.innerHTML = `<img src="${escapeHtml(src)}" alt="Logo" onerror="this.style.display='none';this.parentElement.innerHTML='<i class=\\'ri-image-line\\'></i>'" />`;
    preview.classList.add('has-image');
  } else {
    preview.innerHTML = `<i class="ri-image-line"></i>`;
    preview.classList.remove('has-image');
  }
}

function resetProdukLogoState() {
  state.produkLogoFile = null;
  state.produkLogoPreviewUrl = null;
  const fileInput = $('produkLogoFile');
  if (fileInput) fileInput.value = '';
  setProdukLogoPreview(null);
}

function setProdukLogoPreviewFromUrl(url) {
  state.produkLogoFile = null;
  state.produkLogoPreviewUrl = null;
  const fileInput = $('produkLogoFile');
  if (fileInput) fileInput.value = '';
  setProdukLogoPreview(url || null);
}

function initProdukLogoUploader() {
  const uploadBtn = $('produkLogoUploadBtn');
  const fileInput = $('produkLogoFile');
  const preview = $('produkLogoPreview');
  const urlInput = $('produkFieldLogoUrl');

  if (!uploadBtn || !fileInput || !preview || !urlInput) return;
  if (uploadBtn.dataset._bound === '1') return;
  uploadBtn.dataset._bound = '1';

  uploadBtn.addEventListener('click', (e) => {
    e.preventDefault();
    fileInput.click();
  });

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast('Ukuran maks 2MB', 'error');
      fileInput.value = '';
      return;
    }
    if (!file.type.match('image.*')) {
      showToast('File harus gambar', 'error');
      fileInput.value = '';
      return;
    }
    state.produkLogoFile = file;
    const reader = new FileReader();
    reader.onload = (ev) => {
      state.produkLogoPreviewUrl = ev.target.result;
      setProdukLogoPreview(ev.target.result);
      urlInput.value = '';
      showToast('Logo siap diupload');
    };
    reader.readAsDataURL(file);
  });

  urlInput.addEventListener('input', (e) => {
    if (state.produkLogoFile) return;
    const val = e.target.value.trim();
    setProdukLogoPreview(val || null);
  });
}

async function uploadProdukLogoIfAny() {
  if (!state.produkLogoFile) return null;
  const file = state.produkLogoFile;
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
  const fileName = `produk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const uploadUrl = PRODUK_SUPABASE_URL + '/storage/v1/object/' + PRODUK_BUCKET + '/' + fileName;

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', uploadUrl, true);
    xhr.setRequestHeader('apikey', PRODUK_SUPABASE_KEY);
    xhr.setRequestHeader('Authorization', 'Bearer ' + PRODUK_SUPABASE_KEY);
    xhr.setRequestHeader('Content-Type', file.type || 'image/jpeg');
    xhr.setRequestHeader('x-upsert', 'true');
xhr.setRequestHeader('cache-control', 'public, max-age=31536000, immutable');

xhr.onload = function() {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(PRODUK_SUPABASE_URL + '/storage/v1/object/public/' + PRODUK_BUCKET + '/' + fileName);
      } else {
        reject(new Error('Upload gagal (' + xhr.status + '): ' + xhr.responseText));
      }
    };
    xhr.onerror = function () { reject(new Error('Network error upload')); };
    xhr.ontimeout = function () { reject(new Error('Timeout upload')); };
    xhr.send(file);
  });
}

function openProdukSheet() {
  $('overlay').classList.add('show');
  $('produkSheet').classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeProdukSheet() {
  $('overlay').classList.remove('show');
  $('produkSheet').classList.remove('show');
  document.body.style.overflow = '';
  state.editingProdukId = null;
}

function fillProdukForm(item) {
  $('produkFieldId').value = item.id;
  $('produkFieldName').value = item.nama || '';
  $('produkFieldHarga').value = item.harga || '';
  $('produkFieldDeskripsi').value = item.deskripsi || '';
  $('produkFieldTipe').value = item.tipe || '';
  $('produkFieldKonten').value = item.konten || '';
  $('produkFieldPesanWa').value = item.pesan_wa || '';
  $('produkFieldStatus').value = item.status || 'ready';
  $('produkFieldDiskon').value = item.diskon || '';
  $('produkFieldUrutan').value = item.urutan != null ? item.urutan : '';
  $('produkFieldLogoUrl').value = item.logo_url || '';
  $('produkDiskonField').style.display = item.status === 'diskon' ? 'block' : 'none';
  $('produkKontenField').style.display = item.tipe === 'instan' ? 'block' : 'none';
  $('produkPesanWaField').style.display = item.tipe === 'admin' ? 'block' : 'none';
  $('produkSheetTitle').textContent = 'Edit Produk';
  setProdukLogoPreviewFromUrl(item.logo_url || null);
}

function toggleProdukTipeFields() {
  const tipe = $('produkFieldTipe').value;
  $('produkKontenField').style.display = tipe === 'instan' ? 'block' : 'none';
  $('produkPesanWaField').style.display = tipe === 'admin' ? 'block' : 'none';
}

function toggleProdukDiskonField() {
  const status = $('produkFieldStatus').value;
  $('produkDiskonField').style.display = status === 'diskon' ? 'block' : 'none';
}

async function loadProdukList() {
  const list = $('produkList');
  list.innerHTML = '<div class="premium-loading"><div class="premium-spinner"></div><span>Memuat produk...</span></div>';
  try {
    const data = await sbProduk(PRODUK_TABLE + '?select=*&order=urutan.asc');
    state.produk = data || [];
    $('produkCountBadge').textContent = state.produk.length;
    renderProdukList();
  } catch (err) {
    list.innerHTML = '<div class="premium-empty"><i class="ri-error-warning-line"></i><p>Gagal memuat: ' + escapeHtml(err.message) + '</p></div>';
    showToast('Gagal memuat produk', 'error');
  }
}


function renderProdukList() {
  const list = $('produkList');
  if (state.produk.length === 0) {
    list.innerHTML = `
      <div class="premium-empty">
        <i class="ri-shopping-bag-3-line"></i>
        <p>Belum ada produk</p>
        <span>Klik "Tambah Produk" untuk mulai</span>
      </div>
    `;
    return;
  }

  list.innerHTML = state.produk.map(item => {
    const statusMeta = {
      ready: { label: 'Ready', color: '#10b981', bg: '#d1fae5', icon: 'ri-checkbox-circle-fill' },
      sold_out: { label: 'Sold Out', color: '#ef4444', bg: '#fee2e2', icon: 'ri-close-circle-fill' },
      coming_soon: { label: 'Coming Soon', color: '#f59e0b', bg: '#fef3c7', icon: 'ri-time-fill' },
      diskon: { label: 'Diskon', color: '#8b5cf6', bg: '#ede9fe', icon: 'ri-price-tag-3-fill' }
    }[item.status] || { label: item.status, color: '#64748b', bg: '#f1f5f9', icon: 'ri-question-fill' };

    const tipeRaw = (item.tipe || 'instan').toLowerCase().trim();
    const tipeLabel = tipeRaw.charAt(0).toUpperCase() + tipeRaw.slice(1);
    const tipeIcon = tipeRaw === 'admin' ? 'ri-whatsapp-line'
      : (tipeRaw === 'instan' ? 'ri-flashlight-fill'
      : (tipeRaw === 'suntik' ? 'ri-share-line'
      : (tipeRaw === 'premium' ? 'ri-vip-crown-line' : 'ri-price-tag-3-line')));
    const tipe = tipeRaw;

    const hargaAsli = Number(item.harga) || 0;
    const diskon = Number(item.diskon) || 0;
    const hargaFinal = (item.status === 'diskon' && diskon > 0)
      ? Math.round(hargaAsli * (1 - diskon / 100))
      : hargaAsli;
    const hargaCoret = (item.status === 'diskon' && diskon > 0)
      ? `<span class="produk-harga-coret">${formatPrice(hargaAsli)}</span>`
      : '';

    const logo = item.logo_url || '';
    const logoHtml = logo
      ? `<img src="${escapeHtml(logo)}" alt="${escapeHtml(item.nama)}" onerror="this.style.display='none';this.parentElement.innerHTML='<i class=\\'ri-shopping-bag-3-line\\'></i>'" />`
      : `<i class="ri-shopping-bag-3-line"></i>`;

    const cacheBadgeId = 'cacheBadge_' + item.id;

    return `
      <div class="premium-card produk-card" data-id="${item.id}">
        <div class="premium-card-header">
          <div class="premium-logo">${logoHtml}</div>
          <div class="premium-card-info">
            <div class="premium-name">${escapeHtml(item.nama || '-')}</div>
            <div class="premium-desc">${escapeHtml(item.deskripsi || '-')}</div>
            <div class="cache-status-badge" id="${cacheBadgeId}" data-url="${escapeHtml(logo)}"></div>
          </div>
          <div class="premium-card-actions">
            <button class="premium-action-btn edit" data-action="edit-produk" data-id="${item.id}" title="Edit"><i class="ri-edit-line"></i></button>
            <button class="premium-action-btn delete" data-action="delete-produk" data-id="${item.id}" title="Hapus"><i class="ri-delete-bin-line"></i></button>
          </div>
        </div>
        <div class="premium-card-body">
          <div class="premium-meta-row">
            <span class="premium-status-pill" style="color:${statusMeta.color};background:${statusMeta.bg};border-color:${statusMeta.color}33;">
              <i class="${statusMeta.icon}"></i>${statusMeta.label}
            </span>
            <span class="produk-tipe-pill ${tipe}"><i class="${tipeIcon}"></i>${tipeLabel}</span>
            <span class="premium-meta-tag" style="background:#fef3c7;border-color:#b45309;color:#b45309;"><i class="ri-sort-asc"></i>No. ${escapeHtml(item.urutan != null ? item.urutan : '-')}</span>
          </div>
          <div class="premium-price-row">
            <div class="premium-price-block">
              <span class="premium-price-label">Harga</span>
              <span class="premium-price-value produk-harga-final">
                ${formatPrice(hargaFinal)}${hargaCoret}
              </span>
            </div>
            ${diskon > 0 && item.status === 'diskon' ? `
            <div class="premium-price-block modal">
              <span class="premium-price-label">Diskon</span>
              <span class="premium-price-value modal">${diskon}%</span>
            </div>` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');

  list.querySelectorAll('[data-action="edit-produk"]').forEach(btn => {
    btn.addEventListener('click', () => handleEditProduk(btn.dataset.id));
  });
  list.querySelectorAll('[data-action="delete-produk"]').forEach(btn => {
    btn.addEventListener('click', () => handleDeleteProduk(btn.dataset.id));
  });
  isiCacheBadgeDiList(list);
}



async function handleDeleteProduk(id) {
  if (!confirm('Hapus produk ini?')) return;
  try {
    await sbProduk(PRODUK_TABLE + '?id=eq.' + id, { method: 'DELETE' });
    showToast('Produk dihapus', 'success');
    await loadProdukList();
  } catch (err) {
    showToast('Gagal hapus: ' + err.message, 'error');
  }
}

function handleEditProduk(id) {
  const item = state.produk.find(d => d.id === id);
  if (!item) return;
  state.editingProdukId = id;
  fillProdukForm(item);
  openProdukSheet();
}

async function saveProduk() {
  const nama = $('produkFieldName').value.trim();
  const harga = Number($('produkFieldHarga').value);
  const deskripsi = $('produkFieldDeskripsi').value.trim();
  const tipe = $('produkFieldTipe').value;
  const konten = $('produkFieldKonten').value.trim();
  const pesan_wa = $('produkFieldPesanWa').value.trim();
  const status = $('produkFieldStatus').value;
  const diskon = Number($('produkFieldDiskon').value) || 0;
  const urutanInput = $('produkFieldUrutan').value.trim();
  const logo_url = $('produkFieldLogoUrl').value.trim();

  if (!nama) return showToast('Nama produk wajib diisi', 'error');
  if (isNaN(harga) || harga < 0) return showToast('Harga tidak valid', 'error');
  if (status === 'diskon' && (diskon < 1 || diskon > 100)) return showToast('Diskon 1-100%', 'error');
  if (tipe === 'instan' && !konten) return showToast('Konten wajib untuk tipe instan', 'error');
  if (tipe === 'admin' && !pesan_wa) return showToast('Pesan WA wajib untuk tipe admin', 'error');

  const btn = $('saveProdukBtn');
  btn.disabled = true;
  const originalHtml = btn.innerHTML;

  let uploadedLogoUrl = logo_url;

  if (state.produkLogoFile) {
    try {
      btn.innerHTML = '<i class="ri-loader-4-line"></i> Upload logo...';
      uploadedLogoUrl = await uploadProdukLogoIfAny();
    } catch (uploadErr) {
      showToast('Upload logo gagal: ' + uploadErr.message, 'error');
      btn.disabled = false;
      btn.innerHTML = originalHtml;
      return;
    }
  }

  const payload = {
    nama,
    harga,
    deskripsi,
    tipe,
    konten: tipe === 'instan' ? konten : '',
    pesan_wa: tipe === 'admin' ? pesan_wa : '',
    status,
    diskon: status === 'diskon' ? diskon : 0,
    logo_url: uploadedLogoUrl || ''
  };

  try {
    btn.innerHTML = '<i class="ri-loader-4-line"></i> Menyimpan...';

    if (state.editingProdukId) {
      const oldItem = state.produk.find(d => d.id === state.editingProdukId);
      const oldUrutan = oldItem ? Number(oldItem.urutan) : null;
      const newUrutan = urutanInput ? Number(urutanInput) : null;

      await sbProduk(PRODUK_TABLE + '?id=eq.' + state.editingProdukId, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });

      if (newUrutan && newUrutan !== oldUrutan) {
        await sbProduk('rpc/pindah_urutan_produk', {
          method: 'POST',
          body: JSON.stringify({ p_id: state.editingProdukId, p_urutan_baru: newUrutan })
        });
      }

      showToast('Produk diperbarui', 'success');
    } else {
      if (urutanInput) {
        payload.urutan = Number(urutanInput);
      }
      await sbProduk(PRODUK_TABLE, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      showToast('Produk ditambahkan', 'success');
    }

    resetProdukLogoState();
    closeProdukSheet();
    await loadProdukList();
  } catch (err) {
    showToast('Gagal simpan: ' + (err.message || 'unknown'), 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalHtml;
  }
}



function openEbookSheet() {
  $('overlay').classList.add('show');
  $('ebookSheet').classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeEbookSheet() {
  $('overlay').classList.remove('show');
  $('ebookSheet').classList.remove('show');
  document.body.style.overflow = '';
  state.editingEbookId = null;
}

function setEbookLogoPreview(src) {
  const preview = $('ebookLogoPreview');
  if (!preview) return;
  if (src) {
    preview.innerHTML = '<img src="' + escapeHtml(src) + '" alt="Logo" onerror="this.style.display=\'none\';this.parentElement.innerHTML=\'<i class=\\\'ri-image-line\\\'></i>\'" />';
    preview.classList.add('has-image');
  } else {
    preview.innerHTML = '<i class="ri-image-line"></i>';
    preview.classList.remove('has-image');
  }
}

function resetEbookLogoState() {
  state.ebookLogoFile = null;
  state.ebookLogoPreviewUrl = null;
  const fileInput = $('ebookLogoFile');
  if (fileInput) fileInput.value = '';
  setEbookLogoPreview(null);
}

function initEbookLogoUploader() {
  const btn = $('ebookLogoUploadBtn');
  const fileInput = $('ebookLogoFile');
  const urlInput = $('ebookFieldLogoUrl');
  if (!btn || !fileInput) return;

  btn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast('Ukuran logo maksimal 2MB', 'error');
      fileInput.value = '';
      return;
    }
    state.ebookLogoFile = file;
    const url = URL.createObjectURL(file);
    state.ebookLogoPreviewUrl = url;
    setEbookLogoPreview(url);
  });

  if (urlInput) {
    urlInput.addEventListener('input', () => {
      if (!state.ebookLogoFile) setEbookLogoPreview(urlInput.value.trim() || null);
    });
  }
}

async function uploadEbookLogoIfAny() {
  if (!state.ebookLogoFile) return ($('ebookFieldLogoUrl').value || '').trim();
  const file = state.ebookLogoFile;
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
  const fileName = 'ebook-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
  const uploadUrl = PRODUK_SUPABASE_URL + '/storage/v1/object/' + EBOOK_BUCKET + '/' + fileName;
  const res = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      apikey: PRODUK_SUPABASE_KEY,
      Authorization: 'Bearer ' + PRODUK_SUPABASE_KEY,
      'Content-Type': file.type || 'image/jpeg',
      'x-upsert': 'true',
      'cache-control': 'public, max-age=31536000, immutable'
    },
    body: file
  });
  if (!res.ok) throw new Error(await res.text());
  return PRODUK_SUPABASE_URL + '/storage/v1/object/public/' + EBOOK_BUCKET + '/' + fileName;
}

function addEbookLinkRow(nama, url) {
  const list = $('ebookLinksList');
  if (!list) return;
  const row = document.createElement('div');
  row.className = 'polling-option-row';
  row.style.marginBottom = '8px';
  row.innerHTML =
    '<input type="text" class="ebook-link-nama" placeholder="Nama file / label" value="' + escapeHtml(nama || '') + '">' +
    '<input type="text" class="ebook-link-url" placeholder="https://link-download.com/file" value="' + escapeHtml(url || '') + '">' +
    '<button type="button" class="po-remove"><i class="ri-delete-bin-line"></i></button>';
  row.querySelector('.po-remove').addEventListener('click', function() { row.remove(); });
  list.appendChild(row);
}

function getEbookLinks() {
  const rows = document.querySelectorAll('#ebookLinksList .polling-option-row');
  const result = [];
  rows.forEach(function(r) {
    const nama = (r.querySelector('.ebook-link-nama').value || '').trim();
    const url = (r.querySelector('.ebook-link-url').value || '').trim();
    if (nama && url) result.push({ nama: nama, url: url });
  });
  return result;
}

function resetEbookForm() {
  $('ebookFieldId').value = '';
  $('ebookFieldNama').value = '';
  $('ebookFieldDeskripsi').value = '';
  $('ebookFieldHarga').value = '';
  $('ebookFieldStatus').value = 'ready';
  $('ebookFieldIsActive').value = 'true';
  $('ebookFieldSortOrder').value = '0';
  $('ebookFieldLogoUrl').value = '';
  $('ebookLinksList').innerHTML = '';
  addEbookLinkRow('', '');
  resetEbookLogoState();
  $('ebookSheetTitle').textContent = 'Tambah Ebook';
}

function fillEbookForm(item) {
  $('ebookFieldId').value = item.id;
  $('ebookFieldNama').value = item.nama || '';
  $('ebookFieldDeskripsi').value = item.deskripsi || '';
  $('ebookFieldHarga').value = item.harga != null ? item.harga : '';
  $('ebookFieldStatus').value = item.status || 'ready';
  $('ebookFieldIsActive').value = item.is_active === false ? 'false' : 'true';
  $('ebookFieldSortOrder').value = item.sort_order != null ? item.sort_order : 0;
  $('ebookFieldLogoUrl').value = item.logo_url || '';
  setEbookLogoPreview(item.logo_url || null);
  $('ebookLinksList').innerHTML = '';
  const links = Array.isArray(item.links) ? item.links : [];
  if (links.length === 0) addEbookLinkRow('', '');
  else links.forEach(function(l) { addEbookLinkRow(l.nama || '', l.url || ''); });
  $('ebookSheetTitle').textContent = 'Edit Ebook';
}

async function loadEbookList() {
  const list = $('ebookList');
  if (!list) return;
  list.innerHTML = '<div class="premium-loading"><div class="premium-spinner"></div><span>Memuat ebook...</span></div>';
  try {
    const data = await sbProduk(EBOOK_TABLE + '?select=*&order=sort_order.asc,created_at.desc');
    state.ebook = data || [];
    const badge = $('ebookCountBadge');
    if (badge) badge.textContent = state.ebook.length;
    renderEbookList();
  } catch (err) {
    list.innerHTML = '<div class="empty"><i class="ri-error-warning-line"></i><p>Gagal memuat: ' + escapeHtml(err.message) + '</p></div>';
  }
}

function renderEbookList() {
  const list = $('ebookList');
  if (!list) return;
  if (!state.ebook.length) {
    list.innerHTML = '<div class="empty"><i class="ri-book-open-line"></i><p>Belum ada ebook</p></div>';
    return;
  }

  const statusMap = {
    ready: { label: 'Ready', color: '#15803d', bg: '#dcfce7', icon: 'ri-checkbox-circle-line' },
    coming_soon: { label: 'Coming Soon', color: '#6d28d9', bg: '#ede9fe', icon: 'ri-time-line' },
    sold_out: { label: 'Sold Out', color: '#b91c1c', bg: '#fee2e2', icon: 'ri-close-circle-line' }
  };

  list.innerHTML = state.ebook.map(function(item) {
    const st = statusMap[item.status] || statusMap.ready;
    const active = item.is_active !== false;
    const links = Array.isArray(item.links) ? item.links : [];
    const logo = item.logo_url || '';
    const logoHtml = logo
      ? '<img src="' + escapeHtml(logo) + '" alt="" onerror="this.style.display=\'none\';this.parentElement.innerHTML=\'<i class=\\\'ri-book-open-line\\\'></i>\'" />'
      : '<i class="ri-book-open-line"></i>';

    const cacheBadgeId = 'cacheBadgeEbook_' + item.id;

    return (
      '<div class="premium-card produk-card" data-id="' + item.id + '">' +
        '<div class="premium-card-header">' +
          '<div class="premium-logo">' + logoHtml + '</div>' +
          '<div class="premium-card-info">' +
            '<div class="premium-name">' + escapeHtml(item.nama || '-') + '</div>' +
            '<div class="premium-desc">' + escapeHtml(item.deskripsi || '-') + '</div>' +
            '<div class="cache-status-badge" id="' + cacheBadgeId + '" data-url="' + escapeHtml(logo) + '"></div>' +
          '</div>' +
          '<div class="premium-card-actions">' +
            '<button class="premium-action-btn edit" data-action="edit-ebook" data-id="' + item.id + '" title="Edit"><i class="ri-edit-line"></i></button>' +
            '<button class="premium-action-btn delete" data-action="delete-ebook" data-id="' + item.id + '" title="Hapus"><i class="ri-delete-bin-line"></i></button>' +
          '</div>' +
        '</div>' +
        '<div class="premium-card-body">' +
          '<div class="premium-meta-row">' +
            '<span class="premium-status-pill" style="color:' + st.color + ';background:' + st.bg + ';border-color:' + st.color + '33;"><i class="' + st.icon + '"></i>' + st.label + '</span>' +
            '<span class="premium-meta-tag" style="background:' + (active ? '#dcfce7' : '#f1f5f9') + ';border-color:' + (active ? '#15803d' : '#64748b') + ';color:' + (active ? '#15803d' : '#64748b') + ';"><i class="ri-eye-line"></i>' + (active ? 'Aktif' : 'Nonaktif') + '</span>' +
            '<span class="premium-meta-tag" style="background:#fef3c7;border-color:#b45309;color:#b45309;"><i class="ri-links-line"></i>' + links.length + ' link</span>' +
          '</div>' +
          '<div class="premium-price-row">' +
            '<div class="premium-price-block"><span class="premium-price-label">Harga</span><span class="premium-price-value">' + formatPrice(item.harga) + '</span></div>' +
            '<div class="premium-price-block modal"><span class="premium-price-label">Urutan</span><span class="premium-price-value modal">' + (item.sort_order != null ? item.sort_order : 0) + '</span></div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }).join('');

  list.querySelectorAll('[data-action="edit-ebook"]').forEach(function(btn) {
    btn.addEventListener('click', function() { handleEditEbook(btn.dataset.id); });
  });
  list.querySelectorAll('[data-action="delete-ebook"]').forEach(function(btn) {
    btn.addEventListener('click', function() { handleDeleteEbook(btn.dataset.id); });
  });
  isiCacheBadgeDiList(list);
}

async function handleDeleteEbook(id) {
  if (!confirm('Hapus ebook ini?')) return;
  try {
    await sbProduk(EBOOK_TABLE + '?id=eq.' + encodeURIComponent(id), { method: 'DELETE' });
    showToast('Ebook dihapus', 'success');
    await loadEbookList();
  } catch (err) {
    showToast('Gagal hapus: ' + err.message, 'error');
  }
}

function handleEditEbook(id) {
  const item = state.ebook.find(function(d) { return String(d.id) === String(id); });
  if (!item) return;
  state.editingEbookId = id;
  fillEbookForm(item);
  openEbookSheet();
}

async function saveEbook() {
  const nama = $('ebookFieldNama').value.trim();
  const deskripsi = $('ebookFieldDeskripsi').value.trim();
  const harga = Number($('ebookFieldHarga').value);
  const status = $('ebookFieldStatus').value;
  const is_active = $('ebookFieldIsActive').value === 'true';
  const sort_order = Number($('ebookFieldSortOrder').value) || 0;
  const links = getEbookLinks();

  if (!nama) return showToast('Nama produk wajib diisi', 'error');
  if (isNaN(harga) || harga < 0) return showToast('Harga tidak valid', 'error');
  if (links.length === 0) return showToast('Minimal 1 link download (nama + url)', 'error');

  const btn = $('saveEbookBtn');
  btn.disabled = true;
  const originalHtml = btn.innerHTML;
  let uploadedLogoUrl = ($('ebookFieldLogoUrl').value || '').trim();

  try {
    if (state.ebookLogoFile) {
      btn.innerHTML = '<i class="ri-loader-4-line"></i> Upload logo...';
      uploadedLogoUrl = await uploadEbookLogoIfAny();
    }

    btn.innerHTML = '<i class="ri-loader-4-line"></i> Menyimpan...';
    const payload = {
      nama: nama,
      deskripsi: deskripsi,
      harga: harga,
      links: links,
      status: status,
      is_active: is_active,
      sort_order: sort_order,
      logo_url: uploadedLogoUrl || '',
      updated_at: new Date().toISOString()
    };

    if (state.editingEbookId) {
      await sbProduk(EBOOK_TABLE + '?id=eq.' + encodeURIComponent(state.editingEbookId), {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
      showToast('Ebook diperbarui', 'success');
    } else {
      await sbProduk(EBOOK_TABLE, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      showToast('Ebook ditambahkan', 'success');
    }

    resetEbookLogoState();
    closeEbookSheet();
    await loadEbookList();
  } catch (err) {
    showToast('Gagal simpan: ' + (err.message || 'unknown'), 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalHtml;
  }
}



/* ============ INFO ============ */
async function loadInfoPanel() {
  try {
    const data = await sb(INFO_TABLE + '?id=eq.1&select=*');
    if (Array.isArray(data) && data.length > 0) {
      const info = data[0];
      $('infoTitle').value = info.title || '';
      $('infoMessage').value = info.message || '';
      $('infoType').value = info.type || 'info';
      $('infoActive').value = info.is_active ? 'true' : 'false';

      const badge = $('infoStatusBadge');
      const badgeText = $('infoStatusText');
      if (badge && badgeText) {
        badge.style.display = 'inline-flex';
        if (info.is_active && (info.title || info.message)) {
          badge.className = 'info-status-badge';
          badgeText.textContent = 'Info aktif di halaman Special';
        } else {
          badge.className = 'info-status-badge inactive';
          badgeText.textContent = 'Info tidak aktif';
        }
      }
    }
  } catch (err) {
    console.warn('Load info error:', err);
  }
}

async function sendInfo() {
  const title = $('infoTitle').value.trim();
  const message = $('infoMessage').value.trim();
  const type = $('infoType').value;
  const isActive = $('infoActive').value === 'true';

  if (!title && !message) return showToast('Judul atau pesan harus diisi', 'error');

  const btn = $('sendInfoBtn');
  btn.disabled = true;
  const originalHtml = btn.innerHTML;
  btn.innerHTML = '<i class="ri-loader-4-line"></i> Mengirim...';

  try {
    await sb(INFO_TABLE + '?id=eq.1', {
      method: 'PATCH',
      body: JSON.stringify({
        title, message, type,
        is_active: isActive,
        updated_at: new Date().toISOString()
      })
    });
    showToast('Info berhasil dikirim', 'success');
    await loadInfoPanel();
  } catch (err) {
    showToast('Gagal kirim: ' + (err.message || 'unknown'), 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalHtml;
  }
}

async function clearInfo() {
  if (!confirm('Kosongkan info dan nonaktifkan banner?')) return;
  $('infoTitle').value = '';
  $('infoMessage').value = '';
  $('infoType').value = 'info';
  $('infoActive').value = 'false';
  await sendInfo();
}

/* ============ PIN GATE ============ */
async function verifyPin(pin) {
  try {
    const data = await sb(PIN_TABLE + '?id=eq.1&select=pin');
    if (!data || data.length === 0 || !data[0].pin) return { ok: false, reason: 'empty' };
    return { ok: data[0].pin === pin };
  } catch (err) {
    console.error('PIN verify error:', err);
    return { ok: false, reason: 'error' };
  }
}

function showApp() {
  $('pinGate').classList.add('hide');
  $('app').style.display = 'block';

  const tryInit = () => {
    if (typeof window.initAppBug === 'function') {
      window.initAppBug();
    } else {
      setTimeout(tryInit, 80);
    }
  };
  tryInit();
}

function lockApp() {
  localStorage.removeItem(PIN_STORAGE_KEY);
  location.reload();
}

function setupPinGate() {
  const inputs = Array.from(document.querySelectorAll('.pin-digit'));
  const errorEl = $('pinError');
  const submitBtn = $('pinSubmitBtn');

  inputs[0].focus();

  inputs.forEach((input, idx) => {
    input.addEventListener('input', (e) => {
      const val = e.target.value.replace(/\D/g, '');
      e.target.value = val.slice(0, 1);
      e.target.classList.toggle('filled', !!e.target.value);
      if (e.target.value && idx < inputs.length - 1) inputs[idx + 1].focus();
      errorEl.classList.remove('show');
      if (inputs.every(i => i.value.length === 1)) submitBtn.focus();
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !e.target.value && idx > 0) {
        inputs[idx - 1].focus();
        inputs[idx - 1].value = '';
        inputs[idx - 1].classList.remove('filled');
      }
      if (e.key === 'Enter') submitBtn.click();
    });

    input.addEventListener('paste', (e) => {
      e.preventDefault();
      const text = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '');
      if (!text) return;
      inputs.forEach((inp, i) => {
        inp.value = text[i] || '';
        inp.classList.toggle('filled', !!inp.value);
      });
      const nextEmpty = inputs.findIndex(i => !i.value);
      if (nextEmpty >= 0) inputs[nextEmpty].focus();
      else submitBtn.focus();
    });
  });

  async function submitPin() {
    const pin = inputs.map(i => i.value).join('');
    if (pin.length !== inputs.length) { showPinError(); return; }

    submitBtn.disabled = true;
    const originalHtml = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="ri-loader-4-line"></i><span>Checking...</span>';

    const result = await verifyPin(pin);

    submitBtn.disabled = false;
    submitBtn.innerHTML = originalHtml;

    if (result.ok) {
      localStorage.setItem(PIN_STORAGE_KEY, 'true');
      showApp();
      loadData();
      loadInfoPanel();
    } else {
      showPinError();
      inputs.forEach(i => { i.value = ''; i.classList.remove('filled'); });
      inputs[0].focus();
    }
  }

      function showPinError() {
    errorEl.classList.add('show');
    setTimeout(() => errorEl.classList.remove('show'), 2500);
  }

  submitBtn.addEventListener('click', submitPin);
}
/* ============ BIND EVENTS ============ */
function bindEvents() {
  $('addBtn').addEventListener('click', () => {
    state.editingId = null;
    resetForm();
    openSheet();
  });

  $('closeSheet').addEventListener('click', closeSheet);
  $('cancelBtn').addEventListener('click', closeSheet);
$('overlay').addEventListener('click', () => {
    closeSheet();
    closePremiumSheet();
    closeProdukSheet();
    closeEbookSheet();
    if (typeof window.closeAppBugSheets === 'function') window.closeAppBugSheets();
  });

  $('saveBtn').addEventListener('click', handleSave);
  $('refreshBtn').addEventListener('click', () => {
    if (state.currentPage === 'suntik') loadData();
    if (state.currentPage === 'premium') loadPremiumApps();
    if (state.currentPage === 'produk') loadProdukList();
    if (state.currentPage === 'ebook') loadEbookList();
    if (state.currentPage === 'appbug' && typeof window.reloadAppBug === 'function') window.reloadAppBug();
    if (state.currentPage === 'info') loadInfoPanel();
    showToast('Data direload');
  });
  $('lockBtn').addEventListener('click', () => {
    if (confirm('Lock admin area?')) lockApp();
  });

  $('fieldIsPolling').addEventListener('change', togglePollingField);
  $('addPollingOptionBtn').addEventListener('click', () => addPollingOptionRow('', ''));

  $('searchInput').addEventListener('input', (e) => {
    state.search = e.target.value.trim();
    render();
  });

  $('listContainer').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    if (btn.dataset.action === 'edit') handleEdit(id);
    else if (btn.dataset.action === 'delete') handleDelete(id);
  });

  $('sendInfoBtn').addEventListener('click', sendInfo);
  $('clearInfoBtn').addEventListener('click', clearInfo);

  document.querySelectorAll('.admin-nav-item').forEach(btn => {
    btn.addEventListener('click', () => switchPage(btn.dataset.page));
  });

  $('addPremiumBtn').addEventListener('click', () => {
    state.editingPremiumId = null;
    resetPremiumForm();
    openPremiumSheet();
  });
  $('refreshPremiumBtn').addEventListener('click', () => {
    loadPremiumApps();
    showToast('Memuat ulang...');
  });
  $('closePremiumSheet').addEventListener('click', closePremiumSheet);
  $('cancelPremiumBtn').addEventListener('click', closePremiumSheet);
  $('savePremiumBtn').addEventListener('click', savePremium);
  $('premiumFieldForceSoldOut').addEventListener('change', toggleForceReason);

  initPremiumLogoUploader();

  // PRODUK
  $('addProdukBtn').addEventListener('click', () => {
    state.editingProdukId = null;
    $('produkFieldId').value = '';
    $('produkFieldName').value = '';
    $('produkFieldHarga').value = '';
    $('produkFieldDeskripsi').value = '';
    $('produkFieldTipe').value = '';
    $('produkFieldKonten').value = '';
    $('produkFieldPesanWa').value = '';
    $('produkFieldStatus').value = 'ready';
    $('produkFieldDiskon').value = '';
    $('produkFieldUrutan').value = '';
    $('produkFieldLogoUrl').value = '';
    $('produkDiskonField').style.display = 'none';
    $('produkKontenField').style.display = 'none';
    $('produkPesanWaField').style.display = 'none';
    $('produkSheetTitle').textContent = 'Tambah Produk';
    resetProdukLogoState();
    loadTipeCustomToDropdown();
    openProdukSheet();
  });
  $('refreshProdukBtn').addEventListener('click', () => {
    loadProdukList();
    showToast('Memuat ulang...');
  });
  $('closeProdukSheet').addEventListener('click', closeProdukSheet);
  $('cancelProdukBtn').addEventListener('click', closeProdukSheet);
  $('saveProdukBtn').addEventListener('click', saveProduk);
  $('produkFieldTipe').addEventListener('change', toggleProdukTipeFields);
  $('produkFieldStatus').addEventListener('change', toggleProdukDiskonField);


  $('addAppBugBtn').addEventListener('click', () => {
    if (typeof window.openAppBugProductSheet === 'function') {
      window.openAppBugProductSheet();
    }
  });

  $('refreshAppBugBtn').addEventListener('click', () => {
    if (typeof window.reloadAppBug === 'function') {
      window.reloadAppBug();
    }
  });


  initProdukLogoUploader();



initEbookLogoUploader();

  $('addEbookBtn').addEventListener('click', () => {
    state.editingEbookId = null;
    resetEbookForm();
    openEbookSheet();
  });
  $('refreshEbookBtn').addEventListener('click', () => {
    loadEbookList();
    showToast('Memuat ulang...');
  });
  $('closeEbookSheet').addEventListener('click', closeEbookSheet);
  $('cancelEbookBtn').addEventListener('click', closeEbookSheet);
  $('saveEbookBtn').addEventListener('click', saveEbook);
  $('addEbookLinkBtn').addEventListener('click', () => addEbookLinkRow('', ''));

  $('closeTipeCustomSheet').addEventListener('click', closeTipeCustomSheet);
  $('saveTipeCustomBtn').addEventListener('click', saveTipeCustom);
}

/* ============ INIT ============ */
function init() {
  bindEvents();
  const verified = localStorage.getItem(PIN_STORAGE_KEY) === 'true';
  if (verified) {
    showApp();
    loadData();
    loadInfoPanel();
    loadTipeCustomToDropdown();
    switchPage('suntik');
  } else {
    setupPinGate();
  }
}

init();







async function appBugGetProducts() {
  return await sbProduk(
    APPBUG_TABLE_PRODUCTS + '?select=*&order=sort_order.asc,created_at.asc'
  );
}

async function appBugAddProduct(payload) {
  return await sbProduk(APPBUG_TABLE_PRODUCTS, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

async function appBugUpdateProduct(id, payload) {
  return await sbProduk(APPBUG_TABLE_PRODUCTS + '?id=eq.' + encodeURIComponent(id), {
    method: 'PATCH',
    body: JSON.stringify(payload)
  });
}

async function appBugDeleteProduct(id) {
  return await sbProduk(APPBUG_TABLE_PRODUCTS + '?id=eq.' + encodeURIComponent(id), {
    method: 'DELETE'
  });
}

async function appBugGetVariants(productId) {
  return await sbProduk(
    APPBUG_TABLE_VARIANTS +
    '?select=*&product_id=eq.' +
    encodeURIComponent(productId) +
    '&order=sort_order.asc'
  );
}

async function appBugAddVariant(payload) {
  return await sbProduk(APPBUG_TABLE_VARIANTS, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

async function appBugUpdateVariant(id, payload) {
  return await sbProduk(APPBUG_TABLE_VARIANTS + '?id=eq.' + encodeURIComponent(id), {
    method: 'PATCH',
    body: JSON.stringify(payload)
  });
}

async function appBugDeleteVariant(id) {
  return await sbProduk(APPBUG_TABLE_VARIANTS + '?id=eq.' + encodeURIComponent(id), {
    method: 'DELETE'
  });
}

async function appBugUploadLogo(file) {
  if (!file) return null;

  if (file.size > 2 * 1024 * 1024) {
    throw new Error('Ukuran logo maksimal 2MB');
  }

  if (!file.type.match('image.*')) {
    throw new Error('File harus berupa gambar');
  }

  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
  const fileName = 'bug-' + Date.now() + '-' +
    Math.random().toString(36).slice(2, 8) + '.' + ext;

  const uploadUrl = PRODUK_SUPABASE_URL +
    '/storage/v1/object/' + APPBUG_BUCKET + '/' + fileName;

  const res = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      apikey: PRODUK_SUPABASE_KEY,
      Authorization: 'Bearer ' + PRODUK_SUPABASE_KEY,
      'Content-Type': file.type || 'image/jpeg',
      'x-upsert': 'true'
    },
    body: file
  });

  if (!res.ok) {
    throw new Error('Upload logo gagal: ' + await res.text());
  }

  return PRODUK_SUPABASE_URL +
    '/storage/v1/object/public/' + APPBUG_BUCKET + '/' + fileName;
}



document.addEventListener('DOMContentLoaded', () => {
  setupPinGate();
  initPremiumLogoUploader();
  initProdukLogoUploader();
  initEbookLogoUploader();
  loadTipeCustomToDropdown();

  const addBtn = $('addBtn');
  if (addBtn) addBtn.addEventListener('click', () => { state.editingId = null; resetForm(); openSheet(); });

  const closeSheetBtn = $('closeSheet');
  if (closeSheetBtn) closeSheetBtn.addEventListener('click', closeSheet);

  const cancelBtn = $('cancelBtn');
  if (cancelBtn) cancelBtn.addEventListener('click', closeSheet);

  const saveBtn = $('saveBtn');
  if (saveBtn) saveBtn.addEventListener('click', handleSave);

  const addPollingBtn = $('addPollingOptionBtn');
  if (addPollingBtn) addPollingBtn.addEventListener('click', () => addPollingOptionRow('', ''));

  const fieldIsPolling = $('fieldIsPolling');
  if (fieldIsPolling) fieldIsPolling.addEventListener('change', togglePollingField);

  const searchInput = $('searchInput');
  if (searchInput) searchInput.addEventListener('input', (e) => { state.search = e.target.value; render(); });

  const refreshBtn = $('refreshBtn');
  if (refreshBtn) refreshBtn.addEventListener('click', () => {
    loadData();
    if (state.currentPage === 'premium') loadPremiumApps();
    if (state.currentPage === 'produk') loadProdukList();
    if (state.currentPage === 'ebook') loadEbookList();
    showToast('Memuat ulang...');
  });

  const lockBtn = $('lockBtn');
  if (lockBtn) lockBtn.addEventListener('click', lockApp);

  document.querySelectorAll('.admin-nav-item').forEach(nav => {
    nav.addEventListener('click', () => switchPage(nav.dataset.page));
  });

  const addPremiumBtn = $('addPremiumBtn');
  if (addPremiumBtn) addPremiumBtn.addEventListener('click', () => { state.editingPremiumId = null; resetPremiumForm(); openPremiumSheet(); });

  const closePremiumBtn = $('closePremiumSheet');
  if (closePremiumBtn) closePremiumBtn.addEventListener('click', closePremiumSheet);

  const cancelPremiumBtn = $('cancelPremiumBtn');
  if (cancelPremiumBtn) cancelPremiumBtn.addEventListener('click', closePremiumSheet);

  const savePremiumBtn = $('savePremiumBtn');
  if (savePremiumBtn) savePremiumBtn.addEventListener('click', savePremium);

  const refreshPremiumBtn = $('refreshPremiumBtn');
  if (refreshPremiumBtn) refreshPremiumBtn.addEventListener('click', () => { loadPremiumApps(); showToast('Memuat ulang...'); });

  const premiumForce = $('premiumFieldForceSoldOut');
  if (premiumForce) premiumForce.addEventListener('change', toggleForceReason);

  const addProdukBtn = $('addProdukBtn');
  if (addProdukBtn) addProdukBtn.addEventListener('click', () => { state.editingProdukId = null; resetProdukForm(); openProdukSheet(); });

  const closeProdukBtn = $('closeProdukSheet');
  if (closeProdukBtn) closeProdukBtn.addEventListener('click', closeProdukSheet);

  const cancelProdukBtn = $('cancelProdukBtn');
  if (cancelProdukBtn) cancelProdukBtn.addEventListener('click', closeProdukSheet);

  const saveProdukBtn = $('saveProdukBtn');
  if (saveProdukBtn) saveProdukBtn.addEventListener('click', saveProduk);

  const refreshProdukBtn = $('refreshProdukBtn');
  if (refreshProdukBtn) refreshProdukBtn.addEventListener('click', () => { loadProdukList(); showToast('Memuat ulang...'); });

  const produkTipe = $('produkFieldTipe');
  if (produkTipe) produkTipe.addEventListener('change', toggleProdukTipeFields);

  const produkStatus = $('produkFieldStatus');
  if (produkStatus) produkStatus.addEventListener('change', toggleProdukDiskonField);

  const closeTipeCustom = $('closeTipeCustomSheet');
  if (closeTipeCustom) closeTipeCustom.addEventListener('click', closeTipeCustomSheet);

  const saveTipeCustomBtn = $('saveTipeCustomBtn');
  if (saveTipeCustomBtn) saveTipeCustomBtn.addEventListener('click', saveTipeCustom);

  const addEbookBtn = $('addEbookBtn');
  if (addEbookBtn) addEbookBtn.addEventListener('click', () => { state.editingEbookId = null; resetEbookForm(); openEbookSheet(); });

  const closeEbookBtn = $('closeEbookSheet');
  if (closeEbookBtn) closeEbookBtn.addEventListener('click', closeEbookSheet);

  const cancelEbookBtn = $('cancelEbookBtn');
  if (cancelEbookBtn) cancelEbookBtn.addEventListener('click', closeEbookSheet);

  const saveEbookBtn = $('saveEbookBtn');
  if (saveEbookBtn) saveEbookBtn.addEventListener('click', saveEbook);

  const refreshEbookBtn = $('refreshEbookBtn');
  if (refreshEbookBtn) refreshEbookBtn.addEventListener('click', () => { loadEbookList(); showToast('Memuat ulang...'); });

  const addEbookLinkBtn = $('addEbookLinkBtn');
  if (addEbookLinkBtn) addEbookLinkBtn.addEventListener('click', () => addEbookLinkRow('', ''));

  const sendInfoBtn = $('sendInfoBtn');
  if (sendInfoBtn) sendInfoBtn.addEventListener('click', sendInfo);

  const clearInfoBtn = $('clearInfoBtn');
  if (clearInfoBtn) clearInfoBtn.addEventListener('click', clearInfo);

  const overlay = $('overlay');
  if (overlay) overlay.addEventListener('click', () => {
    if (typeof window.closeAppBugSheets === 'function') window.closeAppBugSheets();
    closeSheet();
    closePremiumSheet();
    closeProdukSheet();
    closeEbookSheet();
    closeTipeCustomSheet();
  });
});
