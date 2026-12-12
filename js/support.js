/* KhanaScan client support / complaint form.
   Complaint seedha private support_requests table mein jati hai
   (anon sirf INSERT kar sakta hai, parh nahi sakta). */
(() => {
  "use strict";
  if (document.getElementById("ks-support-btn")) return;

  const SUPABASE_URL = "https://oyqdbupgbfmjqvbdwxsm.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_vvtscVkny7MY3wPgdAFfzg_qvG0xjWX";
  const isAdmin = /\/admin\//.test(window.location.pathname);

  const style = document.createElement("style");
  style.textContent = [
    "#ks-support-btn{position:fixed;left:16px;bottom:16px;z-index:9998;background:#0f3d2e;color:#fff;border:0;border-radius:999px;padding:12px 18px;font:600 14px/1.2 system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.3);cursor:pointer}",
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
  btn.textContent = "Support / Shikayat";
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
  btn.addEventListener("click", openForm);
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
