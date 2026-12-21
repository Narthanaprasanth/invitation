/* Shared IndexedDB storage layer for Wedding Invitation & Admin */
(function (global) {
  'use strict';

  const DB_NAME = 'WeddingInviteDB';
  const DB_VERSION = 1;

  const DEFAULT_SETTINGS = {
    groomName: 'VISHNU',
    brideName: 'Naimika',
    tagline: '— SEEKING YOUR BLESSINGS —',
    inviteQuote: 'With the blessings of our elders, we joyfully invite you and your family to the wedding of our son Vishnu with Naimika. Please join us and bless the couple with your presence.',
    eventDateISO: '2027-01-17T11:00',
    countdownHeading: 'Counting down',
    countdownSub: 'until we say I do',
    familiesTitle: 'Two families',
    groomFullName: 'Vishnu Mohan',
    groomParents: 'S/O Mohanan (Late) & Sheela',
    groomAddress: 'Mohanam, Kuppadi P.O.,\nSulthan Bathery\nWith Rahul, Monisha, Amikha & Idhika',
    brideFullName: 'Naimika Prasanth',
    brideParents: 'D/O Prasanth & Bindu',
    brideAddress: 'Narthanalayam, Nenmeni P.O.,\nSulthan Bathery\nWith Narthana',
    events: [
      {
        id: 'evt-muhurtham',
        title: 'Muhurtham',
        date: 'Sunday, 27 December 2026',
        time: '10:30 AM – 11:30 AM',
        venue: 'Sri Krishna Temple Mandapam',
        address: 'MG Road, Kochi, Kerala',
        mapUrl: 'https://maps.google.com/?q=Kochi+Kerala',
        note: 'Traditional attire requested'
      },
      {
        id: 'evt-reception',
        title: 'Wedding Reception',
        date: 'Sunday, 27 December 2026',
        time: '6:30 PM onwards',
        venue: 'Grand Hyatt Ballroom',
        address: 'Bolgatty Island, Kochi, Kerala',
        mapUrl: 'https://maps.google.com/?q=Grand+Hyatt+Kochi+Bolgatty',
        note: 'Join us for dinner & celebrations'
      }
    ],
    momentsEyebrow: '— MOMENTS —',
    momentsHeadingLine1: 'Moments to',
    momentsHeadingLine2: 'treasure',
    wishesEyebrow: '— BLESSINGS —',
    wishesHeading: 'Wishes & Love',
    connectEyebrow: '— GET IN TOUCH —',
    connectHeading: 'Connect with us',
    connectSub: "Any questions? Reach out — we'd be happy to help.",
    whatsappMessage: 'Hi! Reaching out regarding the wedding invitation.',
    contacts: [
      { id: 'c-1', role: "Groom's Family", name: 'Rajesh Menon', phone: '+91 98470 00001' },
      { id: 'c-2', role: "Bride's Family", name: 'Suresh Nair', phone: '+91 98470 00002' }
    ],
    footerText: 'We cannot wait to celebrate with you',
    music: {
      title: 'Wedding Melody',
      volume: 0.7,
      loop: true,
      autoplayOnInteract: true
    }
  };

  function cloneDefaults() {
    return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
  }

  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('media')) {
          db.createObjectStore('media', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('gallery')) {
          db.createObjectStore('gallery', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('wishes')) {
          db.createObjectStore('wishes', { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function withStore(storeName, mode, fn) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      let result;
      try {
        result = fn(store);
      } catch (err) {
        reject(err);
        return;
      }
      tx.oncomplete = () => {
        resolve(result && typeof result === 'object' && 'result' in result ? result.result : result);
      };
      tx.onerror = () => reject(tx.error);
    });
  }

  async function getSettings() {
    const row = await withStore('settings', 'readonly', (s) => s.get('main'));
    if (!row || !row.value) return cloneDefaults();
    return mergeDeep(cloneDefaults(), row.value);
  }

  async function saveSettings(settings) {
    await withStore('settings', 'readwrite', (s) => s.put({ key: 'main', value: settings }));
    return settings;
  }

  async function getMedia(key) {
    const row = await withStore('media', 'readonly', (s) => s.get(key));
    return row || null;
  }

  async function setMedia(key, fileOrBlob, meta = {}) {
    const record = {
      key,
      blob: fileOrBlob,
      name: meta.name || (fileOrBlob && fileOrBlob.name) || key,
      type: meta.type || (fileOrBlob && fileOrBlob.type) || '',
      updatedAt: Date.now()
    };
    await withStore('media', 'readwrite', (s) => s.put(record));
    return record;
  }

  async function deleteMedia(key) {
    await withStore('media', 'readwrite', (s) => s.delete(key));
  }

  async function getGallery() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('gallery', 'readonly');
      const req = tx.objectStore('gallery').getAll();
      req.onsuccess = () => {
        const items = req.result || [];
        items.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.createdAt ?? 0) - (b.createdAt ?? 0));
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async function addGalleryItem(blob, caption = '', name = '') {
    const existing = await getGallery();
    const maxOrder = existing.reduce((m, it) => Math.max(m, it.order ?? 0), -1);
    const item = {
      id: 'gal-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      blob,
      caption,
      name: name || (blob && blob.name) || 'photo',
      order: maxOrder + 1,
      createdAt: Date.now()
    };
    await withStore('gallery', 'readwrite', (s) => s.put(item));
    return item;
  }

  async function updateGalleryItem(item) {
    await withStore('gallery', 'readwrite', (s) => s.put(item));
    return item;
  }

  async function deleteGalleryItem(id) {
    await withStore('gallery', 'readwrite', (s) => s.delete(id));
  }

  async function reorderGallery(orderedIds) {
    const items = await getGallery();
    const map = new Map(items.map((it) => [it.id, it]));
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('gallery', 'readwrite');
      const store = tx.objectStore('gallery');
      orderedIds.forEach((id, idx) => {
        const item = map.get(id);
        if (item) {
          item.order = idx;
          store.put(item);
        }
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function getWishes() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('wishes', 'readonly');
      const req = tx.objectStore('wishes').getAll();
      req.onsuccess = () => {
        const items = req.result || [];
        items.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async function addWish(name, message) {
    const wish = {
      id: 'w-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      name: String(name || '').trim() || 'Well Wisher',
      message: String(message || '').trim(),
      createdAt: Date.now()
    };
    await withStore('wishes', 'readwrite', (s) => s.put(wish));
    return wish;
  }

  async function deleteWish(id) {
    await withStore('wishes', 'readwrite', (s) => s.delete(id));
  }

  async function resetAll() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['settings', 'media', 'gallery', 'wishes'], 'readwrite');
      tx.objectStore('settings').clear();
      tx.objectStore('media').clear();
      tx.objectStore('gallery').clear();
      tx.objectStore('wishes').clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  function mergeDeep(target, source) {
    if (!source || typeof source !== 'object') return target;
    Object.keys(source).forEach((key) => {
      const val = source[key];
      if (Array.isArray(val)) {
        target[key] = val.slice();
      } else if (val && typeof val === 'object') {
        target[key] = mergeDeep(target[key] && typeof target[key] === 'object' ? { ...target[key] } : {}, val);
      } else {
        target[key] = val;
      }
    });
    return target;
  }

  function blobToDataURL(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }

  async function dataURLToBlob(dataURL) {
    const res = await fetch(dataURL);
    return res.blob();
  }

  async function exportBackup() {
    const [settings, hero, bgm, gallery, wishes] = await Promise.all([
      getSettings(),
      getMedia('heroImage'),
      getMedia('bgmAudio'),
      getGallery(),
      getWishes()
    ]);

    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings,
      heroImage: hero && hero.blob ? { name: hero.name, type: hero.type, dataUrl: await blobToDataURL(hero.blob) } : null,
      bgmAudio: bgm && bgm.blob ? { name: bgm.name, type: bgm.type, dataUrl: await blobToDataURL(bgm.blob) } : null,
      gallery: await Promise.all(gallery.map(async (item) => ({
        id: item.id,
        name: item.name,
        caption: item.caption || '',
        order: item.order ?? 0,
        dataUrl: await blobToDataURL(item.blob)
      }))),
      wishes
    };
    return payload;
  }

  async function importBackup(payload) {
    if (!payload || typeof payload !== 'object') {
      throw new Error('Invalid backup file.');
    }
    await resetAll();
    if (payload.settings) {
      await saveSettings(mergeDeep(cloneDefaults(), payload.settings));
    }
    if (payload.heroImage && payload.heroImage.dataUrl) {
      const blob = await dataURLToBlob(payload.heroImage.dataUrl);
      await setMedia('heroImage', blob, { name: payload.heroImage.name, type: payload.heroImage.type || blob.type });
    }
    if (payload.bgmAudio && payload.bgmAudio.dataUrl) {
      const blob = await dataURLToBlob(payload.bgmAudio.dataUrl);
      await setMedia('bgmAudio', blob, { name: payload.bgmAudio.name, type: payload.bgmAudio.type || blob.type });
    }
    if (Array.isArray(payload.gallery)) {
      for (let i = 0; i < payload.gallery.length; i++) {
        const g = payload.gallery[i];
        if (g && g.dataUrl) {
          const blob = await dataURLToBlob(g.dataUrl);
          await addGalleryItem(blob, g.caption || '', g.name || `photo-${i + 1}`);
        }
      }
    }
    if (Array.isArray(payload.wishes)) {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction('wishes', 'readwrite');
        const store = tx.objectStore('wishes');
        payload.wishes.forEach((w) => {
          if (w && w.message) {
            store.put({
              id: w.id || 'w-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
              name: w.name || 'Well Wisher',
              message: w.message,
              createdAt: w.createdAt || Date.now()
            });
          }
        });
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
    }
  }

  function formatBytes(bytes) {
    if (!bytes && bytes !== 0) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  global.InviteDB = {
    DEFAULT_SETTINGS,
    cloneDefaults,
    getSettings,
    saveSettings,
    getMedia,
    setMedia,
    deleteMedia,
    getGallery,
    addGalleryItem,
    updateGalleryItem,
    deleteGalleryItem,
    reorderGallery,
    getWishes,
    addWish,
    deleteWish,
    resetAll,
    exportBackup,
    importBackup,
    formatBytes
  };
})(window);
