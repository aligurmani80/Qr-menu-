/* ==========================================================================
   KHANASCAN — MARKETING HOMEPAGE INTERACTIONS
   ========================================================================== */

(() => {
  "use strict";

  // 1. Mobile Navigation Drawer
  const menuToggle = document.getElementById("ks-menu-toggle");
  const mobileDrawer = document.getElementById("ks-mobile-drawer");

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener("click", () => {
      const expanded = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!expanded));
      mobileDrawer.classList.toggle("is-open", !expanded);
    });

    mobileDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        menuToggle.setAttribute("aria-expanded", "false");
        mobileDrawer.classList.remove("is-open");
      });
    });
  }

  /* 2. Demo lead form (homepage): Supabase support_requests + support_pings, same anon key/method as js/support.js */ const KS_SUPABASE_URL = "https://oyqdbupgbfmjqvbdwxsm.supabase.co"; const KS_SUPABASE_ANON_KEY = "sb_publishable_vvtscVkny7MY3wPgdAFfzg_qvG0xjWX";
  const inquiryForm = document.getElementById("ks-inquiry-form");
  const inquiryStatus = document.getElementById("ks-inquiry-status");
  if (inquiryForm && inquiryStatus) {
    inquiryForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const name = String(document.getElementById("inq-name")?.value || "").trim();
      const restaurant = String(document.getElementById("inq-restaurant")?.value || "").trim();
      const phone = String(document.getElementById("inq-phone")?.value || "").trim(); const city = String(document.getElementById("inq-city")?.value || "").trim(); const tables = String(document.getElementById("inq-tables")?.value || "").trim(); const honeypot = String(document.getElementById("inq-website")?.value || "").trim(); const waLink = document.getElementById("inq-wa-link"); const submitBtn = inquiryForm.querySelector('button[type="submit"]');

      if (honeypot) { inquiryStatus.style.color = "#15803d"; inquiryStatus.textContent = "Shukriya! Hum jald rabta karein ge."; inquiryStatus.hidden = false; /* reset is handled in the submit handler */ return; } const digits = phone.replace(/\D/g, ""); if (!name || !restaurant || !city || digits.length < 10 || digits.length > 15) {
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
"Tables: " + (tables || "-")].join(String.fromCharCode(10)); if (waLink) { waLink.href = "https://wa.me/923161144038?text=" + encodeURIComponent(waText); waLink.hidden = false; } const ksHeaders = { "Content-Type": "application/json", apikey: KS_SUPABASE_ANON_KEY, Authorization: "Bearer " + KS_SUPABASE_ANON_KEY, Prefer: "return=minimal" }; const postLead = (category) => fetch(KS_SUPABASE_URL + "/rest/v1/support_requests", { method: "POST", headers: ksHeaders, body: JSON.stringify({ restaurant_name: restaurant.slice(0, 120), contact_whatsapp: phone.slice(0, 20), category: category, message: leadMessage.slice(0, 2000), source: "website", status: "New" }) }); if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Bhej rahe hain..."; } try { let res = await postLead("demo"); if (!res.ok) { res = await postLead("Kuch aur"); } if (!res.ok) throw new Error("save failed " + res.status); try { await fetch(KS_SUPABASE_URL + "/rest/v1/support_pings", { method: "POST", headers: ksHeaders, body: JSON.stringify({}) }); } catch (pingErr) {} inquiryStatus.style.color = "#15803d"; inquiryStatus.textContent = "Shukriya! Hum jald rabta karein ge."; inquiryForm.reset(); } catch (err) { inquiryStatus.style.color = "#dc2626"; inquiryStatus.textContent = "Maazrat, form save nahi ho saka. Meherbani karke neeche WhatsApp button se details bhej dein."; } finally { if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = "Demo ke liye rabta karein"; } }
      /* status text is set in the submit handler above */
      inquiryStatus.hidden = false;
      /* reset is handled in the submit handler */
    });
  }

  // 4. Scroll Reveal Animations
  const reveals = document.querySelectorAll(".ks-reveal");
  if ("IntersectionObserver" in window && reveals.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    reveals.forEach((el) => observer.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  // 5. Subtle Hero Parallax (respects prefers-reduced-motion)
  const heroBg = document.querySelector(".ks-hero-bg");
  const prefersReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (heroBg && !prefersReducedMotion) {
    let ticking = false;
    window.addEventListener(
      "scroll",
      () => {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(() => {
          const offset = Math.min(window.scrollY * 0.16, 72);
          heroBg.style.setProperty("--ks-hero-parallax", `${offset}px`);
          ticking = false;
        });
      },
      { passive: true }
    );
  }

  // 6. Dynamic Footer Year
  const yearEl = document.getElementById("ks-year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();


// 7. Promo bar close button
(function () {
  var bar = document.getElementById("ks-promo-bar");
  var btn = document.getElementById("ks-promo-close");
  if (bar && btn) {
    btn.addEventListener("click", function () {
      bar.hidden = true;
    });
  }
})();
