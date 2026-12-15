'use strict';

(() => {
  const QC_DATA = {
    display: [
      ['Layar Original & True Tone Aktif', 'PASS'],
      ['Multi-Touch & Response Rate 100%', 'PASS'],
      ['Bebas Dead Pixel, Burn-in & Shadow', 'PASS'],
      ['Face ID / Fingerprint Akurat & Cepat', 'PASS'],
      ['Sensor Proximity & Auto-Brightness', 'PASS']
    ],
    battery: [
      ['Battery Health Terukur Jujur (Tanpa Suntik)', 'PASS'],
      ['Fast Charging & Wireless Charging Normal', 'PASS'],
      ['Tes Suhu Stabil di Beban Berat', 'PASS'],
      ['Port Charging Kencang & Bersih', 'PASS'],
      ['Tes Drain Standby 24 Jam Normal', 'PASS']
    ],
    camera: [
      ['Lensa Utama, Ultrawide & Telephoto Tajam', 'PASS'],
      ['OIS & Autofokus Stabil Tanpa Getar', 'PASS'],
      ['Kamera Depan & Flash LED Normal', 'PASS'],
      ['Dual Speaker Stereo Jernih Tanpa Sember', 'PASS'],
      ['Mikrofon Telepon & Rekaman Video Bersih', 'PASS']
    ],
    network: [
      ['Sinyal All Operator Indonesia Lancar', 'PASS'],
      ['Wi-Fi, Bluetooth, GPS & NFC Aktif', 'PASS'],
      ['iCloud / Akun Google 100% Kosong Aman', 'PASS'],
      ['Fisik Dibersihkan & Difoto Apa Adanya', 'PASS'],
      ['Garansi Toko Tercatat Resmi Saat Transaksi', 'PASS']
    ]
  };

  const SERVICES = [
    ['LCD & LAYAR', 'Ganti LCD / Layar Original', 'Layar pecah, bergaris, touch error, atau green screen. True Tone & warna tetap terjaga.', 'Diagnosa Gratis', '±45 Menit'],
    ['BATERAI', 'Ganti Baterai High-Capacity', 'Solusi baterai cepat drop, kembung, atau service. Menggunakan sel baterai berkualitas & bergaransi.', 'Diagnosa Gratis', '±30 Menit'],
    ['BIOMETRIK & CAM', 'Kamera, Face ID & Speaker', 'Perbaikan kamera buram/getar, kaca lensa pecah, Face ID error, speaker sember, atau mic mati.', 'Diagnosa Gratis', '±60 Menit'],
    ['MESIN & IC', 'Service IC, Mati Total & Kena Air', 'Penanganan korsleting, IC charging, IC sinyal, hingga HP kena air dengan mikroskop presisi.', 'Cek & Konsultasi', '1–3 Hari'],
    ['BODY & HOUSING', 'Ganti Backdoor & Housing', 'Ganti kaca belakang pecah dengan laser presisi atau ganti frame agar fisik kembali mulus.', 'Diagnosa Gratis', '±60 Menit'],
    ['SOFTWARE', 'Software, Bootloop & Backup', 'Atasi stuck logo, bootloop, update OS gagal, serta pemulihan dan pemindahan data secara aman.', 'Diagnosa Gratis', '±30 Menit']
  ];

  const SRV_DURATIONS = {
    'Ganti LCD / Layar Pecah': '±45 Menit (Bisa Ditunggu)',
    'Ganti Baterai Drop / Kembung': '±30 Menit (Bisa Ditunggu)',
    'Port Charging / Speaker / Mic': '±45 Menit (Bisa Ditunggu)',
    'Kamera / Face ID / Kaca Lensa': '±60 Menit',
    'Service IC / Mati Total / Kena Air': '1–3 Hari Kerja (Cek Kondisi Dulu)',
    'Software / Bootloop / Stuck Logo': '±30 Menit (Bisa Ditunggu)'
  };

  const EST_RANGES = {
    apple_pro: [5500000, 13500000],
    apple_std: [2400000, 7500000],
    samsung_s: [3200000, 11000000],
    samsung_a: [1400000, 3800000],
    android_mid: [1100000, 3200000]
  };

  const TESTIMONIALS = [
    ['Barangnya persis seperti yang dijelaskan, mulus dan baterai awet. Adminnya juga ramah banget waktu jelasin hasil cek unit.', 'Rina K.', 'Pembeli iPhone 11 · COD'],
    ['Awalnya ragu beli bekas, tapi dicek langsung waktu COD dan semuanya aman. True Tone, Face ID, sinyal lancar semua.', 'Dimas P.', 'Pembeli Galaxy A52 · COD'],
    ['Harga masuk akal, pengiriman ke luar kota cepat dan packing super rapi. Rekomendasi banget buat yang cari HP flagship!', 'Sari W.', 'Pembeli Redmi Note 10 · Kirim']
  ];

  const FAQS = [
    ['Apakah setiap HP sudah dicek 20+ titik?', 'Ya. Setiap unit wajib melewati 4 klaster pengujian (Layar & Biometrik, Baterai, Kamera & Audio, Sinyal & Fisik) sebelum masuk katalog.'],
    ['Apakah ada garansi toko?', 'Ada garansi toko untuk kendala fungsi sesuai yang tertera di detail masing-masing unit.'],
    ['Bisa COD dan cek sepuasnya?', 'Bisa banget. Kamu boleh tes semua fungsi langsung saat bertemu sebelum membayar.'],
    ['Bisa kirim ke luar kota dengan aman?', 'Bisa. Kami kirim ke seluruh Indonesia dengan packing kayu/bubble wrap tebal dan opsi asuransi pengiriman.'],
    ['Apakah bisa tukar tambah (Trade-In)?', 'Bisa! Gunakan kalkulator simulasi di atas lalu kirim detail HP lamamu, tim kami akan segera menaksir harga terbaik.'],
    ['Apakah harga masih bisa nego?', 'Boleh, silakan chat admin via WhatsApp untuk negosiasi harga yang wajar.'],
    ['Apakah menerima service HP semua merek?', 'Ya! MG CARE melayani service iPhone, Samsung, Xiaomi, OPPO, Vivo, hingga kerusakan mesin/IC dengan diagnosa gratis dan garansi service.']
  ];

  let settings = {
    wa: '62882003805792',
    tel: '0882-0038-05792',
    ig: 'mgstore',
    jam: 'Buka 24 jam, setiap hari',
    lokasi: 'COD dan kirim ke seluruh Indonesia',
    stat_sold: '500+',
    stat_rating: '4,9/5',
    stat_checks: '20+'
  };

  let products = [];
  let activeBrand = 'Semua';
  let compareIds = [];

  const $ = (id) => document.getElementById(id);

  function esc(text) {
    return String(text ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[ch]));
  }

  function formatRp(num) {
    return 'Rp' + Number(num || 0).toLocaleString('id-ID');
  }

  function waUrl(message) {
    const cleanWa = String(settings.wa || '').replace(/[^0-9]/g, '');
    return `https://wa.me/${cleanWa}?text=${encodeURIComponent(message)}`;
  }

  function resolveProductImage(product) {
    if (
      typeof product.image_path === 'string' &&
      (/^\/uploads\/[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(product.image_path) ||
        /^\/assets\/catalog\/[a-z0-9-]+\.(jpg|png|webp)$/i.test(product.image_path))
    ) {
      return product.image_path;
    }
    const brand = String(product.brand || '').toLowerCase();
    if (brand.includes('apple') || brand.includes('iphone')) return '/assets/studio-apple.jpg';
    if (brand.includes('samsung')) return '/assets/studio-samsung.jpg';
    return '/assets/studio-android.jpg';
  }

  function productImages(product) {
    const list = Array.isArray(product.images)
      ? product.images.filter((src) => /^\/(uploads\/[0-9a-f-]{36}|assets\/catalog\/[a-z0-9-]+)\.(jpg|png|webp)$/i.test(src))
      : [];
    return list.length ? list : [resolveProductImage(product)];
  }

  function galleryMarkup(p) {
    const imgs = productImages(p);
    const slides = imgs.map((src, i) =>
      `<img src="${esc(src)}" alt="${esc(p.name)} foto ${i + 1}" loading="${i ? 'lazy' : 'eager'}" draggable="false">`
    ).join('');
    if (imgs.length < 2) return `<div class="gal-track">${slides}</div>`;
    return `<div class="gal-track" data-gal>${slides}</div>
      <button type="button" class="gal-nav prev" data-gal-step="-1" aria-label="Foto sebelumnya">&#8249;</button>
      <button type="button" class="gal-nav next" data-gal-step="1" aria-label="Foto berikutnya">&#8250;</button>
      <span class="gal-count mono" data-gal-count>1 / ${imgs.length}</span>`;
  }

  function modalGalleryMarkup(p) {
    const imgs = productImages(p);
    const thumbs = imgs.length > 1
      ? `<div class="mg-thumbs">${imgs.map((src, i) =>
          `<button type="button" class="mg-thumb${i === 0 ? ' on' : ''}" data-thumb="${esc(src)}" aria-label="Foto ${i + 1}"><img src="${esc(src)}" alt="" loading="lazy"></button>`
        ).join('')}</div>`
      : '';
    return `<div class="mg-gallery"><div class="mg-main"><img id="mgMainImg" src="${esc(imgs[0])}" alt="${esc(p.name)}"></div>${thumbs}</div>`;
  }

  // Reveal observer
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('show');
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08 })
    : null;

  function revealElements() {
    document.querySelectorAll('.rv:not(.show)').forEach((el) => {
      if (io) io.observe(el);
      else el.classList.add('show');
    });
  }

  function renderQcList(key) {
    const rows = QC_DATA[key] || QC_DATA.display;
    $('qcList').innerHTML = rows.map(([label, badge]) =>
      `<li><strong>${esc(label)}</strong><span>✓ ${esc(badge)}</span></li>`
    ).join('');
  }

  function updateEstimator() {
    const range = EST_RANGES[$('estBrand').value] || EST_RANGES.apple_std;
    const mult = Number($('estCond').value) || 1;
    const low = Math.round((range[0] * mult) / 100000) * 100000;
    const high = Math.round((range[1] * mult) / 100000) * 100000;
    $('estResult').textContent = `${formatRp(low)} – ${formatRp(high)}`;
  }

  function updateServiceEstimator() {
    const brand = $('srvBrand').value;
    const issue = $('srvType').value;
    const duration = SRV_DURATIONS[issue] || '±45 Menit';
    $('srvEstResult').textContent = `${duration} · Tanya Biaya via Admin`;
    const msg = `Halo MG STORE, saya mau konsultasi service HP ${brand} dengan kendala: ${issue}. Kira-kira estimasi biayanya berapa ya?`;
    if ($('srvDirectWa')) $('srvDirectWa').href = waUrl(msg);
  }

  function renderServiceCards() {
    $('srvGrid').innerHTML = SERVICES.map(([tag, title, desc, label, time]) => {
      const msg = `Halo MG STORE, saya mau konsultasi layanan ${title}. Boleh tanya estimasi biaya & jadwalnya?`;
      return `
        <article class="srv-card rv">
          <div class="srv-card-top">
            <span class="eyebrow">${esc(tag)}</span>
            <span class="srv-time">${esc(time)}</span>
          </div>
          <h3>${esc(title)}</h3>
          <p>${esc(desc)}</p>
          <div class="srv-card-foot">
            <span class="srv-price">${esc(label)}</span>
            <a class="btn-glass sm" href="${waUrl(msg)}" target="_blank" rel="noopener noreferrer">Konsultasi WA →</a>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderStaticSections() {
    renderQcList('display');
    updateEstimator();
    renderServiceCards();
    updateServiceEstimator();

    $('tm').innerHTML = TESTIMONIALS.map(([quote, author, role]) =>
      `<article class="tm-card rv"><div class="stars" aria-label="5 bintang">★★★★★</div><q>“${esc(quote)}”</q><div class="tm-author"><b>${esc(author)}</b>${esc(role)}</div></article>`
    ).join('');

    $('faqs').innerHTML = FAQS.map(([q, a]) =>
      `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`
    ).join('');
  }

  function renderSettings() {
    $('stats').innerHTML = [
      [settings.stat_sold, 'Unit terjual'],
      [settings.stat_rating, 'Rating pembeli'],
      [settings.stat_checks, 'Titik QC']
    ].map(([val, label]) => `<div><b>${esc(val)}</b><span>${esc(label)}</span></div>`).join('');

    $('prof').innerHTML = [
      ['Spesialisasi', 'HP Flagship Bekas'],
      ['Layanan', settings.lokasi],
      ['Jam Buka', settings.jam],
      ['Garansi', 'Garansi Toko Resmi']
    ].map(([k, v]) => `<div class="pr"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('');

    $('ct').innerHTML = [
      ['WhatsApp', settings.tel],
      ['Instagram', '@' + settings.ig],
      ['Jam Layanan', settings.jam],
      ['Pengiriman', settings.lokasi]
    ].map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('');

    const defaultMsg = 'Halo MG STORE, saya mau konsultasi & tanya stok HP bekas.';
    $('navWa').href = waUrl(defaultMsg);
    $('bentoWa').href = waUrl(defaultMsg);
    $('srvWa').href = waUrl('Halo MG STORE, saya mau konsultasi service HP.');
    $('faqWa').href = waUrl(defaultMsg);
    renderServiceCards();
    updateServiceEstimator();
    $('contactWa').href = waUrl('Halo MG STORE, saya mau beli HP bekas.');
    $('fabWa').href = waUrl(defaultMsg);
    $('ig').href = 'https://instagram.com/' + encodeURIComponent(settings.ig || 'mgstore');
  }

  function renderChips() {
    const brands = ['Semua', ...new Set(products.map((p) => p.brand).filter(Boolean))];
    if (!brands.includes(activeBrand)) activeBrand = 'Semua';
    $('chips').innerHTML = brands.map((b) =>
      `<button type="button" class="chip${b === activeBrand ? ' on' : ''}" data-brand="${esc(b)}">${esc(b)}</button>`
    ).join('');
  }

  function updateCompareDock() {
    const selected = compareIds.map((id) => products.find((p) => p.id === id)).filter(Boolean);
    const dock = $('compareDock');
    if (!selected.length) {
      dock.hidden = true;
      return;
    }
    dock.hidden = false;
    $('compareCount').textContent = `${selected.length} / 3 unit dipilih`;
    $('compareNames').textContent = selected.map((p) => p.name).join(' vs ');
  }

  function renderCatalog() {
    const readyCount = products.filter((p) => !p.sold).length;
    $('liveStockPill').textContent = `${readyCount} Unit Ready Hari Ini`;

    const q = ($('q').value || '').trim().toLowerCase();
    const statusFilter = $('statusFilter').value;
    const priceFilter = $('priceFilter').value;
    const sort = $('sort').value;

    const list = products.filter((p) => {
      if (activeBrand !== 'Semua' && p.brand !== activeBrand) return false;
      if (statusFilter === 'ready' && p.sold) return false;
      if (statusFilter === 'sold' && !p.sold) return false;
      if (priceFilter === 'under2' && p.price >= 2000000) return false;
      if (priceFilter === '2to4' && (p.price < 2000000 || p.price > 4000000)) return false;
      if (priceFilter === 'over4' && p.price <= 4000000) return false;
      if (q && !`${p.name} ${p.brand} ${p.spec} ${p.condition_label}`.toLowerCase().includes(q)) return false;
      return true;
    });

    list.sort((a, b) => {
      if (sort === 'lo') return a.price - b.price;
      if (sort === 'hi') return b.price - a.price;
      return b.id - a.id;
    });

    if (!list.length) {
      $('grid').innerHTML = '<div class="empty">Tidak ada unit yang cocok dengan filter kamu.</div>';
      renderChips();
      revealElements();
      return;
    }

    $('grid').innerHTML = list.map((p) => {
      const msg = `Halo MG STORE, saya tertarik dengan ${p.name} (${p.spec || '-'}) seharga ${formatRp(p.price)}. Apakah masih tersedia?`;
      const img = resolveProductImage(p);
      const hasDiscount = p.original_price && p.original_price > p.price;
      const pct = hasDiscount ? Math.round(((p.original_price - p.price) / p.original_price) * 100) : 0;
      const inCompare = compareIds.includes(p.id);

      return `
        <article class="prod-card rv">
          <div class="prod-stage">
            ${galleryMarkup(p)}
            <div class="stage-top">
              <span class="st-badge ${p.sold ? 'sold' : 'ready'}">${p.sold ? 'TERJUAL' : '● READY · ' + esc(p.condition_label).toUpperCase()}</span>
              ${p.battery ? `<span class="st-badge batt">BH ${esc(p.battery)}</span>` : ''}
            </div>
          </div>
          <div class="prod-body">
            <div class="prod-kicker">
              <span>${esc(p.brand).toUpperCase()}${p.featured && !p.sold ? ' · ★ UNGGULAN' : ''}</span>
              ${pct > 0 ? `<span class="disc-tag">HEMAT ${pct}%</span>` : ''}
            </div>
            <h3>${esc(p.name)}</h3>
            <div class="spec-pills">
              ${p.spec ? `<span>${esc(p.spec)}</span>` : ''}
              <span>${esc(p.warranty || 'Garansi Toko')}</span>
            </div>
            <div class="price-row">
              <span class="price-now">${formatRp(p.price)}</span>
              ${hasDiscount ? `<span class="price-old">${formatRp(p.original_price)}</span>` : (!p.sold ? '<span class="nego-pill">BISA NEGO</span>' : '')}
            </div>
            <div class="prod-actions">
              <button type="button" class="btn-glass sm" data-detail="${p.id}">Detail</button>
              <a class="btn-gold sm${p.sold ? ' off' : ''}" href="${waUrl(msg)}" target="_blank" rel="noopener noreferrer">${p.sold ? 'Terjual' : 'Pesan'}</a>
              <button type="button" class="cmp-btn${inCompare ? ' on' : ''}" data-compare="${p.id}" title="Bandingkan unit">${inCompare ? '✓' : 'VS'}</button>
            </div>
          </div>
        </article>`;
    }).join('');

    renderChips();
    updateCompareDock();
    revealElements();
  }

  function openProductModal(productId) {
    const p = products.find((item) => item.id === Number(productId));
    if (!p) return;

    const img = resolveProductImage(p);
    const msg = `Halo MG STORE, saya tertarik dengan ${p.name} (${p.spec || '-'}) seharga ${formatRp(p.price)}. Boleh minta video detail unitnya?`;
    const hasDiscount = p.original_price && p.original_price > p.price;

    $('modalCard').classList.remove('wide');
    $('modalBody').innerHTML = `
      ${modalGalleryMarkup(p)}
      <span class="eyebrow">${p.sold ? 'UNIT TERJUAL' : 'READY STOCK · ' + esc(p.condition_label).toUpperCase()}</span>
      <h3 id="modalTitle">${esc(p.name)}</h3>
      <div class="price-row">
        <span class="price-now">${formatRp(p.price)}</span>
        ${hasDiscount ? `<span class="price-old">${formatRp(p.original_price)}</span>` : ''}
      </div>
      <div class="modal-specs">
        <div><span>Merek</span><strong>${esc(p.brand)}</strong></div>
        <div><span>Spek / Kapasitas</span><strong>${esc(p.spec || '-')}</strong></div>
        <div><span>Kesehatan Baterai</span><strong>${esc(p.battery || '-')}</strong></div>
        <div><span>Garansi</span><strong>${esc(p.warranty || 'Garansi toko')}</strong></div>
      </div>
      <div class="modal-notes">
        <strong>Catatan QC &amp; Kondisi:</strong><br>
        ${esc(p.condition_notes || 'Unit sudah lolos inspeksi 20+ titik fungsi dan siap pakai.')}
      </div>
      <a class="btn-gold full-w${p.sold ? ' off' : ''}" href="${waUrl(msg)}" target="_blank" rel="noopener noreferrer">${p.sold ? 'Unit Sudah Terjual' : 'Pesan & Minta Video via WhatsApp'}</a>
    `;

    $('productModal').hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function openCompareModal() {
    const selected = compareIds.map((id) => products.find((p) => p.id === id)).filter(Boolean);
    if (selected.length < 2) {
      alert('Pilih minimal 2 HP untuk dibandingkan.');
      return;
    }
    $('modalCard').classList.add('wide');
    $('modalBody').innerHTML = `
      <span class="eyebrow">SIDE-BY-SIDE COMPARISON</span>
      <h3 id="modalTitle">Perbandingan ${selected.length} Unit Pilihan</h3>
      <div class="cmp-table-wrap">
        <table class="cmp-table">
          <thead>
            <tr><th>Parameter</th>${selected.map((p) => `<td><strong>${esc(p.name)}</strong></td>`).join('')}</tr>
          </thead>
          <tbody>
            <tr><th>Merek</th>${selected.map((p) => `<td>${esc(p.brand)}</td>`).join('')}</tr>
            <tr><th>Harga</th>${selected.map((p) => `<td class="mono"><strong>${formatRp(p.price)}</strong></td>`).join('')}</tr>
            <tr><th>Spek</th>${selected.map((p) => `<td>${esc(p.spec || '-')}</td>`).join('')}</tr>
            <tr><th>Baterai</th>${selected.map((p) => `<td>${esc(p.battery || '-')}</td>`).join('')}</tr>
            <tr><th>Kondisi</th>${selected.map((p) => `<td>${esc(p.condition_label)}</td>`).join('')}</tr>
            <tr><th>Garansi</th>${selected.map((p) => `<td>${esc(p.warranty || 'Garansi toko')}</td>`).join('')}</tr>
            <tr><th>Status</th>${selected.map((p) => `<td>${p.sold ? 'Terjual' : 'Ready Stock'}</td>`).join('')}</tr>
            <tr><th>Aksi</th>${selected.map((p) => {
              const msg = `Halo MG STORE, saya mau pesan ${p.name} (${p.spec || '-'}) seharga ${formatRp(p.price)}.`;
              return `<td><a class="btn-gold sm${p.sold ? ' off' : ''}" href="${waUrl(msg)}" target="_blank" rel="noopener noreferrer">${p.sold ? 'Terjual' : 'Pesan'}</a></td>`;
            }).join('')}</tr>
          </tbody>
        </table>
      </div>
    `;
    $('productModal').hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeProductModal() {
    $('productModal').hidden = true;
    $('modalCard').classList.remove('wide');
    document.body.style.overflow = '';
  }

  // Theme management (defaults to flagship luxury obsidian dark)
  function initTheme() {
    const saved = localStorage.getItem('mg-theme');
    if (saved === 'light' || saved === 'dark') {
      document.documentElement.setAttribute('data-theme', saved);
    }
    $('themeToggle').addEventListener('click', () => {
      const curr = document.documentElement.getAttribute('data-theme') || 'light';
      const next = curr === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('mg-theme', next);
    });
  }

  // Mobile menu
  function initMobileMenu() {
    const btn = $('menuToggle');
    const menu = $('mobileMenu');
    btn.addEventListener('click', () => {
      const nextHidden = !menu.hidden;
      menu.hidden = nextHidden;
      btn.setAttribute('aria-expanded', String(!nextHidden));
    });
    menu.addEventListener('click', (e) => {
      if (e.target.tagName === 'A') {
        menu.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function initServiceForm() {
    const form = $('serviceForm');
    const alertBox = $('srvAlert');
    const submitBtn = $('srvSubmit');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      alertBox.hidden = true;
      alertBox.className = 'form-alert';

      const fd = new FormData(form);
      const payload = {
        customer_name: fd.get('customer_name'),
        customer_wa: fd.get('customer_wa'),
        type: 'service',
        device_info: fd.get('device_info'),
        message: fd.get('message'),
        website: fd.get('website')
      };

      submitBtn.disabled = true;
      submitBtn.textContent = 'Mengirim Booking...';

      try {
        const res = await fetch('/api/public/inquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal mengirim booking service.');
        alertBox.textContent = 'Booking service diterima! Teknisi MG STORE akan segera menghubungi kamu via WhatsApp.';
        alertBox.classList.add('ok');
        alertBox.hidden = false;
        form.reset();
      } catch (err) {
        alertBox.textContent = err.message;
        alertBox.classList.add('err');
        alertBox.hidden = false;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Booking Service Sekarang';
      }
    });
  }

  // Trade-in Form
  function initTradeForm() {
    const form = $('tradeForm');
    const alertBox = $('tradeAlert');
    const submitBtn = $('tradeSubmit');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      alertBox.hidden = true;
      alertBox.className = 'form-alert';

      const fd = new FormData(form);
      const payload = {
        customer_name: fd.get('customer_name'),
        customer_wa: fd.get('customer_wa'),
        type: fd.get('type'),
        device_info: fd.get('device_info'),
        message: fd.get('message'),
        website: fd.get('website')
      };

      submitBtn.disabled = true;
      submitBtn.textContent = 'Mengirim...';

      try {
        const res = await fetch('/api/public/inquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal mengirim permintaan.');
        alertBox.textContent = data.message || 'Penawaran berhasil dikirim!';
        alertBox.classList.add('ok');
        alertBox.hidden = false;
        form.reset();
      } catch (err) {
        alertBox.textContent = err.message;
        alertBox.classList.add('err');
        alertBox.hidden = false;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Kirim Penawaran ke MG STORE';
      }
    });
  }

  async function loadStoreData() {
    try {
      const res = await fetch('/api/public/store', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (data.settings) settings = { ...settings, ...data.settings };
      if (Array.isArray(data.products)) products = data.products;
    } catch {
      $('grid').innerHTML = '<div class="empty">Gagal memuat katalog. Muat ulang halaman beberapa saat lagi.</div>';
    }
    renderSettings();
    renderCatalog();
    revealElements();
  }

  // Event wiring
  $('q').addEventListener('input', renderCatalog);
  $('statusFilter').addEventListener('change', renderCatalog);
  $('priceFilter').addEventListener('change', renderCatalog);
  $('sort').addEventListener('change', renderCatalog);
  $('estBrand').addEventListener('change', updateEstimator);
  $('estCond').addEventListener('change', updateEstimator);
  $('srvBrand').addEventListener('change', updateServiceEstimator);
  $('srvType').addEventListener('change', updateServiceEstimator);
  $('compareClear').addEventListener('click', () => { compareIds = []; renderCatalog(); });
  $('compareOpen').addEventListener('click', openCompareModal);

  document.addEventListener('scroll', (e) => {
    const track = e.target;
    if (!track || !track.matches || !track.matches('[data-gal]')) return;
    const idx = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)) + 1;
    const counter = track.parentElement.querySelector('[data-gal-count]');
    if (counter) counter.textContent = `${idx} / ${track.children.length}`;
  }, true);

  document.addEventListener('click', (e) => {
    const step = e.target.closest('[data-gal-step]');
    if (step) {
      const track = step.parentElement.querySelector('[data-gal]');
      if (track) track.scrollBy({ left: Number(step.dataset.galStep) * track.clientWidth, behavior: 'smooth' });
      return;
    }
    const thumb = e.target.closest('[data-thumb]');
    if (thumb) {
      const main = $('mgMainImg');
      if (main) main.src = thumb.dataset.thumb;
      document.querySelectorAll('.mg-thumb').forEach((t) => t.classList.toggle('on', t === thumb));
      return;
    }
    const pickSrv = e.target.closest('[data-pick-srv]');
    if (pickSrv) {
      const inp = $('srvDeviceInput');
      inp.value = `${pickSrv.dataset.pickSrv} – `;
      inp.focus();
      inp.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const qcBtn = e.target.closest('[data-qc]');
    if (qcBtn) {
      document.querySelectorAll('.qc-tab').forEach((b) => b.classList.remove('on'));
      qcBtn.classList.add('on');
      renderQcList(qcBtn.dataset.qc);
      return;
    }
    const brandBtn = e.target.closest('[data-brand]');
    if (brandBtn) {
      activeBrand = brandBtn.dataset.brand;
      renderCatalog();
      return;
    }
    const cmpBtn = e.target.closest('[data-compare]');
    if (cmpBtn) {
      const id = Number(cmpBtn.dataset.compare);
      if (compareIds.includes(id)) compareIds = compareIds.filter((x) => x !== id);
      else if (compareIds.length < 3) compareIds.push(id);
      renderCatalog();
      return;
    }
    const detailBtn = e.target.closest('[data-detail]');
    if (detailBtn) {
      openProductModal(detailBtn.dataset.detail);
      return;
    }
    if (e.target === $('productModal') || e.target === $('modalClose')) {
      closeProductModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('productModal').hidden) closeProductModal();
  });

  // Scroll progress bar, capsule navbar shrink & active section spy
  function initScrollChoreography() {
    const bar = $('scrollProgress');
    const navShell = document.querySelector('.nav-shell');
    const navAnchors = [...document.querySelectorAll('.nav-links a')];
    const sections = navAnchors
      .map((a) => document.querySelector(a.getAttribute('href')))
      .filter(Boolean);

    const onScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (bar && docHeight > 0) {
        bar.value = Math.min(100, Math.max(0, Math.round((scrollTop / docHeight) * 100)));
      }
      if (navShell) {
        navShell.classList.toggle('scrolled', scrollTop > 40);
      }
      let currentId = '';
      for (const sec of sections) {
        if (scrollTop >= sec.offsetTop - 160) currentId = '#' + sec.id;
      }
      navAnchors.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === currentId));
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Interactive 2D Canvas Cursor Spotlight (100% CSP-safe, zero inline CSS)
  function initCursorSpotlight() {
    const cvs = $('spotlightCanvas');
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    let w = (cvs.width = window.innerWidth);
    let h = (cvs.height = window.innerHeight);
    let tx = w * 0.65;
    let ty = h * 0.35;
    let cx = tx;
    let cy = ty;

    window.addEventListener('resize', () => {
      w = cvs.width = window.innerWidth;
      h = cvs.height = window.innerHeight;
    });

    window.addEventListener('pointermove', (e) => {
      tx = e.clientX;
      ty = e.clientY;
    }, { passive: true });

    function drawSpotlight() {
      cx += (tx - cx) * 0.09;
      cy += (ty - cy) * 0.09;
      ctx.clearRect(0, 0, w, h);
      const isLight = document.documentElement.getAttribute('data-theme') === 'light';
      const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 420);
      grad.addColorStop(0, isLight ? 'rgba(184, 137, 44, 0.10)' : 'rgba(229, 193, 123, 0.09)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      requestAnimationFrame(drawSpotlight);
    }
    requestAnimationFrame(drawSpotlight);
  }

  const heroXrayBtn = $('heroXrayBtn');
  if (heroXrayBtn) {
    heroXrayBtn.addEventListener('click', () => {
      if (typeof window.mgStoreSet3DMode === 'function') {
        window.mgStoreSet3DMode('exploded');
      }
    });
  }

  initTheme();
  initMobileMenu();
  initScrollChoreography();
  initCursorSpotlight();
  initServiceForm();
  initTradeForm();
  renderStaticSections();
  renderSettings();
  loadStoreData();
})();
