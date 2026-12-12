/* ==========================================================================
   MENU MANAGEMENT VIEW — ITEMS CRUD, CATEGORIES & PHOTO HANDLING
   ========================================================================== */

(() => {
  "use strict";

  let activeCategory = "all";
  let searchQuery = "";

  function render() {
    const container = document.getElementById("view-menu");
    if (!container) return;

    const categories = DB.getCategories();
    let items = DB.getMenuItems();

    if (activeCategory !== "all") {
      items = items.filter((i) => (i.category || "").toLowerCase() === activeCategory.toLowerCase());
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      items = items.filter((i) => (i.name || "").toLowerCase().includes(q) || (i.description || "").toLowerCase().includes(q));
    }

    container.innerHTML = `
      <div class="menu-toolbar">
        <div class="category-pills">
          <button class="cat-pill ${activeCategory === 'all' ? 'active' : ''}" onclick="MenuView.setCategory('all')">All Dishes (${DB.getMenuItems().length})</button>
          ${categories.map((c) => `
            <button class="cat-pill ${activeCategory === c.id ? 'active' : ''}" onclick="MenuView.setCategory('${c.id}')">${c.label}</button>
          `).join("")}
        </div>

        <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
          <input type="text" class="form-control" style="width: 180px; padding: 7px 12px; font-size: 13px;" placeholder="Search dishes..." value="${App.escapeHtml(searchQuery)}" oninput="MenuView.setSearch(this.value)">
          <button class="btn btn-secondary btn-sm" onclick="MenuView.openCategoryModal()">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
            <span>Add Category</span>
          </button>
          <button class="btn btn-primary btn-sm" onclick="MenuView.openItemModal()">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
            <span>Add Dish</span>
          </button>
        </div>
      </div>

      <div class="menu-items-grid">
        ${items.length ? items.map((item) => `
          <div class="menu-item-card" style="${item.active === false ? 'opacity: 0.55;' : ''}">
            <div class="menu-item-thumb">
              <img src="${item.image || 'assets/placeholder.jpg'}" alt="${App.escapeHtml(item.name)}" onerror="this.src='data:image/svg+xml;utf8,<svg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'300\\' height=\\'200\\' viewBox=\\'0 0 300 200\\'><rect width=\\'300\\' height=\\'200\\' fill=\\'%23202026\\'/><text x=\\'50%\\' y=\\'50%\\' fill=\\'%236B7280\\' text-anchor=\\'middle\\' font-family=\\'sans-serif\\' font-size=\\'14\\'>${App.escapeHtml(item.name)}</text></svg>'">
              ${item.popular ? `<span style="position: absolute; top: 10px; right: 10px; background: var(--primary); color: #FFF; font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 999px;">Popular</span>` : ''}
              ${item.signature ? `<span style="position: absolute; top: 10px; left: 10px; background: rgba(0,0,0,0.6); backdrop-filter: blur(4px); color: #FFF; font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 999px;">Signature</span>` : ''}
            </div>

            <div class="menu-item-content">
              <div class="menu-item-head">
                <h4 class="menu-item-title">${App.escapeHtml(item.name)}</h4>
                <span class="menu-item-price">${Array.isArray(item.sizes) && item.sizes.length ? 'from ' + App.formatMoney(Math.min(...item.sizes.map((z) => Number(z.price) || item.price))) : App.formatMoney(item.price)}</span>
              </div>
              <p class="menu-item-desc">${App.escapeHtml(item.description || 'Delicious freshly prepared specialty.')}</p>
              ${item.spice && item.spice !== 'None' ? `<p style="font-size:12px;color:#fb7185;font-weight:700;margin:2px 0;">🌶 Mirch: ${App.escapeHtml(item.spice)}</p>` : ''}
              ${item.allergens ? `<p style="font-size:12px;color:#fbbf24;font-weight:600;margin:2px 0;">⚠ Allergy: ${App.escapeHtml(item.allergens)}</p>` : ''}
              ${Array.isArray(item.sizes) && item.sizes.length ? `<p style="font-size:12px;color:var(--text-dim);margin:4px 0;">${item.sizes.map((z) => `${App.escapeHtml(z.name)}: ${App.formatMoney(z.price)}`).join(' &nbsp;·&nbsp; ')}</p>` : ''}

              <div class="menu-item-foot">
                <span style="font-size: 11px; text-transform: uppercase; color: var(--text-dim); font-weight: 600;">${App.escapeHtml(item.category || 'general')}</span>
                <div style="display: flex; gap: 6px;">
                  <button class="btn btn-secondary btn-xs" onclick="MenuView.toggleActive('${item.id}')">${item.active === false ? 'Unhide' : 'Hide'}</button>
                  <button class="btn btn-secondary btn-xs" onclick="MenuView.openItemModal('${item.id}')">Edit</button>
                  <button class="btn btn-danger btn-xs" onclick="MenuView.deleteItem('${item.id}')">Delete</button>
                </div>
              </div>
            </div>
          </div>
        `).join("") : `
          <div class="empty-state" style="grid-column: 1 / -1;">
            <div class="empty-state-icon">🍽️</div>
            <h4>No items found</h4>
            <p>Add your first dish using the button above.</p>
          </div>
        `}
      </div>

      <!-- ADD/EDIT ITEM MODAL -->
      <div id="item-modal" class="modal-overlay">
        <div class="modal-window">
          <div class="modal-header">
            <h3 class="modal-title" id="item-modal-title">Add Menu Item</h3>
            <button class="modal-close" onclick="MenuView.closeItemModal()">✕</button>
          </div>
          <form id="item-form" onsubmit="MenuView.saveItemForm(event)">
            <input type="hidden" id="item-id">
            <div class="modal-body">
              <div class="form-group">
                <label class="form-label" for="item-name">Dish Name *</label>
                <input class="form-control" type="text" id="item-name" required placeholder="e.g. Special Chicken Karahi">
              </div>

              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
                <div class="form-group">
                  <label class="form-label" for="item-category">Category *</label>
                  <select class="form-control" id="item-category" required onchange="MenuView.checkNewCategory(this.value)">
                    ${categories.map((c) => `<option value="${c.id}">${c.label}</option>`).join("")}
                    <option value="__NEW__">+ Add new category...</option>
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label" for="item-price">Price (Rs.) *</label>
                  <input class="form-control" type="number" id="item-price" required min="0" placeholder="e.g. 550">
                </div>
              </div>

              <div id="new-category-input-wrap" class="form-group" style="display: none;">
                <label class="form-label" for="new-category-name">New Category Name</label>
                <input class="form-control" type="text" id="new-category-name" placeholder="e.g. Seafood, Mocktails">
              </div>

              <div class="form-group">
                <label class="form-label" for="item-image">Dish Picture (URL or choose from device)</label>
                <div style="display:flex;gap:8px;align-items:center;">
                  <input class="form-control" type="text" id="item-image" placeholder="Paste image URL (e.g. from Google) or pick a photo →" oninput="MenuView.previewImage(this.value)" style="flex:1;">
                  <button type="button" class="btn btn-secondary" title="Choose picture from device" onclick="document.getElementById('item-image-file').click()" style="white-space:nowrap;">📁 Photo</button>
                  <input type="file" id="item-image-file" accept="image/*" style="display:none;" onchange="MenuView.onImageFile(this)">
                </div>
                <img id="item-image-preview" alt="" style="display:none;margin-top:10px;width:120px;height:90px;object-fit:cover;border-radius:10px;border:1px solid var(--border-subtle);">
              </div>

              <div class="form-group">
                <label class="form-label">Sizes (optional — e.g. Pizza Small / Medium / Large; leave blank if one price)</label>
                <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">
                  <input class="form-control" type="number" id="item-size-small" min="0" placeholder="Small Rs.">
                  <input class="form-control" type="number" id="item-size-medium" min="0" placeholder="Medium Rs.">
                  <input class="form-control" type="number" id="item-size-large" min="0" placeholder="Large Rs.">
                </div>
              </div>

              <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
                <div class="form-group">
                  <label class="form-label" for="item-spice">🌶 Mirch (Spice Level)</label>
                  <select class="form-control" id="item-spice">
                    <option value="None">None (mirch nahi)</option>
                    <option value="Mild">Mild (halki)</option>
                    <option value="Medium">Medium</option>
                    <option value="Hot">Hot (tez)</option>
                    <option value="Extra Hot">Extra Hot (bohat tez)</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="item-allergens">⚠ Allergy (optional)</label>
                  <input class="form-control" type="text" id="item-allergens" placeholder="e.g. Peanuts, Milk, Egg">
                </div>
              </div>

              <div class="form-group">
                <label class="form-label" for="item-desc">Description</label>
                <textarea class="form-control" id="item-desc" rows="3" placeholder="Brief description of taste, ingredients, and style..."></textarea>
              </div>

              <div style="display: flex; gap: 20px; align-items: center; margin-top: 10px;">
                <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; font-size: 13px;">
                  <input type="checkbox" id="item-popular">
                  <span>Mark as Popular</span>
                </label>
                <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; font-size: 13px;">
                  <input type="checkbox" id="item-signature">
                  <span>Chef's Signature</span>
                </label>
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" onclick="MenuView.closeItemModal()">Cancel</button>
              <button type="submit" class="btn btn-primary">Save Dish</button>
            </div>
          </form>
        </div>
      </div>

      <!-- ADD/MANAGE CATEGORY MODAL -->
      <div id="category-modal" class="modal-overlay">
        <div class="modal-window" style="max-width: 480px;">
          <div class="modal-header">
            <h3 class="modal-title">Manage Categories</h3>
            <button class="modal-close" onclick="MenuView.closeCategoryModal()">✕</button>
          </div>
          <form id="category-form" onsubmit="MenuView.saveCategoryForm(event)">
            <div class="modal-body">
              <div class="form-group">
                <label class="form-label" for="category-name-input">New Category Name *</label>
                <div style="display: flex; gap: 8px;">
                  <input class="form-control" type="text" id="category-name-input" placeholder="e.g. Soups & Salads">
                  <button type="submit" class="btn btn-primary btn-sm" style="white-space: nowrap;">Create</button>
                </div>
              </div>

              <div style="margin-top: 20px;">
                <label class="form-label" style="margin-bottom: 8px;">Existing Categories (${categories.length})</label>
                <div style="max-height: 220px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; padding-right: 4px;">
                  ${categories.map((c) => `
                    <div style="display: flex; justify-content: space-between; align-items: center; padding: 7px 12px; background: var(--bg-surface-elevated); border: 1px solid var(--border-subtle); border-radius: var(--radius-md);">
                      <div style="display: flex; align-items: center; gap: 8px;">
                        <span style="font-weight: 600; font-size: 13px;">${App.escapeHtml(c.label)}</span>
                        <code style="font-size: 10px; color: var(--text-dim); background: rgba(255,255,255,0.06); padding: 2px 6px; border-radius: 4px;">${App.escapeHtml(c.id)}</code>
                      </div>
                      <button type="button" class="btn btn-danger btn-xs" onclick="MenuView.deleteCategory('${c.id}')" title="Delete category">✕</button>
                    </div>
                  `).join("")}
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary btn-sm" onclick="MenuView.closeCategoryModal()">Done</button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  function setCategory(catId) {
    activeCategory = catId;
    render();
  }

  function setSearch(q) {
    searchQuery = q;
    render();
  }

  function openItemModal(itemId = null) {
    const modal = document.getElementById("item-modal");
    if (!modal) return;
    const title = document.getElementById("item-modal-title");
    const idInput = document.getElementById("item-id");
    const nameInput = document.getElementById("item-name");
    const catSelect = document.getElementById("item-category");
    const priceInput = document.getElementById("item-price");
    const imgInput = document.getElementById("item-image");
    const descInput = document.getElementById("item-desc");
    const popCheck = document.getElementById("item-popular");
    const sigCheck = document.getElementById("item-signature");
    const newCatWrap = document.getElementById("new-category-input-wrap");

    if (newCatWrap) newCatWrap.style.display = "none";

    if (itemId) {
      const item = DB.getMenuItems().find((i) => i.id === itemId);
      if (item) {
        title.textContent = "Edit Menu Item";
        idInput.value = item.id;
        nameInput.value = item.name || "";
        catSelect.value = item.category || "desi";
        priceInput.value = item.price || 0;
        imgInput.value = item.image || "";
        descInput.value = item.description || "";
        document.getElementById("item-spice").value = item.spice || "None";
        document.getElementById("item-allergens").value = item.allergens || "";
        popCheck.checked = Boolean(item.popular);
        sigCheck.checked = Boolean(item.signature);
        const sz = Array.isArray(item.sizes) ? item.sizes : [];
        const szVal = (n) => { const f = sz.find((z) => z.name === n); return f ? f.price : ""; };
        document.getElementById("item-size-small").value = szVal("Small");
        document.getElementById("item-size-medium").value = szVal("Medium");
        document.getElementById("item-size-large").value = szVal("Large");
        previewImage(item.image || "");
      }
    } else {
      title.textContent = "Add Menu Item";
      idInput.value = "";
      nameInput.value = "";
      catSelect.value = "desi";
      priceInput.value = "";
      imgInput.value = "assets/placeholder.jpg";
      descInput.value = "";
      document.getElementById("item-spice").value = "None";
      document.getElementById("item-allergens").value = "";
      popCheck.checked = false;
      sigCheck.checked = false;
      document.getElementById("item-size-small").value = "";
      document.getElementById("item-size-medium").value = "";
      document.getElementById("item-size-large").value = "";
      previewImage("");
    }

    modal.classList.add("active");
  }

  function closeItemModal() {
    const modal = document.getElementById("item-modal");
    if (modal) modal.classList.remove("active");
  }

  function checkNewCategory(val) {
    const wrap = document.getElementById("new-category-input-wrap");
    if (wrap) {
      wrap.style.display = val === "__NEW__" ? "block" : "none";
      if (val === "__NEW__") {
        document.getElementById("new-category-name").focus();
      }
    }
  }

  function saveItemForm(event) {
    event.preventDefault();
    const id = document.getElementById("item-id").value;
    const name = document.getElementById("item-name").value.trim();
    let category = document.getElementById("item-category").value;
    const price = Number(document.getElementById("item-price").value) || 0;
    const image = document.getElementById("item-image").value.trim() || "assets/placeholder.jpg";
    const description = document.getElementById("item-desc").value.trim();
    const spice = document.getElementById("item-spice").value || "None";
    const allergens = document.getElementById("item-allergens").value.trim();
    const popular = document.getElementById("item-popular").checked;
    const signature = document.getElementById("item-signature").checked;
    const sizes = [["Small", "item-size-small"], ["Medium", "item-size-medium"], ["Large", "item-size-large"]]
      .map(([name, id]) => ({ name, price: Number(document.getElementById(id).value) || 0 }))
      .filter((z) => z.price > 0);

    if (category === "__NEW__") {
      const newCatName = document.getElementById("new-category-name").value.trim();
      if (!newCatName) {
        App.showToast("Please enter a category name", "error");
        return;
      }
      const added = DB.addCategory(newCatName);
      category = added ? added.id : "general";
    }

    if (id) {
      DB.updateMenuItem(id, { name, category, price, image, description, popular, signature, sizes, spice, allergens });
      App.showToast(`Updated "${name}" successfully`, "success");
    } else {
      DB.addMenuItem({ name, category, price, image, description, popular, signature, sizes, spice, allergens });
      App.showToast(`Added "${name}" to menu`, "success");
    }

    closeItemModal();
    render();
  }

  function toggleActive(id) {
    const item = DB.getMenuItems().find((i) => i.id === id);
    if (item) {
      const nextActive = item.active === false ? true : false;
      DB.updateMenuItem(id, { active: nextActive });
      App.showToast(`Item is now ${nextActive ? 'visible' : 'hidden'}`, "info");
      render();
    }
  }

  function deleteItem(id) {
    if (confirm("Are you sure you want to delete this menu item?")) {
      DB.deleteMenuItem(id);
      App.showToast("Menu item deleted", "info");
      render();
    }
  }

  function openCategoryModal() {
    const modal = document.getElementById("category-modal");
    if (modal) {
      modal.classList.add("active");
      const input = document.getElementById("category-name-input");
      if (input) setTimeout(() => input.focus(), 50);
    }
  }

  function closeCategoryModal() {
    const modal = document.getElementById("category-modal");
    if (modal) modal.classList.remove("active");
  }

  function saveCategoryForm(event) {
    if (event) event.preventDefault();
    const input = document.getElementById("category-name-input");
    const name = input ? input.value.trim() : "";
    if (!name) {
      App.showToast("Please enter a category name", "error");
      return;
    }
    const added = DB.addCategory(name);
    if (added) {
      App.showToast(`Category "${added.label}" added successfully`, "success");
      render();
      openCategoryModal();
    }
  }

  function deleteCategory(id) {
    if (confirm(`Are you sure you want to remove category "${id}"?`)) {
      DB.deleteCategory(id);
      App.showToast("Category removed", "info");
      render();
      openCategoryModal();
    }
  }

  function previewImage(src) {
    const img = document.getElementById("item-image-preview");
    if (!img) return;
    const val = String(src || "").trim();
    if (val && val !== "assets/placeholder.jpg") {
      img.src = val;
      img.style.display = "block";
      img.onerror = () => { img.style.display = "none"; };
    } else {
      img.removeAttribute("src");
      img.style.display = "none";
    }
  }

  function onImageFile(input) {
    const file = input && input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 800;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
        document.getElementById("item-image").value = dataUrl;
        previewImage(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    input.value = "";
  }

  window.MenuView = {
    render,
    setCategory,
    setSearch,
    openItemModal,
    closeItemModal,
    openCategoryModal,
    closeCategoryModal,
    saveCategoryForm,
    deleteCategory,
    checkNewCategory,
    saveItemForm,
    previewImage,
    onImageFile,
    toggleActive,
    deleteItem
  };
})();
