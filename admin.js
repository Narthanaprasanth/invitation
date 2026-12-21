/* Wedding Invitation Admin Panel Logic */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  let settings = InviteDB.cloneDefaults();
  let heroUrl = null;
  let bgmUrl = null;
  const galUrls = [];

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2500);
  }

  function revokeGalUrls() {
    while (galUrls.length) URL.revokeObjectURL(galUrls.pop());
  }

  function setupTabs() {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.panel').forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        $('tab-' + btn.dataset.tab).classList.add('active');
        if (btn.dataset.tab === 'wishes') renderWishesAdmin();
      });
    });
  }

  function setupDropzone(zoneId, inputId, onFiles) {
    const zone = $(zoneId);
    const input = $(inputId);

    zone.addEventListener('click', () => input.click());
    zone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        input.click();
      }
    });
    input.addEventListener('change', () => {
      if (input.files && input.files.length) {
        onFiles(Array.from(input.files));
        input.value = '';
      }
    });

    ['dragenter', 'dragover'].forEach((ev) => {
      zone.addEventListener(ev, (e) => {
        e.preventDefault();
        zone.classList.add('dragover');
      });
    });
    ['dragleave', 'drop'].forEach((ev) => {
      zone.addEventListener(ev, (e) => {
        e.preventDefault();
        zone.classList.remove('dragover');
      });
    });
    zone.addEventListener('drop', (e) => {
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        onFiles(Array.from(e.dataTransfer.files));
      }
    });
  }

  /* HERO IMAGE */
  function renderHeroPreview(heroMedia) {
    if (heroUrl) {
      URL.revokeObjectURL(heroUrl);
      heroUrl = null;
    }
    const img = $('heroPreviewImg');
    const empty = $('heroPreviewEmpty');
    const rmBtn = $('removeHeroBtn');
    const info = $('heroFileInfo');

    if (heroMedia && heroMedia.blob) {
      heroUrl = URL.createObjectURL(heroMedia.blob);
      img.src = heroUrl;
      img.hidden = false;
      empty.hidden = true;
      rmBtn.hidden = false;
      info.textContent = `Current: ${heroMedia.name || 'hero-image'} (${InviteDB.formatBytes(heroMedia.blob.size)})`;
    } else {
      img.hidden = true;
      empty.hidden = false;
      rmBtn.hidden = true;
      info.textContent = 'No hero photo saved yet.';
    }
  }

  /* GALLERY */
  async function renderGalleryAdmin() {
    revokeGalUrls();
    const items = await InviteDB.getGallery();
    $('galleryCountPill').textContent = `${items.length} ${items.length === 1 ? 'photo' : 'photos'}`;
    const grid = $('galAdminGrid');
    grid.innerHTML = '';

    items.forEach((item, idx) => {
      const url = URL.createObjectURL(item.blob);
      galUrls.push(url);

      const card = document.createElement('div');
      card.className = 'gal-item';

      const img = document.createElement('img');
      img.className = 'gal-thumb';
      img.src = url;
      img.alt = item.caption || `Photo ${idx + 1}`;
      card.appendChild(img);

      const body = document.createElement('div');
      body.className = 'gal-item-body';

      const capInput = document.createElement('input');
      capInput.type = 'text';
      capInput.placeholder = 'Optional caption...';
      capInput.value = item.caption || '';
      capInput.addEventListener('change', async () => {
        item.caption = capInput.value.trim();
        await InviteDB.updateGalleryItem(item);
        showToast('Caption saved');
      });
      body.appendChild(capInput);

      const actions = document.createElement('div');
      actions.className = 'gal-item-actions';

      const moveGroup = document.createElement('div');
      moveGroup.style.display = 'flex';
      moveGroup.style.gap = '4px';

      const leftBtn = document.createElement('button');
      leftBtn.className = 'btn btn-sm';
      leftBtn.type = 'button';
      leftBtn.textContent = '←';
      leftBtn.disabled = idx === 0;
      leftBtn.title = 'Move left';
      leftBtn.addEventListener('click', async () => {
        const ids = items.map((x) => x.id);
        [ids[idx - 1], ids[idx]] = [ids[idx], ids[idx - 1]];
        await InviteDB.reorderGallery(ids);
        renderGalleryAdmin();
      });

      const rightBtn = document.createElement('button');
      rightBtn.className = 'btn btn-sm';
      rightBtn.type = 'button';
      rightBtn.textContent = '→';
      rightBtn.disabled = idx === items.length - 1;
      rightBtn.title = 'Move right';
      rightBtn.addEventListener('click', async () => {
        const ids = items.map((x) => x.id);
        [ids[idx], ids[idx + 1]] = [ids[idx + 1], ids[idx]];
        await InviteDB.reorderGallery(ids);
        renderGalleryAdmin();
      });

      moveGroup.appendChild(leftBtn);
      moveGroup.appendChild(rightBtn);

      const delBtn = document.createElement('button');
      delBtn.className = 'btn btn-sm btn-danger';
      delBtn.type = 'button';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', async () => {
        await InviteDB.deleteGalleryItem(item.id);
        renderGalleryAdmin();
        showToast('Photo removed');
      });

      actions.appendChild(moveGroup);
      actions.appendChild(delBtn);
      body.appendChild(actions);
      card.appendChild(body);
      grid.appendChild(card);
    });
  }

  /* BACKGROUND MUSIC */
  function renderBgmAdmin(bgmMedia) {
    if (bgmUrl) {
      URL.revokeObjectURL(bgmUrl);
      bgmUrl = null;
    }
    const box = $('bgmCurrentBox');
    const rmBtn = $('removeBgmBtn');
    const audio = $('bgmPreviewAudio');

    if (bgmMedia && bgmMedia.blob) {
      bgmUrl = URL.createObjectURL(bgmMedia.blob);
      audio.src = bgmUrl;
      $('bgmFileName').textContent = bgmMedia.name || 'music-track';
      $('bgmFileSize').textContent = InviteDB.formatBytes(bgmMedia.blob.size);
      box.hidden = false;
      rmBtn.hidden = false;
    } else {
      audio.removeAttribute('src');
      box.hidden = true;
      rmBtn.hidden = true;
    }
  }

  /* FORM BINDING */
  function populateForm() {
    $('groomName').value = settings.groomName || '';
    $('brideName').value = settings.brideName || '';
    $('previewGroom').textContent = settings.groomName || 'VISHNU';
    $('previewBride').textContent = settings.brideName || 'Naimika';
    $('eventDateISO').value = settings.eventDateISO || '';
    $('tagline').value = settings.tagline || '';
    $('inviteQuote').value = settings.inviteQuote || '';
    $('groomFullName').value = settings.groomFullName || '';
    $('brideFullName').value = settings.brideFullName || '';
    $('groomParents').value = settings.groomParents || '';
    $('brideParents').value = settings.brideParents || '';
    $('groomAddress').value = settings.groomAddress || '';
    $('brideAddress').value = settings.brideAddress || '';
    $('momentsLine1').value = settings.momentsHeadingLine1 || '';
    $('momentsLine2').value = settings.momentsHeadingLine2 || '';
    $('cdHeading').value = settings.countdownHeading || '';
    $('cdSub').value = settings.countdownSub || '';
    $('footerText').value = settings.footerText || '';
    $('connectSub').value = settings.connectSub || '';
    $('whatsappMessage').value = settings.whatsappMessage || '';

    const m = settings.music || {};
    $('musicTitle').value = m.title || '';
    const vol = typeof m.volume === 'number' ? m.volume : 0.7;
    $('musicVolume').value = vol;
    $('musicVolumeVal').textContent = Math.round(vol * 100) + '%';
    $('musicLoop').checked = m.loop !== false;
    $('musicAutoplay').checked = m.autoplayOnInteract !== false;

    renderEventsEditor();
    renderContactsEditor();
  }

  function collectFormIntoSettings() {
    settings.groomName = $('groomName').value.trim() || 'VISHNU';
    settings.brideName = $('brideName').value.trim() || 'Naimika';
    settings.eventDateISO = $('eventDateISO').value;
    settings.tagline = $('tagline').value.trim();
    settings.inviteQuote = $('inviteQuote').value.trim();
    settings.groomFullName = $('groomFullName').value.trim();
    settings.brideFullName = $('brideFullName').value.trim();
    settings.groomParents = $('groomParents').value.trim();
    settings.brideParents = $('brideParents').value.trim();
    settings.groomAddress = $('groomAddress').value.trim();
    settings.brideAddress = $('brideAddress').value.trim();
    settings.momentsHeadingLine1 = $('momentsLine1').value.trim() || 'Moments to';
    settings.momentsHeadingLine2 = $('momentsLine2').value.trim() || 'treasure';
    settings.countdownHeading = $('cdHeading').value.trim() || 'Counting down';
    settings.countdownSub = $('cdSub').value.trim();
    settings.footerText = $('footerText').value.trim();
    settings.connectSub = $('connectSub').value.trim();
    settings.whatsappMessage = $('whatsappMessage').value.trim();
    settings.music = {
      title: $('musicTitle').value.trim() || 'Wedding Melody',
      volume: parseFloat($('musicVolume').value) || 0.7,
      loop: $('musicLoop').checked,
      autoplayOnInteract: $('musicAutoplay').checked
    };
  }

  function renderEventsEditor() {
    const container = $('eventsEditor');
    container.innerHTML = '';
    const events = settings.events || [];
    if (events.length === 0) {
      container.innerHTML = '<p style="color: var(--muted);">No events added yet.</p>';
      return;
    }

    events.forEach((evt, idx) => {
      const box = document.createElement('div');
      box.className = 'repeat-item';
      box.innerHTML = `
        <div class="repeat-item-head">
          <strong>Event ${idx + 1}</strong>
          <button type="button" class="btn btn-sm btn-danger" data-remove="${idx}">Remove</button>
        </div>
        <div class="grid-2">
          <div class="field"><label>Title</label><input data-field="title" type="text" placeholder="Muhurtham" /></div>
          <div class="field"><label>Date</label><input data-field="date" type="text" placeholder="Sunday, 27 December 2026" /></div>
        </div>
        <div class="grid-2">
          <div class="field"><label>Time</label><input data-field="time" type="text" placeholder="10:30 AM – 11:30 AM" /></div>
          <div class="field"><label>Venue Name</label><input data-field="venue" type="text" placeholder="Temple Mandapam" /></div>
        </div>
        <div class="grid-2">
          <div class="field"><label>Address</label><input data-field="address" type="text" placeholder="Kochi, Kerala" /></div>
          <div class="field"><label>Google Maps Link</label><input data-field="mapUrl" type="url" placeholder="https://maps.google.com/..." /></div>
        </div>
        <div class="field" style="margin-bottom:0;"><label>Note / Dress Code</label><input data-field="note" type="text" placeholder="Traditional attire requested" /></div>
      `;

      box.querySelectorAll('input[data-field]').forEach((inp) => {
        const f = inp.dataset.field;
        inp.value = evt[f] || '';
        inp.addEventListener('input', () => {
          evt[f] = inp.value;
        });
      });

      box.querySelector('button[data-remove]').addEventListener('click', () => {
        settings.events.splice(idx, 1);
        renderEventsEditor();
      });
      container.appendChild(box);
    });
  }

  function renderContactsEditor() {
    const container = $('contactsEditor');
    container.innerHTML = '';
    const contacts = settings.contacts || [];
    if (contacts.length === 0) {
      container.innerHTML = '<p style="color: var(--muted);">No contacts added yet.</p>';
      return;
    }

    contacts.forEach((c, idx) => {
      const box = document.createElement('div');
      box.className = 'repeat-item';
      box.innerHTML = `
        <div class="repeat-item-head">
          <strong>Contact ${idx + 1}</strong>
          <button type="button" class="btn btn-sm btn-danger" data-remove="${idx}">Remove</button>
        </div>
        <div class="grid-3">
          <div class="field" style="margin-bottom:0;"><label>Role</label><input data-field="role" type="text" placeholder="Groom's Family" /></div>
          <div class="field" style="margin-bottom:0;"><label>Name</label><input data-field="name" type="text" placeholder="Rajesh Menon" /></div>
          <div class="field" style="margin-bottom:0;"><label>Phone</label><input data-field="phone" type="text" placeholder="+91 98470 00001" /></div>
        </div>
      `;
      box.querySelectorAll('input[data-field]').forEach((inp) => {
        const f = inp.dataset.field;
        inp.value = c[f] || '';
        inp.addEventListener('input', () => {
          c[f] = inp.value;
        });
      });
      box.querySelector('button[data-remove]').addEventListener('click', () => {
        settings.contacts.splice(idx, 1);
        renderContactsEditor();
      });
      container.appendChild(box);
    });
  }

  async function renderWishesAdmin() {
    const wishes = await InviteDB.getWishes();
    $('wishesCountPill').textContent = `${wishes.length} ${wishes.length === 1 ? 'wish' : 'wishes'}`;
    const clearBtn = $('clearWishesBtn');
    if (clearBtn) clearBtn.hidden = wishes.length === 0;
    const list = $('wishesAdminList');
    list.innerHTML = '';
    if (!wishes.length) {
      list.innerHTML = '<p style="color: var(--muted);">No guest wishes saved in this browser yet.</p>';
      return;
    }

    wishes.forEach((w) => {
      const row = document.createElement('div');
      row.className = 'wish-row';
      const content = document.createElement('div');
      const name = document.createElement('p');
      name.className = 'w-name';
      name.textContent = w.name;
      const msg = document.createElement('p');
      msg.className = 'w-msg';
      msg.textContent = w.message;
      content.appendChild(name);
      content.appendChild(msg);

      const delBtn = document.createElement('button');
      delBtn.className = 'btn btn-sm btn-danger';
      delBtn.type = 'button';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', async () => {
        await InviteDB.deleteWish(w.id);
        renderWishesAdmin();
        showToast('Wish deleted');
      });

      row.appendChild(content);
      row.appendChild(delBtn);
      list.appendChild(row);
    });
  }

  function wireControls() {
    setupTabs();

    // Live hero name preview updates
    $('groomName').addEventListener('input', () => {
      $('previewGroom').textContent = $('groomName').value.trim() || 'VISHNU';
    });
    $('brideName').addEventListener('input', () => {
      $('previewBride').textContent = $('brideName').value.trim() || 'Naimika';
    });

    // Volume readout
    $('musicVolume').addEventListener('input', () => {
      const val = parseFloat($('musicVolume').value) || 0;
      $('musicVolumeVal').textContent = Math.round(val * 100) + '%';
      $('bgmPreviewAudio').volume = val;
    });

    // Hero upload
    setupDropzone('heroDropzone', 'heroFileInput', async (files) => {
      const file = files.find((f) => f.type.startsWith('image/'));
      if (!file) {
        showToast('Please choose an image file');
        return;
      }
      const saved = await InviteDB.setMedia('heroImage', file, { name: file.name, type: file.type });
      renderHeroPreview(saved);
      showToast('Hero photo updated!');
    });

    $('removeHeroBtn').addEventListener('click', async () => {
      await InviteDB.deleteMedia('heroImage');
      renderHeroPreview(null);
      showToast('Hero photo removed');
    });

    // Gallery upload
    setupDropzone('galDropzone', 'galFileInput', async (files) => {
      const images = files.filter((f) => f.type.startsWith('image/'));
      if (!images.length) {
        showToast('Please choose image files');
        return;
      }
      for (const file of images) {
        await InviteDB.addGalleryItem(file, '', file.name);
      }
      await renderGalleryAdmin();
      showToast(`Added ${images.length} ${images.length === 1 ? 'photo' : 'photos'}!`);
    });

    // Background Music upload
    setupDropzone('bgmDropzone', 'bgmFileInput', async (files) => {
      const file = files.find((f) => f.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac)$/i.test(f.name));
      if (!file) {
        showToast('Please choose an audio file (MP3, WAV, M4A, OGG)');
        return;
      }
      const saved = await InviteDB.setMedia('bgmAudio', file, { name: file.name, type: file.type });
      if (!$('musicTitle').value.trim()) {
        $('musicTitle').value = file.name.replace(/\.[^.]+$/, '');
      }
      renderBgmAdmin(saved);
      showToast('Background music uploaded!');
    });

    $('removeBgmBtn').addEventListener('click', async () => {
      await InviteDB.deleteMedia('bgmAudio');
      renderBgmAdmin(null);
      showToast('Background music removed');
    });

    // Add event / contact
    $('addEventBtn').addEventListener('click', () => {
      settings.events = settings.events || [];
      settings.events.push({
        id: 'evt-' + Date.now(),
        title: 'New Celebration',
        date: '',
        time: '',
        venue: '',
        address: '',
        mapUrl: '',
        note: ''
      });
      renderEventsEditor();
    });

    $('addContactBtn').addEventListener('click', () => {
      settings.contacts = settings.contacts || [];
      settings.contacts.push({
        id: 'c-' + Date.now(),
        role: 'Family',
        name: '',
        phone: ''
      });
      renderContactsEditor();
    });

    // Wishes refresh & delete all
    $('refreshWishesBtn').addEventListener('click', () => renderWishesAdmin());
    $('clearWishesBtn').addEventListener('click', async () => {
      if (!confirm('Delete all guest wishes saved in this browser?')) return;
      const wishes = await InviteDB.getWishes();
      for (const w of wishes) {
        await InviteDB.deleteWish(w.id);
      }
      renderWishesAdmin();
      showToast('All wishes deleted');
    });

    // Save All
    $('saveAllBtn').addEventListener('click', async () => {
      collectFormIntoSettings();
      await InviteDB.saveSettings(settings);
      showToast('All changes saved!');
    });

    // Export Backup
    $('exportBtn').addEventListener('click', async () => {
      try {
        showToast('Preparing backup...');
        const payload = await InviteDB.exportBackup();
        const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `wedding-invitation-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('Backup downloaded!');
      } catch (err) {
        console.error(err);
        showToast('Export failed');
      }
    });

    // Import Backup
    $('importInput').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        const text = await file.text();
        const payload = JSON.parse(text);
        await InviteDB.importBackup(payload);
        await loadAll();
        showToast('Backup imported successfully!');
      } catch (err) {
        console.error(err);
        showToast('Invalid backup file');
      }
    });

    // Reset All
    $('resetAllBtn').addEventListener('click', async () => {
      if (!confirm('This will remove all uploaded photos, music, wishes, and reset all text to defaults. Continue?')) {
        return;
      }
      await InviteDB.resetAll();
      await loadAll();
      showToast('Reset to defaults');
    });
  }

  async function loadAll() {
    const [loadedSettings, heroMedia, bgmMedia] = await Promise.all([
      InviteDB.getSettings(),
      InviteDB.getMedia('heroImage'),
      InviteDB.getMedia('bgmAudio')
    ]);
    settings = loadedSettings;
    populateForm();
    renderHeroPreview(heroMedia);
    renderBgmAdmin(bgmMedia);
    await Promise.all([renderGalleryAdmin(), renderWishesAdmin()]);
  }

  const ADMIN_PIN = 'admin22';

  function checkAdminLock() {
    const lock = $('adminLockScreen');
    if (sessionStorage.getItem('inviteAdminUnlocked') === '1') {
      lock.hidden = true;
      return;
    }
    lock.hidden = false;
    setTimeout(() => $('adminLockInput').focus(), 60);
    $('adminLockForm').addEventListener('submit', (e) => {
      e.preventDefault();
      if ($('adminLockInput').value === ADMIN_PIN) {
        sessionStorage.setItem('inviteAdminUnlocked', '1');
        lock.hidden = true;
      } else {
        $('adminLockError').hidden = false;
        $('adminLockInput').select();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    checkAdminLock();
    wireControls();
    loadAll().catch((err) => {
      console.error(err);
      showToast('Error loading data');
    });
  });
})();
