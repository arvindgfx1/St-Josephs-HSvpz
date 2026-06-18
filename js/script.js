// ===== DOM Ready =====
document.addEventListener('DOMContentLoaded', () => {

  // ===== Loading Spinner =====
  const loader = document.getElementById('loader');
  window.addEventListener('load', () => {
    setTimeout(() => loader.classList.add('hidden'), 500);
  });
  setTimeout(() => loader.classList.add('hidden'), 3000);

  // ===== Elements =====
  const header        = document.getElementById('header');
  const navToggle     = document.getElementById('navToggle');
  const navMenu       = document.getElementById('navMenu');
  const navLinks      = document.querySelectorAll('.nav-link');
  const scrollTop     = document.getElementById('scrollTop');
  const themeToggle   = document.getElementById('themeToggle');
  const heroSlider    = document.getElementById('heroSlider');
  const heroDots      = document.querySelectorAll('.hero-dot');
  const lightbox      = document.getElementById('lightbox');
  const lightboxImg   = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrev  = document.getElementById('lightboxPrev');
  const lightboxNext  = document.getElementById('lightboxNext');
  const searchBtn     = document.getElementById('searchBtn');
  const searchOverlay = document.getElementById('searchOverlay');
  const searchInput   = document.getElementById('searchInput');
  const searchResults = document.getElementById('searchResults');
  const searchClose   = document.getElementById('searchClose');
  const contactForm   = document.getElementById('contactForm');
  const toast         = document.getElementById('toast');

  // ===== Toast =====
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
  }

  // ===== Helpers =====
  function formatDate(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  function truncate(str, len) {
    if (!str) return '';
    return str.length > len ? str.slice(0, len) + '…' : str;
  }
  function observeEl(el) {
    animObserver.observe(el);
  }

  // ===== Scroll Animations Observer =====
  const animObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        animObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

  document.querySelectorAll('.animate-on-scroll').forEach(el => animObserver.observe(el));

  // =========================================
  // ===== LOAD NEWS FROM SUPABASE =====
  // =========================================
  async function loadNews() {
    const grid = document.getElementById('newsGrid');
    if (!grid) return;

    const news = await DB.news.getAll();

    if (!news || news.length === 0) {
      grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:#666;">No news articles yet.</div>';
      return;
    }

    grid.innerHTML = news.map(item => {
      const bg = item.image_url
        ? `background-image:url('${item.image_url}')`
        : `background-image:url('images/school1.jpeg')`;
      return `
        <div class="news-card animate-on-scroll" data-category="${item.category}" data-id="${item.id}">
          <div class="news-card-image" style="${bg};">
            <span class="news-card-category">${item.category}</span>
          </div>
          <div class="news-card-body">
            <div class="news-card-date">📅 ${formatDate(item.date)}</div>
            <h3>${item.title}</h3>
            <p>${truncate(item.content, 160)}</p>
            <button class="btn btn-navy btn-sm" onclick="openNewsModal(${JSON.stringify(item).replace(/"/g, '&quot;')})">Read More</button>
          </div>
        </div>`;
    }).join('');

    // Animate newly added cards
    grid.querySelectorAll('.animate-on-scroll').forEach(el => animObserver.observe(el));
  }

  // =========================================
  // ===== LOAD EVENTS FROM SUPABASE =====
  // =========================================
  async function loadEvents() {
    const grid = document.getElementById('eventsGrid');
    if (!grid) return;

    const events = await DB.events.getAll();

    if (!events || events.length === 0) {
      grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:#666;">No events yet.</div>';
      return;
    }

    grid.innerHTML = events.map(ev => {
      const d = new Date(ev.event_date);
      const day = d.getDate();
      const month = d.toLocaleDateString('en-IN', { month: 'short' });
      const bg = ev.image_url
        ? `background-image:url('${ev.image_url}')`
        : `background-image:url('images/school1.jpeg')`;
      return `
        <div class="event-card animate-on-scroll">
          <div class="event-banner" style="${bg};">
            <div class="event-date-badge">
              <span class="day">${day}</span>
              <span class="month">${month}</span>
            </div>
          </div>
          <div class="event-body">
            <h3>${ev.title}</h3>
            <p>${truncate(ev.description, 180)}</p>
            <a href="#gallery" class="btn btn-navy btn-sm">View Gallery</a>
          </div>
        </div>`;
    }).join('');

    grid.querySelectorAll('.animate-on-scroll').forEach(el => animObserver.observe(el));
  }

  // =========================================
  // ===== LOAD GALLERY FROM SUPABASE =====
  // =========================================
  let allGalleryItems = [];

  async function loadGallery() {
    const grid = document.getElementById('galleryGrid');
    if (!grid) return;

    const images = await DB.gallery.getAll();
    allGalleryItems = images || [];

    if (allGalleryItems.length === 0) {
      grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:#666;">No gallery images yet.</div>';
      return;
    }

    renderGallery(allGalleryItems);
  }

  function renderGallery(images) {
    const grid = document.getElementById('galleryGrid');
    grid.innerHTML = images.map((img, index) => `
      <div class="gallery-item animate-on-scroll"
           style="background-image:url('${img.image_url}'); aspect-ratio:1/1; border-radius:8px; cursor:pointer;"
           data-category="${img.category}"
           data-index="${index}"
           data-url="${img.image_url}"
           data-caption="${img.title || img.category}">
      </div>`).join('');

    // Attach lightbox click
    grid.querySelectorAll('.gallery-item').forEach(item => {
      animObserver.observe(item);
      item.addEventListener('click', () => {
        const idx = parseInt(item.dataset.index);
        currentImageIndex = idx;
        openLightbox(item.dataset.url, item.dataset.caption);
      });
    });
  }

  // =========================================
  // ===== CONTACT FORM → SUPABASE =====
  // =========================================
  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name    = document.getElementById('name').value.trim();
      const email   = document.getElementById('email').value.trim();
      const subject = document.getElementById('subject').value.trim();
      const message = document.getElementById('message').value.trim();

      if (!name || !email || !subject || !message) return;

      const btn = contactForm.querySelector('button[type="submit"]');
      btn.textContent = 'Sending…';
      btn.disabled = true;

      const result = await DB.contacts.submit({ name, email, subject, message });

      btn.textContent = 'Send Message';
      btn.disabled = false;

      if (result) {
        showToast(`Thank you, ${name}! Your message has been sent.`);
        contactForm.reset();
      } else {
        showToast('Failed to send. Please try again.');
      }
    });
  }

  // =========================================
  // ===== LOAD ALL DYNAMIC DATA =====
  // =========================================
  loadNews();
  loadEvents();
  loadGallery();


  // ===== Mobile Menu =====
  navToggle.addEventListener('click', () => {
    navMenu.classList.toggle('open');
    const spans = navToggle.querySelectorAll('span');
    if (navMenu.classList.contains('open')) {
      spans[0].style.transform = 'rotate(45deg) translate(5px, 6px)';
      spans[1].style.opacity = '0';
      spans[2].style.transform = 'rotate(-45deg) translate(5px, -6px)';
    } else {
      spans[0].style.transform = 'none';
      spans[1].style.opacity = '1';
      spans[2].style.transform = 'none';
    }
  });
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      navMenu.classList.remove('open');
      const spans = navToggle.querySelectorAll('span');
      spans[0].style.transform = 'none';
      spans[1].style.opacity = '1';
      spans[2].style.transform = 'none';
    });
  });

  // ===== Sticky Header =====
  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    header.classList.toggle('scrolled', scrollY > 50);
    scrollTop.classList.toggle('show', scrollY > 400);
    const sections = document.querySelectorAll('section[id], .hero');
    sections.forEach(section => {
      const top = section.offsetTop - 150;
      const bottom = top + section.offsetHeight;
      const id = section.getAttribute('id');
      if (scrollY >= top && scrollY < bottom) {
        navLinks.forEach(link => {
          link.classList.remove('active');
          if (link.getAttribute('href') === `#${id}`) link.classList.add('active');
        });
      }
    });
  });

  // ===== Scroll to Top =====
  scrollTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // ===== Theme Toggle =====
  const html = document.documentElement;
  const savedTheme = localStorage.getItem('theme') || 'light';
  html.setAttribute('data-theme', savedTheme);
  themeToggle.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
  themeToggle.addEventListener('click', () => {
    const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    themeToggle.textContent = next === 'dark' ? '☀️' : '🌙';
  });

  // ===== Hero Slider =====
  let currentSlide = 0;
  const slides = heroSlider.querySelectorAll('.hero-slide');
  let slideInterval;
  function goToSlide(index) {
    slides.forEach(s => s.classList.remove('active'));
    heroDots.forEach(d => d.classList.remove('active'));
    slides[index].classList.add('active');
    heroDots[index].classList.add('active');
    currentSlide = index;
  }
  function startSlider() { slideInterval = setInterval(() => goToSlide((currentSlide + 1) % slides.length), 5000); }
  function stopSlider()  { clearInterval(slideInterval); }
  heroDots.forEach(dot => {
    dot.addEventListener('click', () => { stopSlider(); goToSlide(parseInt(dot.dataset.slide)); startSlider(); });
  });
  startSlider();

  // ===== Lightbox =====
  let currentImageIndex = 0;
  function openLightbox(url, caption) {
    lightboxImg.src = url;
    lightboxCaption.textContent = caption;
    lightbox.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeLightbox() {
    lightbox.classList.remove('open');
    document.body.style.overflow = '';
  }
  function navigateLightbox(dir) {
    const items = allGalleryItems;
    if (!items.length) return;
    if (dir === 'next') currentImageIndex = (currentImageIndex + 1) % items.length;
    else currentImageIndex = (currentImageIndex - 1 + items.length) % items.length;
    const img = items[currentImageIndex];
    openLightbox(img.image_url, img.title || img.category);
  }
  lightboxClose.addEventListener('click', closeLightbox);
  lightboxPrev.addEventListener('click', () => navigateLightbox('prev'));
  lightboxNext.addEventListener('click', () => navigateLightbox('next'));
  lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener('keydown', e => {
    if (!lightbox.classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') navigateLightbox('prev');
    if (e.key === 'ArrowRight') navigateLightbox('next');
  });
  lightbox.addEventListener('touchstart', e => { lightbox._tx = e.changedTouches[0].screenX; }, { passive: true });
  lightbox.addEventListener('touchend', e => {
    const diff = lightbox._tx - e.changedTouches[0].screenX;
    if (Math.abs(diff) > 50) navigateLightbox(diff > 0 ? 'next' : 'prev');
  }, { passive: true });

  // ===== Search =====
  let searchData = [];

  // Build search index after dynamic content loads
  function rebuildSearchIndex() {
    searchData = [];
    document.querySelectorAll('.news-card').forEach(card => {
      const h3 = card.querySelector('h3');
      const p  = card.querySelector('p');
      if (h3) searchData.push({ text: h3.textContent.toLowerCase(), html: h3.textContent, section: 'news' });
      if (p)  searchData.push({ text: p.textContent.toLowerCase(),  html: p.textContent,  section: 'news' });
    });
    document.querySelectorAll('.event-card').forEach(card => {
      const h3 = card.querySelector('h3');
      if (h3) searchData.push({ text: h3.textContent.toLowerCase(), html: h3.textContent, section: 'events' });
    });
  }

  searchBtn.addEventListener('click', () => {
    rebuildSearchIndex();
    searchOverlay.classList.add('open');
    searchInput.value = '';
    searchResults.style.display = 'none';
    setTimeout(() => searchInput.focus(), 100);
  });
  searchClose.addEventListener('click', () => searchOverlay.classList.remove('open'));
  searchOverlay.addEventListener('click', e => { if (e.target === searchOverlay) searchOverlay.classList.remove('open'); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') searchOverlay.classList.remove('open');
    if (e.ctrlKey && e.key === 'k') { e.preventDefault(); searchBtn.click(); }
  });
  searchInput.addEventListener('input', () => {
    const query = searchInput.value.toLowerCase().trim();
    if (query.length < 2) { searchResults.style.display = 'none'; return; }
    const results = searchData.filter(d => d.text.includes(query));
    searchResults.innerHTML = results.length === 0
      ? '<div class="search-result-item">No results found</div>'
      : results.slice(0, 10).map(r => `
          <div class="search-result-item" data-section="${r.section}">
            <strong>${r.html}</strong>
            <small style="color:#666;display:block;font-size:0.75rem;margin-top:3px;">Section: ${r.section}</small>
          </div>`).join('');
    searchResults.querySelectorAll('.search-result-item').forEach(item => {
      item.addEventListener('click', () => {
        const sec = document.getElementById(item.dataset.section);
        if (sec) { sec.scrollIntoView({ behavior: 'smooth' }); searchOverlay.classList.remove('open'); }
      });
    });
    searchResults.style.display = 'block';
  });

  console.log('The Josephian Journal — loaded successfully');
});
