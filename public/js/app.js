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
  let savedIds = [];
  let swiperInstances = [];
  let activeModalPrice = 0;
  let lbImages = [];
  let lbIndex = 0;
  let lbTitle = '';

  try {
    const rawSaved = JSON.parse(localStorage.getItem('mg-saved') || '[]');
    if (Array.isArray(rawSaved)) savedIds = rawSaved.map(Number).filter(Boolean);
  } catch { savedIds = []; }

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

  function updateSavedBadges() {
    const validCount = savedIds.filter((id) => products.some((p) => p.id === id)).length;
    const navBadge = $('favNavCount');
    if (navBadge) {
      navBadge.textContent = String(validCount);
      navBadge.hidden = validCount === 0;
    }
    const pillCount = $('savedPillCount');
    if (pillCount) pillCount.textContent = String(validCount);
  }

  function toggleSavedUnit(id) {
    const num = Number(id);
    if (savedIds.includes(num)) {
      savedIds = savedIds.filter((x) => x !== num);
      showToast('Dihapus dari daftar tersimpan.');
    } else {
      savedIds.push(num);
      showToast('Unit disimpan ke Wishlist kamu!');
    }
    try { localStorage.setItem('mg-saved', JSON.stringify(savedIds)); } catch {}
    updateSavedBadges();
    renderCatalog();
  }

  function openLightbox(imgs, startIndex, title) {
    if (!Array.isArray(imgs) || !imgs.length) return;
    lbImages = imgs;
    lbIndex = Math.max(0, Math.min(imgs.length - 1, Number(startIndex) || 0));
    lbTitle = title || 'MG STORE';
    renderLightboxSlide();
    $('lightboxModal').hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function renderLightboxSlide() {
    $('lbImg').src = lbImages[lbIndex];
    $('lbCaption').textContent = `${lbTitle}  ·  FOTO ${lbIndex + 1} / ${lbImages.length}`;
    const multi = lbImages.length > 1;
    $('lbPrev').hidden = !multi;
    $('lbNext').hidden = !multi;
  }

  function stepLightbox(delta) {
    if (lbImages.length < 2) return;
    lbIndex = (lbIndex + delta + lbImages.length) % lbImages.length;
    renderLightboxSlide();
  }

  function closeLightbox() {
    $('lightboxModal').hidden = true;
    if ($('productModal').hidden && $('cmdModal').hidden) {
      document.body.style.overflow = '';
    }
  }

  function openCommandPalette() {
    $('cmdModal').hidden = false;
    $('cmdInput').value = '';
    renderCommandResults('');
    document.body.style.overflow = 'hidden';
    setTimeout(() => $('cmdInput').focus(), 20);
  }

  function closeCommandPalette() {
    $('cmdModal').hidden = true;
    if ($('productModal').hidden && $('lightboxModal').hidden) {
      document.body.style.overflow = '';
    }
  }

  function renderCommandResults(query) {
    const q = String(query || '').trim().toLowerCase();
    const actions = [
      { kind: 'nav', target: '#katalog', title: 'Jelajahi Katalog Unit Ready', sub: 'Lihat semua unit & foto asli', tag: 'KATALOG' },
      { kind: 'nav', target: '#hardware-3d', title: 'Buka 3D X-Ray Hardware Inspector', sub: 'Putar 360° & bedah 4 lapisan mesin', tag: '3D LAB' },
      { kind: 'nav', target: '#service', title: 'Konsultasi & Booking Service HP', sub: 'Diagnosa gratis langsung ke teknisi', tag: 'MG CARE' },
      { kind: 'nav', target: '#lacak-tiket', title: 'Lacak Tiket Service / Booking', sub: 'Cek status progres dengan kode MG-XXXXXX', tag: 'TRACKER' },
      { kind: 'nav', target: '#tukartambah', title: 'Simulasi Tukar Tambah (Trade-In)', sub: 'Hitung estimasi nilai HP lamamu', tag: 'TRADE-IN' },
      { kind: 'theme', target: '', title: 'Ubah Tema (Alabaster Light / Obsidian Dark)', sub: 'Ganti suasana tampilan seketika', tag: 'TEMA' }
    ];

    const prodItems = products.map((p) => ({
      kind: 'unit',
      id: p.id,
      title: `${p.brand} ${p.name}`,
      sub: `${p.spec || '-'} · ${p.condition_label} · ${p.sold ? 'Terjual' : 'Ready Stock'}`,
      tag: formatRp(p.price)
    }));

    const combined = [...prodItems, ...actions].filter((item) =>
      !q || `${item.title} ${item.sub} ${item.tag}`.toLowerCase().includes(q)
    );

    if (!combined.length) {
      $('cmdResults').innerHTML = '<div class="empty">Tidak ditemukan hasil yang cocok.</div>';
      return;
    }

    $('cmdResults').innerHTML = combined.slice(0, 10).map((item) => `
      <button type="button" class="cmd-item" data-cmd-kind="${esc(item.kind)}" data-cmd-target="${esc(item.id || item.target)}">
        <div>
          <strong>${esc(item.title)}</strong>
          <small>${esc(item.sub)}</small>
        </div>
        <span class="cmd-tag mono">${esc(item.tag)}</span>
      </button>
    `).join('');
  }

  function updateJsonLd() {
    const el = $('storeJsonLd');
    if (!el) return;
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'MobilePhoneStore',
      name: 'MG STORE',
      description: 'Butik jual, beli, tukar tambah HP bekas flagship berkualitas 20+ titik QC dan Service HP profesional bergaransi.',
      url: window.location.origin + '/',
      image: window.location.origin + '/assets/logo-mg.jpg',
      telephone: settings.tel || '+62882003805792',
      openingHours: 'Mo-Su 00:00-23:59',
      makesOffer: products.filter((p) => !p.sold).map((p) => ({
        '@type': 'Offer',
        priceCurrency: 'IDR',
        price: p.price,
        availability: 'https://schema.org/InStock',
        itemCondition: 'https://schema.org/UsedCondition',
        itemOffered: {
          '@type': 'Product',
          name: `${p.brand} ${p.name} (${p.spec || ''})`.trim(),
          brand: { '@type': 'Brand', name: p.brand },
          image: window.location.origin + productImages(p)[0],
          description: p.condition_notes || p.condition_label
        }
      }))
    };
    el.textContent = JSON.stringify(schema);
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
      if (activeQuick === 'saved' && !savedIds.includes(p.id)) return false;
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
      const isSaved = savedIds.includes(p.id);

      return `
        <article class="prod-card">
          <div class="prod-stage">
            ${galleryMarkup(p)}
            <button type="button" class="fav-card-btn${isSaved ? ' on' : ''}" data-fav="${p.id}" aria-label="Simpan ke wishlist" title="Simpan ke Wishlist"><i data-lucide="heart"></i></button>
            <button type="button" class="zoom-card-btn" data-zoom="${p.id}" aria-label="Perbesar foto HD" title="Inspeksi Foto Resolusi Penuh"><i data-lucide="maximize-2"></i></button>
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
    updateSavedBadges();
    initCardSwipers();
    refreshIcons();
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
      <div class="qc-cert">
        <div class="qc-cert-left">
          <i data-lucide="badge-check"></i>
          <div>
            <strong>SERTIFIKAT LOLOS QC MG STORE</strong>
            <span>20/20 Titik Hardware, Layar, Baterai &amp; Sinyal Terverifikasi</span>
          </div>
        </div>
        <span class="qc-cert-id mono">QC-MG-${String(p.id).padStart(4, '0')}</span>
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
    refreshIcons();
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
    refreshIcons();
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
        const ticketBadge = data.tracking_code ? ` Simpan Kode Tiket Kamu: ${data.tracking_code} (bisa dilacak kapan saja di bawah).` : '';
        alertBox.textContent = (successText || data.message || 'Berhasil dikirim!') + ticketBadge;
        alertBox.classList.add('ok');
        alertBox.hidden = false;
        if (data.tracking_code && $('trackerInput')) {
          $('trackerInput').value = data.tracking_code;
        }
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
    updateSavedBadges();
    updateJsonLd();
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
  // Smart Phone Concierge Matchmaker
  let cgBudget = 'any';
  let cgNeed = 'allround';

  function renderConciergeMatches() {
    const box = $('conciergeResults');
    if (!box) return;
    const ready = products.filter((p) => !p.sold);
    const scored = ready.map((p) => {
      let score = 72;
      const text = `${p.name} ${p.brand} ${p.spec} ${p.condition_notes}`.toLowerCase();
      if (cgBudget === 'under15') score += p.price <= 1500000 ? 22 : -30;
      else if (cgBudget === '15to25') score += p.price >= 1400000 && p.price <= 2500000 ? 22 : -20;
      else if (cgBudget === 'over25') score += p.price > 2500000 ? 24 : -15;
      else score += 12;

      if (cgNeed === '5g') score += text.includes('5g') ? 16 : -10;
      else if (cgNeed === 'camera') score += (text.includes('108mp') || text.includes('a36') || text.includes('pro')) ? 16 : 4;
      else if (cgNeed === 'value') score += p.price <= 1500000 ? 18 : 2;
      else score += p.featured ? 12 : 8;

      const pct = Math.max(60, Math.min(99, score));
      return { p, pct };
    }).sort((a, b) => b.pct - a.pct);

    if (!scored.length) {
      box.innerHTML = '<div class="empty">Belum ada unit ready saat ini.</div>';
      return;
    }

    box.innerHTML = scored.slice(0, 3).map(({ p, pct }) => `
      <div class="cg-item">
        <img src="${esc(productImages(p)[0])}" alt="${esc(p.name)}" loading="lazy">
        <div>
          <span class="cg-match mono">${pct}% COCOK · ${esc(p.brand)}</span>
          <h4>${esc(p.name)}</h4>
          <p>${esc(p.spec || '-')} · ${esc(p.warranty || 'Bisa Nego')}</p>
          <div class="cg-price">${formatRp(p.price)}</div>
        </div>
        <button type="button" class="btn-primary sm" data-cg-open="${p.id}">Lihat Unit</button>
      </div>
    `).join('');
  }

  function openConcierge() {
    renderConciergeMatches();
    $('conciergeModal').hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeConcierge() {
    $('conciergeModal').hidden = true;
    if ($('productModal').hidden && $('lightboxModal').hidden && $('cmdModal').hidden) {
      document.body.style.overflow = '';
    }
  }

  const openConciergeBtn = $('openConciergeBtn');
  if (openConciergeBtn) openConciergeBtn.addEventListener('click', openConcierge);
  const conciergeClose = $('conciergeClose');
  if (conciergeClose) conciergeClose.addEventListener('click', closeConcierge);

  $('compareClear').addEventListener('click', () => { compareIds = []; renderCatalog(); });
  $('compareOpen').addEventListener('click', openCompareModal);
  $('cmdTrigger').addEventListener('click', openCommandPalette);
  $('cmdClose').addEventListener('click', closeCommandPalette);
  $('cmdInput').addEventListener('input', (e) => renderCommandResults(e.target.value));
  $('lbClose').addEventListener('click', closeLightbox);
  $('lbPrev').addEventListener('click', () => stepLightbox(-1));
  $('lbNext').addEventListener('click', () => stepLightbox(1));
  $('favNavBtn').addEventListener('click', () => {
    activeQuick = 'saved';
    document.querySelectorAll('[data-quick]').forEach((b) => b.classList.toggle('on', b.dataset.quick === 'saved'));
    renderCatalog();
    document.getElementById('katalog')?.scrollIntoView({ behavior: 'smooth' });
  });

  $('trackerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const box = $('trackerResult');
    const code = ($('trackerInput').value || '').trim().toUpperCase();
    const btn = $('trackerBtn');
    if (!code) return;
    btn.disabled = true;
    btn.textContent = 'Melacak...';
    try {
      const res = await fetch(`/api/public/track/${encodeURIComponent(code)}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Tiket tidak ditemukan.');
      const t = data.ticket;
      const stages = ['new', 'contacted', 'in_progress', 'done'];
      const currIdx = Math.max(0, stages.indexOf(t.status));
      const labels = [
        ['01 · Diterima', 'Tiket masuk ke antrean sistem'],
        ['02 · Dihubungi', 'Konfirmasi detail & estimasi admin'],
        ['03 · Dikerjakan', 'Proses pengerjaan / inspeksi QC'],
        ['04 · Selesai', 'Unit siap diambil / dikirim']
      ];
      const typeMap = { service: 'Service HP', trade_in: 'Trade-In', order: 'Booking Unit', contact: 'Konsultasi' };
      box.innerHTML = `
        <div class="trk-meta">
          <div>
            <span class="trk-code mono">${esc(t.tracking_code)}</span> · <strong>${esc(typeMap[t.type] || t.type)}</strong>
            <div class="trk-sub mono">${esc(t.customer_masked)} · ${esc(t.device_info)}</div>
          </div>
          <span class="pill-mono">${esc(t.created_at)} UTC</span>
        </div>
        <div class="trk-steps">
          ${labels.map(([title, desc], idx) => `
            <div class="trk-step${idx < currIdx ? ' done' : idx === currIdx ? ' active' : ''}">
              <strong>${esc(title)}</strong>
              <span>${esc(desc)}</span>
            </div>
          `).join('')}
        </div>
        ${t.admin_notes ? `<div class="trk-note"><strong>Catatan Teknisi / Admin:</strong> ${esc(t.admin_notes)}</div>` : ''}
      `;
      box.hidden = false;
    } catch (err) {
      box.innerHTML = `<div class="form-alert err">${esc(err.message)}</div>`;
      box.hidden = false;
    } finally {
      btn.disabled = false;
      btn.textContent = 'Lacak Tiket';
    }
  });

  document.addEventListener('click', (e) => {
    const cgBudgetBtn = e.target.closest('[data-cg-budget]');
    if (cgBudgetBtn) {
      cgBudget = cgBudgetBtn.dataset.cgBudget;
      document.querySelectorAll('[data-cg-budget]').forEach((b) => b.classList.toggle('on', b === cgBudgetBtn));
      renderConciergeMatches();
      return;
    }
    const cgNeedBtn = e.target.closest('[data-cg-need]');
    if (cgNeedBtn) {
      cgNeed = cgNeedBtn.dataset.cgNeed;
      document.querySelectorAll('[data-cg-need]').forEach((b) => b.classList.toggle('on', b === cgNeedBtn));
      renderConciergeMatches();
      return;
    }
    const cgOpen = e.target.closest('[data-cg-open]');
    if (cgOpen) {
      closeConcierge();
      openProductModal(Number(cgOpen.dataset.cgOpen));
      return;
    }
    if (e.target === $('conciergeModal')) {
      closeConcierge();
      return;
    }
    const cmdBtn = e.target.closest('[data-cmd-kind]');
    if (cmdBtn) {
      const kind = cmdBtn.dataset.cmdKind;
      const target = cmdBtn.dataset.cmdTarget;
      closeCommandPalette();
      if (kind === 'unit') {
        openProductModal(Number(target));
      } else if (kind === 'theme') {
        $('themeToggle').click();
      } else if (kind === 'nav' && target) {
        const sec = document.querySelector(target);
        if (sec) sec.scrollIntoView({ behavior: 'smooth' });
        if (target === '#hardware-3d' && typeof window.mgStoreSet3DMode === 'function') {
          window.mgStoreSet3DMode('exploded');
        }
      }
      return;
    }
    if (e.target === $('cmdModal')) {
      closeCommandPalette();
      return;
    }
    if (e.target === $('lightboxModal')) {
      closeLightbox();
      return;
    }
    const favBtn = e.target.closest('[data-fav]');
    if (favBtn) {
      toggleSavedUnit(favBtn.dataset.fav);
      return;
    }
    const zoomBtn = e.target.closest('[data-zoom]');
    if (zoomBtn) {
      const p = products.find((x) => x.id === Number(zoomBtn.dataset.zoom));
      if (p) {
        const card = zoomBtn.closest('.prod-stage');
        const activeSlide = card?.querySelector('.swiper-slide-active img');
        const imgs = productImages(p);
        const idx = activeSlide ? Math.max(0, imgs.findIndex((u) => activeSlide.src.endsWith(u))) : 0;
        openLightbox(imgs, idx, `${p.brand} ${p.name}`);
      }
      return;
    }
    const mainModalImg = e.target.closest('#mgMainImg');
    if (mainModalImg) {
      const title = $('modalTitle')?.textContent || 'MG STORE';
      const thumbs = [...document.querySelectorAll('.mg-thumb')].map((b) => b.dataset.thumb);
      const imgs = thumbs.length ? thumbs : [mainModalImg.getAttribute('src')];
      const idx = Math.max(0, imgs.indexOf(mainModalImg.getAttribute('src')));
      openLightbox(imgs, idx, title);
      return;
    }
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
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if ($('cmdModal').hidden) openCommandPalette();
      else closeCommandPalette();
      return;
    }
    if (!$('lightboxModal').hidden) {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowRight') stepLightbox(1);
      else if (e.key === 'ArrowLeft') stepLightbox(-1);
      return;
    }
    if (!$('conciergeModal').hidden && e.key === 'Escape') {
      closeConcierge();
      return;
    }
    if (!$('cmdModal').hidden && e.key === 'Escape') {
      closeCommandPalette();
      return;
    }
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

  // Register lightweight PWA Service Worker for instant repeat visits
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
})();
