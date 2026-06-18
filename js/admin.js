// ===== Admin Panel Application =====
const AdminApp = (() => {

  // ---- State ----
  let currentPage = 'dashboard';
  let newsData = [];
  let eventsData = [];
  let galleryData = [];
  let contactsData = [];
  let confirmCallback = null;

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
      document.getElementById('newsImagePreview').style.display = 'none';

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
        if (item.image_url) {
          const prev = document.getElementById('newsImagePreview');
          prev.src = item.image_url;
          prev.style.display = 'block';
          document.querySelector('#newsModal .upload-placeholder').style.display = 'none';
        }
      } else {
        document.getElementById('newsModalTitle').textContent = 'Add News Article';
      }
      document.getElementById('newsModal').style.display = 'flex';
    },

    closeForm() {
      document.getElementById('newsModal').style.display = 'none';
    },

    async save() {
      const id = document.getElementById('newsId').value;
      const title = document.getElementById('newsTitle').value.trim();
      const category = document.getElementById('newsCategory').value;
      const date = document.getElementById('newsDate').value;
      const content = document.getElementById('newsContent').value.trim();
      let image_url = document.getElementById('newsImageUrl').value.trim();

      if (!title || !category || !date || !content) {
        toast('Please fill in all required fields.', 'error'); return;
      }

      // Upload image if file selected
      const file = document.getElementById('newsImageFile').files[0];
      if (file) {
        const btn = document.getElementById('newsSaveBtn');
        btn.textContent = 'Uploading…'; btn.disabled = true;
        const url = await DB.gallery.uploadImage(file);
        btn.textContent = 'Save Article'; btn.disabled = false;
        if (url) image_url = url;
      }

      const btn = document.getElementById('newsSaveBtn');
      btn.textContent = 'Saving…'; btn.disabled = true;

      let result;
      if (id) {
        result = await DB.news.update(id, { title, category, date, content, image_url });
      } else {
        result = await DB.news.create({ title, category, date, content, image_url });
      }

      btn.textContent = 'Save Article'; btn.disabled = false;

      if (result) {
        toast(id ? 'Article updated!' : 'Article created!', 'success');
        this.closeForm();
        this.load();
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

  // News image upload preview
  document.getElementById('newsImageFile').addEventListener('change', function() {
    const file = this.files[0];
    if (!file) return;
    const prev = document.getElementById('newsImagePreview');
    prev.src = URL.createObjectURL(file);
    prev.style.display = 'block';
    document.querySelector('#newsModal .upload-placeholder').style.display = 'none';
  });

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
      document.getElementById('eventImagePreview').style.display = 'none';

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
          const prev = document.getElementById('eventImagePreview');
          prev.src = item.image_url;
          prev.style.display = 'block';
          document.querySelector('#eventsModal .upload-placeholder').style.display = 'none';
        }
      } else {
        document.getElementById('eventsModalTitle').textContent = 'Add Event';
      }
      document.getElementById('eventsModal').style.display = 'flex';
    },

    closeForm() {
      document.getElementById('eventsModal').style.display = 'none';
    },

    async save() {
      const id = document.getElementById('eventId').value;
      const title = document.getElementById('eventTitle').value.trim();
      const event_date = document.getElementById('eventDate').value;
      const description = document.getElementById('eventDescription').value.trim();
      let image_url = document.getElementById('eventImageUrl').value.trim();

      if (!title || !event_date || !description) {
        toast('Please fill in all required fields.', 'error'); return;
      }

      const file = document.getElementById('eventImageFile').files[0];
      if (file) {
        const btn = document.getElementById('eventSaveBtn');
        btn.textContent = 'Uploading…'; btn.disabled = true;
        const url = await DB.gallery.uploadImage(file);
        btn.textContent = 'Save Event'; btn.disabled = false;
        if (url) image_url = url;
      }

      const btn = document.getElementById('eventSaveBtn');
      btn.textContent = 'Saving…'; btn.disabled = true;

      let result;
      if (id) {
        result = await DB.events.update(id, { title, event_date, description, image_url });
      } else {
        result = await DB.events.create({ title, event_date, description, image_url });
      }

      btn.textContent = 'Save Event'; btn.disabled = false;

      if (result) {
        toast(id ? 'Event updated!' : 'Event created!', 'success');
        this.closeForm();
        this.load();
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

  // Events image upload preview
  document.getElementById('eventImageFile').addEventListener('change', function() {
    const file = this.files[0];
    if (!file) return;
    const prev = document.getElementById('eventImagePreview');
    prev.src = URL.createObjectURL(file);
    prev.style.display = 'block';
    document.querySelector('#eventsModal .upload-placeholder').style.display = 'none';
  });

  // =============================
  // GALLERY
  // =============================
  const gallery = {
    filtered: [],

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
      const form = document.getElementById('galleryForm');
      form.reset();
      document.getElementById('galleryId').value = '';
      document.getElementById('galleryImagePreview').style.display = 'none';
      document.querySelector('#galleryModal .upload-placeholder').style.display = 'block';

      if (id) {
        const item = galleryData.find(img => img.id == id);
        if (!item) return;
        document.getElementById('galleryModalTitle').textContent = 'Edit Gallery Image';
        document.getElementById('galleryId').value = item.id;
        document.getElementById('galleryTitle').value = item.title;
        document.getElementById('galleryCategory').value = item.category || 'general';
        document.getElementById('galleryImageUrl').value = item.image_url || '';
        if (item.image_url) {
          const prev = document.getElementById('galleryImagePreview');
          prev.src = item.image_url;
          prev.style.display = 'block';
          document.querySelector('#galleryModal .upload-placeholder').style.display = 'none';
        }
      } else {
        document.getElementById('galleryModalTitle').textContent = 'Add Gallery Image';
      }
      document.getElementById('galleryModal').style.display = 'flex';
    },

    closeForm() {
      document.getElementById('galleryModal').style.display = 'none';
    },

    async save() {
      const id = document.getElementById('galleryId').value;
      const title = document.getElementById('galleryTitle').value.trim();
      const category = document.getElementById('galleryCategory').value;
      let image_url = document.getElementById('galleryImageUrl').value.trim();

      if (!title) { toast('Please enter a title.', 'error'); return; }

      const file = document.getElementById('galleryImageFile').files[0];
      if (file) {
        const btn = document.getElementById('gallerySaveBtn');
        btn.textContent = 'Uploading…'; btn.disabled = true;
        const url = await DB.gallery.uploadImage(file);
        btn.textContent = 'Save Image'; btn.disabled = false;
        if (url) image_url = url;
      }

      if (!image_url) { toast('Please provide an image URL or upload a file.', 'error'); return; }

      const btn = document.getElementById('gallerySaveBtn');
      btn.textContent = 'Saving…'; btn.disabled = true;

      let result;
      if (id) {
        result = await DB.gallery.update(id, { title, category, image_url });
      } else {
        result = await DB.gallery.create({ title, category, image_url });
      }

      btn.textContent = 'Save Image'; btn.disabled = false;

      if (result) {
        toast(id ? 'Image updated!' : 'Image added!', 'success');
        this.closeForm();
        this.load();
      } else {
        toast('Failed to save. Check Supabase config.', 'error');
      }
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

  // Gallery image upload preview
  document.getElementById('galleryImageFile').addEventListener('change', function() {
    const file = this.files[0];
    if (!file) return;
    const prev = document.getElementById('galleryImagePreview');
    prev.src = URL.createObjectURL(file);
    prev.style.display = 'block';
    document.querySelector('#galleryModal .upload-placeholder').style.display = 'none';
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
  // INIT
  // =============================
  auth.init();

  // Public API
  return { navigate, news, events, gallery, contacts, dashboard, settings, auth, closeConfirm };

})();
