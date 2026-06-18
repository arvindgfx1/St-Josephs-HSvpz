// ===== DOM Ready =====
document.addEventListener('DOMContentLoaded', () => {

  // ===== Loading Spinner =====
  const loader = document.getElementById('loader');
  window.addEventListener('load', () => {
    setTimeout(() => loader.classList.add('hidden'), 500);
  });
  setTimeout(() => loader.classList.add('hidden'), 2000);

  // ===== Elements =====
  const header = document.getElementById('header');
  const navToggle = document.getElementById('navToggle');
  const navMenu = document.getElementById('navMenu');
  const navLinks = document.querySelectorAll('.nav-link');
  const scrollTop = document.getElementById('scrollTop');
  const themeToggle = document.getElementById('themeToggle');
  const heroSlider = document.getElementById('heroSlider');
  const heroDots = document.querySelectorAll('.hero-dot');
  const newsFilter = document.getElementById('newsFilter');
  const newsCards = document.querySelectorAll('.news-card');
  const galleryFilter = document.getElementById('galleryFilter');
  const galleryItems = document.querySelectorAll('.gallery-item');
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');
  const tabBtns = document.querySelectorAll('.tab-btn');
  const searchBtn = document.getElementById('searchBtn');
  const searchOverlay = document.getElementById('searchOverlay');
  const searchInput = document.getElementById('searchInput');
  const searchResults = document.getElementById('searchResults');
  const searchClose = document.getElementById('searchClose');
  const contactForm = document.getElementById('contactForm');
  const commentForm = document.getElementById('commentForm');
  const newsletterForm = document.getElementById('newsletterForm');
  const toast = document.getElementById('toast');

  // ===== Toast =====
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
  }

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

  // ===== Sticky Header & Active Nav Link =====
  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;

    header.classList.toggle('scrolled', scrollY > 50);
    scrollTop.classList.toggle('show', scrollY > 400);

    // Active nav link based on scroll position
    const sections = document.querySelectorAll('section[id], .hero');
    sections.forEach(section => {
      const top = section.offsetTop - 150;
      const bottom = top + section.offsetHeight;
      const id = section.getAttribute('id');
      if (scrollY >= top && scrollY < bottom) {
        navLinks.forEach(link => {
          link.classList.remove('active');
          if (link.getAttribute('href') === `#${id}`) {
            link.classList.add('active');
          }
        });
      }
    });
  });

  // ===== Scroll to Top =====
  scrollTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // ===== Theme Toggle =====
  const html = document.documentElement;
  const savedTheme = localStorage.getItem('theme') || 'light';
  html.setAttribute('data-theme', savedTheme);
  themeToggle.textContent = savedTheme === 'dark' ? '☀️' : '🌙';

  themeToggle.addEventListener('click', () => {
    const current = html.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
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

  function nextSlide() {
    goToSlide((currentSlide + 1) % slides.length);
  }

  function startSlider() {
    slideInterval = setInterval(nextSlide, 5000);
  }

  function stopSlider() {
    clearInterval(slideInterval);
  }

  heroDots.forEach(dot => {
    dot.addEventListener('click', () => {
      stopSlider();
      goToSlide(parseInt(dot.dataset.slide));
      startSlider();
    });
  });

  startSlider();

  // ===== Scroll Animations =====
  const animateElements = document.querySelectorAll('.animate-on-scroll');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

  animateElements.forEach(el => observer.observe(el));

  // ===== News Category Filter =====
  if (newsFilter) {
    const newsBtns = newsFilter.querySelectorAll('.category-btn');
    newsBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        newsBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const category = btn.dataset.category;
        newsCards.forEach(card => {
          if (category === 'all' || card.dataset.category === category) {
            card.style.display = 'block';
            card.style.animation = 'fadeIn 0.5s ease';
          } else {
            card.style.display = 'none';
          }
        });
      });
    });
  }

  // ===== Gallery Filter =====
  if (galleryFilter) {
    const filterBtns = galleryFilter.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const filter = btn.dataset.filter;
        galleryItems.forEach(item => {
          if (filter === 'all' || item.dataset.category === filter) {
            item.style.display = 'block';
          } else {
            item.style.display = 'none';
          }
        });
      });
    });
  }

  // ===== Gallery Lightbox =====
  let currentImageIndex = 0;
  const visibleGalleryItems = () => Array.from(galleryItems).filter(item => item.style.display !== 'none');

  galleryItems.forEach((item, index) => {
    item.addEventListener('click', () => {
      const bg = item.style.backgroundImage;
      const url = bg.slice(5, -2).replace(/^url\(['"]?|['"]?\)$/g, '');
      currentImageIndex = index;
      openLightbox(url, item.dataset.category || 'Gallery');
    });
  });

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

  function navigateLightbox(direction) {
    const visible = visibleGalleryItems();
    if (visible.length === 0) return;
    const visibleIndices = visible.map(item => Array.from(galleryItems).indexOf(item));
    const currentIdx = visibleIndices.indexOf(currentImageIndex);
    let nextIdx;
    if (direction === 'next') {
      nextIdx = (currentIdx + 1) % visibleIndices.length;
    } else {
      nextIdx = (currentIdx - 1 + visibleIndices.length) % visibleIndices.length;
    }
    currentImageIndex = visibleIndices[nextIdx];
    const item = galleryItems[currentImageIndex];
    const bg = item.style.backgroundImage;
    const url = bg.slice(5, -2).replace(/^url\(['"]?|['"]?\)$/g, '');
    lightboxImg.src = url;
    lightboxCaption.textContent = item.dataset.category || 'Gallery';
  }

  lightboxClose.addEventListener('click', closeLightbox);
  lightboxPrev.addEventListener('click', () => navigateLightbox('prev'));
  lightboxNext.addEventListener('click', () => navigateLightbox('next'));

  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') navigateLightbox('prev');
    if (e.key === 'ArrowRight') navigateLightbox('next');
  });

  // ===== Student Corner Tabs =====
  if (tabBtns.length > 0) {
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        tabBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const tabId = btn.dataset.tab;
        document.querySelectorAll('.tab-content').forEach(tc => tc.classList.remove('active'));
        document.getElementById(`tab-${tabId}`)?.classList.add('active');
      });
    });
  }

  // ===== Search =====
  searchBtn.addEventListener('click', () => {
    searchOverlay.classList.add('open');
    searchInput.value = '';
    searchResults.style.display = 'none';
    setTimeout(() => searchInput.focus(), 100);
  });

  searchClose.addEventListener('click', () => {
    searchOverlay.classList.remove('open');
  });

  searchOverlay.addEventListener('click', (e) => {
    if (e.target === searchOverlay) searchOverlay.classList.remove('open');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') searchOverlay.classList.remove('open');
    if (e.ctrlKey && e.key === 'k') {
      e.preventDefault();
      searchOverlay.classList.add('open');
      searchInput.value = '';
      searchResults.style.display = 'none';
      setTimeout(() => searchInput.focus(), 100);
    }
  });

  // Search functionality
  const searchableItems = [
    ...document.querySelectorAll('.news-card h3, .news-card p, .event-body h3, .student-item h4'),
  ];

  const searchData = searchableItems.map(el => ({
    text: el.textContent.toLowerCase(),
    html: el.textContent,
    link: el.closest('.news-card, .event-card, .student-item')?.querySelector('a')?.getAttribute('href') || '#',
    section: el.closest('section')?.id || 'page'
  }));

  searchInput.addEventListener('input', () => {
    const query = searchInput.value.toLowerCase().trim();
    if (query.length < 2) {
      searchResults.style.display = 'none';
      return;
    }

    const results = searchData.filter(item => item.text.includes(query));
    if (results.length === 0) {
      searchResults.innerHTML = '<div class="search-result-item">No results found</div>';
    } else {
      searchResults.innerHTML = results.slice(0, 10).map(r =>
        `<div class="search-result-item" data-link="${r.link}">
          <strong>${r.html}</strong>
          <small style="color:#666;display:block;font-size:0.75rem;margin-top:3px;">Section: ${r.section}</small>
        </div>`
      ).join('');
      searchResults.querySelectorAll('.search-result-item').forEach(item => {
        item.addEventListener('click', () => {
          const section = document.getElementById(item.dataset.link.replace('#', '')) ||
            document.querySelector(`[id="${item.dataset.link.replace('#', '')}"]`);
          if (section) {
            section.scrollIntoView({ behavior: 'smooth' });
            searchOverlay.classList.remove('open');
          }
        });
      });
    }
    searchResults.style.display = 'block';
  });

  // ===== Contact Form =====
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    const subject = document.getElementById('subject').value;
    const message = document.getElementById('message').value;

    if (name && email && subject && message) {
      showToast(`Thank you, ${name}! Your message has been sent successfully.`);
      contactForm.reset();
    }
  });

  // ===== Comment Form =====
  if (commentForm) {
    commentForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('commentName')?.value;
      const email = document.getElementById('commentEmail')?.value;
      const text = document.getElementById('commentText')?.value;

      if (name && email && text) {
        const commentList = document.getElementById('commentList');
        const newComment = document.createElement('div');
        newComment.className = 'comment-item';
        const date = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
        newComment.innerHTML = `
          <h4>${name}</h4>
          <div class="date">${date}</div>
          <p>${text}</p>
        `;
        if (commentList) {
          commentList.prepend(newComment);
        }
        showToast('Comment posted successfully!');
        commentForm.reset();
      }
    });
  }

  // ===== Newsletter Form =====
  newsletterForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('newsletterEmail').value;
    if (email) {
      showToast('Thank you for subscribing to our newsletter!');
      newsletterForm.reset();
    }
  });

  // ===== Smooth Scroll for Nav Links (fallback) =====
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      const href = this.getAttribute('href');
      if (href === '#') return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  // ===== Touch-friendly gallery for mobile =====
  let touchStartX = 0;
  let touchEndX = 0;

  lightbox.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });

  lightbox.addEventListener('touchend', (e) => {
    touchEndX = e.changedTouches[0].screenX;
    const diff = touchStartX - touchEndX;
    if (Math.abs(diff) > 50) {
      if (diff > 0) navigateLightbox('next');
      else navigateLightbox('prev');
    }
  }, { passive: true });

  console.log('The Josephian Journal — loaded successfully');
});
