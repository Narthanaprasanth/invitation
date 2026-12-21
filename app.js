/* Public Wedding Invitation Page Renderer */
(function () {
  'use strict';

  const objectUrls = [];
  let countdownTimer = null;
  let audioEl = null;
  let hasAudio = false;
  let autoplayTried = false;

  const $ = (id) => document.getElementById(id);

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function makeUrl(blob) {
    const url = URL.createObjectURL(blob);
    objectUrls.push(url);
    return url;
  }

  function cleanupUrls() {
    while (objectUrls.length) URL.revokeObjectURL(objectUrls.pop());
  }

  function spawnPetals() {
    const layer = $('petalLayer');
    layer.innerHTML = '';
    const count = 14;
    const petalColors = ['#d9596e', '#c63b52', '#e88a96', '#b82d46'];

    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      p.className = 'petal';
      const left = Math.random() * 100;
      const delay = -(Math.random() * 18);
      const duration = 12 + Math.random() * 11;
      const size = 10 + Math.random() * 10;
      const sway = (Math.random() > 0.5 ? 1 : -1) * (24 + Math.random() * 44);
      const color = petalColors[i % petalColors.length];

      p.style.left = left + 'vw';
      p.style.width = size + 'px';
      p.style.height = size * 1.3 + 'px';
      p.style.animationDuration = duration + 's';
      p.style.animationDelay = delay + 's';
      p.style.setProperty('--sway', sway + 'px');

      p.innerHTML = `<svg viewBox="0 0 24 30" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 1C5.5 6 1.5 13 3.2 20.5C4.5 26 9 29 12 29C15 29 19.5 26 20.8 20.5C22.5 13 18.5 6 12 1Z" fill="${color}" fill-opacity="0.88"/>
        <path d="M12 4C9.5 10 9 18 12 26" stroke="rgba(255,255,255,0.28)" stroke-width="1"/>
      </svg>`;
      layer.appendChild(p);
    }
  }

  function initReveal() {
    const els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14 });
    els.forEach((el) => io.observe(el));
  }

  function renderSettings(s) {
    const groom = s.groomName || 'VISHNU';
    const bride = s.brideName || 'Naimika';
    document.title = `${groom.charAt(0) + groom.slice(1).toLowerCase()} & ${bride} | Wedding Invitation`;

    $('groomName').textContent = groom;
    $('brideName').textContent = bride;
    $('taglineEl').textContent = s.tagline || '— SEEKING YOUR BLESSINGS —';
    $('familiesTitleEl').textContent = s.familiesTitle || 'Two families';
    $('inviteQuoteEl').textContent = s.inviteQuote || '';
    if ($('groomFullNameEl')) $('groomFullNameEl').textContent = s.groomFullName || 'Vishnu Mohan';
    if ($('brideFullNameEl')) $('brideFullNameEl').textContent = s.brideFullName || 'Naimika Prasanth';
    $('groomParentsEl').textContent = s.groomParents || '';
    $('brideParentsEl').textContent = s.brideParents || '';
    if ($('groomAddressEl')) {
      $('groomAddressEl').textContent = s.groomAddress || '';
      $('groomAddressEl').hidden = !s.groomAddress;
    }
    if ($('brideAddressEl')) {
      $('brideAddressEl').textContent = s.brideAddress || '';
      $('brideAddressEl').hidden = !s.brideAddress;
    }

    $('cdHeading').textContent = s.countdownHeading || 'Counting down';
    $('cdSub').textContent = s.countdownSub || 'until we say I do';

    $('momentsEyebrow').textContent = s.momentsEyebrow || '— MOMENTS —';
    $('momentsLine1').textContent = s.momentsHeadingLine1 || 'Moments to';
    $('momentsLine2').textContent = s.momentsHeadingLine2 || 'treasure';

    if ($('wishesEyebrow')) $('wishesEyebrow').textContent = s.wishesEyebrow || '— BLESSINGS —';
    if ($('wishesHeading')) $('wishesHeading').textContent = s.wishesHeading || 'Wishes & Love';
    $('connectEyebrow').textContent = s.connectEyebrow || '— GET IN TOUCH —';
    $('connectHeading').textContent = s.connectHeading || 'Connect with us';
    $('connectSub').textContent = s.connectSub || "Any questions? Reach out — we'd be happy to help.";

    const gInit = (groom.trim()[0] || 'V').toUpperCase();
    const bInit = (bride.trim()[0] || 'N').toUpperCase();
    $('footerMonogram').textContent = `${gInit} & ${bInit}`;
    $('footerText').textContent = s.footerText || '';

    renderEvents(s.events || []);
    renderContacts(s.contacts || [], s.whatsappMessage);
    startCountdown(s.eventDateISO);
  }

  function renderEvents(events) {
    const container = $('eventsList');
    container.innerHTML = '';
    events.forEach((evt) => {
      const card = document.createElement('div');
      card.className = 'event-card';
      const title = document.createElement('h3');
      title.className = 'event-title';
      title.textContent = evt.title || 'Celebration';
      card.appendChild(title);

      if (evt.date) {
        const d = document.createElement('p');
        d.className = 'event-meta';
        d.textContent = evt.date;
        card.appendChild(d);
      }
      if (evt.time) {
        const t = document.createElement('p');
        t.className = 'event-meta';
        t.textContent = evt.time;
        card.appendChild(t);
      }
      if (evt.venue) {
        const v = document.createElement('p');
        v.className = 'event-venue';
        v.textContent = evt.venue;
        card.appendChild(v);
      }
      if (evt.address) {
        const a = document.createElement('p');
        a.className = 'event-address';
        a.textContent = evt.address;
        card.appendChild(a);
      }
      if (evt.note) {
        const n = document.createElement('p');
        n.className = 'event-note';
        n.textContent = evt.note;
        card.appendChild(n);
      }
      if (evt.mapUrl) {
        const link = document.createElement('a');
        link.className = 'btn-outline';
        link.href = evt.mapUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'View Map';
        card.appendChild(link);
      }
      container.appendChild(card);
    });
  }

  let activeContacts = [];
  let activeWaMessage = 'Hi! Reaching out regarding the wedding invitation.';

  function sanitizePhoneForWa(phone) {
    const digits = String(phone || '').replace(/[^\d]/g, '');
    return digits.length === 10 ? '91' + digits : digits;
  }

  function openContactSheet(mode) {
    const valid = activeContacts.filter((c) => c && c.phone && c.phone.trim());
    if (!valid.length) {
      showToast('Add a contact number in Admin first');
      return;
    }

    const buildHref = (phone) => {
      if (mode === 'whatsapp') {
        const digits = sanitizePhoneForWa(phone);
        const text = encodeURIComponent(activeWaMessage || '');
        return `https://wa.me/${digits}${text ? '?text=' + text : ''}`;
      }
      return 'tel:' + String(phone).replace(/\s+/g, '');
    };

    if (valid.length === 1) {
      const href = buildHref(valid[0].phone);
      if (mode === 'whatsapp') {
        window.open(href, '_blank', 'noopener,noreferrer');
      } else {
        window.location.href = href;
      }
      return;
    }

    $('sheetTitle').textContent = mode === 'whatsapp' ? 'Message on WhatsApp' : 'Call Us';
    const list = $('sheetList');
    list.innerHTML = '';
    valid.forEach((c) => {
      const a = document.createElement('a');
      a.className = 'sheet-contact-link';
      a.href = buildHref(c.phone);
      if (mode === 'whatsapp') {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
      const left = document.createElement('div');
      const role = document.createElement('div');
      role.className = 'sheet-contact-role';
      role.textContent = c.role || '';
      const name = document.createElement('div');
      name.className = 'sheet-contact-name';
      name.textContent = c.name || 'Contact';
      left.appendChild(role);
      left.appendChild(name);

      const num = document.createElement('div');
      num.className = 'sheet-contact-num';
      num.textContent = c.phone;

      a.appendChild(left);
      a.appendChild(num);
      list.appendChild(a);
    });
    $('contactSheet').classList.add('open');
  }

  function closeContactSheet() {
    $('contactSheet').classList.remove('open');
  }

  function renderContacts(contacts, waMessage) {
    activeContacts = Array.isArray(contacts) ? contacts : [];
    activeWaMessage = waMessage || 'Hi! Reaching out regarding the wedding invitation.';
  }

  function startCountdown(isoString) {
    if (countdownTimer) clearInterval(countdownTimer);
    const target = isoString ? new Date(isoString).getTime() : NaN;

    const tick = () => {
      if (Number.isNaN(target)) {
        $('cdDays').textContent = '00';
        $('cdHours').textContent = '00';
        $('cdMins').textContent = '00';
        $('cdSecs').textContent = '00';
        return;
      }
      const diff = Math.max(0, target - Date.now());
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const mins = Math.floor((diff / (1000 * 60)) % 60);
      const secs = Math.floor((diff / 1000) % 60);
      $('cdDays').textContent = String(days).padStart(2, '0');
      $('cdHours').textContent = String(hours).padStart(2, '0');
      $('cdMins').textContent = String(mins).padStart(2, '0');
      $('cdSecs').textContent = String(secs).padStart(2, '0');
    };
    tick();
    countdownTimer = setInterval(tick, 1000);
  }

  function renderHeroImage(heroMedia) {
    const img = $('heroImg');
    const placeholder = $('heroPlaceholder');
    if (heroMedia && heroMedia.blob) {
      img.src = makeUrl(heroMedia.blob);
      img.hidden = false;
      placeholder.hidden = true;
    } else if (heroMedia && heroMedia.file) {
      img.src = heroMedia.file;
      img.hidden = false;
      placeholder.hidden = true;
    } else {
      img.hidden = true;
      placeholder.hidden = false;
    }
  }

  function renderGallery(items) {
    const track = $('galTrack');
    const dots = $('galDots');
    track.innerHTML = '';
    dots.innerHTML = '';

    if (!items || items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'gal-empty';
      empty.innerHTML = 'No photos added yet.<br><a href="admin.html">Upload photos in Admin →</a>';
      track.appendChild(empty);
      return;
    }

    items.forEach((item, idx) => {
      const url = item.blob ? makeUrl(item.blob) : item.file;
      if (!url) return;
      const card = document.createElement('div');
      card.className = 'gal-card';
      const img = document.createElement('img');
      img.src = url;
      img.alt = item.caption || `Moment ${idx + 1}`;
      img.loading = 'lazy';
      card.appendChild(img);

      if (item.caption) {
        const cap = document.createElement('div');
        cap.className = 'gal-caption';
        cap.textContent = item.caption;
        card.appendChild(cap);
      }

      card.addEventListener('click', () => openLightbox(url, item.caption || ''));
      track.appendChild(card);

      const dot = document.createElement('button');
      dot.className = 'gal-dot' + (idx === 0 ? ' active' : '');
      dot.type = 'button';
      dot.setAttribute('aria-label', `Go to photo ${idx + 1}`);
      dot.addEventListener('click', () => {
        card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      });
      dots.appendChild(dot);
    });

    const updateActiveDot = () => {
      const cards = Array.from(track.querySelectorAll('.gal-card'));
      const dotEls = Array.from(dots.querySelectorAll('.gal-dot'));
      if (!cards.length) return;
      const trackCenter = track.scrollLeft + track.clientWidth / 2;
      let bestIdx = 0;
      let bestDist = Infinity;
      cards.forEach((c, i) => {
        const cCenter = c.offsetLeft + c.offsetWidth / 2;
        const d = Math.abs(cCenter - trackCenter);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      });
      dotEls.forEach((d, i) => d.classList.toggle('active', i === bestIdx));
    };

    track.addEventListener('scroll', () => {
      window.requestAnimationFrame(updateActiveDot);
    }, { passive: true });
  }

  function openLightbox(src, caption) {
    $('lightboxImg').src = src;
    $('lightboxCap').textContent = caption;
    $('lightbox').classList.add('open');
  }

  function closeLightbox() {
    $('lightbox').classList.remove('open');
  }

  function renderWishes(wishes) {
    const list = $('wishesList');
    if (!list) return;
    list.innerHTML = '';
    if (!wishes || wishes.length === 0) return;

    wishes.forEach((w) => {
      const card = document.createElement('div');
      card.className = 'wish-card';
      const msg = document.createElement('p');
      msg.className = 'wish-msg';
      msg.textContent = `"${w.message}"`;
      const author = document.createElement('p');
      author.className = 'wish-author';
      author.textContent = `— ${w.name}`;
      card.appendChild(msg);
      card.appendChild(author);
      list.appendChild(card);
    });
  }

  function updateMusicButton(isPlaying) {
    const btn = $('bgmBtn');
    const iconOn = $('bgmIconOn');
    const iconOff = $('bgmIconOff');
    btn.classList.toggle('playing', isPlaying);
    btn.classList.toggle('is-empty', !hasAudio);
    iconOn.hidden = !isPlaying;
    iconOff.hidden = isPlaying;
  }

  function setupMusic(bgmMedia, musicSettings) {
    audioEl = $('bgmAudio');
    const btn = $('bgmBtn');

    if (bgmMedia && (bgmMedia.blob || bgmMedia.file)) {
      hasAudio = true;
      audioEl.src = bgmMedia.blob ? makeUrl(bgmMedia.blob) : bgmMedia.file;
      audioEl.loop = musicSettings ? musicSettings.loop !== false : true;
      audioEl.volume = musicSettings && typeof musicSettings.volume === 'number' ? musicSettings.volume : 0.7;
      btn.title = musicSettings && musicSettings.title ? `Music: ${musicSettings.title}` : 'Play / Pause Music';
    } else {
      hasAudio = false;
      audioEl.removeAttribute('src');
      btn.title = 'No music uploaded yet — add one in Admin';
    }
    updateMusicButton(false);

    audioEl.addEventListener('play', () => updateMusicButton(true));
    audioEl.addEventListener('pause', () => updateMusicButton(false));
    audioEl.addEventListener('ended', () => updateMusicButton(false));

    btn.addEventListener('click', () => {
      if (!hasAudio) {
        showToast('Upload music from Admin page');
        return;
      }
      if (audioEl.paused) {
        audioEl.play().catch(() => showToast('Tap again to play music'));
      } else {
        audioEl.pause();
      }
    });

    // Optional autoplay on first user gesture
    if (hasAudio && (!musicSettings || musicSettings.autoplayOnInteract !== false)) {
      const tryAutoplay = () => {
        if (autoplayTried) return;
        autoplayTried = true;
        audioEl.play().catch(() => {});
        ['click', 'touchstart', 'scroll'].forEach((ev) => window.removeEventListener(ev, tryAutoplay));
      };
      ['click', 'touchstart', 'scroll'].forEach((ev) => window.addEventListener(ev, tryAutoplay, { passive: true, once: true }));
    }

    // Stop music whenever the page/tab is hidden, minimized, or closed
    const stopMusic = () => {
      if (audioEl && !audioEl.paused) {
        audioEl.pause();
      }
      updateMusicButton(false);
    };
    const stopAndResetMusic = () => {
      if (audioEl) {
        audioEl.pause();
        audioEl.currentTime = 0;
      }
      updateMusicButton(false);
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopMusic();
    });
    window.addEventListener('pagehide', stopAndResetMusic);
    window.addEventListener('beforeunload', stopAndResetMusic);
  }

  const ADMIN_PIN = 'admin22';

  function openPinModal() {
    $('pinError').hidden = true;
    $('pinInput').value = '';
    $('pinModal').classList.add('open');
    setTimeout(() => $('pinInput').focus(), 60);
  }

  function closePinModal() {
    $('pinModal').classList.remove('open');
  }

  function wireInteractions() {
    const adminBtn = $('openAdminBtn');
    if (adminBtn) {
      adminBtn.addEventListener('click', (e) => {
        e.preventDefault();
        openPinModal();
      });
    }
    $('pinClose').addEventListener('click', closePinModal);
    $('pinModal').addEventListener('click', (e) => {
      if (e.target === $('pinModal')) closePinModal();
    });
    $('pinForm').addEventListener('submit', (e) => {
      e.preventDefault();
      if ($('pinInput').value === ADMIN_PIN) {
        sessionStorage.setItem('inviteAdminUnlocked', '1');
        window.location.href = 'admin.html';
      } else {
        $('pinError').hidden = false;
        $('pinInput').select();
      }
    });

    $('btnWhatsApp').addEventListener('click', () => openContactSheet('whatsapp'));
    $('btnCallUs').addEventListener('click', () => openContactSheet('call'));
    $('sheetClose').addEventListener('click', closeContactSheet);
    $('contactSheet').addEventListener('click', (e) => {
      if (e.target === $('contactSheet')) closeContactSheet();
    });

    $('lightboxClose').addEventListener('click', closeLightbox);
    $('lightbox').addEventListener('click', (e) => {
      if (e.target === $('lightbox')) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeLightbox();
        closeContactSheet();
        closePinModal();
      }
    });

    const wishForm = $('wishForm');
    if (wishForm) {
      wishForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = $('wishName').value.trim();
        const msg = $('wishMsg').value.trim();
        if (!name || !msg) return;
        await InviteDB.addWish(name, msg);
        $('wishName').value = '';
        $('wishMsg').value = '';
        const wishes = await InviteDB.getWishes();
        renderWishes(wishes);
        showToast('Thank you for your wishes!');
      });
    }
  }

  async function loadBundledSiteData() {
    try {
      const res = await fetch('assets/site-data.json', { cache: 'no-cache' });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  async function init() {
    spawnPetals();
    initReveal();
    wireInteractions();

    try {
      cleanupUrls();
      const [bundled, idbSettingsRaw, idbHero, idbBgm, idbGallery, idbWishes] = await Promise.all([
        loadBundledSiteData(),
        InviteDB.getSettings(),
        InviteDB.getMedia('heroImage'),
        InviteDB.getMedia('bgmAudio'),
        InviteDB.getGallery(),
        InviteDB.getWishes()
      ]);

      // Use bundled site-data.json for all visitors; allow local IndexedDB overrides if saved in Admin
      const hasLocalSettings = JSON.stringify(idbSettingsRaw) !== JSON.stringify(InviteDB.DEFAULT_SETTINGS);
      const settings = hasLocalSettings
        ? idbSettingsRaw
        : (bundled && bundled.settings ? bundled.settings : idbSettingsRaw);

      const heroMedia = (idbHero && idbHero.blob) ? idbHero : (bundled ? bundled.heroImage : null);
      const bgmMedia = (idbBgm && idbBgm.blob) ? idbBgm : (bundled ? bundled.bgmAudio : null);
      const gallery = (idbGallery && idbGallery.length > 0) ? idbGallery : (bundled && Array.isArray(bundled.gallery) ? bundled.gallery : []);
      const wishes = (idbWishes && idbWishes.length > 0) ? idbWishes : (bundled && Array.isArray(bundled.wishes) ? bundled.wishes : []);

      renderSettings(settings);
      renderHeroImage(heroMedia);
      renderGallery(gallery);
      renderWishes(wishes);
      setupMusic(bgmMedia, settings.music);
    } catch (err) {
      console.error('Failed to load invitation data:', err);
      showToast('Could not load saved data');
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
