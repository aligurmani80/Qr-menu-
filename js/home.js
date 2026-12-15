/**
 * KHANASCAN — Editorial Homepage Interactions
 * Lightweight vanilla JS: sticky header, mobile drawer, active nav link,
 * scroll reveal, verified admin dashboard preview tabs, and YouTube demo loader.
 */
(() => {
  'use strict';

  document.documentElement.classList.add('js-reveal');

  const header = document.getElementById('site-header');
  const toggle = document.getElementById('nav-toggle');
  const nav = document.getElementById('site-nav');
  const navLinks = Array.from(document.querySelectorAll('.nav-link[href^="#"]'));
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- 1. Sticky Header ---------- */
  const onScroll = () => {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 10);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 2. Mobile Navigation ---------- */
  const setNav = (open) => {
    if (!toggle || !nav) return;
    toggle.classList.toggle('is-open', open);
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.classList.toggle('nav-open', open);
  };

  const closeNav = () => setNav(false);

  if (toggle) {
    toggle.addEventListener('click', () => {
      const isOpen = toggle.getAttribute('aria-expanded') === 'true';
      setNav(!isOpen);
    });
  }

  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      if (window.innerWidth <= 900) closeNav();
    });
  });

  document.addEventListener('click', (e) => {
    if (!toggle || !nav || toggle.getAttribute('aria-expanded') !== 'true') return;
    if (header && !header.contains(e.target)) closeNav();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggle && toggle.getAttribute('aria-expanded') === 'true') {
      closeNav();
      toggle.focus();
    }
  });

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (window.innerWidth > 900) closeNav();
    }, 100);
  });

  /* ---------- 3. Active Navigation Link ---------- */
  const sections = Array.from(document.querySelectorAll('section[id]'));
  const setActiveLink = () => {
    const offset = 150;
    let currentId = 'home';
    for (const sec of sections) {
      const top = sec.offsetTop - offset;
      if (window.scrollY >= top && window.scrollY < top + sec.offsetHeight) {
        currentId = sec.id;
        break;
      }
    }
    navLinks.forEach((link) => {
      const href = link.getAttribute('href');
      const match = href === `#${currentId}` || (currentId === 'menu-preview' && href === '#features');
      link.classList.toggle('is-active', match);
    });
  };
  window.addEventListener('scroll', setActiveLink, { passive: true });
  setActiveLink();

  /* ---------- 4. Scroll Reveal ---------- */
  const revealItems = Array.from(document.querySelectorAll('[data-reveal]'));
  const reveal = (el) => el.classList.add('is-visible');

  if (prefersReduced.matches || !('IntersectionObserver' in window)) {
    revealItems.forEach(reveal);
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          reveal(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
    revealItems.forEach((el) => io.observe(el));
  }

  /* ---------- 5. Verified Admin Portal Module Preview ---------- */
  const ADMIN_MODULES = {
    orders: {
      title: 'Live Orders',
      badge: 'Real-Time Queue',
      cards: [
        { tag: 'Table Sync', title: 'Dine-In & Takeaway', desc: 'Orders placed from table QR menus appear immediately with table number and items.' },
        { tag: 'Service Alerts', title: 'Waiter Call & Bill', desc: 'Instant notifications when seated guests tap Call Waiter or Request Bill.' },
        { tag: 'Audio Chime', title: 'New Order Sound', desc: 'Built-in chime alert helps busy staff spot incoming orders right away.' },
        { tag: 'Status Flow', title: 'Order Progression', desc: 'Update order status cleanly from received to served.' }
      ]
    },
    kitchen: {
      title: 'Kitchen Display (KDS)',
      badge: 'Prep Screen',
      cards: [
        { tag: 'Ticket View', title: 'Focused Prep Queue', desc: 'Dedicated kitchen screen shows active dishes so chefs stay organized.' },
        { tag: 'Mode Split', title: 'Dine-In vs Takeaway', desc: 'Clear labels separate table service orders from takeaway pickups.' },
        { tag: 'Live Sync', title: 'Guest Status Updates', desc: 'Kitchen status updates reflect back on the guest’s active order view.' },
        { tag: 'Paperless', title: 'Digital Order Tickets', desc: 'Eliminate handwritten slips with readable digital prep cards.' }
      ]
    },
    menu: {
      title: 'Dishes & Menu',
      badge: 'Catalog Control',
      cards: [
        { tag: 'Menu Editor', title: 'Categories & Items', desc: 'Add, edit, or organize dishes, descriptions, and prices anytime.' },
        { tag: 'Stock Toggle', title: 'Instant Availability', desc: 'Mark sold-out items unavailable without reprinting any menu.' },
        { tag: 'Visuals', title: 'Dish Photography', desc: 'Showcase high-quality dish photos directly in the guest menu.' },
        { tag: 'Live Update', title: 'Immediate Sync', desc: 'Changes made in the portal reflect immediately on every table QR.' }
      ]
    },
    tables: {
      title: 'Tables & QR',
      badge: 'QR Generator',
      cards: [
        { tag: 'Table Setup', title: 'Unique Table Links', desc: 'Generate table-specific QR codes linked directly to your menu.' },
        { tag: 'Auto Routing', title: 'Table-Locked Orders', desc: 'Guests scanning Table 5 automatically submit orders tagged to Table 5.' },
        { tag: 'Print Ready', title: 'Downloadable QRs', desc: 'Export clean QR codes for table tents, stickers, or stands.' },
        { tag: 'Multi-Table', title: 'Manage All Sections', desc: 'Organize indoor, outdoor, or private dining tables easily.' }
      ]
    },
    deals: {
      title: 'Offers & Deals',
      badge: 'Promotions',
      cards: [
        { tag: 'Combos', title: 'Special Deals', desc: 'Create featured offers and seasonal combos visible in the menu.' },
        { tag: 'Visibility', title: 'Toggle Active Deals', desc: 'Turn promotions on or off with a single click.' },
        { tag: 'Highlights', title: 'Menu Placement', desc: 'Help guests discover featured dishes and value bundles.' },
        { tag: 'Flexible', title: 'No Reprint Needed', desc: 'Launch or update offers without changing printed table QRs.' }
      ]
    },
    reports: {
      title: 'Staff & Reports',
      badge: 'Team & Insights',
      cards: [
        { tag: 'Staff Roles', title: 'Team Access Control', desc: 'Manage staff accounts and role-based portal permissions.' },
        { tag: 'Sales Reports', title: 'Order Summaries', desc: 'Review completed orders and sales performance over time.' },
        { tag: 'Guest Feedback', title: 'Customer Reviews', desc: 'Read feedback submitted by diners after their meal.' },
        { tag: 'Settings', title: 'Restaurant Profile', desc: 'Configure restaurant details and portal preferences.' }
      ]
    }
  };

  const adminPanel = document.getElementById('admin-preview-panel');
  const adminBtns = Array.from(document.querySelectorAll('[data-admin-tab]'));

  const renderAdminModule = (key) => {
    if (!adminPanel || !ADMIN_MODULES[key]) return;
    const mod = ADMIN_MODULES[key];
    adminPanel.innerHTML = `
      <div class="mini-main-head">
        <h4>${mod.title}</h4>
        <span>${mod.badge}</span>
      </div>
      <div class="mini-cards">
        ${mod.cards.map((c) => `
          <article class="mini-card">
            <span class="mini-card-tag">${c.tag}</span>
            <h5>${c.title}</h5>
            <p>${c.desc}</p>
          </article>
        `).join('')}
      </div>
    `;
  };

  if (adminBtns.length && adminPanel) {
    renderAdminModule('orders');
    adminBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-admin-tab');
        adminBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        renderAdminModule(key);
      });
    });
  }

  /* ---------- 6. YouTube Demo Click-to-Play ---------- */
  const videoStage = document.getElementById('video-stage');
  const playBtn = document.getElementById('video-play-btn');

  if (videoStage && playBtn) {
    playBtn.addEventListener('click', () => {
      const videoId = videoStage.getAttribute('data-youtube-id') || 'KiiFiXn8akg';
      const iframe = document.createElement('iframe');
      iframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;
      iframe.title = 'KhanaScan Demo Video';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.allowFullscreen = true;
      videoStage.innerHTML = '';
      videoStage.appendChild(iframe);
    });
  }
})();
