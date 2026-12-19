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
    floor: {
      title: 'Floor Map',
      badge: 'Live Tables',
      cards: [
        { tag: 'Table Status', title: 'Occupied ya Free', desc: 'Floor map par har table ki live halat dekhein — order aate hi table occupied show hota hai.' },
        { tag: 'Service', title: 'Waiter Call Alerts', desc: 'Guest Call Waiter ya Request Bill dabaye to admin ko foran pata chal jata hai.' },
        { tag: 'Cash Payment', title: 'Bill Table Par', desc: 'Payment cash mein table par hi hoti hai, bill request admin panel mein aa jati hai.' },
        { tag: 'Setup', title: 'Apna Layout', desc: 'Apne restaurant ke tables ke hisaab se floor map set karein.' }
      ]
    },
    sizes: {
      title: 'Dish Sizes & Spice',
      badge: 'Menu Detail',
      cards: [
        { tag: 'Sizes', title: 'Small / Medium / Large', desc: 'Har dish ke size ke hisaab se alag price rakhein, guest order mein size chunta hai.' },
        { tag: 'Spice Info', title: 'Mirch ki Maloomat', desc: 'Dish ke saath spice level likhein taake guest apni pasand se order kare.' },
        { tag: 'Photos', title: 'Dish Tasaveer', desc: 'Folder se photo lagayein ya image link dein, menu mein saaf dikhti hai.' },
        { tag: 'Cloud Sync', title: 'Har Device Par', desc: 'Mobile se dish add karein, laptop admin mein bhi wahi menu milta hai.' }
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

  /* ---------- 7. Demo lead form (restored, tested code) ---------- */
  /* 2. Demo lead form (homepage): Supabase support_requests + support_pings, same anon key/method as js/support.js */ const KS_SUPABASE_URL = "https://oyqdbupgbfmjqvbdwxsm.supabase.co"; const KS_SUPABASE_ANON_KEY = "sb_publishable_vvtscVkny7MY3wPgdAFfzg_qvG0xjWX";
  const inquiryForm = document.getElementById("ks-inquiry-form");
  const inquiryStatus = document.getElementById("ks-inquiry-status");
  if (inquiryForm && inquiryStatus) {
    inquiryForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const name = String(document.getElementById("inq-name")?.value || "").trim();
      const restaurant = String(document.getElementById("inq-restaurant")?.value || "").trim();
      const phone = String(document.getElementById("inq-phone")?.value || "").trim(); const city = String(document.getElementById("inq-city")?.value || "").trim(); const tables = String(document.getElementById("inq-tables")?.value || "").trim(); const honeypot = String(document.getElementById("inq-website")?.value || "").trim(); const waLink = document.getElementById("inq-wa-link"); const submitBtn = inquiryForm.querySelector('button[type="submit"]');

      if (honeypot) { inquiryStatus.style.color = "#29391D"; inquiryStatus.textContent = "Shukriya! Hum jald rabta karein ge."; inquiryStatus.hidden = false; /* reset is handled in the submit handler */ return; } const digits = phone.replace(/\D/g, ""); if (!name || !restaurant || !city || digits.length < 10 || digits.length > 15) {
        inquiryStatus.style.color = "#dc2626";
        inquiryStatus.textContent = "Meherbani karke naam, restaurant ka naam, sheher aur sahi WhatsApp number lazmi likhein.";
        inquiryStatus.hidden = false;
        return;
      }

      const leadMessage = ["DEMO LEAD: Demo ke liye rabta karein",
"Naam: " + name,
"Restaurant: " + restaurant,
"Sheher: " + city,
"WhatsApp: " + phone,
"Tables: " + (tables || "-")].join(String.fromCharCode(10)); const waText = ["Assalam-o-Alaikum! Mujhe KhanaScan ka demo chahiye.",
"Naam: " + name,
"Restaurant: " + restaurant,
"Sheher: " + city,
"WhatsApp: " + phone,
"Tables: " + (tables || "-")].join(String.fromCharCode(10)); if (waLink) { waLink.href = "https://wa.me/923161144038?text=" + encodeURIComponent(waText); waLink.hidden = false; } const ksHeaders = { "Content-Type": "application/json", apikey: KS_SUPABASE_ANON_KEY, Authorization: "Bearer " + KS_SUPABASE_ANON_KEY, Prefer: "return=minimal" }; const postLead = (category) => fetch(KS_SUPABASE_URL + "/rest/v1/support_requests", { method: "POST", headers: ksHeaders, body: JSON.stringify({ restaurant_name: restaurant.slice(0, 120), contact_whatsapp: phone.slice(0, 20), category: category, message: leadMessage.slice(0, 2000), source: "website", status: "New" }) }); if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Bhej rahe hain..."; } try { let res = await postLead("demo"); if (!res.ok) { res = await postLead("Kuch aur"); } if (!res.ok) throw new Error("save failed " + res.status); try { await fetch(KS_SUPABASE_URL + "/rest/v1/support_pings", { method: "POST", headers: ksHeaders, body: JSON.stringify({}) }); } catch (pingErr) {} inquiryStatus.style.color = "#29391D"; inquiryStatus.textContent = "Shukriya! Hum jald rabta karein ge."; inquiryForm.reset(); } catch (err) { inquiryStatus.style.color = "#dc2626"; inquiryStatus.textContent = "Maazrat, form save nahi ho saka. Meherbani karke neeche WhatsApp button se details bhej dein."; } finally { if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = "Demo ke liye rabta karein"; } }
      /* status text is set in the submit handler above */
      inquiryStatus.hidden = false;
      /* reset is handled in the submit handler */
    });
  }
})();

/* New mobile style: pricing plan toggle + steps dots */
(function () {
  var plans = {
    basic: { kicker: "BASIC — CHHOTE RESTAURANTS KE LIYE", price: "Rs. 5,000", tables: "10 tables tak", mini: [["Standard", "Rs. 7,000", "20 tables"], ["Premium", "Rs. 15,000", "45 tables"]] },
    standard: { kicker: "STANDARD — SAB SE POPULAR", price: "Rs. 7,000", tables: "20 tables tak", mini: [["Basic", "Rs. 5,000", "10 tables"], ["Premium", "Rs. 15,000", "45 tables"]] },
    pro: { kicker: "PRO — BARE RESTAURANTS KE LIYE", price: "Rs. 10,000", tables: "30 tables tak", mini: [["Standard", "Rs. 7,000", "20 tables"], ["Premium", "Rs. 15,000", "45 tables"]] },
    premium: { kicker: "PREMIUM — SAB SE BARA PLAN", price: "Rs. 15,000", tables: "45 tables tak", mini: [["Basic", "Rs. 5,000", "10 tables"], ["Standard", "Rs. 7,000", "20 tables"]] }
  };
  var toggle = document.querySelector(".plan-toggle");
  if (toggle) {
    toggle.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-plan]");
      if (!btn) return;
      var p = plans[btn.dataset.plan];
      if (!p) return;
      toggle.querySelectorAll("button").forEach(function (b) {
        b.classList.toggle("on", b === btn);
        b.setAttribute("aria-selected", b === btn ? "true" : "false");
      });
      document.getElementById("pmc-kicker").textContent = p.kicker;
      document.getElementById("pmc-price").textContent = p.price;
      document.getElementById("pmc-tables").textContent = p.tables;
      var mini = document.getElementById("plan-mini");
      if (mini) mini.innerHTML = p.mini.map(function (m) {
        return "<div>" + m[0] + "<strong>" + m[1] + "</strong><span>" + m[2] + "</span></div>";
      }).join("");
    });
  }
  var track = document.querySelector(".steps-track");
  var dots = document.querySelectorAll(".steps-dots span");
  if (track && dots.length) {
    track.addEventListener("scroll", function () {
      var card = track.querySelector(".step-node");
      if (!card) return;
      var i = Math.round(track.scrollLeft / (card.offsetWidth + 12));
      i = Math.max(0, Math.min(dots.length - 1, i));
      dots.forEach(function (d, j) { d.classList.toggle("on", j === i); });
    }, { passive: true });
  }
})();
