'use strict';

(() => {
  let csrfToken = '';
  let cachedProducts = [];
  let cachedLogs = [];

  const VIEW_META = {
    overview: ['Overview & Analytics', 'Ringkasan inventori, valuasi stok, dan telemetri keamanan real-time.'],
    products: ['Katalog Unit HP', 'Kelola stok, harga, kondisi, dan foto unit tervalidasi magic-bytes.'],
    inquiries: ['Inbox & Trade-In', 'Tindak lanjuti pesan pelanggan, booking unit, dan penawaran tukar tambah.'],
    soc: ['Security Operations & Audit', 'Rotasi kredensial dan inspeksi 150 aktivitas keamanan terakhir.'],
    waf: ['WAF & IP Blocklist', 'Blokir alamat IP mencurigakan secara real-time di level middleware.'],
    sessions: ['Active Sessions', 'Pantau dan cabut sesi admin aktif di seluruh perangkat.'],
    settings: ['Pengaturan Toko', 'Ubah nomor WhatsApp, Instagram, jam operasional, dan statistik storefront.']
  };

  const $ = (id) => document.getElementById(id);

  function esc(val) {
    return String(val ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[c]));
  }

  function formatRp(n) {
    return 'Rp' + Number(n || 0).toLocaleString('id-ID');
  }

  function showAlert(el, msg, type = 'ok') {
    el.textContent = msg;
    el.className = 'alert ' + type;
    el.hidden = false;
  }

  function hideAlert(el) {
    el.hidden = true;
  }

  async function api(url, options = {}) {
    const headers = new Headers(options.headers || {});
    const method = (options.method || 'GET').toUpperCase();
    if (!['GET', 'HEAD', 'OPTIONS'].includes(method) && csrfToken) {
      headers.set('X-CSRF-Token', csrfToken);
    }
    if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const res = await fetch(url, {
      ...options,
      method,
      headers,
      credentials: 'same-origin',
      cache: 'no-store'
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401 && url !== '/api/auth/login') {
        showLoginView();
      }
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    return data;
  }

  function showLoginView() {
    csrfToken = '';
    $('loginView').hidden = false;
    $('dashboardView').hidden = true;
  }

  function showDashboardView(admin) {
    $('loginView').hidden = true;
    $('dashboardView').hidden = false;
    $('adminBadge').textContent = admin.username;
    $('pwdWarnBanner').hidden = !admin.mustChangePassword;
  }

  function switchView(viewName) {
    if (!VIEW_META[viewName]) return;
    document.querySelectorAll('.sb-item[data-view]').forEach((btn) => {
      btn.classList.toggle('on', btn.dataset.view === viewName);
    });
    document.querySelectorAll('.view').forEach((sec) => {
      sec.hidden = sec.id !== `view-${viewName}`;
    });
    const [title, subtitle] = VIEW_META[viewName];
    $('viewTitle').textContent = title;
    $('viewSubtitle').textContent = subtitle;
    $('sidebar').classList.remove('open');
  }

  async function checkSession() {
    try {
      const data = await api('/api/auth/me');
      csrfToken = data.csrfToken;
      showDashboardView(data.admin);
      await loadAllData();
    } catch {
      showLoginView();
    }
  }

  async function loadAllData() {
    await Promise.all([
      loadAnalytics(),
      loadProducts(),
      loadInquiries(),
      loadSettings(),
      loadAuditLogs(),
      loadSessions(),
      loadBlocklist()
    ]);
  }

  async function loadAnalytics() {
    const data = await api('/api/admin/analytics');
    const { inventory, byBrand, security, inquiries, system } = data;

    $('kpiReadyVal').textContent = formatRp(inventory.ready_value);
    $('kpiReadySub').textContent = `${inventory.ready_units || 0} unit siap jual dari ${inventory.total_units || 0} total`;
    $('kpiSoldVal').textContent = formatRp(inventory.sold_value);
    $('kpiSoldSub').textContent = `${inventory.sold_units || 0} unit terjual · rata-rata ${formatRp(Math.round(inventory.avg_price || 0))}`;
    $('kpiInqUnread').textContent = inquiries.unread || 0;
    $('kpiInqTotal').textContent = `${inquiries.total || 0} total (${inquiries.trade_ins || 0} trade-in · ${inquiries.services || 0} service)`;

    const blockedTotal = (security.blocked_events || 0) + (security.denied_events || 0);
    $('kpiBlocked').textContent = blockedTotal;
    $('kpiSecSub').textContent = `${security.blocked_events || 0} WAF/blocked · ${security.blocked_ips || 0} IP banned`;

    $('navProdCount').textContent = inventory.total_units || 0;
    $('navInqCount').textContent = inquiries.unread || 0;
    $('navBlockedCount').textContent = blockedTotal;
    $('sbRuntime').textContent = `ONLINE · ${system.nodeVersion} · ${system.memoryMb}MB`;
    $('sysTelemetry').textContent = `UPTIME: ${system.uptimeSeconds}s  |  MEM: ${system.memoryMb} MB  |  NODE: ${system.nodeVersion}  |  SESSIONS: ${security.active_sessions}  |  ENV: ${system.env.toUpperCase()}`;

    const maxBrand = Math.max(1, ...byBrand.map((b) => b.total));
    $('brandChart').innerHTML = byBrand.length
      ? byBrand.map((b) => {
          const pct = Math.max(8, Math.round((b.total / maxBrand) * 100));
          return `
            <div class="bar-row">
              <div class="bar-meta">
                <strong>${esc(b.brand)}</strong>
                <span class="mono mut">${b.ready}/${b.total} ready · ${formatRp(b.ready_value)}</span>
              </div>
              <progress class="bar-progress" value="${pct}" max="100"></progress>
            </div>`;
        }).join('')
      : '<p class="mut">Belum ada data merek.</p>';
  }

  function renderProductsTable() {
    const q = ($('prodSearch').value || '').trim().toLowerCase();
    const sf = $('prodStatusFilter').value;

    const list = cachedProducts.filter((p) => {
      if (sf === 'ready' && p.sold) return false;
      if (sf === 'sold' && !p.sold) return false;
      if (q && !`${p.name} ${p.brand} ${p.spec}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const tbody = $('productsTbody');
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="mut">Tidak ada unit yang cocok.</td></tr>';
      return;
    }

    tbody.innerHTML = list.map((p) => {
      const thumb =
        /^\/uploads\/[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(p.image_path) ||
        /^\/assets\/catalog\/[a-z0-9-]+\.(jpg|png|webp)$/i.test(p.image_path)
          ? `<img class="thumb" src="${esc(p.image_path)}" alt="">`
          : '';
      return `
        <tr>
          <td>
            <div class="prod-cell">
              ${thumb}
              <div>
                <strong>${esc(p.name)}</strong>
                <div class="mut">${esc(p.brand)} ${p.featured ? '· ★ Unggulan' : ''}</div>
              </div>
            </div>
          </td>
          <td>${esc(p.spec || '-')} · Bat ${esc(p.battery || '-')}<div class="mut">${esc(p.condition_label)}</div></td>
          <td><strong class="mono">${formatRp(p.price)}</strong></td>
          <td><span class="tag ${p.sold ? 'sold' : 'ok'}">${p.sold ? 'Terjual' : 'Ready'}</span></td>
          <td>
            <div class="row-acts">
              <button type="button" class="btn ghost sm" data-edit="${p.id}">Edit</button>
              <button type="button" class="btn ghost sm" data-toggle="${p.id}">${p.sold ? 'Ready' : 'Terjual'}</button>
              <button type="button" class="btn danger sm" data-del="${p.id}">Hapus</button>
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  async function loadProducts() {
    const { products } = await api('/api/admin/products');
    cachedProducts = products;
    renderProductsTable();
  }

  async function loadInquiries() {
    const { inquiries } = await api('/api/admin/inquiries');
    const tbody = $('inquiriesTbody');
    if (!inquiries.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="mut">Belum ada pesan atau permintaan tukar tambah.</td></tr>';
      return;
    }
    tbody.innerHTML = inquiries.map((inq) => {
      const waDigits = String(inq.customer_wa || '').replace(/[^0-9]/g, '').replace(/^0/, '62');
      const codeInfo = inq.tracking_code ? ` (Tiket ${inq.tracking_code})` : '';
      const replyUrl = `https://wa.me/${waDigits}?text=${encodeURIComponent(`Halo ${inq.customer_name}, kami dari MG STORE menindaklanjuti permintaan kamu${codeInfo}.`)}`;
      return `
        <tr>
          <td class="mono">${esc(inq.created_at)}<div class="tag gold">${esc(inq.tracking_code || '-')}</div></td>
          <td><strong>${esc(inq.customer_name)}</strong><div class="mut mono">${esc(inq.customer_wa)}</div></td>
          <td><span class="tag warn">${esc(inq.type)}</span><div class="mut">${esc(inq.device_info || inq.product_name || '-')}</div></td>
          <td>${esc(inq.message)}${inq.admin_notes ? `<div class="mut">Catatan: ${esc(inq.admin_notes)}</div>` : ''}</td>
          <td>
            <select data-inq-status="${inq.id}">
              <option value="new"${inq.status === 'new' ? ' selected' : ''}>Baru</option>
              <option value="contacted"${inq.status === 'contacted' ? ' selected' : ''}>Dihubungi</option>
              <option value="in_progress"${inq.status === 'in_progress' ? ' selected' : ''}>Dikerjakan</option>
              <option value="done"${inq.status === 'done' ? ' selected' : ''}>Selesai</option>
            </select>
          </td>
          <td>
            <div class="row-acts">
              <button type="button" class="btn ghost sm" data-note-inq="${inq.id}" data-curr-status="${esc(inq.status)}" data-curr-note="${esc(inq.admin_notes || '')}">Catatan</button>
              <a class="btn ghost sm" href="${replyUrl}" target="_blank" rel="noopener noreferrer">Balas WA</a>
              <button type="button" class="btn danger sm" data-del-inq="${inq.id}">Hapus</button>
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  function renderAuditRows(logs, targetId) {
    const tbody = $(targetId);
    if (!logs.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="mut">Belum ada log aktivitas.</td></tr>';
      return;
    }
    tbody.innerHTML = logs.map((log) => {
      const cls = log.status === 'ok' ? 'ok' : log.status === 'blocked' ? 'err' : 'warn';
      return `
        <tr>
          <td class="mono">${esc(log.created_at)}</td>
          <td>${esc(log.actor)}</td>
          <td class="mono">${esc(log.action)}</td>
          <td><span class="tag ${cls}">${esc(log.status)}</span></td>
          <td class="mono">${esc(log.ip_address)}</td>
          <td class="mut">${esc(log.target)} ${esc(log.details)}</td>
        </tr>`;
    }).join('');
  }

  async function loadAuditLogs() {
    const { logs } = await api('/api/admin/audit-logs');
    cachedLogs = logs;
    renderAuditRows(logs.slice(0, 6), 'overviewAuditTbody');
    filterAuditTable();
  }

  function filterAuditTable() {
    const f = $('auditFilter').value;
    const filtered = f === 'all' ? cachedLogs : cachedLogs.filter((l) => l.status === f);
    renderAuditRows(filtered, 'auditTbody');
  }

  async function loadSessions() {
    const { sessions } = await api('/api/admin/sessions');
    $('sessionsTbody').innerHTML = sessions.map((s) => `
      <tr>
        <td class="mono">${esc(s.id)}... ${s.current ? '<span class="tag gold">SESI INI</span>' : ''}</td>
        <td class="mono">${esc(s.ip_address)}</td>
        <td class="mut">${esc(s.user_agent)}</td>
        <td class="mono">${esc(s.created_at)}</td>
        <td class="mono">${esc(s.expires_at)}</td>
        <td>
          ${s.current ? '<span class="mut">Aktif</span>' : `<button type="button" class="btn danger sm" data-revoke-sess="${esc(s.id)}">Cabut</button>`}
        </td>
      </tr>
    `).join('');
  }

  async function loadBlocklist() {
    const { items } = await api('/api/admin/blocklist');
    $('blocklistTbody').innerHTML = items.length
      ? items.map((b) => `
          <tr>
            <td class="mono"><strong>${esc(b.ip_address)}</strong></td>
            <td>${esc(b.reason)}</td>
            <td>${esc(b.blocked_by)}</td>
            <td class="mono">${esc(b.created_at)}</td>
            <td><button type="button" class="btn ghost sm" data-unban="${b.id}">Buka Blokir</button></td>
          </tr>
        `).join('')
      : '<tr><td colspan="5" class="mut">Belum ada IP yang diblokir.</td></tr>';
  }

  async function loadSettings() {
    const { settings } = await api('/api/admin/settings');
    const form = $('settingsForm');
    for (const [k, v] of Object.entries(settings)) {
      if (form.elements[k]) form.elements[k].value = v;
    }
  }

  // Drawer helpers
  function openProductDrawer(product = null) {
    const form = $('productForm');
    form.reset();
    hideAlert($('prodAlert'));
    if (product) {
      $('prodId').value = product.id;
      $('prodImagePath').value = product.image_path || '';
      $('prodImages').value = JSON.stringify(product.images || []);
      form.elements.name.value = product.name;
      form.elements.brand.value = product.brand;
      form.elements.spec.value = product.spec || '';
      form.elements.battery.value = product.battery || '';
      form.elements.condition_label.value = product.condition_label || 'Mulus';
      form.elements.warranty.value = product.warranty || '';
      form.elements.price.value = product.price;
      form.elements.original_price.value = product.original_price || '';
      form.elements.condition_notes.value = product.condition_notes || '';
      $('prodFeatured').checked = Boolean(product.featured);
      $('prodSold').checked = Boolean(product.sold);
      $('prodFormTitle').textContent = `Edit Unit: ${product.name}`;
      $('prodSubmitBtn').textContent = 'Update Unit';
    } else {
      $('prodId').value = '';
      $('prodImagePath').value = '';
      $('prodImages').value = '[]';
      $('prodFormTitle').textContent = 'Tambah Unit HP Baru';
      $('prodSubmitBtn').textContent = 'Simpan Unit';
    }
    $('prodDrawer').hidden = false;
  }

  function closeProductDrawer() {
    $('prodDrawer').hidden = true;
  }

  function exportAuditCsv() {
    const safeCell = (v) => {
      let s = String(v ?? '').replace(/"/g, '""');
      // Prevent CSV formula injection (=, +, -, @)
      if (/^[=+\-@]/.test(s)) s = "'" + s;
      return `"${s}"`;
    };
    const header = ['timestamp_utc', 'actor', 'action', 'status', 'ip_address', 'target', 'details'].join(',');
    const rows = cachedLogs.map((l) =>
      [l.created_at, l.actor, l.action, l.status, l.ip_address, l.target, l.details].map(safeCell).join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mgstore-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Event bindings
  $('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert($('loginErr'));
    const fd = new FormData(e.target);
    const btn = $('loginBtn');
    btn.disabled = true;
    btn.textContent = 'Memverifikasi...';
    try {
      const data = await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: fd.get('username'), password: fd.get('password') })
      });
      csrfToken = data.csrfToken;
      e.target.reset();
      showDashboardView(data.admin);
      await loadAllData();
    } catch (err) {
      showAlert($('loginErr'), err.message, 'err');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Autentikasi & Masuk';
    }
  });

  $('logoutBtn').addEventListener('click', async () => {
    try { await api('/api/auth/logout', { method: 'POST' }); } finally { showLoginView(); }
  });

  $('logoutAllBtn').addEventListener('click', async () => {
    if (!confirm('Putus seluruh sesi aktif di semua perangkat?')) return;
    await api('/api/auth/logout-all', { method: 'POST' });
    showLoginView();
  });

  $('sbToggle').addEventListener('click', () => $('sidebar').classList.toggle('open'));
  $('openNewProdBtn').addEventListener('click', () => openProductDrawer());
  $('openNewProdBtn2').addEventListener('click', () => openProductDrawer());
  $('closeDrawerBtn').addEventListener('click', closeProductDrawer);
  $('cancelEditBtn').addEventListener('click', closeProductDrawer);
  $('prodSearch').addEventListener('input', renderProductsTable);
  $('prodStatusFilter').addEventListener('change', renderProductsTable);
  $('auditFilter').addEventListener('change', filterAuditTable);
  $('exportCsvBtn').addEventListener('click', exportAuditCsv);

  document.addEventListener('click', async (e) => {
    const viewBtn = e.target.closest('[data-view]');
    if (viewBtn) {
      switchView(viewBtn.dataset.view);
      return;
    }
    const jumpBtn = e.target.closest('[data-jump]');
    if (jumpBtn) {
      switchView(jumpBtn.dataset.jump);
      return;
    }
    if (e.target === $('prodDrawer')) {
      closeProductDrawer();
      return;
    }
    const editBtn = e.target.closest('[data-edit]');
    if (editBtn) {
      const p = cachedProducts.find((item) => item.id === Number(editBtn.dataset.edit));
      if (p) openProductDrawer(p);
      return;
    }
    const toggleBtn = e.target.closest('[data-toggle]');
    if (toggleBtn) {
      const p = cachedProducts.find((item) => item.id === Number(toggleBtn.dataset.toggle));
      if (!p) return;
      await api(`/api/admin/products/${p.id}`, { method: 'PUT', body: JSON.stringify({ sold: !p.sold }) });
      await Promise.all([loadAnalytics(), loadProducts(), loadAuditLogs()]);
      return;
    }
    const delBtn = e.target.closest('[data-del]');
    if (delBtn) {
      if (!confirm('Hapus unit HP ini dari katalog?')) return;
      await api(`/api/admin/products/${delBtn.dataset.del}`, { method: 'DELETE' });
      await Promise.all([loadAnalytics(), loadProducts(), loadAuditLogs()]);
      return;
    }
    const noteBtn = e.target.closest('[data-note-inq]');
    if (noteBtn) {
      const nextNote = prompt('Catatan progres teknisi/admin (tampil saat pelanggan cek tiket):', noteBtn.dataset.currNote || '');
      if (nextNote === null) return;
      await api(`/api/admin/inquiries/${noteBtn.dataset.noteInq}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: noteBtn.dataset.currStatus || 'in_progress', admin_notes: nextNote })
      });
      await Promise.all([loadInquiries(), loadAuditLogs()]);
      return;
    }
    const delInq = e.target.closest('[data-del-inq]');
    if (delInq) {
      if (!confirm('Hapus pesan ini?')) return;
      await api(`/api/admin/inquiries/${delInq.dataset.delInq}`, { method: 'DELETE' });
      await Promise.all([loadAnalytics(), loadInquiries(), loadAuditLogs()]);
      return;
    }
    const revSess = e.target.closest('[data-revoke-sess]');
    if (revSess) {
      await api(`/api/admin/sessions/${revSess.dataset.revokeSess}`, { method: 'DELETE' });
      await Promise.all([loadAnalytics(), loadSessions(), loadAuditLogs()]);
      return;
    }
    const unban = e.target.closest('[data-unban]');
    if (unban) {
      await api(`/api/admin/blocklist/${unban.dataset.unban}`, { method: 'DELETE' });
      await Promise.all([loadAnalytics(), loadBlocklist(), loadAuditLogs()]);
    }
  });

  document.addEventListener('change', async (e) => {
    const sel = e.target.closest('[data-inq-status]');
    if (!sel) return;
    await api(`/api/admin/inquiries/${sel.dataset.inqStatus}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: sel.value })
    });
    await Promise.all([loadAnalytics(), loadAuditLogs()]);
  });

  $('productForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertEl = $('prodAlert');
    hideAlert(alertEl);
    const form = e.target;
    const btn = $('prodSubmitBtn');
    btn.disabled = true;
    try {
      let images = [];
      try { images = JSON.parse($('prodImages').value || '[]'); } catch { images = []; }
      const fileInput = $('prodImageFile');
      for (const file of Array.from(fileInput.files || []).slice(0, 8)) {
        const upForm = new FormData();
        upForm.append('image', file);
        const uploaded = await api('/api/admin/upload', { method: 'POST', body: upForm });
        images.push(uploaded.image_path);
      }
      const imagePath = images[0] || '';
      const fd = new FormData(form);
      const payload = {
        name: fd.get('name'),
        brand: fd.get('brand'),
        spec: fd.get('spec'),
        battery: fd.get('battery'),
        condition_label: fd.get('condition_label'),
        warranty: fd.get('warranty'),
        price: Number(fd.get('price')),
        original_price: fd.get('original_price') ? Number(fd.get('original_price')) : 0,
        condition_notes: fd.get('condition_notes'),
        featured: $('prodFeatured').checked,
        sold: $('prodSold').checked,
        image_path: imagePath,
        images
      };
      const editId = $('prodId').value;
      if (editId) {
        await api(`/api/admin/products/${editId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await api('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) });
      }
      closeProductDrawer();
      await Promise.all([loadAnalytics(), loadProducts(), loadAuditLogs()]);
    } catch (err) {
      showAlert(alertEl, err.message, 'err');
    } finally {
      btn.disabled = false;
    }
  });

  $('blockIpForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertEl = $('wafAlert');
    hideAlert(alertEl);
    const fd = new FormData(e.target);
    try {
      await api('/api/admin/blocklist', {
        method: 'POST',
        body: JSON.stringify({ ip_address: fd.get('ip_address'), reason: fd.get('reason') })
      });
      e.target.reset();
      showAlert(alertEl, 'IP berhasil diblokir secara real-time.', 'ok');
      await Promise.all([loadAnalytics(), loadBlocklist(), loadAuditLogs()]);
    } catch (err) {
      showAlert(alertEl, err.message, 'err');
    }
  });

  $('settingsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertEl = $('settingsAlert');
    hideAlert(alertEl);
    const fd = new FormData(e.target);
    try {
      await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(Object.fromEntries(fd.entries())) });
      showAlert(alertEl, 'Pengaturan storefront berhasil disimpan!', 'ok');
      await loadAuditLogs();
    } catch (err) {
      showAlert(alertEl, err.message, 'err');
    }
  });

  $('passwordForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertEl = $('pwdAlert');
    hideAlert(alertEl);
    const fd = new FormData(e.target);
    try {
      const res = await api('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: fd.get('currentPassword'), newPassword: fd.get('newPassword') })
      });
      csrfToken = res.csrfToken;
      e.target.reset();
      $('pwdWarnBanner').hidden = true;
      showAlert(alertEl, res.message, 'ok');
      await Promise.all([loadSessions(), loadAuditLogs()]);
    } catch (err) {
      showAlert(alertEl, err.message, 'err');
    }
  });

  checkSession();
})();
