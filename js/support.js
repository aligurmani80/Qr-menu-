/* KhanaScan client support / complaint form.
   Complaint seedha private support_requests table mein jati hai
   (anon sirf INSERT kar sakta hai, parh nahi sakta). */
(() => {
  "use strict";
  if (document.getElementById("ks-support-btn")) return;

  /* Page-specific options (menu.html lifts the button above the cart bar and
     remembers its position separately). Defaults keep homepage behaviour. */
  const KS_OPTS = window.KS_SUPPORT_OPTS || {};
  const KS_BOTTOM = typeof KS_OPTS.bottom === "string" && KS_OPTS.bottom ? KS_OPTS.bottom : "16px";
  const KS_Z = Number(KS_OPTS.zIndex) > 0 ? Number(KS_OPTS.zIndex) : 9998;

  const SUPABASE_URL = "https://oyqdbupgbfmjqvbdwxsm.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_vvtscVkny7MY3wPgdAFfzg_qvG0xjWX";
  const isAdmin = /\/admin\//.test(window.location.pathname);

  const style = document.createElement("style");
  style.textContent = [
    "#ks-support-btn{position:fixed;left:16px;bottom:" + KS_BOTTOM + ";z-index:" + KS_Z + ";width:56px;height:56px;padding:0;border-radius:50%;background:#0f3d2e;color:#fff;border:0;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 20px rgba(0,0,0,.3);cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}",
  "#ks-support-btn:active{cursor:grabbing}",
  "#ks-support-btn svg{display:block;pointer-events:none}",
    "#ks-support-btn:hover{background:#14532d}",
    "#ks-support-overlay{position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.55);display:none;align-items:center;justify-content:center;padding:16px}",
    "#ks-support-overlay.open{display:flex}",
    ".ks-sup-card{background:#fff;color:#111;border-radius:16px;max-width:440px;width:100%;max-height:92vh;overflow:auto;padding:22px;font-family:system-ui,sans-serif}",
    ".ks-sup-card h2{margin:0 0 6px;font-size:20px}",
    ".ks-sup-card p{margin:0 0 14px;color:#444;font-size:14px}",
    ".ks-sup-card label{display:block;font-size:13px;font-weight:600;margin:12px 0 5px}",
    ".ks-sup-card input,.ks-sup-card select,.ks-sup-card textarea{width:100%;box-sizing:border-box;border:1px solid #ccc;border-radius:10px;padding:11px;font-size:15px;font-family:inherit}",
    ".ks-sup-actions{display:flex;gap:10px;margin-top:18px}",
    ".ks-sup-send{flex:1;background:#62bd09;color:#fff;border:0;border-radius:10px;padding:13px;font-size:15px;font-weight:700;cursor:pointer}",
    ".ks-sup-send:disabled{opacity:.6;cursor:wait}",
    ".ks-sup-close{background:#eee;color:#111;border:0;border-radius:10px;padding:13px 16px;font-size:15px;cursor:pointer}",
    "#ks-sup-status{margin-top:14px;font-size:14px;display:none}",
    ".ks-sup-hp{position:absolute;left:-9999px;opacity:0;height:0}"
  ].join("\n");
  document.head.appendChild(style);

  const btn = document.createElement("button");
  btn.id = "ks-support-btn";
  btn.type = "button";
  btn.innerHTML = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect x="3" y="13" width="4" height="6" rx="2" fill="currentColor" stroke="none"/><rect x="17" y="13" width="4" height="6" rx="2" fill="currentColor" stroke="none"/><circle cx="12" cy="11" r="3" fill="currentColor" stroke="none"/><path d="M19 19c0 1.8-1.4 2.8-3.2 2.8H13.5"/><circle cx="12.2" cy="21.8" r="1.1" fill="currentColor" stroke="none"/></svg>';
btn.setAttribute("aria-label", "Support / Shikayat");
btn.title = "Support / Shikayat";
  btn.setAttribute("aria-haspopup", "dialog");
  document.body.appendChild(btn);

  const overlay = document.createElement("div");
  overlay.id = "ks-support-overlay";
  overlay.innerHTML =
    '<div class="ks-sup-card" role="dialog" aria-modal="true" aria-labelledby="ks-sup-title">' +
    '<h2 id="ks-sup-title">KhanaScan Support</h2>' +
    "<p>Assalam-o-Alaikum! Koi masla hai to yahan likh dein. Hamari support <strong>24 ghante</strong> hai — shikayat seedha hamari team ke paas jayegi.</p>" +
    '<form id="ks-sup-form" novalidate>' +
    '<label for="ks-sup-restaurant">Restaurant ka naam *</label>' +
    '<input id="ks-sup-restaurant" type="text" maxlength="120" required placeholder="e.g. Karahi House">' +
    '<label for="ks-sup-phone">Aapka WhatsApp number *</label>' +
    '<input id="ks-sup-phone" type="tel" maxlength="20" required placeholder="03xx xxxxxxx">' +
    '<label for="ks-sup-category">Masla kis qisam ka hai? *</label>' +
    '<select id="ks-sup-category" required>' +
    '<option value="">Select karein</option>' +
    '<option>Order nahi aa raha</option>' +
    '<option>Menu / QR masla</option>' +
    '<option>Login masla</option>' +
    '<option>Payment / billing</option>' +
    '<option>Website slow / error</option>' +
    '<option>Kuch aur</option>' +
    "</select>" +
    '<label for="ks-sup-message">Apna masla tafseel se likhein *</label>' +
    '<textarea id="ks-sup-message" rows="4" maxlength="2000" required placeholder="Kya masla hai, kab se hai..."></textarea>' +
    '<input class="ks-sup-hp" id="ks-sup-website" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">' +
    '<div class="ks-sup-actions">' +
    '<button class="ks-sup-send" id="ks-sup-send" type="submit">Shikayat Bhejein</button>' +
    '<button class="ks-sup-close" id="ks-sup-close" type="button">Band Karein</button>' +
    "</div>" +
    '<p id="ks-sup-status" role="status"></p>' +
    "</form></div>";
  document.body.appendChild(overlay);

  const form = overlay.querySelector("#ks-sup-form");
  const status = overlay.querySelector("#ks-sup-status");
  const sendBtn = overlay.querySelector("#ks-sup-send");

  function openForm() {
    const nameEl = document.getElementById("sidebar-user-name");
    const restaurantInput = overlay.querySelector("#ks-sup-restaurant");
    if (isAdmin && nameEl && !restaurantInput.value) {
      restaurantInput.value = nameEl.textContent.trim();
    }
    overlay.classList.add("open");
    restaurantInput.focus();
  }
  function closeForm() {
    overlay.classList.remove("open");
  }
  // Floating button drag: position localStorage mein yaad rehti hai, click par form khulta hai.
const POS_KEY = KS_OPTS.posKey || "ks-support-btn-pos";
let drag = null;
let suppressClick = false;
const applyPos = (x, y) => {
  const maxX = Math.max(0, window.innerWidth - btn.offsetWidth);
  const maxY = Math.max(0, window.innerHeight - btn.offsetHeight);
  btn.style.left = Math.min(Math.max(0, x), maxX) + "px";
  btn.style.top = Math.min(Math.max(0, y), maxY) + "px";
  btn.style.bottom = "auto";
};
try {
  const saved = JSON.parse(localStorage.getItem(POS_KEY) || "null");
  if (saved && typeof saved.x === "number" && typeof saved.y === "number") applyPos(saved.x, saved.y);
} catch (e) {}
btn.addEventListener("pointerdown", (e) => {
  const r = btn.getBoundingClientRect();
  drag = { id: e.pointerId, startX: e.clientX, startY: e.clientY, left: r.left, top: r.top, moved: false };
  try { btn.setPointerCapture(e.pointerId); } catch (err) {}
});
btn.addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.startX;
  const dy = e.clientY - drag.startY;
  if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 6) return;
  drag.moved = true;
  applyPos(drag.left + dx, drag.top + dy);
});
const endDrag = (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (drag.moved) {
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 400);
    const r = btn.getBoundingClientRect();
    try { localStorage.setItem(POS_KEY, JSON.stringify({ x: Math.round(r.left), y: Math.round(r.top) })); } catch (err) {}
  }
  drag = null;
};
btn.addEventListener("pointerup", endDrag);
btn.addEventListener("pointercancel", endDrag);
btn.addEventListener("click", () => {
  if (suppressClick) { suppressClick = false; return; }
  openForm();
});
window.addEventListener("resize", () => {
  if (!btn.style.left) return;
  const r = btn.getBoundingClientRect();
  applyPos(r.left, r.top);
});
  overlay.querySelector("#ks-sup-close").addEventListener("click", closeForm);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) closeForm(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeForm(); });

  function showStatus(text, ok) {
    status.textContent = text;
    status.style.color = ok ? "#15803d" : "#dc2626";
    status.style.display = "block";
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (overlay.querySelector("#ks-sup-website").value) {
      showStatus("Shukriya! Aapki shikayat mil gayi hai.", true);
      form.reset();
      return;
    }
    const restaurant = overlay.querySelector("#ks-sup-restaurant").value.trim();
    const phone = overlay.querySelector("#ks-sup-phone").value.trim();
    const category = overlay.querySelector("#ks-sup-category").value;
    const message = overlay.querySelector("#ks-sup-message").value.trim();
    const digits = phone.replace(/\D/g, "");
    if (!restaurant || !category || message.length < 3) {
      showStatus("Meherbani karke restaurant ka naam, maslay ki qisam aur tafseel lazmi likhein.", false);
      return;
    }
    if (digits.length < 10 || digits.length > 15) {
      showStatus("WhatsApp number theek likhein taake hum aap se rabta kar saken.", false);
      return;
    }
    sendBtn.disabled = true;
    sendBtn.textContent = "Bhej rahe hain...";
    try {
      const res = await fetch(SUPABASE_URL + "/rest/v1/support_requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON_KEY,
          Authorization: "Bearer " + SUPABASE_ANON_KEY,
          Prefer: "return=minimal"
        },
        body: JSON.stringify({
          restaurant_name: restaurant.slice(0, 120),
          contact_whatsapp: phone.slice(0, 20),
          category: category,
          message: message.slice(0, 2000),
          source: isAdmin ? "admin" : "website",
          status: "New"
        })
      });
      if (!res.ok) throw new Error("save failed " + res.status);
      try { await fetch(SUPABASE_URL + "/rest/v1/support_pings", { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + SUPABASE_ANON_KEY, Prefer: "return=minimal" }, body: "{}" }); } catch (e) {}
      showStatus("Shukriya! Aapki shikayat mil gayi hai. Hamari support 24 ghante hai, team jald aapke WhatsApp number par rabta karegi.", true);
      form.reset();
    } catch (err) {
      showStatus("Maazrat, shikayat save nahi ho saki. Meherbani karke WhatsApp par message kar dein: 03161144038", false);
    } finally {
      sendBtn.disabled = false;
      sendBtn.textContent = "Shikayat Bhejein";
    }
  });
})();
