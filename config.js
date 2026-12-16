/* ============================================================
   KhanaScan - Global Configuration
   ------------------------------------------------------------
   No demo restaurant is bundled. Each restaurant is created in
   Super Admin and loaded from the cloud/local registry via its
   QR link (?r=<restaurant-id>). Without a restaurant link the
   menu page shows an empty state instead of a sample menu.
   ============================================================ */

const CONFIG = {
  restaurant: {
    name: "KhanaScan",
    ownerName: "",
    phone: "",
    whatsappNumber: "",
    city: "",
    address: "",
    logo: "favicon.png",
    tableCount: 12,
    openingTiming: "",
    paymentNote: "Payment cash table par receive hogi.",
  },

  admin: {
    username: "",
    password: "",
  },

  superAdmin: {
    username: "",
    password: "",
  },

  plan: {
    type: "Standard",
    startDate: "2026-12-07",
    expiryDate: "2027-12-07",
    status: "Paid",
  },

  categories: [
    "Karahi & Handi",
    "BBQ",
    "Biryani & Rice",
    "Fast Food",
    "Desi",
    "Chinese",
    "Drinks",
    "Desserts",
  ],

  menu: [],

  deals: [],

  copy: {
    searchPlaceholder: "Dish search karein...",
    cartTitle: "Aap ka Order",
    orderButton: "Order Place Karein",
    orderConfirmed: "Order confirm ho gaya!",
    modeDineIn: "Table Par",
    modeTakeaway: "Take Away",
  },

  storage: {
    prefix: "qrMenu.v2",
    keys: {
      menu: "menu",
      categories: "categories",
      orders: "orders",
      settings: "settings",
      adminSession: "adminSession",
      superAdminSession: "superAdminSession",
    },
  },
};

const sampleMenuItems = CONFIG.menu;
const sampleCategories = CONFIG.categories;
