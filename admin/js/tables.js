/* ==========================================================================
   TABLES & QR CODES MANAGEMENT — INSTANT AUTO-GENERATION & PRINTING
   Auto-linked to Customer Website Menu with Table Number (?table=X)
   ========================================================================== */

(() => {
  "use strict";

  let detectedNetworkHost = "";

  function getBaseCustomerMenuUrl() {
    // If settings have a custom customer menu domain, use it; otherwise compute
    const settings = DB.getSettings();
    if (settings.customerUrl && settings.customerUrl.trim()) {
      return settings.customerUrl.trim();
    }
    if (detectedNetworkHost) {
      return `${detectedNetworkHost}/menu.html`;
    }
    const origin = window.location.origin;
    if (origin && origin !== "null" && origin.startsWith("http")) {
      try {
        return new URL("../menu.html", window.location.href).href;
      } catch (e) {
        return `${origin}/resturant/menu.html`;
      }
    }
    return "http://localhost/resturant/menu.html";
  }

  function getTableUrl(tableNumber) {
    const base = getBaseCustomerMenuUrl();
    const url = new URL(base, window.location.href);
    let rid = "restaurant";
    try {
      const sess = typeof Auth !== "undefined" && typeof Auth.getSession === "function" ? Auth.getSession() : null;
      if (sess && sess.restaurantId && sess.restaurantId !== "default") {
        rid = String(sess.restaurantId);
      }
    } catch {}
    url.searchParams.set("r", rid);
    url.searchParams.set("table", String(tableNumber));
    return url.href;
  }

  function render() {
    const container = document.getElementById("view-tables");
    if (!container) return;

    const openBillModalEl = document.getElementById("table-bill-modal");
    if (openBillModalEl && openBillModalEl.classList.contains("active")) {
      return;
    }

    const tables = DB.getTables();
    const settings = DB.getSettings();

    const allTables = tables.map((t) => ({
      table: t,
      live: getTableLiveStatus(t.number)
    }));
    const freeCount = allTables.filter((x) => x.live.code === "free").length;
    const occupiedCount = allTables.filter((x) => x.live.unpaidOrders && x.live.unpaidOrders.length > 0).length;
    const waiterCount = allTables.filter((x) => x.live.code === "waiter").length;
    const billCount = allTables.filter((x) => x.live.code === "bill").length;

    container.innerHTML = `
      <div class="menu-toolbar">
        <div>
          <h3 style="font-size: 16px; font-weight: 700; color: #FFF; margin-bottom: 2px;">Restaurant Tables, Live Status & QR Menus</h3>
          <p style="font-size: 12px; color: var(--text-dim);">Live table occupancy, waiter calls, bill requests, and unique QR codes.</p>
        </div>

        <div style="display: flex; gap: 10px; flex-wrap: wrap;">
          <button class="btn btn-secondary btn-sm" onclick="TablesView.printAllQRs()">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
            <span>Print All QRs</span>
          </button>
          <button class="btn btn-primary btn-sm" onclick="TablesView.openAddTableModal()">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
            <span>+ Add Table</span>
          </button>
        </div>
      </div>

      <div style="display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 18px;">
        <span class="status-badge" style="background: rgba(156, 163, 175, 0.14); color: #D1D5DB; padding: 6px 12px; font-size: 12px;">Free: ${freeCount}</span>
        <span class="status-badge" style="background: rgba(251, 191, 36, 0.14); color: #FBBF24; padding: 6px 12px; font-size: 12px;">Occupied / Active: ${occupiedCount}</span>
        <span class="status-badge" style="background: rgba(255, 90, 0, 0.16); color: #FF5A00; padding: 6px 12px; font-size: 12px;">Waiter Called: ${waiterCount}</span>
        <span class="status-badge" style="background: rgba(16, 185, 129, 0.16); color: #34D399; padding: 6px 12px; font-size: 12px;">Bill Requested: ${billCount}</span>
      </div>

      <div style="margin-bottom:20px;">
        <h4 style="font-size:15px;font-weight:800;color:#FFF;margin:0 0 4px;">🗺 Floor Map</h4>
        <p style="font-size:12px;color:var(--text-dim);margin:0 0 10px;">🟩 Free &nbsp; 🟧 Occupied &nbsp; 🔴 Waiter called &nbsp; 🟦 Bill requested</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:10px;">
          ${allTables.map(({ table, live }) => {
            const bg = live.code === 'waiter' ? 'rgba(255,90,0,0.25)' : live.code === 'bill' ? 'rgba(16,185,129,0.22)' : live.code === 'occupied' ? 'rgba(245,158,11,0.22)' : 'rgba(156,163,175,0.14)';
            const icon = live.code === 'waiter' ? '🔔' : live.code === 'bill' ? '🧾' : live.code === 'occupied' ? '🍽' : '🪑';
            return `<div style="background:${bg};border:1px solid ${live.borderColor};border-radius:14px;padding:14px 6px;text-align:center;">
              <div style="font-size:20px;">${icon}</div>
              <div style="font-weight:800;color:#FFF;">Table ${table.number}</div>
              <div style="font-size:11px;color:${live.color};font-weight:700;">${App.escapeHtml(live.label)}</div>
            </div>`;
          }).join("")}
        </div>
      </div>

      <div class="tables-grid">
        ${allTables.map(({ table, live }) => {
          const tableUrl = getTableUrl(table.number);
          return `
            <div class="table-qr-card" id="table-card-${table.number}" style="border-color: ${live.borderColor};">
              <div style="display: flex; align-items: center; justify-content: space-between; width: 100%; gap: 8px; margin-bottom: 6px;">
                <div class="table-qr-badge" style="position: static; margin: 0;">Table ${table.number}</div>
                <button type="button" class="status-badge" onclick="TablesView.openBillModal(${table.number})" style="background: ${live.bg}; color: ${live.color}; border: 1px solid ${live.borderColor}; cursor: pointer; font-size: 11px; font-weight: 700; padding: 4px 9px;" title="View Table ${table.number} Bill Summary">
                  ${App.escapeHtml(live.label)}
                </button>
              </div>
              
              <div class="qr-canvas-holder" id="qr-holder-${table.number}" data-table="${table.number}">
                <!-- QR Code will render here -->
              </div>

              <div class="table-qr-url" title="${App.escapeHtml(tableUrl)}">
                ${App.escapeHtml(tableUrl)}
              </div>

              <div class="table-qr-actions">
                <button class="btn btn-primary btn-xs" onclick="TablesView.openBillModal(${table.number})">
                  <span>Bill${live.total > 0 ? ` (${App.formatMoney(live.total)})` : ""}</span>
                </button>
                <button class="btn btn-secondary btn-xs" onclick="TablesView.downloadQr(${table.number})">
                  <span>Download</span>
                </button>
                <button class="btn btn-secondary btn-xs" onclick="TablesView.printSingleQr(${table.number})">
                  <span>Print</span>
                </button>
                <button class="btn btn-danger btn-xs" onclick="TablesView.deleteTable(${table.number})">
                  <span>Delete</span>
                </button>
              </div>
            </div>
          `;
        }).join("")}
      </div>

      <!-- TABLE BILL SUMMARY MODAL -->
      <div id="table-bill-modal" class="modal-overlay">
        <div class="modal-window" style="max-width: 560px;">
          <div class="modal-header">
            <h3 class="modal-title" id="table-bill-modal-title">Table Bill Summary</h3>
            <button class="modal-close" onclick="TablesView.closeBillModal()">✕</button>
          </div>
          <div class="modal-body" id="table-bill-modal-body" style="max-height: 65vh; overflow-y: auto;"></div>
          <div class="modal-footer" id="table-bill-modal-footer"></div>
        </div>
      </div>

      <!-- ADD TABLE MODAL -->
      <div id="add-table-modal" class="modal-overlay">
        <div class="modal-window">
          <div class="modal-header">
            <h3 class="modal-title">Add New Dining Table</h3>
            <button class="modal-close" onclick="TablesView.closeAddTableModal()">✕</button>
          </div>
          <form onsubmit="TablesView.handleAddTable(event)">
            <div class="modal-body">
              <div class="form-group">
                <label class="form-label" for="new-table-num">Table Number *</label>
                <input class="form-control" type="number" id="new-table-num" required min="1" max="999" placeholder="e.g. 13">
              </div>

              <div class="form-group">
                <label class="form-label" for="new-table-seats">Seating Capacity</label>
                <input class="form-control" type="number" id="new-table-seats" value="4" min="1" max="50">
              </div>

              <div style="background: rgba(255, 90, 0, 0.1); border: 1px solid var(--primary-subtle); padding: 12px; border-radius: var(--radius-md); font-size: 12px; color: var(--text-muted);">
                ✨ A dedicated QR code will be <strong>automatically generated</strong> immediately upon saving.
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" onclick="TablesView.closeAddTableModal()">Cancel</button>
              <button type="submit" class="btn btn-primary">Generate Table & QR</button>
            </div>
          </form>
        </div>
      </div>
    `;

    // Render all QR codes immediately
    renderAllQrCodes();
  }

  function renderAllQrCodes() {
    const holders = document.querySelectorAll("[data-table]");
    holders.forEach((holder) => {
      const tableNum = Number(holder.dataset.table);
      const url = getTableUrl(tableNum);
      paintQr(holder, url);
    });
  }

  function paintQr(element, text) {
    if (!element) return;
    element.innerHTML = "";
    if (window.QRCode) {
      new window.QRCode(element, {
        text: text,
        width: 140,
        height: 140,
        colorDark: "#000000",
        colorLight: "#FFFFFF",
        correctLevel: window.QRCode.CorrectLevel ? window.QRCode.CorrectLevel.H : 2
      });
    } else {
      element.innerHTML = `<span style="color: red; font-size: 11px;">QR Engine loading...</span>`;
    }
  }

  function openAddTableModal() {
    const modal = document.getElementById("add-table-modal");
    if (!modal) return;
    const tables = DB.getTables();
    const maxNum = tables.reduce((m, t) => Math.max(m, Number(t.number) || 0), 0);
    const input = document.getElementById("new-table-num");
    if (input) input.value = maxNum + 1;
    modal.classList.add("active");
  }

  function closeAddTableModal() {
    const modal = document.getElementById("add-table-modal");
    if (modal) modal.classList.remove("active");
  }

  function handleAddTable(event) {
    event.preventDefault();
    const num = Number(document.getElementById("new-table-num").value);
    const seats = Number(document.getElementById("new-table-seats").value) || 4;

    if (!num || num <= 0) {
      App.showToast("Please enter a valid table number", "error");
      return;
    }

    DB.addTable({ number: num, seats });
    closeAddTableModal();
    App.showToast(`Table ${num} added and QR code generated!`, "success");
    render();
  }

  function deleteTable(tableNumber) {
    if (confirm(`Are you sure you want to remove Table ${tableNumber}?`)) {
      DB.deleteTable(tableNumber);
      App.showToast(`Table ${tableNumber} deleted`, "info");
      render();
    }
  }

  function downloadQr(tableNumber) {
    const holder = document.getElementById(`qr-holder-${tableNumber}`);
    if (!holder) return;
    const canvas = holder.querySelector("canvas");
    let dataUrl = "";
    if (canvas) {
      dataUrl = canvas.toDataURL("image/png");
    } else {
      const img = holder.querySelector("img");
      if (img) dataUrl = img.src;
    }

    if (!dataUrl) {
      App.showToast("Could not export QR image", "error");
      return;
    }

    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `Table-${tableNumber}-QR.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    App.showToast(`Downloaded Table ${tableNumber} QR Code`, "success");
  }

  function printSingleQr(tableNumber) {
    const settings = DB.getSettings();
    const tableUrl = getTableUrl(tableNumber);
    const printWin = window.open("", "_blank", "width=600,height=700");
    if (!printWin) {
      App.showToast("Please allow pop-ups to print QR tent cards", "warning");
      return;
    }

    printWin.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Table ${tableNumber} QR · ${App.escapeHtml(settings.restaurantName)}</title>
        <link rel="stylesheet" href="css/print.css">
        <script src="js/qrcode.min.js"><\/script>
        <style>
          body { margin: 0; padding: 40px; font-family: sans-serif; display: flex; justify-content: center; background: #FFF; }
          .tent { border: 3px solid #000; border-radius: 16px; padding: 36px 28px; width: 340px; text-align: center; }
          h2 { margin: 0; font-size: 24px; color: #111; }
          .tagline { color: #666; font-size: 13px; margin: 4px 0 16px; }
          .num { font-size: 38px; font-weight: 900; color: #FF5A00; margin: 10px 0 16px; }
          .qr { margin: 16px auto; display: inline-block; background: #FFF; padding: 8px; }
          .inst { font-size: 14px; font-weight: 700; color: #222; margin-top: 14px; line-height: 1.4; }
          .subinst { font-size: 11px; color: #777; margin-top: 6px; }
        </style>
      </head>
      <body>
        <div class="tent">
          <h2>${App.escapeHtml(settings.restaurantName)}</h2>
          <div class="tagline">Smart Table Service</div>
          <div class="num">TABLE ${tableNumber}</div>
          <div id="print-qr" class="qr"></div>
          <div class="inst">SCAN TO VIEW MENU & ORDER</div>
          <div class="subinst">Point your mobile camera to view our digital menu</div>
        </div>
        <script>
          new QRCode(document.getElementById("print-qr"), {
            text: "${tableUrl}",
            width: 180,
            height: 180,
            correctLevel: QRCode.CorrectLevel.H
          });
          setTimeout(() => { window.print(); }, 400);
        <\/script>
      </body>
      </html>
    `);
    printWin.document.close();
  }

  function printAllQRs() {
    const tables = DB.getTables();
    const settings = DB.getSettings();
    if (!tables.length) {
      App.showToast("No tables available to print", "warning");
      return;
    }

    const printWin = window.open("", "_blank", "width=850,height=900");
    if (!printWin) {
      App.showToast("Please allow pop-ups to print", "warning");
      return;
    }

    const cardsHtml = tables.map((t) => {
      const url = getTableUrl(t.number);
      return `
        <div class="tent-card">
          <h2>${App.escapeHtml(settings.restaurantName)}</h2>
          <div class="num">TABLE ${t.number}</div>
          <div id="qr-${t.number}" class="qr-box"></div>
          <div class="inst">SCAN FOR MENU</div>
        </div>
      `;
    }).join("");

    const scriptsHtml = tables.map((t) => `
      new QRCode(document.getElementById("qr-${t.number}"), {
        text: "${getTableUrl(t.number)}",
        width: 130,
        height: 130,
        correctLevel: QRCode.CorrectLevel.H
      });
    `).join("\n");

    printWin.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>All Table QR Codes · ${App.escapeHtml(settings.restaurantName)}</title>
        <script src="js/qrcode.min.js"><\/script>
        <style>
          body { margin: 20px; font-family: sans-serif; background: #FFF; color: #000; }
          .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 24px; }
          .tent-card { border: 2px dashed #333; border-radius: 12px; padding: 20px; text-align: center; page-break-inside: avoid; }
          h2 { margin: 0 0 4px; font-size: 18px; }
          .num { font-size: 28px; font-weight: 900; color: #FF5A00; margin: 6px 0; }
          .qr-box { margin: 10px auto; display: inline-block; }
          .inst { font-size: 12px; font-weight: 700; }
        </style>
      </head>
      <body>
        <div class="grid">${cardsHtml}</div>
        <script>
          ${scriptsHtml}
          setTimeout(() => { window.print(); }, 500);
        <\/script>
      </body>
      </html>
    `);
    printWin.document.close();
  }

  function getTableLiveStatus(tableNumber) {
    const num = Number(tableNumber);
    const unpaidOrders = DB.getOrders().filter(
      (o) => Number(o.tableNumber) === num && o.status !== "Paid" && o.status !== "Completed"
    );
    const waiterCalls = (typeof DB.getWaiterCalls === "function" ? DB.getWaiterCalls() : []).filter(
      (c) => Number(c.tableNumber) === num
    );
    const billRequests = (typeof DB.getBillRequests === "function" ? DB.getBillRequests() : []).filter(
      (b) => Number(b.tableNumber) === num
    );
    const total = unpaidOrders.reduce((sum, o) => sum + DB.getOrderTotal(o), 0);

    if (billRequests.length > 0) {
      return {
        code: "bill",
        label: "Bill Requested",
        color: "#34D399",
        bg: "rgba(16, 185, 129, 0.16)",
        borderColor: "rgba(16, 185, 129, 0.55)",
        unpaidOrders,
        waiterCalls,
        billRequests,
        total
      };
    }
    if (waiterCalls.length > 0) {
      return {
        code: "waiter",
        label: "Waiter Called",
        color: "#FF5A00",
        bg: "rgba(255, 90, 0, 0.16)",
        borderColor: "rgba(255, 90, 0, 0.55)",
        unpaidOrders,
        waiterCalls,
        billRequests,
        total
      };
    }
    if (unpaidOrders.length > 0) {
      return {
        code: "occupied",
        label: `Occupied (${unpaidOrders.length})`,
        color: "#FBBF24",
        bg: "rgba(251, 191, 36, 0.16)",
        borderColor: "rgba(251, 191, 36, 0.45)",
        unpaidOrders,
        waiterCalls,
        billRequests,
        total
      };
    }
    return {
      code: "free",
      label: "Free",
      color: "#9CA3AF",
      bg: "rgba(156, 163, 175, 0.12)",
      borderColor: "var(--border-subtle)",
      unpaidOrders,
      waiterCalls,
      billRequests,
      total: 0
    };
  }

  function openBillModal(tableNumber) {
    const modal = document.getElementById("table-bill-modal");
    const titleEl = document.getElementById("table-bill-modal-title");
    const bodyEl = document.getElementById("table-bill-modal-body");
    const footerEl = document.getElementById("table-bill-modal-footer");
    if (!modal || !titleEl || !bodyEl || !footerEl) return;

    const live = getTableLiveStatus(tableNumber);
    titleEl.textContent = `Table ${Number(tableNumber)} — Bill Summary`;

    const alertsHtml = (live.waiterCalls.length || live.billRequests.length) ? `
      <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px;">
        ${live.waiterCalls.length ? `<span class="status-badge" style="background: rgba(255, 90, 0, 0.16); color: #FF5A00; padding: 5px 10px;">🔔 Waiter Called</span>` : ""}
        ${live.billRequests.length ? `<span class="status-badge" style="background: rgba(16, 185, 129, 0.16); color: #34D399; padding: 5px 10px;">🧾 Bill Requested</span>` : ""}
      </div>
    ` : "";

    if (!live.unpaidOrders.length) {
      bodyEl.innerHTML = `
        ${alertsHtml}
        <div style="text-align: center; padding: 28px 12px; color: var(--text-dim);">
          <p style="font-size: 14px; font-weight: 600; color: #FFF; margin-bottom: 4px;">Table ${Number(tableNumber)} is currently Free</p>
          <p style="font-size: 12px;">No unpaid orders for this table.</p>
        </div>
      `;
      footerEl.innerHTML = `
        ${(live.waiterCalls.length || live.billRequests.length) ? `<button type="button" class="btn btn-primary btn-sm" onclick="TablesView.markTablePaid(${Number(tableNumber)})">Clear Requests & Free Table</button>` : ""}
        <button type="button" class="btn btn-secondary btn-sm" onclick="TablesView.closeBillModal()">Close</button>
      `;
    } else {
      const ordersHtml = live.unpaidOrders.map((o) => {
        const orderTotal = DB.getOrderTotal(o);
        const items = Array.isArray(o.items) ? o.items : [];
        const status = o.status || "Received";
        const statusClass = `badge-${status.toLowerCase()}`;
        return `
          <div style="background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: 10px; padding: 12px 14px; margin-bottom: 10px;">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;">
              <div>
                <strong style="color: var(--primary);">#${App.escapeHtml(o.orderNumber)}</strong>
                <span style="font-size: 12px; color: var(--text-dim); margin-left: 8px;">${App.escapeHtml(o.customerName || "Guest")}</span>
              </div>
              <span class="status-badge ${statusClass}">${App.escapeHtml(status)}</span>
            </div>
            <div style="display: flex; flex-direction: column; gap: 4px; font-size: 13px; border-top: 1px solid var(--border-subtle); padding-top: 8px;">
              ${items.map((it) => {
                const qty = Number(it.quantity || it.qty || 1);
                const lineAmt = Number(it.lineTotal != null ? it.lineTotal : (Number(it.price || 0) * qty));
                return `
                  <div style="display: flex; justify-content: space-between; color: #E5E7EB;">
                    <span>${qty}x ${App.escapeHtml(it.name || it.title || "Item")}</span>
                    <span>${App.formatMoney(lineAmt)}</span>
                  </div>
                `;
              }).join("")}
            </div>
            <div style="display: flex; justify-content: space-between; font-weight: 700; color: #FFF; margin-top: 8px; padding-top: 6px; border-top: 1px dashed var(--border-subtle); font-size: 13px;">
              <span>Order Subtotal</span>
              <span>${App.formatMoney(orderTotal)}</span>
            </div>
          </div>
        `;
      }).join("");

      bodyEl.innerHTML = `
        ${alertsHtml}
        ${ordersHtml}
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px 14px; background: rgba(255, 90, 0, 0.12); border: 1px solid rgba(255, 90, 0, 0.35); border-radius: 10px; margin-top: 8px;">
          <span style="font-weight: 700; color: #FFF; font-size: 14px;">Total Bill (Table ${Number(tableNumber)})</span>
          <strong style="font-size: 18px; color: #FF5A00;">${App.formatMoney(live.total)}</strong>
        </div>
      `;

      footerEl.innerHTML = `
        <button type="button" class="btn btn-secondary btn-sm" onclick="TablesView.closeBillModal()">Close</button>
        <button type="button" class="btn btn-primary btn-sm" onclick="TablesView.markTablePaid(${Number(tableNumber)})">Mark Paid & Free Table</button>
      `;
    }

    modal.classList.add("active");
  }

  function closeBillModal() {
    const modal = document.getElementById("table-bill-modal");
    if (modal) modal.classList.remove("active");
  }

  function markTablePaid(tableNumber) {
    const num = Number(tableNumber);
    const live = getTableLiveStatus(num);
    live.unpaidOrders.forEach((o) => {
      DB.updateOrderStatus(o.orderNumber, "Paid");
    });
    if (typeof DB.resolveWaiterCall === "function") DB.resolveWaiterCall(num);
    if (typeof DB.resolveBillRequest === "function") DB.resolveBillRequest(num);

    closeBillModal();
    App.showToast(`Table ${num} settled & marked Free!`, "success");
    if (window.App && typeof window.App.updatePendingBadge === "function") {
      window.App.updatePendingBadge();
    }
    render();
  }

  window.TablesView = {
    render,
    getTableUrl,
    getTableLiveStatus,
    openBillModal,
    closeBillModal,
    markTablePaid,
    openAddTableModal,
    closeAddTableModal,
    handleAddTable,
    deleteTable,
    downloadQr,
    printSingleQr,
    printAllQRs
  };
})();
