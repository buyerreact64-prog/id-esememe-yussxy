const BUG_URL = 'https://jpzeirjjuewlvbqjlkty.supabase.co';
const BUG_KEY = 'sb_publishable_jPYXfcEodW3wLV2Gp8-9bA_-v9kzf1V';
const BUG_TABLE_PRODUCTS = 'app_products';
const BUG_TABLE_VARIANTS = 'app_product_variants';
const BUG_TABLE_ORDERS = 'app_orders';
const BUG_BUCKET = 'app-logos';

const bugState = {
  products: [],
  variants: {},
  orders: [],
  orderFilter: 'all',
  editingProductId: null,
  editingVariantId: null,
  currentProductIdForVariant: null,
  currentDetailProductId: null,
  logoFile: null,
  logoPreviewUrl: null
};

const BUG_STATUS_META = {
  ready: { label: 'Ready', color: '#10b981', bg: '#d1fae5', icon: 'ri-checkbox-circle-fill' },
  maintenance: { label: 'Maintenance', color: '#f59e0b', bg: '#fef3c7', icon: 'ri-tools-fill' },
  update: { label: 'Update', color: '#3b82f6', bg: '#dbeafe', icon: 'ri-refresh-fill' },
  coming_soon: { label: 'Coming Soon', color: '#8b5cf6', bg: '#ede9fe', icon: 'ri-time-fill' }
};

function bugStatusMeta(status) {
  return BUG_STATUS_META[status] || { label: status || 'Unknown', color: '#64748b', bg: '#f1f5f9', icon: 'ri-question-fill' };
}

async function sbBug(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(BUG_URL + '/rest/v1/' + path, {
      ...options,
      signal: controller.signal,
      headers: {
        'apikey': BUG_KEY,
        'Authorization': 'Bearer ' + BUG_KEY,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation',
        ...(options.headers || {})
      }
    });
    const text = await res.text();
    if (!res.ok) throw new Error(text || ('HTTP ' + res.status));
    return text ? JSON.parse(text) : null;
  } finally {
    clearTimeout(timer);
  }
}

function setBugLogoPreview(src) {
  const preview = $('appBugLogoPreview');
  if (!preview) return;
  if (src) {
    preview.innerHTML = `<img src="${escapeHtml(src)}" alt="Logo" onerror="this.style.display='none';this.parentElement.innerHTML='<i class=\\'ri-image-line\\'></i>'" />`;
    preview.classList.add('has-image');
  } else {
    preview.innerHTML = `<i class="ri-image-line"></i>`;
    preview.classList.remove('has-image');
  }
}

function resetBugLogoState() {
  bugState.logoFile = null;
  bugState.logoPreviewUrl = null;
  const fileInput = $('appBugLogoFile');
  if (fileInput) fileInput.value = '';
  setBugLogoPreview(null);
}

function initBugLogoUploader() {
  const uploadBtn = $('appBugLogoUploadBtn');
  const fileInput = $('appBugLogoFile');
  const urlInput = $('appBugFieldLogoUrl');
  if (!uploadBtn || !fileInput || !urlInput) return;
  if (uploadBtn.dataset._bound === '1') return;
  uploadBtn.dataset._bound = '1';

  uploadBtn.addEventListener('click', (e) => {
    e.preventDefault();
    fileInput.click();
  });

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { showToast('Ukuran maks 2MB', 'error'); fileInput.value = ''; return; }
    if (!file.type.match('image.*')) { showToast('File harus gambar', 'error'); fileInput.value = ''; return; }
    bugState.logoFile = file;
    const reader = new FileReader();
    reader.onload = (ev) => {
      bugState.logoPreviewUrl = ev.target.result;
      setBugLogoPreview(ev.target.result);
      urlInput.value = '';
      showToast('Logo siap diupload');
    };
    reader.readAsDataURL(file);
  });

  urlInput.addEventListener('input', (e) => {
    if (bugState.logoFile) return;
    setBugLogoPreview(e.target.value.trim() || null);
  });
}

async function uploadBugLogoIfAny() {
  if (!bugState.logoFile) return null;
  const file = bugState.logoFile;
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
  const fileName = `bug-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const uploadUrl = BUG_URL + '/storage/v1/object/' + BUG_BUCKET + '/' + fileName;

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', uploadUrl, true);
    xhr.setRequestHeader('apikey', BUG_KEY);
    xhr.setRequestHeader('Authorization', 'Bearer ' + BUG_KEY);
    xhr.setRequestHeader('Content-Type', file.type || 'image/jpeg');
    xhr.setRequestHeader('x-upsert', 'true');
xhr.setRequestHeader('cache-control', 'public, max-age=31536000, immutable');
xhr.onload = function () {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(BUG_URL + '/storage/v1/object/public/' + BUG_BUCKET + '/' + fileName);
      } else {
        reject(new Error('Upload gagal (' + xhr.status + '): ' + xhr.responseText));
      }
    };
    xhr.onerror = function () { reject(new Error('Network error upload')); };
    xhr.ontimeout = function () { reject(new Error('Timeout upload')); };
    xhr.send(file);
  });
}

function openAppBugSheet() {
  $('overlay').classList.add('show');
  $('appBugSheet').classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeAppBugSheet() {
  $('overlay').classList.remove('show');
  $('appBugSheet').classList.remove('show');
  document.body.style.overflow = '';
  bugState.editingProductId = null;
}

function resetAppBugForm() {
  $('appBugFieldId').value = '';
  $('appBugFieldNama').value = '';
  $('appBugFieldDeskripsi').value = '';
  $('appBugFieldLogoUrl').value = '';
  $('appBugFieldStatus').value = 'ready';
  $('appBugFieldSortOrder').value = '';
  $('appBugFieldIsVisible').value = 'true';
  $('appBugFieldRequiresTelegram').checked = false;
  $('appBugSheetTitle').textContent = 'Tambah Produk Bug';
  resetBugLogoState();
}

function fillAppBugForm(item) {
  $('appBugFieldId').value = item.id;
  $('appBugFieldNama').value = item.nama || '';
  $('appBugFieldDeskripsi').value = item.deskripsi || '';
  $('appBugFieldLogoUrl').value = item.logo_url || '';
  $('appBugFieldStatus').value = item.status || 'ready';
  $('appBugFieldSortOrder').value = item.sort_order != null ? item.sort_order : '';
  $('appBugFieldIsVisible').value = item.is_visible === false ? 'false' : 'true';
  $('appBugFieldRequiresTelegram').checked = item.requires_telegram === true;
  $('appBugSheetTitle').textContent = 'Edit Produk Bug';
  bugState.logoFile = null;
  bugState.logoPreviewUrl = null;
  const fileInput = $('appBugLogoFile');
  if (fileInput) fileInput.value = '';
  setBugLogoPreview(item.logo_url || null);
}

function openAppBugDetailSheet(productId) {
  bugState.currentDetailProductId = productId;
  const product = bugState.products.find(p => p.id === productId);
  if (!product) return;

  $('appBugDetailTitle').textContent = product.nama || 'Detail Produk';
  renderAppBugDetailHeader(product);
  renderVariantGrid(productId);

  $('overlay').classList.add('show');
  $('appBugDetailSheet').classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeAppBugDetailSheet() {
  $('overlay').classList.remove('show');
  $('appBugDetailSheet').classList.remove('show');
  document.body.style.overflow = '';
  bugState.currentDetailProductId = null;
}

function renderAppBugDetailHeader(product) {
  const wrap = $('appBugDetailHeader');
  if (!wrap) return;
  const statusMeta = bugStatusMeta(product.status);
  const logo = product.logo_url || '';
  const logoHtml = logo
    ? `<img src="${escapeHtml(logo)}" alt="${escapeHtml(product.nama)}" onerror="this.style.display='none';this.parentElement.innerHTML='<i class=\\'ri-bug-line\\'></i>'" />`
    : `<i class="ri-bug-line"></i>`;


  wrap.innerHTML = `
    <div class="appbug-detail-header-card">
      <div class="premium-logo">${logoHtml}</div>
      <div class="premium-card-info">
        <div class="premium-name">${escapeHtml(product.nama || '-')}</div>
        <div class="premium-desc">${escapeHtml(product.deskripsi || '-')}</div>
        <div class="premium-meta-row" style="margin-top:6px;">
          <span class="premium-status-pill" style="color:${statusMeta.color};background:${statusMeta.bg};border-color:${statusMeta.color}33;">
            <i class="${statusMeta.icon}"></i>${statusMeta.label}
          </span>
          ${product.requires_telegram ? '<span class="premium-meta-tag" style="background:rgba(6,182,212,.14);color:var(--cyan);border-color:rgba(6,182,212,.3);"><i class="ri-telegram-line"></i>Wajib TG</span>' : ''}
        </div>
      </div>
    </div>
  `;
  pasangCekCacheGambar(wrap);
}




function renderVariantGrid(productId) {
  const grid = $('variantGrid');
  if (!grid) return;
  const product = bugState.products.find(p => p.id === productId);
  const variants = bugState.variants[productId] || [];

  if (variants.length === 0) {
    grid.innerHTML = `
      <div class="premium-empty" style="grid-column:1/-1;">
        <i class="ri-price-tag-2-line"></i>
        <p>Belum ada varian</p>
        <span>Klik "Tambah Varian" untuk mulai</span>
      </div>
    `;
    return;
  }

  const productLogo = product && product.logo_url ? product.logo_url : '';
  const productTg = product && product.requires_telegram === true;

  grid.innerHTML = variants.map(v => {
    const statusMeta = bugStatusMeta(v.status || 'ready');
    const avatarHtml = productLogo
      ? `<img src="${escapeHtml(productLogo)}" alt="" onerror="this.style.display='none';this.parentElement.innerHTML='<i class=\\'ri-bug-line\\'></i>'" />`
      : `<i class="ri-bug-line"></i>`;

    const pills = [];
    pills.push(`<span class="variant-card-pill ${v.status || 'ready'}"><i class="${statusMeta.icon}"></i>${statusMeta.label}</span>`);
    if (productTg) pills.push(`<span class="variant-card-pill tg"><i class="ri-telegram-line"></i>TG</span>`);
    if (v.is_visible === false) pills.push(`<span class="variant-card-pill hidden"><i class="ri-eye-off-fill"></i>Nonaktif</span>`);

    return `
      <div class="variant-card ${v.is_visible === false ? 'is-hidden' : ''}" data-variant-id="${v.id}">
        <div class="variant-card-header">
          <div class="variant-card-avatar">${avatarHtml}</div>
          <div class="variant-card-info">
            <div class="variant-card-nama">${escapeHtml(v.nama_role || '-')}</div>
            <div class="variant-card-harga">${formatPrice(v.harga)}</div>
          </div>
        </div>
        <div class="variant-card-body">
          <div class="variant-card-desc">${escapeHtml(v.deskripsi || '')}</div>
          <div class="variant-card-pills">${pills.join('')}</div>
        </div>
        <div class="variant-card-actions">
          <button class="edit" data-action="edit-variant" data-variant-id="${v.id}" title="Edit"><i class="ri-edit-line"></i></button>
          <button class="delete" data-action="delete-variant" data-variant-id="${v.id}" title="Hapus"><i class="ri-delete-bin-line"></i></button>
        </div>
      </div>
    `;
  }).join('');

  grid.querySelectorAll('[data-action="edit-variant"]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openVariantEditSheet(btn.dataset.variantId);
    });
  });
  grid.querySelectorAll('[data-action="delete-variant"]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      handleDeleteVariant(btn.dataset.variantId);
    });
  });
    grid.querySelectorAll('.variant-card').forEach(card => {
    card.addEventListener('click', () => openVariantEditSheet(card.dataset.variantId));
  });
  pasangCekCacheGambar(grid);
}

function openVariantSheet(productId) {
  bugState.currentProductIdForVariant = productId;
  $('variantProductId').value = productId;
  $('variantFieldId').value = '';
  $('variantFieldNama').value = '';
  $('variantFieldDeskripsi').value = '';
  $('variantFieldHarga').value = '';
  $('variantFieldSortOrder').value = '';
  $('variantFieldStatus').value = 'ready';
  $('variantFieldIsVisible').value = 'true';
  $('variantSheetTitle').textContent = 'Tambah Varian';
  $('overlay').classList.add('show');
  $('variantSheet').classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeVariantSheet() {
  $('overlay').classList.remove('show');
  $('variantSheet').classList.remove('show');
  document.body.style.overflow = '';
  bugState.editingVariantId = null;
  bugState.currentProductIdForVariant = null;
}

function fillVariantForm(item) {
  $('variantFieldId').value = item.id;
  $('variantProductId').value = item.product_id;
  $('variantFieldNama').value = item.nama_role || '';
  $('variantFieldDeskripsi').value = item.deskripsi || '';
  $('variantFieldHarga').value = item.harga || '';
  $('variantFieldSortOrder').value = item.sort_order != null ? item.sort_order : '';
  $('variantFieldStatus').value = item.status || 'ready';
  $('variantFieldIsVisible').value = item.is_visible === false ? 'false' : 'true';
  $('variantSheetTitle').textContent = 'Edit Varian';
  bugState.editingVariantId = item.id;
  bugState.currentProductIdForVariant = item.product_id;
}

function openVariantEditSheet(variantId) {
  const allVariants = Object.values(bugState.variants).flat();
  const item = allVariants.find(v => v.id === variantId);
  if (!item) return;
  fillVariantForm(item);
  $('overlay').classList.add('show');
  $('variantSheet').classList.add('show');
  document.body.style.overflow = 'hidden';
}

async function loadAppBugProducts() {
  const list = $('appBugProductList');
  if (!list) return;
  list.innerHTML = '<div class="premium-loading"><div class="premium-spinner"></div><span>Memuat produk bug...</span></div>';
  try {
    const products = await sbBug(BUG_TABLE_PRODUCTS + '?select=*&order=sort_order.asc,created_at.asc');
    bugState.products = Array.isArray(products) ? products : [];

    const variantPromises = bugState.products.map(p =>
      sbBug(BUG_TABLE_VARIANTS + '?select=*&product_id=eq.' + p.id + '&order=sort_order.asc')
        .then(v => ({ productId: p.id, variants: Array.isArray(v) ? v : [] }))
        .catch(() => ({ productId: p.id, variants: [] }))
    );
    const variantResults = await Promise.all(variantPromises);
    bugState.variants = {};
    variantResults.forEach(r => { bugState.variants[r.productId] = r.variants; });

    const badge = $('appBugCountBadge');
    if (badge) badge.textContent = bugState.products.length;
    renderAppBugProducts();
  } catch (err) {
    bugState.products = [];
    bugState.variants = {};
    const badge = $('appBugCountBadge');
    if (badge) badge.textContent = '0';
    renderAppBugProducts();
    showToast('Gagal memuat produk bug: ' + (err && err.message ? err.message : 'error'), 'error');
  }
}

function renderAppBugProducts() {
  const list = $('appBugProductList');
  if (!list) return;
  if (bugState.products.length === 0) {
    list.innerHTML = `
      <div class="premium-empty">
        <i class="ri-bug-line"></i>
        <p>Belum ada produk bug</p>
        <span>Klik "Tambah Produk" untuk mulai</span>
      </div>
    `;
    return;
  }

  list.innerHTML = bugState.products.map(item => {
    const statusMeta = bugStatusMeta(item.status);
    const isVisible = item.is_visible !== false;
    const logo = item.logo_url || '';
    const logoHtml = logo
      ? `<img src="${escapeHtml(logo)}" alt="${escapeHtml(item.nama)}" onerror="this.style.display='none';this.parentElement.innerHTML='<i class=\\'ri-bug-line\\'></i>'" />`
      : `<i class="ri-bug-line"></i>`;

    const variants = bugState.variants[item.id] || [];
    const cacheBadgeId = 'cacheBadgeBug_' + item.id;

    return `
      <div class="premium-card ${!isVisible ? 'is-inactive' : ''}" data-product-id="${item.id}">
        <div class="premium-card-header">
          <div class="premium-logo">${logoHtml}</div>
          <div class="premium-card-info">
            <div class="premium-name">${escapeHtml(item.nama || '-')}</div>
            <div class="premium-desc">${escapeHtml(item.deskripsi || '-')}</div>
            <div class="cache-status-badge" id="${cacheBadgeId}" data-url="${escapeHtml(logo)}"></div>
          </div>
          <div class="premium-card-actions">
            <button class="premium-action-btn edit" data-action="edit-bug" data-id="${item.id}" title="Edit"><i class="ri-edit-line"></i></button>
            <button class="premium-action-btn delete" data-action="delete-bug" data-id="${item.id}" title="Hapus"><i class="ri-delete-bin-line"></i></button>
          </div>
        </div>
        <div class="premium-card-body">
          <div class="premium-meta-row">
            <span class="premium-status-pill" style="color:${statusMeta.color};background:${statusMeta.bg};border-color:${statusMeta.color}33;">
              <i class="${statusMeta.icon}"></i>${statusMeta.label}
            </span>
            ${item.requires_telegram ? '<span class="premium-meta-tag" style="background:rgba(6,182,212,.14);color:var(--cyan);border-color:rgba(6,182,212,.3);"><i class="ri-telegram-line"></i>Wajib TG</span>' : ''}
            ${!isVisible ? '<span class="premium-indicator inactive"><i class="ri-eye-off-fill"></i> Disembunyikan</span>' : ''}
            <span class="premium-meta-tag"><i class="ri-list-ordered"></i>${variants.length} varian</span>
            <span class="premium-meta-tag"><i class="ri-sort-asc"></i>${escapeHtml(item.sort_order != null ? item.sort_order : 0)}</span>
          </div>
          <button class="add-variant-btn" data-action="open-detail" data-product-id="${item.id}">
            <i class="ri-eye-line"></i> Lihat Varian (${variants.length})
          </button>
        </div>
      </div>
    `;
  }).join('');

  list.querySelectorAll('[data-action="edit-bug"]').forEach(btn => {
    btn.addEventListener('click', () => handleEditAppBug(btn.dataset.id));
  });
  list.querySelectorAll('[data-action="delete-bug"]').forEach(btn => {
    btn.addEventListener('click', () => handleDeleteAppBug(btn.dataset.id));
  });
  list.querySelectorAll('[data-action="open-detail"]').forEach(btn => {
    btn.addEventListener('click', () => openAppBugDetailSheet(btn.dataset.productId));
  });
  if (typeof isiCacheBadgeDiList === 'function') isiCacheBadgeDiList(list);
}



async function handleSaveAppBug() {
  const nama = $('appBugFieldNama').value.trim();
  const deskripsi = $('appBugFieldDeskripsi').value.trim();
  const logo_url = $('appBugFieldLogoUrl').value.trim();
  const status = $('appBugFieldStatus').value;
  const sort_order = Number($('appBugFieldSortOrder').value) || 0;
  const is_visible = $('appBugFieldIsVisible').value === 'true';
  const requires_telegram = $('appBugFieldRequiresTelegram').checked;

  if (!nama) return showToast('Nama produk wajib diisi', 'error');

  const btn = $('saveAppBugBtn');
  btn.disabled = true;
  const originalHtml = btn.innerHTML;

  let uploadedLogoUrl = logo_url;

  if (bugState.logoFile) {
    try {
      btn.innerHTML = '<i class="ri-loader-4-line"></i> Upload logo...';
      uploadedLogoUrl = await uploadBugLogoIfAny();
    } catch (uploadErr) {
      showToast('Upload logo gagal: ' + uploadErr.message, 'error');
      btn.disabled = false;
      btn.innerHTML = originalHtml;
      return;
    }
  }

  const payload = {
    nama,
    deskripsi,
    logo_url: uploadedLogoUrl || '',
    status,
    sort_order,
    is_visible,
    requires_telegram
  };

  try {
    btn.innerHTML = '<i class="ri-loader-4-line"></i> Menyimpan...';

    if (bugState.editingProductId) {
      await sbBug(BUG_TABLE_PRODUCTS + '?id=eq.' + bugState.editingProductId, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
      showToast('Produk bug diperbarui', 'success');
    } else {
      await sbBug(BUG_TABLE_PRODUCTS, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      showToast('Produk bug ditambahkan', 'success');
    }

    resetBugLogoState();
    closeAppBugSheet();
    await loadAppBugProducts();
  } catch (err) {
    showToast('Gagal simpan: ' + (err.message || 'unknown'), 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalHtml;
  }
}

function handleEditAppBug(id) {
  const item = bugState.products.find(p => p.id === id);
  if (!item) return;
  bugState.editingProductId = id;
  fillAppBugForm(item);
  openAppBugSheet();
}

async function handleDeleteAppBug(id) {
  if (!confirm('Hapus produk bug ini? Semua varian ikut terhapus.')) return;
  try {
    await sbBug(BUG_TABLE_PRODUCTS + '?id=eq.' + id, { method: 'DELETE' });
    showToast('Produk bug dihapus', 'success');
    if (bugState.currentDetailProductId === id) closeAppBugDetailSheet();
    await loadAppBugProducts();
  } catch (err) {
    showToast('Gagal hapus: ' + err.message, 'error');
  }
}

async function handleSaveVariant() {
  const nama_role = $('variantFieldNama').value.trim();
  const deskripsi = $('variantFieldDeskripsi').value.trim();
  const harga = Number($('variantFieldHarga').value);
  const sort_order = Number($('variantFieldSortOrder').value) || 0;
  const status = $('variantFieldStatus').value || 'ready';
  const is_visible = $('variantFieldIsVisible').value === 'true';
  const product_id = $('variantProductId').value;
  const variantId = $('variantFieldId').value;

  if (!nama_role) return showToast('Nama varian wajib diisi', 'error');
  if (isNaN(harga) || harga < 0) return showToast('Harga tidak valid', 'error');

  const payload = {
    product_id,
    nama_role,
    deskripsi,
    harga,
    sort_order,
    status,
    is_visible
  };

  const btn = $('saveVariantBtn');
  btn.disabled = true;
  const originalHtml = btn.innerHTML;
  btn.innerHTML = '<i class="ri-loader-4-line"></i> Menyimpan...';

  try {
    if (variantId) {
      await sbBug(BUG_TABLE_VARIANTS + '?id=eq.' + variantId, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
      showToast('Varian diperbarui', 'success');
    } else {
      await sbBug(BUG_TABLE_VARIANTS, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      showToast('Varian ditambahkan', 'success');
    }
    closeVariantSheet();
    await loadAppBugProducts();
    if (bugState.currentDetailProductId) {
      const product = bugState.products.find(p => p.id === bugState.currentDetailProductId);
      if (product) {
        renderAppBugDetailHeader(product);
        renderVariantGrid(bugState.currentDetailProductId);
      }
    }
  } catch (err) {
    showToast('Gagal simpan varian: ' + (err.message || 'unknown'), 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalHtml;
  }
}

async function handleDeleteVariant(variantId) {
  if (!confirm('Hapus varian ini?')) return;
  try {
    await sbBug(BUG_TABLE_VARIANTS + '?id=eq.' + variantId, { method: 'DELETE' });
    showToast('Varian dihapus', 'success');
    await loadAppBugProducts();
    if (bugState.currentDetailProductId) {
      const product = bugState.products.find(p => p.id === bugState.currentDetailProductId);
      if (product) {
        renderAppBugDetailHeader(product);
        renderVariantGrid(bugState.currentDetailProductId);
      }
    }
  } catch (err) {
    showToast('Gagal hapus varian: ' + err.message, 'error');
  }
}

async function loadAppBugOrders() {
  const list = $('appBugOrderList');
  if (!list) return;
  list.innerHTML = '<div class="premium-loading"><div class="premium-spinner"></div><span>Memuat pesanan...</span></div>';
  try {
    const orders = await sbBug(BUG_TABLE_ORDERS + '?select=*&order=created_at.desc');
    bugState.orders = Array.isArray(orders) ? orders : [];

    const pendingCount = bugState.orders.filter(o => o.status === 'pending').length;
    const badge = $('orderPendingBadge');
    if (badge) badge.textContent = pendingCount > 0 ? pendingCount : '';

    renderAppBugOrders();
  } catch (err) {
    bugState.orders = [];
    const badge = $('orderPendingBadge');
    if (badge) badge.textContent = '';
    renderAppBugOrders();
    showToast('Gagal memuat pesanan: ' + (err && err.message ? err.message : 'error'), 'error');
  }
}

function renderAppBugOrders() {
  const list = $('appBugOrderList');
  if (!list) return;
  let items = bugState.orders.slice();
  if (bugState.orderFilter !== 'all') {
    items = items.filter(o => o.status === bugState.orderFilter);
  }

  if (items.length === 0) {
    list.innerHTML = `
      <div class="premium-empty">
        <i class="ri-shopping-cart-2-line"></i>
        <p>Belum ada pesanan</p>
        <span>Pesanan dari web utama akan muncul di sini</span>
      </div>
    `;
    return;
  }

  list.innerHTML = items.map(item => {
    const statusIcon = {
      pending: 'ri-time-line',
      processing: 'ri-loader-4-line',
      success: 'ri-checkbox-circle-fill',
      failed: 'ri-close-circle-fill'
    }[item.status] || 'ri-question-line';

    const statusLabel = {
      pending: 'Pending',
      processing: 'Proses',
      success: 'Sukses',
      failed: 'Gagal'
    }[item.status] || item.status;

    const time = item.created_at ? new Date(item.created_at).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-';

    return `
      <div class="order-card" data-order-id="${escapeHtml(item.order_id)}">
        <div class="order-header">
          <div>
            <div class="order-id">${escapeHtml(item.order_id || '-')}</div>
            <div class="order-time">${time}</div>
          </div>
          <span class="order-status ${item.status}"><i class="${statusIcon}"></i>${statusLabel}</span>
        </div>
        <div class="order-product">${escapeHtml(item.product_name || '-')}</div>
        <div class="order-variant">${escapeHtml(item.variant_name || '-')}</div>
        <div class="order-grid">
          <div class="order-field">
            <label>Pembeli</label>
            <span>${escapeHtml(item.buyer_username || '-')}</span>
          </div>
          <div class="order-field">
            <label>WhatsApp</label>
            <span>${escapeHtml(item.buyer_whatsapp || '-')}</span>
          </div>
          <div class="order-field">
            <label>Target</label>
            <span>${escapeHtml(item.target_number || '-')}</span>
          </div>
          <div class="order-field">
            <label>Telegram</label>
            <span>${escapeHtml(item.buyer_telegram || '-')}</span>
          </div>
          <div class="order-harga">${formatPrice(item.harga)}</div>
        </div>
      </div>
    `;
  }).join('');

  list.querySelectorAll('.order-card').forEach(card => {
    card.addEventListener('click', () => openOrderDetail(card.dataset.orderId));
  });
}

function openOrderDetail(orderId) {
  const order = bugState.orders.find(o => o.order_id === orderId);
  if (!order) return;

  const statusLabel = {
    pending: 'Pending',
    processing: 'Proses',
    success: 'Sukses',
    failed: 'Gagal'
  }[order.status] || order.status;

  const time = order.created_at ? new Date(order.created_at).toLocaleString('id-ID') : '-';

  $('orderDetailBody').innerHTML = `
    <div class="order-detail-section">
      <h4><i class="ri-shopping-bag-3-line"></i> Produk</h4>
      <div class="order-detail-row"><span class="label">Produk</span><span class="value">${escapeHtml(order.product_name || '-')}</span></div>
      <div class="order-detail-row"><span class="label">Varian</span><span class="value">${escapeHtml(order.variant_name || '-')}</span></div>
      <div class="order-detail-row"><span class="label">Harga</span><span class="value">${formatPrice(order.harga)}</span></div>
    </div>

    <div class="order-detail-section">
      <h4><i class="ri-user-line"></i> Pembeli</h4>
      <div class="order-detail-row"><span class="label">Username</span><span class="value">${escapeHtml(order.buyer_username || '-')}</span></div>
      <div class="order-detail-row"><span class="label">WhatsApp</span><span class="value">${escapeHtml(order.buyer_whatsapp || '-')}</span></div>
      <div class="order-detail-row"><span class="label">Email</span><span class="value">${escapeHtml(order.buyer_email || '-')}</span></div>
      <div class="order-detail-row"><span class="label">Telegram</span><span class="value">${escapeHtml(order.buyer_telegram || '-')}</span></div>
    </div>

    <div class="order-detail-section">
      <h4><i class="ri-target-line"></i> Target</h4>
      <div class="order-detail-row"><span class="label">Target Number</span><span class="value">${escapeHtml(order.target_number || '-')}</span></div>
      <div class="order-detail-row"><span class="label">Catatan</span><span class="value">${escapeHtml(order.notes || '-')}</span></div>
    </div>

    <div class="order-detail-section">
      <h4><i class="ri-information-line"></i> Info Pesanan</h4>
      <div class="order-detail-row"><span class="label">Order ID</span><span class="value">${escapeHtml(order.order_id || '-')}</span></div>
      <div class="order-detail-row"><span class="label">Status</span><span class="value">${statusLabel}</span></div>
      <div class="order-detail-row"><span class="label">Waktu</span><span class="value">${time}</span></div>
    </div>

    <div class="order-detail-section">
      <h4><i class="ri-refresh-line"></i> Ubah Status</h4>
      <div class="status-update-row">
        <button class="status-update-btn pending" data-status="pending"><i class="ri-time-line"></i> Pending</button>
        <button class="status-update-btn processing" data-status="processing"><i class="ri-loader-4-line"></i> Proses</button>
        <button class="status-update-btn success" data-status="success"><i class="ri-checkbox-circle-line"></i> Sukses</button>
        <button class="status-update-btn failed" data-status="failed"><i class="ri-close-circle-line"></i> Gagal</button>
      </div>
    </div>
  `;

  $('orderDetailBody').querySelectorAll('.status-update-btn').forEach(btn => {
    btn.addEventListener('click', () => updateOrderStatus(order.order_id, btn.dataset.status));
  });

  $('overlay').classList.add('show');
  $('orderSheet').classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeOrderSheet() {
  $('overlay').classList.remove('show');
  $('orderSheet').classList.remove('show');
  document.body.style.overflow = '';
}

async function updateOrderStatus(orderId, status) {
  try {
    await sbBug(BUG_TABLE_ORDERS + '?order_id=eq.' + encodeURIComponent(orderId), {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    showToast('Status diupdate: ' + status, 'success');
    closeOrderSheet();
    await loadAppBugOrders();
  } catch (err) {
    showToast('Gagal update status: ' + err.message, 'error');
  }
}

function setupAppBugTabs() {
  document.querySelectorAll('.appbug-tab').forEach(tab => {
    if (tab.dataset._bound === '1') return;
    tab.dataset._bound = '1';
    tab.addEventListener('click', () => {
      document.querySelectorAll('.appbug-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const target = tab.dataset.tab;

      document.querySelectorAll('.appbug-panel').forEach(p => p.classList.remove('active'));
      if (target === 'products') {
        $('appBugProductsPanel').classList.add('active');
        loadAppBugProducts();
      } else {
        $('appBugOrdersPanel').classList.add('active');
        loadAppBugOrders();
      }
    });
  });

  document.querySelectorAll('.filter-pill').forEach(pill => {
    if (pill.dataset._bound === '1') return;
    pill.dataset._bound = '1';
    pill.addEventListener('click', () => {
      document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      bugState.orderFilter = pill.dataset.status;
      renderAppBugOrders();
    });
  });
}

window.initAppBug = function () {
  const page = $('pageAppBug');
  if (page) {
    document.querySelectorAll('.admin-page').forEach(p => p.classList.remove('active'));
    page.classList.add('active');
  }

  const addBtn = $('addAppBugBtn');
  if (addBtn && !addBtn.dataset._bound) {
    addBtn.dataset._bound = '1';
    addBtn.addEventListener('click', () => {
      bugState.editingProductId = null;
      resetAppBugForm();
      openAppBugSheet();
    });
  }

  const refreshBtn = $('refreshAppBugBtn');
  if (refreshBtn && !refreshBtn.dataset._bound) {
    refreshBtn.dataset._bound = '1';
    refreshBtn.addEventListener('click', () => {
      loadAppBugProducts();
      showToast('Memuat ulang...');
    });
  }

  const closeBtn = $('closeAppBugSheet');
  if (closeBtn && !closeBtn.dataset._bound) {
    closeBtn.dataset._bound = '1';
    closeBtn.addEventListener('click', closeAppBugSheet);
  }

  const cancelBtn = $('cancelAppBugBtn');
  if (cancelBtn && !cancelBtn.dataset._bound) {
    cancelBtn.dataset._bound = '1';
    cancelBtn.addEventListener('click', closeAppBugSheet);
  }

  const saveBtn = $('saveAppBugBtn');
  if (saveBtn && !saveBtn.dataset._bound) {
    saveBtn.dataset._bound = '1';
    saveBtn.addEventListener('click', handleSaveAppBug);
  }

  const closeVarBtn = $('closeVariantSheet');
  if (closeVarBtn && !closeVarBtn.dataset._bound) {
    closeVarBtn.dataset._bound = '1';
    closeVarBtn.addEventListener('click', closeVariantSheet);
  }

  const cancelVarBtn = $('cancelVariantBtn');
  if (cancelVarBtn && !cancelVarBtn.dataset._bound) {
    cancelVarBtn.dataset._bound = '1';
    cancelVarBtn.addEventListener('click', closeVariantSheet);
  }

  const saveVarBtn = $('saveVariantBtn');
  if (saveVarBtn && !saveVarBtn.dataset._bound) {
    saveVarBtn.dataset._bound = '1';
    saveVarBtn.addEventListener('click', handleSaveVariant);
  }

  const closeDetailBtn = $('closeAppBugDetailSheet');
  if (closeDetailBtn && !closeDetailBtn.dataset._bound) {
    closeDetailBtn.dataset._bound = '1';
    closeDetailBtn.addEventListener('click', closeAppBugDetailSheet);
  }

  const addVariantFromDetailBtn = $('addVariantFromDetailBtn');
  if (addVariantFromDetailBtn && !addVariantFromDetailBtn.dataset._bound) {
    addVariantFromDetailBtn.dataset._bound = '1';
    addVariantFromDetailBtn.addEventListener('click', () => {
      if (!bugState.currentDetailProductId) return;
      openVariantSheet(bugState.currentDetailProductId);
    });
  }

  const closeOrderBtn = $('closeOrderSheet');
  if (closeOrderBtn && !closeOrderBtn.dataset._bound) {
    closeOrderBtn.dataset._bound = '1';
    closeOrderBtn.addEventListener('click', closeOrderSheet);
  }

  const refreshOrdersBtn = $('refreshOrdersBtn');
  if (refreshOrdersBtn && !refreshOrdersBtn.dataset._bound) {
    refreshOrdersBtn.dataset._bound = '1';
    refreshOrdersBtn.addEventListener('click', () => {
      loadAppBugOrders();
      showToast('Memuat ulang pesanan...');
    });
  }

  initBugLogoUploader();
  setupAppBugTabs();
  loadAppBugProducts();
};

window.reloadAppBug = function () {
  const activeTab = document.querySelector('.appbug-tab.active')?.dataset.tab;
  if (activeTab === 'orders') loadAppBugOrders();
  else loadAppBugProducts();
};

window.closeAppBugSheets = function () {
  closeAppBugSheet();
  closeVariantSheet();
  closeOrderSheet();
  closeAppBugDetailSheet();
};
