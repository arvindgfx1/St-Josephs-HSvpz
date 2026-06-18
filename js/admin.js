// ===== Admin Panel Application =====
const AdminApp = (() => {

  // ---- State ----
  let currentPage = 'dashboard';
  let newsData = [];
  let eventsData = [];
  let galleryData = [];
  let contactsData = [];
  let confirmCallback = null;
  let newsFiles  = [];   // multi-file queue for news
  let eventFiles = [];   // multi-file queue for events

  // ---- Toast ----
  function toast(message, type = '') {
    const el = document.getElementById('adminToast');
    el.textContent = message;
    el.className = 'admin-toast' + (type ? ' ' + type : '');
    void el.offsetWidth; // reflow
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 3000);
  }

  // ---- Confirm Modal ----
  function openConfirm(message, callback) {
    confirmCallback = callback;
    document.getElementById('confirmMessage').textContent = message;
    document.getElementById('confirmModal').style.display = 'flex';
  }

  function closeConfirm() {
    confirmCallback = null;
    document.getElementById('confirmModal').style.display = 'none';
  }

  document.getElementById('confirmDeleteBtn').addEventListener('click', () => {
    if (confirmCallback) { confirmCallback(); }
    closeConfirm();
  });

  // ---- Navigation ----
  function navigate(page) {
    // Hide all pages
    document.querySelectorAll('.page-content').forEach(p => p.style.display = 'none');
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

    // Show target
    const pageEl = document.getElementById('page-' + page);
    if (pageEl) pageEl.style.display = 'block';

    const navEl = document.querySelector(`.nav-item[data-page="${page}"]`);
    if (navEl) navEl.classList.add('active');

    // Update topbar
    const titles = { dashboard: 'Dashboard', news: 'News Management', events: 'Events Management', gallery: 'Gallery Management', contacts: 'Messages', settings: 'Settings' };
    document.getElementById('topbarTitle').textContent = titles[page] || page;

    currentPage = page;
    closeSidebar();

    // Load data for page
    if (page === 'dashboard') dashboard.load();
    else if (page === 'news') news.load();
    else if (page === 'events') events.load();
    else if (page === 'gallery') gallery.load();
    else if (page === 'contacts') contacts.load();
    else if (page === 'settings') settings.load();
  }

  // ---- Sidebar ----
  function openSidebar() {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebarOverlay').classList.add('show');
  }
  function closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('show');
  }

  // ---- Format Date ----
  function formatDate(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  // ---- Truncate ----
  function truncate(str, len = 60) {
    if (!str) return '—';
    return str.length > len ? str.slice(0, len) + '…' : str;
  }

  // ---- Multi-upload helpers (shared by news, events, gallery) ----
  function buildMultiUploadZone(config) {
    // config: { inputId, dropZoneId, previewGridId, placeholderId, filesArr, onAdd }
    const input     = document.getElementById(config.inputId);
    const dropZone  = document.getElementById(config.dropZoneId);
    const grid      = document.getElementById(config.previewGridId);
    const ph        = document.getElementById(config.placeholderId);

    function renderPreviews() {
      if (config.filesArr.length === 0) { ph.style.display = 'block'; grid.innerHTML = ''; return; }
      ph.style.display = 'none';
      grid.innerHTML = config.filesArr.map((f, i) => `
        <div class="preview-item" id="${config.previewGridId}-item-${i}">
          <img src="${URL.createObjectURL(f)}" alt="${f.name}">
          <button class="preview-remove" onclick="removeMultiFile('${config.filesArr === newsFiles ? 'news' : 'event'}',${i})">✕</button>
          <div class="preview-name">${f.name}</div>
        </div>`).join('');
      if (config.filesArr.length > 0) {
        const firstItem = grid.querySelector('.preview-item');
        if (firstItem) firstItem.style.border = '2px solid var(--gold)';
      }
    }

    function addFiles(files) {
      Array.from(files).forEach(f => {
        if (!f.type.startsWith('image/')) return;
        if (config.filesArr.find(x => x.name === f.name && x.size === f.size)) return;
        config.filesArr.push(f);
      });
      renderPreviews();
    }

    input.addEventListener('change', function() { addFiles(this.files); this.value = ''; });
    dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
    dropZone.addEventListener('drop', e => { e.preventDefault(); dropZone.classList.remove('drag-over'); addFiles(e.dataTransfer.files); });
    dropZone.addEventListener('click', e => {
      if (!e.target.closest('.preview-item') && !e.target.classList.contains('btn-primary')) {
        input.click();
      }
    });

    return { renderPreviews };
  }

  // Called from HTML onclick for remove buttons
  window.removeMultiFile = function(type, index) {
    if (type === 'news')  { newsFiles.splice(index, 1);  newsZone.renderPreviews(); }
    if (type === 'event') { eventFiles.splice(index, 1); eventZone.renderPreviews(); }
  };

  // Upload multiple files, show per-item status, return array of URLs
  async function uploadMultiFiles(filesArr, previewGridId) {
    const urls = [];
    for (let i = 0; i < filesArr.length; i++) {
      const itemEl = document.getElementById(`${previewGridId}-item-${i}`);
      if (itemEl) { const s = document.createElement('div'); s.className = 'preview-status'; s.textContent = '⏳'; itemEl.appendChild(s); }
      const url = await DB.gallery.uploadImage(filesArr[i]);
      urls.push(url || null);
      if (itemEl) { const s = itemEl.querySelector('.preview-status'); if (s) s.textContent = url ? '✅' : '❌'; }
    }
    return urls;
  }

  // =============================
  // AUTH
  // =============================
  const auth = {
    async init() {
      const session = await DB.auth.getSession();
      if (session) {
        this.onLoggedIn(session.user);
      } else {
        document.getElementById('loginScreen').style.display = 'flex';
        document.getElementById('adminApp').style.display = 'none';
      }
      DB.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_IN' && session) {
          this.onLoggedIn(session.user);
        } else if (event === 'SIGNED_OUT') {
          this.onLoggedOut();
        }
      });
    },

    onLoggedIn(user) {
      document.getElementById('loginScreen').style.display = 'none';
      document.getElementById('adminApp').style.display = 'flex';
      const email = user.email || '';
      document.getElementById('adminEmail').textContent = email;
      document.getElementById('adminName').textContent = email.split('@')[0] || 'Admin';
      document.getElementById('adminAvatar').textContent = (email[0] || 'A').toUpperCase();
      navigate('dashboard');
    },

    onLoggedOut() {
      document.getElementById('loginScreen').style.display = 'flex';
      document.getElementById('adminApp').style.display = 'none';
    },

    async logout() {
      await DB.auth.signOut();
      toast('Signed out successfully.');
    }
  };

  // Login form handler
  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('loginBtn');
    const errorEl = document.getElementById('loginError');
    errorEl.style.display = 'none';
    btn.textContent = 'Signing in…';
    btn.disabled = true;

    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const result = await DB.auth.signIn(email, password);

    btn.textContent = 'Sign In';
    btn.disabled = false;

    if (result.error) {
      errorEl.textContent = result.error;
      errorEl.style.display = 'block';
    }
  });

  // Password toggle
  document.getElementById('togglePw').addEventListener('click', () => {
    const pw = document.getElementById('loginPassword');
    pw.type = pw.type === 'password' ? 'text' : 'password';
  });

  // Logout
  document.getElementById('logoutBtn').addEventListener('click', () => auth.logout());

  // Nav items
  document.querySelectorAll('.nav-item[data-page]').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      navigate(item.dataset.page);
    });
  });

  // Sidebar toggle
  document.getElementById('menuToggle').addEventListener('click', openSidebar);
  document.getElementById('sidebarClose').addEventListener('click', closeSidebar);

  // Create overlay element
  const overlay = document.createElement('div');
  overlay.className = 'sidebar-overlay';
  overlay.id = 'sidebarOverlay';
  overlay.addEventListener('click', closeSidebar);
  document.body.appendChild(overlay);

  // =============================
  // DASHBOARD
  // =============================
  const dashboard = {
    async load() {
      // Load stats in parallel
      const [news, events, gallery, unread] = await Promise.all([
        DB.news.getAll(),
        DB.events.getAll(),
        DB.gallery.getAll(),
        DB.contacts.getUnreadCount()
      ]);
      document.getElementById('statsNews').textContent = news.length;
      document.getElementById('statsEvents').textContent = events.length;
      document.getElementById('statsGallery').textContent = gallery.length;
      document.getElementById('statsMessages').textContent = unread;

      // Update badges
      updateBadge('contactsBadge', unread);

      // Recent news
      const rn = document.getElementById('recentNews');
      if (news.length === 0) {
        rn.innerHTML = '<div class="recent-item" style="color:var(--text-light);">No news articles yet.</div>';
      } else {
        rn.innerHTML = news.slice(0, 5).map(n => `
          <div class="recent-item">
            <div class="recent-item-icon">📰</div>
            <div class="flex-1">
              <div class="recent-item-title">${truncate(n.title, 45)}</div>
              <div class="recent-item-date">${formatDate(n.date)}</div>
            </div>
          </div>`).join('');
      }

      // Recent messages
      const msgs = await DB.contacts.getAll();
      const rm = document.getElementById('recentMessages');
      const unreadMsgs = msgs.filter(m => !m.read).slice(0, 5);
      if (unreadMsgs.length === 0) {
        rm.innerHTML = '<div class="recent-item" style="color:var(--text-light);">No unread messages.</div>';
      } else {
        rm.innerHTML = unreadMsgs.map(m => `
          <div class="recent-item">
            <div class="recent-item-icon">✉️</div>
            <div class="flex-1">
              <div class="recent-item-title">${truncate(m.subject || m.name, 40)}</div>
              <div class="recent-item-date">${m.name} · ${formatDate(m.created_at)}</div>
            </div>
          </div>`).join('');
      }
    },

    refresh() {
      navigate('dashboard');
    }
  };

  function updateBadge(id, count) {
    const el = document.getElementById(id);
    if (!el) return;
    if (count > 0) {
      el.textContent = count > 9 ? '9+' : count;
      el.style.display = 'flex';
    } else {
      el.style.display = 'none';
    }
  }

  // =============================
  // NEWS
  // =============================
  const news = {
    filtered: [],

    async load() {
      newsData = await DB.news.getAll();
      this.filtered = [...newsData];
      this.render();
    },

    render(data) {
      const rows = data || this.filtered;
      const tbody = document.getElementById('newsTableBody');
      if (rows.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="loading-cell">No news articles found.</td></tr>';
        return;
      }
      tbody.innerHTML = rows.map(n => `
        <tr>
          <td>
            <div style="font-weight:600;color:var(--text-dark);">${truncate(n.title, 50)}</div>
            <div style="font-size:0.75rem;color:var(--text-light);margin-top:2px;">${truncate(n.content, 60)}</div>
          </td>
          <td><span class="badge badge-${n.category}">${n.category}</span></td>
          <td style="white-space:nowrap;">${formatDate(n.date)}</td>
          <td>
            <div class="action-btns">
              <button class="btn-icon btn-edit" onclick="AdminApp.news.openForm('${n.id}')" title="Edit">✏️</button>
              <button class="btn-icon btn-del" onclick="AdminApp.news.delete('${n.id}')" title="Delete">🗑️</button>
            </div>
          </td>
        </tr>`).join('');
    },

    search(q) {
      const cat = document.getElementById('newsCatFilter').value;
      this.applyFilters(q, cat);
    },

    filter() {
      const q = document.getElementById('newsSearch').value;
      const cat = document.getElementById('newsCatFilter').value;
      this.applyFilters(q, cat);
    },

    applyFilters(q, cat) {
      let filtered = [...newsData];
      if (q) filtered = filtered.filter(n => n.title.toLowerCase().includes(q.toLowerCase()) || n.content.toLowerCase().includes(q.toLowerCase()));
      if (cat) filtered = filtered.filter(n => n.category === cat);
      this.filtered = filtered;
      this.render();
    },

    openForm(id) {
      const form = document.getElementById('newsForm');
      form.reset();
      document.getElementById('newsId').value = '';
      document.getElementById('newsDate').value = new Date().toISOString().split('T')[0];
      // Reset multi-upload
      newsFiles.length = 0;
      newsZone.renderPreviews();

      if (id) {
        const item = newsData.find(n => n.id == id);
        if (!item) return;
        document.getElementById('newsModalTitle').textContent = 'Edit Article';
        document.getElementById('newsId').value = item.id;
        document.getElementById('newsTitle').value = item.title;
        document.getElementById('newsCategory').value = item.category;
        document.getElementById('newsDate').value = item.date;
        document.getElementById('newsContent').value = item.content;
        document.getElementById('newsImageUrl').value = item.image_url || '';
        // Show current cover as single preview
        if (item.image_url) {
          newsFiles.length = 0;
          const grid = document.getElementById('newsPreviewGrid');
          const ph   = document.getElementById('newsUploadPlaceholder');
          ph.style.display = 'none';
          grid.innerHTML = `<div class="preview-item">
            <img src="${item.image_url}" alt="current">
            <div class="preview-name">Current cover</div>
          </div>`;
        }
      } else {
        document.getElementById('newsModalTitle').textContent = 'Add News Article';
        document.getElementById('newsImageUrl').value = '';
      }
      document.getElementById('newsModal').style.display = 'flex';
    },

    closeForm() {
      document.getElementById('newsModal').style.display = 'none';
      newsFiles.length = 0;
    },

    async save() {
      const id       = document.getElementById('newsId').value;
      const title    = document.getElementById('newsTitle').value.trim();
      const category = document.getElementById('newsCategory').value;
      const date     = document.getElementById('newsDate').value;
      const content  = document.getElementById('newsContent').value.trim();
      let   coverUrl = document.getElementById('newsImageUrl').value.trim();

      if (!title || !category || !date || !content) {
        toast('Please fill in all required fields.', 'error'); return;
      }

      const btn = document.getElementById('newsSaveBtn');
      btn.disabled = true;

      // Upload photos if any selected
      if (newsFiles.length > 0) {
        btn.textContent = `Uploading ${newsFiles.length} photo${newsFiles.length > 1 ? 's' : ''}…`;
        const urls = await uploadMultiFiles(newsFiles, 'newsPreviewGrid');
        const validUrls = urls.filter(Boolean);

        // First photo = cover image for the article
        if (validUrls.length > 0) coverUrl = validUrls[0];

        // Remaining photos go to gallery automatically
        const cat = category === 'announcement' ? 'general' : category;
        for (let i = 1; i < validUrls.length; i++) {
          await DB.gallery.create({ title: title + ' ' + (i + 1), category: cat, image_url: validUrls[i] });
        }
        if (validUrls.length > 1) toast(`${validUrls.length - 1} extra photo${validUrls.length > 2 ? 's' : ''} added to gallery.`);
      }

      btn.textContent = 'Saving…';
      let result;
      if (id) {
        result = await DB.news.update(id, { title, category, date, content, image_url: coverUrl });
      } else {
        result = await DB.news.create({ title, category, date, content, image_url: coverUrl });
      }

      btn.textContent = 'Save Article'; btn.disabled = false;
      if (result) {
        toast(id ? 'Article updated!' : 'Article created!', 'success');
        this.closeForm(); this.load();
      } else {
        toast('Failed to save. Check Supabase config.', 'error');
      }
    },

    delete(id) {
      openConfirm('Delete this news article? This cannot be undone.', async () => {
        const ok = await DB.news.delete(id);
        if (ok) { toast('Article deleted.', 'success'); this.load(); }
        else { toast('Failed to delete.', 'error'); }
      });
    }
  };

  // (news file input handled by buildMultiUploadZone)

  // =============================
  // EVENTS
  // =============================
  const events = {
    filtered: [],

    async load() {
      eventsData = await DB.events.getAll();
      this.filtered = [...eventsData];
      this.render();
    },

    render(data) {
      const rows = data || this.filtered;
      const tbody = document.getElementById('eventsTableBody');
      if (rows.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="loading-cell">No events found.</td></tr>';
        return;
      }
      tbody.innerHTML = rows.map(ev => `
        <tr>
          <td>
            <div style="font-weight:600;color:var(--text-dark);">${truncate(ev.title, 50)}</div>
            <div style="font-size:0.75rem;color:var(--text-light);margin-top:2px;">${truncate(ev.description, 60)}</div>
          </td>
          <td style="white-space:nowrap;">${formatDate(ev.event_date)}</td>
          <td>
            ${ev.image_url
              ? `<img src="${ev.image_url}" class="table-thumb" alt="event">`
              : '<div class="table-thumb-placeholder">🎉</div>'}
          </td>
          <td>
            <div class="action-btns">
              <button class="btn-icon btn-edit" onclick="AdminApp.events.openForm('${ev.id}')" title="Edit">✏️</button>
              <button class="btn-icon btn-del" onclick="AdminApp.events.delete('${ev.id}')" title="Delete">🗑️</button>
            </div>
          </td>
        </tr>`).join('');
    },

    search(q) { this.applyFilters(q); },

    applyFilters(q) {
      let filtered = [...eventsData];
      if (q) filtered = filtered.filter(ev => ev.title.toLowerCase().includes(q.toLowerCase()) || (ev.description || '').toLowerCase().includes(q.toLowerCase()));
      this.filtered = filtered;
      this.render();
    },

    openForm(id) {
      const form = document.getElementById('eventsForm');
      form.reset();
      document.getElementById('eventId').value = '';
      document.getElementById('eventDate').value = new Date().toISOString().split('T')[0];
      // Reset multi-upload
      eventFiles.length = 0;
      eventZone.renderPreviews();

      if (id) {
        const item = eventsData.find(ev => ev.id == id);
        if (!item) return;
        document.getElementById('eventsModalTitle').textContent = 'Edit Event';
        document.getElementById('eventId').value = item.id;
        document.getElementById('eventTitle').value = item.title;
        document.getElementById('eventDate').value = item.event_date;
        document.getElementById('eventDescription').value = item.description;
        document.getElementById('eventImageUrl').value = item.image_url || '';
        if (item.image_url) {
          eventFiles.length = 0;
          const grid = document.getElementById('eventPreviewGrid');
          const ph   = document.getElementById('eventUploadPlaceholder');
          ph.style.display = 'none';
          grid.innerHTML = `<div class="preview-item">
            <img src="${item.image_url}" alt="current">
            <div class="preview-name">Current banner</div>
          </div>`;
        }
      } else {
        document.getElementById('eventsModalTitle').textContent = 'Add Event';
        document.getElementById('eventImageUrl').value = '';
      }
      document.getElementById('eventsModal').style.display = 'flex';
    },

    closeForm() {
      document.getElementById('eventsModal').style.display = 'none';
      eventFiles.length = 0;
    },

    async save() {
      const id          = document.getElementById('eventId').value;
      const title       = document.getElementById('eventTitle').value.trim();
      const event_date  = document.getElementById('eventDate').value;
      const description = document.getElementById('eventDescription').value.trim();
      let   coverUrl    = document.getElementById('eventImageUrl').value.trim();

      if (!title || !event_date || !description) {
        toast('Please fill in all required fields.', 'error'); return;
      }

      const btn = document.getElementById('eventSaveBtn');
      btn.disabled = true;

      if (eventFiles.length > 0) {
        btn.textContent = `Uploading ${eventFiles.length} photo${eventFiles.length > 1 ? 's' : ''}…`;
        const urls = await uploadMultiFiles(eventFiles, 'eventPreviewGrid');
        const validUrls = urls.filter(Boolean);

        if (validUrls.length > 0) coverUrl = validUrls[0];

        // Extra photos go to gallery
        for (let i = 1; i < validUrls.length; i++) {
          await DB.gallery.create({ title: title + ' ' + (i + 1), category: 'events', image_url: validUrls[i] });
        }
        if (validUrls.length > 1) toast(`${validUrls.length - 1} extra photo${validUrls.length > 2 ? 's' : ''} added to gallery.`);
      }

      btn.textContent = 'Saving…';
      let result;
      if (id) {
        result = await DB.events.update(id, { title, event_date, description, image_url: coverUrl });
      } else {
        result = await DB.events.create({ title, event_date, description, image_url: coverUrl });
      }

      btn.textContent = 'Save Event'; btn.disabled = false;
      if (result) {
        toast(id ? 'Event updated!' : 'Event created!', 'success');
        this.closeForm(); this.load();
      } else {
        toast('Failed to save. Check Supabase config.', 'error');
      }
    },

    delete(id) {
      openConfirm('Delete this event? This cannot be undone.', async () => {
        const ok = await DB.events.delete(id);
        if (ok) { toast('Event deleted.', 'success'); this.load(); }
        else { toast('Failed to delete.', 'error'); }
      });
    }
  };

  // (event file input handled by buildMultiUploadZone)

  // =============================
  // GALLERY
  // =============================
  const gallery = {
    filtered: [],
    multiFiles: [],   // queue of File objects for multi-upload

    async load() {
      galleryData = await DB.gallery.getAll();
      this.filtered = [...galleryData];
      this.render();
    },

    render(data) {
      const items = data || this.filtered;
      const grid = document.getElementById('galleryGrid');
      if (items.length === 0) {
        grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-light);">No gallery images found.</div>';
        return;
      }
      grid.innerHTML = items.map(img => `
        <div class="gallery-admin-card">
          ${img.image_url
            ? `<img src="${img.image_url}" class="gallery-thumb" alt="${img.title}" loading="lazy">`
            : '<div class="gallery-thumb-placeholder">🖼️</div>'}
          <div class="gallery-card-body">
            <div class="gallery-card-title">${truncate(img.title, 30)}</div>
            <div class="gallery-card-cat">${img.category || 'general'}</div>
          </div>
          <div class="gallery-card-actions">
            <button class="btn-icon btn-edit" onclick="AdminApp.gallery.openForm('${img.id}')" title="Edit">✏️</button>
            <button class="btn-icon btn-del" onclick="AdminApp.gallery.delete('${img.id}','${img.image_url || ''}')" title="Delete">🗑️</button>
          </div>
        </div>`).join('');
    },

    search(q) {
      const cat = document.getElementById('galleryCatFilter').value;
      this.applyFilters(q, cat);
    },

    filter() {
      const q = document.getElementById('gallerySearch').value;
      const cat = document.getElementById('galleryCatFilter').value;
      this.applyFilters(q, cat);
    },

    applyFilters(q, cat) {
      let filtered = [...galleryData];
      if (q) filtered = filtered.filter(img => (img.title || '').toLowerCase().includes(q.toLowerCase()));
      if (cat) filtered = filtered.filter(img => img.category === cat);
      this.filtered = filtered;
      this.render();
    },

    openForm(id) {
      this.multiFiles = [];

      if (id) {
        // EDIT MODE — show single form, hide multi
        const item = galleryData.find(img => img.id == id);
        if (!item) return;
        document.getElementById('galleryModalTitle').textContent = 'Edit Gallery Image';
        document.getElementById('galleryForm').style.display = 'block';
        document.getElementById('galleryMultiMode').style.display = 'none';
        document.getElementById('gallerySaveBtn').textContent = 'Save Changes';
        document.getElementById('galleryId').value = item.id;
        document.getElementById('galleryTitle').value = item.title;
        document.getElementById('galleryCategory').value = item.category || 'general';
        document.getElementById('galleryImageUrl').value = item.image_url || '';
        const prev = document.getElementById('galleryImagePreview');
        if (item.image_url) {
          prev.src = item.image_url;
          prev.style.display = 'block';
        } else {
          prev.style.display = 'none';
        }
        document.getElementById('galleryImageFile').value = '';
      } else {
        // ADD MODE — show multi upload, hide single form
        document.getElementById('galleryModalTitle').textContent = 'Add Gallery Images';
        document.getElementById('galleryForm').style.display = 'none';
        document.getElementById('galleryMultiMode').style.display = 'block';
        document.getElementById('gallerySaveBtn').textContent = 'Upload All';
        document.getElementById('galleryId').value = '';
        document.getElementById('multiPreviewGrid').innerHTML = '';
        document.getElementById('multiPlaceholder').style.display = 'block';
        document.getElementById('uploadProgress').style.display = 'none';
        document.getElementById('multiFileInput').value = '';
      }

      document.getElementById('galleryModal').style.display = 'flex';
    },

    closeForm() {
      document.getElementById('galleryModal').style.display = 'none';
      this.multiFiles = [];
    },

    addFiles(files) {
      Array.from(files).forEach(file => {
        if (!file.type.startsWith('image/')) return;
        // avoid duplicates
        if (this.multiFiles.find(f => f.name === file.name && f.size === file.size)) return;
        this.multiFiles.push(file);
      });
      this.renderPreviews();
    },

    renderPreviews() {
      const grid = document.getElementById('multiPreviewGrid');
      const placeholder = document.getElementById('multiPlaceholder');

      if (this.multiFiles.length === 0) {
        placeholder.style.display = 'block';
        grid.innerHTML = '';
        return;
      }
      placeholder.style.display = 'none';

      grid.innerHTML = this.multiFiles.map((file, i) => `
        <div class="preview-item" id="preview-${i}">
          <img src="${URL.createObjectURL(file)}" alt="${file.name}">
          <button class="preview-remove" onclick="AdminApp.gallery.removeFile(${i})">✕</button>
          <div class="preview-name">${file.name}</div>
        </div>`).join('');
    },

    removeFile(index) {
      this.multiFiles.splice(index, 1);
      this.renderPreviews();
    },

    async save() {
      const id = document.getElementById('galleryId').value;

      // ---- EDIT mode ----
      if (id) {
        const title    = document.getElementById('galleryTitle').value.trim();
        const category = document.getElementById('galleryCategory').value;
        let image_url  = document.getElementById('galleryImageUrl').value.trim();

        if (!title) { toast('Please enter a title.', 'error'); return; }

        const file = document.getElementById('galleryImageFile').files[0];
        if (file) {
          const btn = document.getElementById('gallerySaveBtn');
          btn.textContent = 'Uploading…'; btn.disabled = true;
          const url = await DB.gallery.uploadImage(file);
          btn.textContent = 'Save Changes'; btn.disabled = false;
          if (url) image_url = url;
        }
        if (!image_url) { toast('Please provide an image or URL.', 'error'); return; }

        const btn = document.getElementById('gallerySaveBtn');
        btn.textContent = 'Saving…'; btn.disabled = true;
        const result = await DB.gallery.update(id, { title, category, image_url });
        btn.textContent = 'Save Changes'; btn.disabled = false;

        if (result) { toast('Image updated!', 'success'); this.closeForm(); this.load(); }
        else { toast('Failed to save.', 'error'); }
        return;
      }

      // ---- MULTI UPLOAD mode ----
      if (this.multiFiles.length === 0) {
        toast('Please select at least one image.', 'error'); return;
      }

      const category = document.getElementById('multiCategory').value;
      const btn = document.getElementById('gallerySaveBtn');
      btn.disabled = true;

      // Show progress bar
      const progressWrap  = document.getElementById('uploadProgress');
      const progressFill  = document.getElementById('uploadProgressFill');
      const progressText  = document.getElementById('uploadProgressText');
      const progressCount = document.getElementById('uploadProgressCount');
      progressWrap.style.display = 'block';

      let done = 0;
      let failed = 0;
      const total = this.multiFiles.length;

      for (let i = 0; i < total; i++) {
        const file = this.multiFiles[i];
        const previewEl = document.getElementById(`preview-${i}`);

        // Show spinner on this preview
        if (previewEl) {
          const status = document.createElement('div');
          status.className = 'preview-status';
          status.textContent = '⏳';
          previewEl.appendChild(status);
        }

        progressText.textContent  = `Uploading ${i + 1} of ${total}…`;
        progressCount.textContent = `${i + 1} / ${total}`;
        progressFill.style.width  = `${Math.round(((i) / total) * 100)}%`;

        try {
          const url = await DB.gallery.uploadImage(file);
          if (url) {
            // Use filename without extension as title
            const title = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
            await DB.gallery.create({ title, category, image_url: url });
            done++;
            if (previewEl) {
              const s = previewEl.querySelector('.preview-status');
              if (s) s.textContent = '✅';
            }
          } else {
            failed++;
            if (previewEl) {
              const s = previewEl.querySelector('.preview-status');
              if (s) s.textContent = '❌';
            }
          }
        } catch(e) {
          failed++;
        }
      }

      progressFill.style.width  = '100%';
      progressText.textContent  = `Done! ${done} uploaded${failed ? ', ' + failed + ' failed' : ''}.`;
      progressCount.textContent = '';

      btn.disabled = false;
      btn.textContent = 'Upload All';

      toast(`${done} image${done !== 1 ? 's' : ''} uploaded!`, 'success');

      // Close after short delay so user sees the checkmarks
      setTimeout(() => { this.closeForm(); this.load(); }, 1200);
    },

    delete(id, imageUrl) {
      openConfirm('Delete this gallery image?', async () => {
        const ok = await DB.gallery.delete(id);
        if (ok) {
          if (imageUrl && imageUrl.includes('supabase')) DB.gallery.deleteImage(imageUrl);
          toast('Image deleted.', 'success');
          this.load();
        } else {
          toast('Failed to delete.', 'error');
        }
      });
    }
  };

  // Multi file input change
  document.getElementById('multiFileInput').addEventListener('change', function() {
    gallery.addFiles(this.files);
    this.value = ''; // reset so same files can be re-added if needed
  });

  // Drag & drop on the multi zone
  const dropZone = document.getElementById('multiDropZone');
  dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
  dropZone.addEventListener('drop', e => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    gallery.addFiles(e.dataTransfer.files);
  });
  // Click on empty zone to pick files
  dropZone.addEventListener('click', e => {
    if (e.target === dropZone || e.target.id === 'multiPlaceholder' || e.target.closest('#multiPlaceholder')) {
      document.getElementById('multiFileInput').click();
    }
  });

  // Single edit file preview
  document.getElementById('galleryImageFile').addEventListener('change', function() {
    const file = this.files[0];
    if (!file) return;
    const prev = document.getElementById('galleryImagePreview');
    prev.src = URL.createObjectURL(file);
    prev.style.display = 'block';
  });


  // =============================
  // CONTACTS
  // =============================
  const contacts = {
    filtered: [],
    viewingId: null,

    async load() {
      contactsData = await DB.contacts.getAll();
      this.filtered = [...contactsData];
      this.render();
      // Update unread badge
      const unread = contactsData.filter(c => !c.read).length;
      updateBadge('contactsBadge', unread);
    },

    render(data) {
      const rows = data || this.filtered;
      const tbody = document.getElementById('contactsTableBody');
      if (rows.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="loading-cell">No messages found.</td></tr>';
        return;
      }
      tbody.innerHTML = rows.map(c => `
        <tr style="${!c.read ? 'font-weight:600;' : ''}">
          <td>${c.name || '—'}</td>
          <td style="font-size:0.8rem;">${c.email || '—'}</td>
          <td>${truncate(c.subject, 35)}</td>
          <td style="white-space:nowrap;font-size:0.8rem;">${formatDate(c.created_at)}</td>
          <td><span class="badge ${c.read ? 'badge-read' : 'badge-unread'}">${c.read ? 'Read' : 'Unread'}</span></td>
          <td>
            <div class="action-btns">
              <button class="btn-icon btn-view" onclick="AdminApp.contacts.openView('${c.id}')" title="View">👁</button>
              <button class="btn-icon btn-del" onclick="AdminApp.contacts.delete('${c.id}')" title="Delete">🗑️</button>
            </div>
          </td>
        </tr>`).join('');
    },

    search(q) {
      const filter = document.getElementById('contactsFilter').value;
      this.applyFilters(q, filter);
    },

    filter() {
      const q = document.getElementById('contactsSearch').value;
      const filter = document.getElementById('contactsFilter').value;
      this.applyFilters(q, filter);
    },

    applyFilters(q, readFilter) {
      let filtered = [...contactsData];
      if (q) filtered = filtered.filter(c =>
        (c.name || '').toLowerCase().includes(q.toLowerCase()) ||
        (c.email || '').toLowerCase().includes(q.toLowerCase()) ||
        (c.subject || '').toLowerCase().includes(q.toLowerCase())
      );
      if (readFilter === 'unread') filtered = filtered.filter(c => !c.read);
      else if (readFilter === 'read') filtered = filtered.filter(c => c.read);
      this.filtered = filtered;
      this.render();
    },

    async openView(id) {
      const item = contactsData.find(c => c.id == id);
      if (!item) return;
      this.viewingId = id;

      document.getElementById('contactViewContent').innerHTML = `
        <div class="contact-view-row">
          <div class="contact-view-label">From</div>
          <div class="contact-view-value">${item.name} &lt;${item.email}&gt;</div>
        </div>
        <div class="contact-view-row">
          <div class="contact-view-label">Subject</div>
          <div class="contact-view-value">${item.subject || '—'}</div>
        </div>
        <div class="contact-view-row">
          <div class="contact-view-label">Date</div>
          <div class="contact-view-value">${formatDate(item.created_at)}</div>
        </div>
        <div class="contact-view-row">
          <div class="contact-view-label">Message</div>
          <div class="contact-message-box">${item.message || '—'}</div>
        </div>`;

      document.getElementById('contactViewModal').style.display = 'flex';

      // Mark as read
      if (!item.read) {
        await DB.contacts.markAsRead(id);
        item.read = true;
        this.render();
        const unread = contactsData.filter(c => !c.read).length;
        updateBadge('contactsBadge', unread);
      }

      // Delete button
      document.getElementById('contactDeleteBtn').onclick = () => {
        this.closeView();
        this.delete(id);
      };
    },

    closeView() {
      document.getElementById('contactViewModal').style.display = 'none';
      this.viewingId = null;
    },

    delete(id) {
      openConfirm('Delete this message? This cannot be undone.', async () => {
        const ok = await DB.contacts.delete(id);
        if (ok) { toast('Message deleted.', 'success'); this.load(); }
        else { toast('Failed to delete.', 'error'); }
      });
    },

    async markAllRead() {
      const unread = contactsData.filter(c => !c.read);
      await Promise.all(unread.map(c => DB.contacts.markAsRead(c.id)));
      toast('All messages marked as read.', 'success');
      this.load();
    }
  };

  // =============================
  // SETTINGS
  // =============================
  const settings = {
    load() {
      const email = document.getElementById('adminEmail').textContent;
      document.getElementById('settingsEmail').value = email;
    }
  };

  document.getElementById('settingsPasswordForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const newPw = document.getElementById('newPassword').value;
    const confirmPw = document.getElementById('confirmPassword').value;
    if (!newPw) { toast('Enter a new password.', 'error'); return; }
    if (newPw.length < 6) { toast('Password must be at least 6 characters.', 'error'); return; }
    if (newPw !== confirmPw) { toast('Passwords do not match.', 'error'); return; }

    const { error } = await supabase.auth.updateUser({ password: newPw });
    if (error) { toast('Failed: ' + error.message, 'error'); }
    else { toast('Password updated successfully!', 'success'); document.getElementById('settingsPasswordForm').reset(); settings.load(); }
  });

  // Close modals on backdrop click
  ['newsModal','eventsModal','galleryModal','contactViewModal'].forEach(id => {
    document.getElementById(id).addEventListener('click', function(e) {
      if (e.target === this) this.style.display = 'none';
    });
  });

  // =============================
  // INIT MULTI-UPLOAD ZONES
  // =============================
  const newsZone = buildMultiUploadZone({
    inputId: 'newsImageFile', dropZoneId: 'newsDropZone',
    previewGridId: 'newsPreviewGrid', placeholderId: 'newsUploadPlaceholder',
    filesArr: newsFiles
  });
  const eventZone = buildMultiUploadZone({
    inputId: 'eventImageFile', dropZoneId: 'eventDropZone',
    previewGridId: 'eventPreviewGrid', placeholderId: 'eventUploadPlaceholder',
    filesArr: eventFiles
  });

  // =============================
  // INIT
  // =============================
  auth.init();

  // Public API
  return { navigate, news, events, gallery, contacts, dashboard, settings, auth, closeConfirm };

})();
