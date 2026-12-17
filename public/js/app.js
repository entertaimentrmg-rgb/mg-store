'use strict';

(() => {
  const SERVICES = [
    ['smartphone', 'LCD & LAYAR', 'Ganti LCD / Layar Original', 'Layar pecah, bergaris, touch error, atau green screen. True Tone & warna tetap terjaga.', 'Diagnosa Gratis', '±45 Menit'],
    ['battery-charging', 'BATERAI', 'Ganti Baterai High-Capacity', 'Solusi baterai cepat drop, kembung, atau service. Sel berkualitas & bergaransi.', 'Diagnosa Gratis', '±30 Menit'],
    ['camera', 'BIOMETRIK & CAM', 'Kamera, Face ID & Speaker', 'Perbaikan kamera buram/getar, kaca lensa pecah, Face ID error, speaker sember, atau mic mati.', 'Diagnosa Gratis', '±60 Menit'],
    ['cpu', 'MESIN & IC', 'Service IC, Mati Total & Kena Air', 'Penanganan korsleting, IC charging, IC sinyal, hingga HP kena air dengan mikroskop presisi.', 'Cek & Konsultasi', '1–3 Hari'],
    ['shield-check', 'BODY & HOUSING', 'Ganti Backdoor & Housing', 'Ganti kaca belakang pecah dengan laser presisi atau ganti frame agar fisik kembali mulus.', 'Diagnosa Gratis', '±60 Menit'],
    ['refresh-cw', 'SOFTWARE', 'Software, Bootloop & Backup', 'Atasi stuck logo, bootloop, update OS gagal, serta pemulihan data secara aman.', 'Diagnosa Gratis', '±30 Menit']
  ];

  const SRV_DURATIONS = {
    'Ganti LCD / Layar Pecah': '±45 Menit (Bisa Ditunggu)',
    'Ganti Baterai Drop / Kembung': '±30 Menit (Bisa Ditunggu)',
    'Port Charging / Speaker / Mic': '±45 Menit (Bisa Ditunggu)',
    'Kamera / Face ID / Kaca Lensa': '±60 Menit',
    'Service IC / Mati Total / Kena Air': '1–3 Hari Kerja (Cek Kondisi Dulu)',
    'Software / Bootloop / Stuck Logo': '±30 Menit (Bisa Ditunggu)'
  };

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
    ['Bisa kirim ke luar kota dengan aman?', 'Bisa. Kami kirim ke seluruh Indonesia dengan bubble wrap tebal dan opsi asuransi pengiriman.'],
    ['Apakah bisa tukar tambah (Trade-In)?', 'Bisa! Gunakan kalkulator simulasi di atas lalu kirim detail HP lamamu, tim kami akan segera menaksir harga terbaik.'],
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
  let activeQuick = 'all';
  let compareIds = [];
  let swiperInstances = [];
  let activeModalPrice = 0;

  const $ = (id) => document.getElementById(id);

  function esc(text) {
    return String(text ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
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

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function galleryMarkup(p) {
    const imgs = productImages(p);
    const slides = imgs.map((src, i) =>
      `<div class="swiper-slide"><img src="${esc(src)}" alt="${esc(p.name)} foto ${i + 1}" loading="${i ? 'lazy' : 'eager'}"></div>`
    ).join('');
    const nav = imgs.length > 1
      ? `<div class="swiper-button-prev"></div><div class="swiper-button-next"></div><div class="swiper-pagination"></div><span class="gal-count mono" data-gal-count>1 / ${imgs.length}</span>`
      : '';
    return `<div class="swiper" data-prod-swiper><div class="swiper-wrapper">${slides}</div>${nav}</div>`;
  }

  function initCardSwipers() {
    swiperInstances.forEach((s) => { try { s.destroy(true, true); } catch {} });
    swiperInstances = [];
    if (typeof window.Swiper !== 'function') return;
    document.querySelectorAll('[data-prod-swiper]').forEach((el) => {
      const total = el.querySelectorAll('.swiper-slide').length;
      if (total < 2) return;
      const counter = el.querySelector('[data-gal-count]');
      const instance = new window.Swiper(el, {
        slidesPerView: 1,
        speed: 380,
        grabCursor: true,
        navigation: {
          nextEl: el.querySelector('.swiper-button-next'),
          prevEl: el.querySelector('.swiper-button-prev')
        },
        pagination: {
          el: el.querySelector('.swiper-pagination'),
          clickable: true
        },
        on: {
          slideChange(sw) {
            if (counter) counter.textContent = `${sw.activeIndex + 1} / ${total}`;
          }
        }
      });
      swiperInstances.push(instance);
    });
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
    $('srvGrid').innerHTML = SERVICES.map(([iconName, tag, title, desc, label, time]) => {
      const msg = `Halo MG STORE, saya mau konsultasi layanan ${title}. Boleh tanya estimasi biaya & jadwalnya?`;
      return `
        <article class="srv-card">
          <div class="srv-card-top">
            <div class="srv-title-group">
              <span class="srv-icon"><i data-lucide="${esc(iconName)}"></i></span>
              <span class="eyebrow srv-tag">${esc(tag)}</span>
            </div>
            <span class="srv-time">${esc(time)}</span>
          </div>
          <h3>${esc(title)}</h3>
          <p>${esc(desc)}</p>
          <div class="srv-card-foot">
            <span class="srv-price">${esc(label)}</span>
            <a class="btn-glass sm" href="${waUrl(msg)}" target="_blank" rel="noopener noreferrer">Konsultasi WA ›</a>
          </div>
        </article>`;
    }).join('');
    refreshIcons();
  }

  function renderStaticSections() {
    renderQcList('display');
    updateEstimator();
    renderServiceCards();
    updateServiceEstimator();

    $('tm').innerHTML = TESTIMONIALS.map(([quote, author, role]) =>
      `<article class="tm-card"><div class="stars" aria-label="5 bintang">★★★★★</div><q>“${esc(quote)}”</q><div class="tm-author"><b>${esc(author)}</b>${esc(role)}</div></article>`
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
    $('contactWa').href = waUrl('Halo MG STORE, saya mau beli HP bekas.');
    $('ig').href = 'https://instagram.com/' + encodeURIComponent(settings.ig || 'mgstore');
    renderServiceCards();
    updateServiceEstimator();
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
      if (activeQuick === '5g' && !`${p.name} ${p.spec}`.toLowerCase().includes('5g')) return false;
      if (activeQuick === 'under2' && p.price >= 2000000) return false;
      if (activeQuick === 'featured' && !p.featured) return false;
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
      return;
    }

    $('grid').innerHTML = list.map((p) => {
      const msg = `Halo MG STORE, saya tertarik dengan ${p.name} (${p.spec || '-'}) seharga ${formatRp(p.price)}. Apakah masih tersedia?`;
      const hasDiscount = p.original_price && p.original_price > p.price;
      const pct = hasDiscount ? Math.round(((p.original_price - p.price) / p.original_price) * 100) : 0;
      const inCompare = compareIds.includes(p.id);

      return `
        <article class="prod-card">
          <div class="prod-stage">
            ${galleryMarkup(p)}
            <div class="stage-top">
              <span class="st-badge ${p.sold ? 'sold' : 'ready'}">${p.sold ? 'TERJUAL' : '● READY · ' + esc(p.condition_label).toUpperCase()}</span>
              ${p.battery ? `<span class="st-badge batt">BH ${esc(p.battery)}</span>` : ''}
            </div>
          </div>
          <div class="prod-body">
            <div class="prod-kicker">
              <span>${esc(p.brand).toUpperCase()}${p.featured && !p.sold ? ' · UNGGULAN' : ''}</span>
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
              <a class="btn-primary sm${p.sold ? ' off' : ''}" href="${waUrl(msg)}" target="_blank" rel="noopener noreferrer">${p.sold ? 'Terjual' : 'Pesan'}</a>
              <button type="button" class="cmp-btn${inCompare ? ' on' : ''}" data-compare="${p.id}" title="Bandingkan unit">${inCompare ? '✓' : 'VS'}</button>
            </div>
          </div>
        </article>`;
    }).join('');

    renderChips();
    updateCompareDock();
    initCardSwipers();
  }

  function openProductModal(productId) {
    const p = products.find((item) => item.id === Number(productId));
    if (!p) return;

    const msg = `Halo MG STORE, saya tertarik dengan ${p.name} (${p.spec || '-'}) seharga ${formatRp(p.price)}. Boleh minta video detail unitnya?`;
    const hasDiscount = p.original_price && p.original_price > p.price;
    activeModalPrice = p.price;

    $('modalCard').classList.remove('wide');
    $('modalBody').innerHTML = `
      ${modalGalleryMarkup(p)}
      <span class="eyebrow">${p.sold ? 'UNIT TERJUAL' : 'READY STOCK · ' + esc(p.condition_label).toUpperCase()}</span>
      <h3 id="modalTitle">${esc(p.name)}</h3>
      <div class="price-row">
        <span class="price-now">${formatRp(p.price)}</span>
        ${hasDiscount ? `<span class="price-old">${formatRp(p.original_price)}</span>` : (!p.sold ? '<span class="nego-pill">BISA NEGO</span>' : '')}
      </div>
      <div class="modal-specs">
        <div><span>Merek</span><strong>${esc(p.brand)}</strong></div>
        <div><span>Spek / Kapasitas</span><strong>${esc(p.spec || '-')}</strong></div>
        <div><span>Baterai</span><strong>${esc(p.battery || '-')}</strong></div>
        <div><span>Garansi</span><strong>${esc(p.warranty || 'Garansi toko')}</strong></div>
      </div>
      <div class="modal-notes">
        <strong>Catatan Kondisi:</strong><br>
        ${esc(p.condition_notes || 'Unit sudah lolos inspeksi 20+ titik fungsi dan siap pakai.')}
      </div>
      ${!p.sold ? `
      <div class="calc-box">
        <div class="calc-head"><span>Simulasi Pembayaran / Cicilan</span><span>Estimasi 0%</span></div>
        <div class="calc-pills" role="group" aria-label="Pilih tenor">
          <button type="button" class="calc-pill on" data-tenor="1">Cash/COD</button>
          <button type="button" class="calc-pill" data-tenor="3">3 Bln</button>
          <button type="button" class="calc-pill" data-tenor="6">6 Bln</button>
          <button type="button" class="calc-pill" data-tenor="12">12 Bln</button>
        </div>
        <div class="calc-res"><span id="calcLabel">Bayar Penuh / COD</span><strong id="calcAmount">${formatRp(p.price)}</strong></div>
      </div>` : ''}
      <div class="modal-cta-row">
        <a class="btn-primary full-w${p.sold ? ' off' : ''}" href="${waUrl(msg)}" target="_blank" rel="noopener noreferrer">${p.sold ? 'Unit Sudah Terjual' : 'Pesan & Nego via WhatsApp'}</a>
        <button type="button" class="btn-glass" data-share-unit="${p.id}" title="Salin link produk">Salin Link</button>
      </div>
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
          <thead><tr><th>Parameter</th>${selected.map((p) => `<td><strong>${esc(p.name)}</strong></td>`).join('')}</tr></thead>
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
              return `<td><a class="btn-primary sm${p.sold ? ' off' : ''}" href="${waUrl(msg)}" target="_blank" rel="noopener noreferrer">${p.sold ? 'Terjual' : 'Pesan'}</a></td>`;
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

  function initFormHandler(formId, alertId, btnId, fixedType, defaultBtnText, successText) {
    const form = $(formId);
    const alertBox = $(alertId);
    const submitBtn = $(btnId);
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      alertBox.hidden = true;
      alertBox.className = 'form-alert';
      const fd = new FormData(form);
      const payload = {
        customer_name: fd.get('customer_name'),
        customer_wa: fd.get('customer_wa'),
        type: fixedType || fd.get('type'),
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
        alertBox.textContent = successText || data.message || 'Berhasil dikirim!';
        alertBox.classList.add('ok');
        alertBox.hidden = false;
        form.reset();
      } catch (err) {
        alertBox.textContent = err.message;
        alertBox.classList.add('err');
        alertBox.hidden = false;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = defaultBtnText;
      }
    });
  }

  function initAnimationsAndScroll() {
    const bar = $('scrollProgress');
    const navAnchors = [...document.querySelectorAll('.nav-links a')];
    const sections = navAnchors.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);

    const updateScrollState = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (bar && docHeight > 0) bar.value = Math.min(100, Math.max(0, Math.round((scrollTop / docHeight) * 100)));
      let currentId = '';
      for (const sec of sections) {
        if (scrollTop >= sec.offsetTop - 160) currentId = '#' + sec.id;
      }
      navAnchors.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === currentId));
    };

    window.addEventListener('scroll', updateScrollState, { passive: true });
    updateScrollState();

    // Lenis inertial smooth scroll
    if (typeof window.Lenis === 'function') {
      const lenis = new window.Lenis({ duration: 1.05, smoothWheel: true });
      function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
      }
      requestAnimationFrame(raf);
    }

    // GSAP hero entrance + ScrollTrigger parallax & section reveals
    if (window.gsap) {
      if (window.ScrollTrigger) {
        window.gsap.registerPlugin(window.ScrollTrigger);
        window.gsap.to('.hero-bg-media img', {
          yPercent: 14,
          scale: 1.12,
          ease: 'none',
          scrollTrigger: {
            trigger: '.hero-keynote',
            start: 'top top',
            end: 'bottom top',
            scrub: true
          }
        });
        document.querySelectorAll('.sec, .sec-pro').forEach((sec) => {
          window.gsap.from(sec.querySelectorAll('h2, .srv-card, .bento-card, .tm-card'), {
            y: 22,
            opacity: 0,
            duration: 0.65,
            stagger: 0.06,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: sec, start: 'top 84%', once: true }
          });
        });
      }
      window.gsap.from('.gsap-hero', {
        y: 26,
        opacity: 0,
        duration: 0.75,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity'
      });
    }
  }

  function showToast(text) {
    const el = document.createElement('div');
    el.className = 'toast-msg';
    el.textContent = text;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2400);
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
    // Deep-link support: ?unit=<id> opens that phone's modal automatically
    const unitParam = new URLSearchParams(window.location.search).get('unit');
    if (unitParam && products.some((p) => String(p.id) === unitParam)) {
      openProductModal(Number(unitParam));
    }
  }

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

  document.addEventListener('click', (e) => {
    const quickBtn = e.target.closest('[data-quick]');
    if (quickBtn) {
      activeQuick = quickBtn.dataset.quick;
      document.querySelectorAll('[data-quick]').forEach((b) => b.classList.toggle('on', b === quickBtn));
      renderCatalog();
      return;
    }
    const tenorBtn = e.target.closest('[data-tenor]');
    if (tenorBtn) {
      const m = Number(tenorBtn.dataset.tenor) || 1;
      document.querySelectorAll('[data-tenor]').forEach((b) => b.classList.toggle('on', b === tenorBtn));
      const lbl = $('calcLabel');
      const amt = $('calcAmount');
      if (lbl && amt) {
        lbl.textContent = m === 1 ? 'Bayar Penuh / COD' : `Cicilan ${m}× per bulan`;
        amt.textContent = m === 1 ? formatRp(activeModalPrice) : `${formatRp(Math.round(activeModalPrice / m))}/bln`;
      }
      return;
    }
    const shareBtn = e.target.closest('[data-share-unit]');
    if (shareBtn) {
      const shareUrl = `${window.location.origin}/?unit=${shareBtn.dataset.shareUnit}`;
      navigator.clipboard?.writeText(shareUrl).then(() => showToast('Link produk disalin! Siap ditempel ke WA/IG/TikTok.')).catch(() => showToast(shareUrl));
      return;
    }
    const thumb = e.target.closest('[data-thumb]');
    if (thumb) {
      const main = $('mgMainImg');
      if (main) main.src = thumb.dataset.thumb;
      document.querySelectorAll('.mg-thumb').forEach((t) => t.classList.toggle('on', t === thumb));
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

  initTheme();
  initMobileMenu();
  initAnimationsAndScroll();
  initFormHandler('serviceForm', 'srvAlert', 'srvSubmit', 'service', 'Kirim Booking & Minta Dihubungi', 'Booking service diterima! Teknisi MG STORE akan segera menghubungi kamu via WhatsApp.');
  initFormHandler('tradeForm', 'tradeAlert', 'tradeSubmit', null, 'Kirim Penawaran ke MG STORE', 'Penawaran berhasil dikirim! Admin MG STORE akan segera menghubungi kamu.');
  renderStaticSections();
  renderSettings();
  refreshIcons();
  loadStoreData();
})();
