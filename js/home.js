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

  // 2. Onboarding Inquiry Form (Client-side validation & confirmation)
  const inquiryForm = document.getElementById("ks-inquiry-form");
  const inquiryStatus = document.getElementById("ks-inquiry-status");
  if (inquiryForm && inquiryStatus) {
    inquiryForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = String(document.getElementById("inq-name")?.value || "").trim();
      const restaurant = String(document.getElementById("inq-restaurant")?.value || "").trim();
      const phone = String(document.getElementById("inq-phone")?.value || "").trim();

      if (!name || !restaurant || !phone) {
        inquiryStatus.style.color = "#dc2626";
        inquiryStatus.textContent = "Please fill in your name, restaurant name, and phone number.";
        inquiryStatus.hidden = false;
        return;
      }

      inquiryStatus.style.color = "#62bd09";
      inquiryStatus.textContent = `Thank you, ${name}. Your message for ${restaurant} has been noted. Our team will reach out via your provided contact details.`;
      inquiryStatus.hidden = false;
      inquiryForm.reset();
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
