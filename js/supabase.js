// =====================================================
// QR Menu System — Supabase Live Orders (ONE FILE)
// File: js/supabase.js
// Fill in your own values in VS Code (Supabase: Settings → API).
// service_role key kabhi yahan mat likhna — sirf anon key.
// =====================================================

const SUPABASE_URL = "https://oyqdbupgbfmjqvbdwxsm.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_vvtscVkny7MY3wPgdAFfzg_qvG0xjWX";

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Har order kisi EK restaurant ka hota hai. Admin pages apna id set karte
// hain; warna URL ka ?r= value, phir installed copy ka id.
const DEFAULT_RESTAURANT_ID = "restaurant";
let scopedRestaurantId = "";

function setSupabaseRestaurantId(restaurantId) {
  const id = String(restaurantId == null ? "" : restaurantId).trim();
  if (id) scopedRestaurantId = id;
  return scopedRestaurantId;
}

function currentRestaurantId() {
  if (scopedRestaurantId) return scopedRestaurantId;
  try {
    if (typeof Tenant !== "undefined" && typeof Tenant.activeRestaurantId === "function") {
      const id = String(Tenant.activeRestaurantId() || "").trim();
      if (id) return id;
    }
  } catch (error) {
    // fall through to the installed copy
  }
  try {
    if (typeof Tenant !== "undefined" && Tenant.DEFAULT_RESTAURANT_ID) {
      return String(Tenant.DEFAULT_RESTAURANT_ID);
    }
  } catch (error) {
    // fall through
  }
  return DEFAULT_RESTAURANT_ID;
}

function sameRestaurant(row) {
  return String((row && row.restaurant_id) || "") === currentRestaurantId();
}

// ---------- CUSTOMER: order Supabase mein save karein ----------
async function saveOrderToSupabase(order) {
  const source = order || {};
  const row = {
    order_id: source.order_id,
    restaurant_id: String(source.restaurant_id || "").trim() || currentRestaurantId(),
    table_no: source.table_no || null,
    customer_name: source.customer_name,
    customer_mobile: source.customer_mobile,
    items: source.items,
    total_amount: source.total_amount,
    status: "Received",
    order_type: source.order_type,
    payment_method: source.payment_method || "Cash"
  };
  let { error } = await supabaseClient.from("orders").insert([row]);
  if (error && /payment_method/i.test(error.message || "")) {
    // Column abhi nahi bana to baghair us ke dobara try karein.
    delete row.payment_method;
    ({ error } = await supabaseClient.from("orders").insert([row]));
  }
  if (error) {
    console.error("Supabase order save failed:", error.message);
    return false;
  }
  return true;
}

// ---------- CUSTOMER: waiter call cloud par bhejein ----------
async function saveWaiterRequestToSupabase(req) {
  try {
    const { error } = await supabaseClient.from("waiter_requests").insert([{
      restaurant_id: String((req && req.restaurant_id) || "").trim() || currentRestaurantId(),
      table_no: Number(req && req.table_no) || null,
      status: "Pending"
    }]);
    if (error) { console.warn("Waiter request cloud save skipped:", error.message); return false; }
    return true;
  } catch (e) { return false; }
}

// ---------- ADMIN: Supabase se orders load karein (naye pehle) ----------
// ---------- CUSTOMER: restaurant payment + Google review settings ----------
async function fetchRestaurantPaymentSettings(restaurantId) {
  try {
    const id = String(restaurantId || "").trim() || currentRestaurantId();
    const { data, error } = await supabaseClient.from("restaurants")
      .select("easypaisa_number,jazzcash_number,payment_account_title,google_review_url")
      .eq("id", id).maybeSingle();
    if (error || !data) return null;
    return {
      easypaisaNumber: data.easypaisa_number || "",
      jazzcashNumber: data.jazzcash_number || "",
      paymentAccountTitle: data.payment_account_title || "",
      googleReviewUrl: data.google_review_url || ""
    };
  } catch (e) { return null; }
}

// ---------- CUSTOMER: feedback cloud par save karein ----------
async function saveFeedbackToSupabase(feedback) {
  try {
    const f = feedback || {};
    const rating = Math.max(1, Math.min(5, Number(f.rating) || 0));
    if (!rating) return false;
    const { error } = await supabaseClient.from("customer_feedback").insert([{
      id: String(f.id || ("fb-" + Date.now())).slice(0, 100),
      restaurant_id: String(f.restaurant_id || "").trim() || currentRestaurantId(),
      order_id: f.order_id ? String(f.order_id).slice(0, 50) : null,
      rating: rating,
      comment: String(f.comment || "").slice(0, 500),
      customer_name: String(f.customer_name || "").slice(0, 100)
    }]);
    if (error) { console.warn("Feedback cloud save skipped:", error.message); return false; }
    return true;
  } catch (e) { return false; }
}

async function loadOrdersFromSupabase(restaurantId) {
  const scope = String(restaurantId || "").trim() || currentRestaurantId();
  const { data, error } = await supabaseClient
    .from("orders")
    .select("*")
    .eq("restaurant_id", scope)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Orders load failed:", error.message);
    return [];
  }
  return data;
}

// ---------- ADMIN: order status change karein ----------
async function updateOrderStatus(orderId, newStatus, restaurantId) {
  const scope = String(restaurantId || "").trim() || currentRestaurantId();
  const { error } = await supabaseClient
    .from("orders")
    .update({ status: newStatus })
    .eq("order_id", orderId)
    .eq("restaurant_id", scope);

  if (error) {
    console.error("Status update failed:", error.message);
    return false;
  }
  return true;
}

// ---------- LIVE: naya order aate hi foran dikhayein (refresh ke baghair) ----------
// Admin pages only: the customer menu never uses these handlers (it polls
// order status), so opening a realtime websocket there only cost the
// guest's phone time and battery on first load.
if (/\/admin\//.test(window.location.pathname)) supabaseClient
  .channel("orders-live")
  .on("postgres_changes", { event: "INSERT", schema: "public", table: "orders" }, (payload) => {
    const newOrder = payload.new;
    if (!sameRestaurant(newOrder)) return;
    if (typeof addOrderToList === "function") addOrderToList(newOrder);
    if (typeof addOrderToKitchen === "function") addOrderToKitchen(newOrder);
    if (typeof playNewOrderSound === "function") playNewOrderSound();
  })
  .subscribe();
