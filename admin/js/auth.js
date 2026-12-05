/* ==========================================================================
   AUTHENTICATION & SECRET SUPER ADMIN SESSION MANAGEMENT
   Single Login Entry Point — Role-based Isolation + Supabase RPC Auth
   ========================================================================== */

(() => {
  "use strict";

  const ADMIN_SESSION_KEY = "qrMenu.v2.adminSession";
  const SUPER_SESSION_KEY = "qrMenu.v2.superAdminSession";
  const CURRENT_SESSION_KEY = "qrMenu.v2.activePortalSession";
  const SUPER_HASH_CACHE_KEY = "qrMenu.v2.superAdminHashCache";
  const LOGIN_ATTEMPTS_KEY = "qrMenu.v2.loginAttempts";
  const MAX_FAILED_ATTEMPTS = 5;
  const LOCKOUT_DURATION_MS = 5 * 60 * 1000; // 5 minutes
  const SESSION_TIMEOUT_MS = 2 * 60 * 60 * 1000; // 2 hours

  async function sha256Hex(value) {
    const text = String(value || "");
    if (!text) return "";
    try {
      const subtle = window.crypto && window.crypto.subtle;
      if (!subtle || !subtle.digest) return "";
      const buffer = await subtle.digest("SHA-256", new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buffer))
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
    } catch {
      return "";
    }
  }

  function getStoredAdminCreds() {
    try {
      const control = JSON.parse(localStorage.getItem("qrMenu.v2.control") || "{}");
      if (control.admin && control.admin.username && (control.admin.passwordHash || control.admin.password)) {
        return {
          username: control.admin.username,
          passwordHash: control.admin.passwordHash || "",
          password: control.admin.password || ""
        };
      }
      const custom = JSON.parse(localStorage.getItem("qrMenu.v2.adminCredentials") || "{}");
      if (custom.username && (custom.passwordHash || custom.password)) {
        return custom;
      }
    } catch {
      // fallback
    }
    return { username: "", passwordHash: "", password: "" };
  }

  function getCachedSuperCreds() {
    try {
      const raw = localStorage.getItem(SUPER_HASH_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.username && parsed.passwordHash) {
        return parsed;
      }
    } catch {
      // ignore
    }
    return null;
  }

  function cacheSuperCreds(username, passwordHash) {
    if (!username || !passwordHash) return;
    try {
      localStorage.setItem(
        SUPER_HASH_CACHE_KEY,
        JSON.stringify({ username: String(username).trim(), passwordHash: String(passwordHash).toLowerCase() })
      );
    } catch {
      // ignore
    }
  }

  function getLockoutState() {
    try {
      const raw = localStorage.getItem(LOGIN_ATTEMPTS_KEY);
      if (!raw) return { locked: false, remainingMs: 0, count: 0 };
      const data = JSON.parse(raw);
      const count = Number(data && data.count) || 0;
      const lockedUntil = Number(data && data.lockedUntil) || 0;
      const now = Date.now();
      if (lockedUntil > now) {
        return { locked: true, remainingMs: lockedUntil - now, count };
      }
      if (lockedUntil > 0 && lockedUntil <= now) {
        localStorage.removeItem(LOGIN_ATTEMPTS_KEY);
        return { locked: false, remainingMs: 0, count: 0 };
      }
      return { locked: false, remainingMs: 0, count };
    } catch {
      return { locked: false, remainingMs: 0, count: 0 };
    }
  }

  function recordFailedAttempt() {
    const current = getLockoutState();
    const nextCount = current.count + 1;
    const lockedUntil = nextCount >= MAX_FAILED_ATTEMPTS ? Date.now() + LOCKOUT_DURATION_MS : 0;
    try {
      localStorage.setItem(LOGIN_ATTEMPTS_KEY, JSON.stringify({ count: nextCount, lockedUntil }));
    } catch {
      // ignore
    }
    return {
      locked: lockedUntil > 0,
      remainingMs: lockedUntil > 0 ? LOCKOUT_DURATION_MS : 0,
      count: nextCount
    };
  }

  function clearFailedAttempts() {
    try {
      localStorage.removeItem(LOGIN_ATTEMPTS_KEY);
    } catch {
      // ignore
    }
  }

  function clearSessionStorage() {
    sessionStorage.removeItem(CURRENT_SESSION_KEY);
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    sessionStorage.removeItem(SUPER_SESSION_KEY);
    sessionStorage.removeItem("qrMenu.v2.activeStaffRole");
    localStorage.removeItem(CURRENT_SESSION_KEY);
    localStorage.removeItem(ADMIN_SESSION_KEY);
    localStorage.removeItem(SUPER_SESSION_KEY);
  }

  function getSession() {
    try {
      const sessionRaw = sessionStorage.getItem(CURRENT_SESSION_KEY) || localStorage.getItem(CURRENT_SESSION_KEY);
      if (sessionRaw) {
        const parsed = JSON.parse(sessionRaw);
        const lastActive = Number(parsed && parsed.lastActivityAt) || new Date(parsed.loggedInAt || 0).getTime();
        if (lastActive && (Date.now() - lastActive > SESSION_TIMEOUT_MS)) {
          clearSessionStorage();
          return null;
        }
        return parsed;
      }
    } catch {
      return null;
    }
    return null;
  }

  function touchSession() {
    const session = getSession();
    if (!session) return null;
    const updated = { ...session, lastActivityAt: Date.now() };
    const isSuper = updated.role === "superadmin";
    const remember = Boolean(localStorage.getItem(CURRENT_SESSION_KEY));
    persistSession(updated, isSuper, remember);
    return updated;
  }

  function persistSession(session, isSuper, remember) {
    const activeKey = isSuper ? SUPER_SESSION_KEY : ADMIN_SESSION_KEY;
    const inactiveKey = isSuper ? ADMIN_SESSION_KEY : SUPER_SESSION_KEY;
    sessionStorage.removeItem("qrMenu.v2.activeStaffRole");
    sessionStorage.setItem(CURRENT_SESSION_KEY, JSON.stringify(session));
    sessionStorage.setItem(activeKey, "1");
    sessionStorage.removeItem(inactiveKey);
    if (remember) {
      localStorage.setItem(CURRENT_SESSION_KEY, JSON.stringify(session));
      localStorage.setItem(activeKey, "1");
      localStorage.removeItem(inactiveKey);
    }
  }

  async function verifySuperAdminWithSupabase(username, password) {
    if (typeof supabaseClient === "undefined" || !supabaseClient) {
      return { reachable: false, ok: false };
    }
    try {
      const { data, error } = await supabaseClient.rpc("super_admin_login_ok", {
        p_username: username,
        p_password: password
      });
      if (error) {
        return { reachable: false, ok: false, error };
      }
      return { reachable: true, ok: data === true };
    } catch (error) {
      return { reachable: false, ok: false, error };
    }
  }

  async function login(username, password, remember = true) {
    const lockState = getLockoutState();
    if (lockState.locked) {
      return {
        success: false,
        locked: true,
        remainingMs: lockState.remainingMs,
        message: "Too many failed login attempts. Please wait before trying again."
      };
    }

    const u = String(username || "").trim();
    const p = String(password || "");
    if (!u || !p) {
      return { success: false, message: "Username and password are required." };
    }

    const inputHash = await sha256Hex(p);

    // 1. Check Super Admin credentials via Supabase RPC (SHA-256 verified inside Postgres)
    const remote = await verifySuperAdminWithSupabase(u, p);
    let isSuperMatch = false;

    if (remote.reachable) {
      isSuperMatch = remote.ok;
      if (isSuperMatch && inputHash) {
        cacheSuperCreds(u, inputHash);
      }
    } else {
      // Offline-only fallback using SHA-256 hash cached from a prior verified login
      const cached = getCachedSuperCreds();
      if (cached && inputHash && u.toLowerCase() === cached.username.toLowerCase() && inputHash === cached.passwordHash) {
        isSuperMatch = true;
      }
    }

    if (isSuperMatch) {
      clearFailedAttempts();
      const session = {
        role: "superadmin",
        username: u,
        loggedInAt: new Date().toISOString(),
        lastActivityAt: Date.now()
      };
      persistSession(session, true, remember);
      return { success: true, role: "superadmin" };
    }

    // 2. Check registered restaurants in DB (SHA-256 hash comparison only)
    const dbObj = (typeof window !== "undefined" && window.DB) ? window.DB : (typeof global !== "undefined" && global.DB ? global.DB : null);
    if (dbObj) {
      if (typeof dbObj.syncRestaurantsFromSupabase === "function") {
        await dbObj.syncRestaurantsFromSupabase().catch(() => {});
      }
      if (typeof dbObj.getRestaurants === "function") {
        const restaurants = dbObj.getRestaurants();
        const matchedRest = restaurants.find((r) => {
          if (String(r.adminUsername || "").trim().toLowerCase() !== u.toLowerCase()) return false;
          if (r.adminPasswordHash && inputHash) {
            return String(r.adminPasswordHash).toLowerCase() === inputHash;
          }
          return false;
        });

        if (matchedRest) {
          if (matchedRest.disabled || matchedRest.status === "Disabled") {
            return { success: false, message: "This restaurant account has been disabled. Please contact Super Admin." };
          }
          clearFailedAttempts();
          const session = {
            role: "admin",
            username: matchedRest.adminUsername,
            restaurantId: matchedRest.id,
            restaurantName: matchedRest.restaurantName,
            loggedInAt: new Date().toISOString(),
            lastActivityAt: Date.now()
          };
          persistSession(session, false, remember);
          return { success: true, role: "admin", restaurant: matchedRest };
        }
      }
    }

    // 3. Check stored Restaurant Admin override credentials (SHA-256 hash comparison only)
    const adminCreds = getStoredAdminCreds();
    const adminMatch =
      adminCreds.username &&
      u.toLowerCase() === String(adminCreds.username).trim().toLowerCase() &&
      Boolean(adminCreds.passwordHash && inputHash && inputHash === String(adminCreds.passwordHash).toLowerCase());

    if (adminMatch) {
      clearFailedAttempts();
      const session = {
        role: "admin",
        username: u,
        restaurantId: "default",
        restaurantName: "Karahi House",
        loggedInAt: new Date().toISOString(),
        lastActivityAt: Date.now()
      };
      persistSession(session, false, remember);
      return { success: true, role: "admin" };
    }

    const failed = recordFailedAttempt();
    if (failed.locked) {
      return {
        success: false,
        locked: true,
        remainingMs: failed.remainingMs,
        message: "Too many failed login attempts. Login locked for 5 minutes."
      };
    }

    const remainingAttempts = Math.max(0, MAX_FAILED_ATTEMPTS - failed.count);
    return {
      success: false,
      remainingAttempts,
      message: `Wrong username or password (${remainingAttempts} attempt${remainingAttempts === 1 ? "" : "s"} left)`
    };
  }

  async function updateSuperAdminCredentials(currentPassword, newUsername, newPassword) {
    const session = getSession();
    if (!session || session.role !== "superadmin") {
      throw new Error("Unauthorized: Only Super Admin can change these credentials.");
    }
    if (typeof supabaseClient === "undefined" || !supabaseClient) {
      throw new Error("Supabase client is not configured.");
    }

    const currentPass = String(currentPassword || "");
    const nextUser = String(newUsername || "").trim() || session.username;
    const nextPass = String(newPassword || "");

    if (!currentPass) {
      throw new Error("Current password is required.");
    }
    if (nextPass && nextPass.length < 8) {
      throw new Error("New password must be at least 8 characters.");
    }

    const { data, error } = await supabaseClient.rpc("super_admin_login_change", {
      p_username: session.username,
      p_current_password: currentPass,
      p_new_username: nextUser,
      p_new_password: nextPass || ""
    });

    if (error) {
      throw new Error(error.message || "Failed to update Super Admin credentials.");
    }
    if (data !== true) {
      throw new Error("Current password is incorrect.");
    }

    const nextHash = await sha256Hex(nextPass || currentPass);
    if (nextHash) {
      cacheSuperCreds(nextUser, nextHash);
    }

    const updatedSession = { ...session, username: nextUser };
    const remember = Boolean(localStorage.getItem(CURRENT_SESSION_KEY));
    persistSession(updatedSession, true, remember);

    return { success: true, username: nextUser };
  }

  function logout() {
    sessionStorage.removeItem(CURRENT_SESSION_KEY);
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    sessionStorage.removeItem(SUPER_SESSION_KEY);
    localStorage.removeItem(CURRENT_SESSION_KEY);
    localStorage.removeItem(ADMIN_SESSION_KEY);
    localStorage.removeItem(SUPER_SESSION_KEY);
    window.location.replace("login.html");
  }

  async function updateAdminCredentials(newUsername, newPassword, restaurantId = null) {
    const session = getSession();
    if (!session || session.role !== "superadmin") {
      throw new Error("Unauthorized: Only Super Admin can change credentials.");
    }
    if (!newUsername || String(newPassword || "").length < 8) {
      throw new Error("Password must be at least 8 characters.");
    }

    const passwordHash = await sha256Hex(String(newPassword));
    const next = {
      username: String(newUsername).trim(),
      passwordHash
    };

    if (restaurantId && restaurantId !== "default") {
      const dbObj = (typeof window !== "undefined" && window.DB) ? window.DB : (typeof global !== "undefined" && global.DB ? global.DB : null);
      if (dbObj && typeof dbObj.updateRestaurant === "function") {
        dbObj.updateRestaurant(restaurantId, {
          adminUsername: next.username,
          adminPasswordHash: next.passwordHash
        });
        return true;
      }
    }

    localStorage.setItem("qrMenu.v2.adminCredentials", JSON.stringify(next));

    try {
      const control = JSON.parse(localStorage.getItem("qrMenu.v2.control") || "{}");
      control.admin = {
        username: next.username,
        passwordHash: next.passwordHash
      };
      localStorage.setItem("qrMenu.v2.control", JSON.stringify(control));
    } catch (e) {
      console.error("Failed to update control key:", e);
    }

    return true;
  }

  function isSuperAdmin() {
    const session = getSession();
    return Boolean(session && session.role === "superadmin");
  }

  function requireAuth() {
    const session = getSession();
    if (!session || !session.role) {
      window.location.replace("login.html");
      return null;
    }
    return session;
  }

  window.Auth = {
    login,
    logout,
    getSession,
    touchSession,
    getLockoutState,
    isSuperAdmin,
    requireAuth,
    updateAdminCredentials,
    updateSuperAdminCredentials,
    getStoredAdminCreds,
    sha256Hex
  };
})();
