// ==========================================
// 🚀 Yam Trading Mini App JS Application
// ==========================================

// Initialize Telegram Web App SDK
const tg = window.Telegram ? window.Telegram.WebApp : null;

if (tg) {
  tg.ready();
  tg.expand(); // Opens the webview to full height immediately
  // Set theme background colors
  document.body.classList.add('telegram-theme');
}

// Fallback Product Catalog (Directly from your images)
const FALLBACK_PRODUCTS = [
  // Spices & Grains
  { id: "sg_1", category: "spices_and_grains", name: "ምጥን ሽሮ", price: 400.0, unit: "ኪ.ግ" },
  { id: "sg_2", category: "spices_and_grains", name: "በርበሬ", price: 1400.0, unit: "ኪ.ግ" },
  { id: "sg_3", category: "spices_and_grains", name: "ሚጥሚጣ", price: 1300.0, unit: "ኪ.ግ" },
  { id: "sg_4", category: "spices_and_grains", name: "ነጭ ሽንኩርት", price: 350.0, unit: "ኪ.ግ" },
  { id: "sg_5", category: "spices_and_grains", name: "አጃ", price: 400.0, unit: "ኪ.ግ" },
  { id: "sg_6", category: "spices_and_grains", name: "በሶ", price: 350.0, unit: "ኪ.ግ" },
  { id: "sg_7", category: "spices_and_grains", name: "የገብስ እህል", price: 400.0, unit: "ኪ.ግ" },
  // Groceries
  { id: "gr_1", category: "groceries", name: "አተር ክክ የሀገር ውስጥ", price: 210.0, unit: "ኪ.ግ" },
  { id: "gr_2", category: "groceries", name: "ድፍን ምስር የሀገር ውስጥ", price: 370.0, unit: "ኪ.ግ" },
  { id: "gr_3", category: "groceries", name: "ሽንብራ (የእጅ)", price: 300.0, unit: "ኪ.ግ" },
  { id: "gr_4", category: "groceries", name: "ጨው (የአዮዲን)", price: 55.0, unit: "1 ኪ.ግ" },
  { id: "gr_5", category: "groceries", name: "በስሙቲ", price: 385.0, unit: "5 ኪ.ግ" },
  { id: "gr_6", category: "groceries", name: "ውሻውሽ ሻይ ቅጠል", price: 60.0, unit: "ፓኬት" },
  { id: "gr_7", category: "groceries", name: "ሙካረሽ", price: 180.0, unit: "ኪ.ግ" },
  { id: "gr_8", category: "groceries", name: "ስኳር", price: 200.0, unit: "ኪ.ግ" },
  { id: "gr_9", category: "groceries", name: "ምስር ክክ የሀገር ውስጥ", price: 380.0, unit: "ኪ.ግ" },
  { id: "gr_10", category: "groceries", name: "ፎርኖ ዱቄት /1ኛ ደረጃ/", price: 135.0, unit: "ኪ.ግ" },
  { id: "gr_11", category: "groceries", name: "ፓስታ ፕሪማ", price: 130.0, unit: "ፓኬት" }
];

let products = [...FALLBACK_PRODUCTS];
let cart = {}; // key: productId, value: quantity

// Configuration Constants
const FREE_SHIPPING_THRESHOLD = 4000.0;
const FLAT_DELIVERY_FEE = 150.0;

// Google Sheet URL (Can be set in index.html dynamically or modified here)
// Set this to your CSV export link: e.g. "https://docs.google.com/spreadsheets/d/e/2PACX-1v.../pub?output=csv"
const GOOGLE_SHEET_CSV_URL = ""; 

// DOM Elements
const productsGrid = document.getElementById('products-grid');
const loadingSpinner = document.getElementById('loading-spinner');
const noResults = document.getElementById('no-results');
const searchInput = document.getElementById('search-input');
const categoryTabs = document.getElementById('category-tabs');
const floatingCartBar = document.getElementById('floating-cart-bar');
const cartCountBadge = document.getElementById('cart-count-badge');
const cartTotalPreview = document.getElementById('cart-total-preview');
const openCartBtn = document.getElementById('open-cart-btn');

// Drawer Elements
const cartDrawerOverlay = document.getElementById('cart-drawer-overlay');
const closeCartBtn = document.getElementById('close-cart-btn');
const cartItemsList = document.getElementById('cart-items-list');
const deliveryStatusText = document.getElementById('delivery-status-text');
const deliveryProgressPercent = document.getElementById('delivery-progress-percent');
const deliveryProgressBar = document.getElementById('delivery-progress-bar');
const cartSubtotal = document.getElementById('cart-subtotal');
const cartDeliveryCost = document.getElementById('cart-delivery-cost');
const cartTotalFinal = document.getElementById('cart-total-final');
const submitOrderBtn = document.getElementById('submit-order-btn');

// Input fields
const customerNameInput = document.getElementById('customer-name');
const customerPhoneInput = document.getElementById('customer-phone');
const customerOfficeInput = document.getElementById('customer-office');
const customerCreditCheckbox = document.getElementById('customer-credit');

// State Variables
let currentCategory = 'all';
let searchQuery = '';

// Initialize Shop
window.addEventListener('DOMContentLoaded', () => {
  fetchProducts();
  setupEventListeners();
  prefillTelegramUserInfo();
});

// Auto-fill client details from Telegram SDK if available
function prefillTelegramUserInfo() {
  if (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) {
    const user = tg.initDataUnsafe.user;
    let fullName = "";
    if (user.first_name) fullName += user.first_name;
    if (user.last_name) fullName += " " + user.last_name;
    customerNameInput.value = fullName.trim();
  }
}

// Fetch products from Google Sheets or load fallback
async function fetchProducts() {
  if (!GOOGLE_SHEET_CSV_URL) {
    // No URL set, render fallbacks immediately
    renderCatalog();
    return;
  }

  try {
    const response = await fetch(GOOGLE_SHEET_CSV_URL);
    if (!response.ok) throw new Error("Fetch failed");
    
    const csvData = await response.text();
    const parsedProducts = parseCSV(csvData);
    if (parsedProducts.length > 0) {
      products = parsedProducts;
    }
  } catch (error) {
    console.warn("Failed to load Google Sheets. Falling back to local data.", error);
  } finally {
    renderCatalog();
  }
}

// Parse Google Sheet CSV
function parseCSV(csvText) {
  const lines = csvText.split('\n');
  if (lines.length <= 1) return [];

  // Parse Headers
  const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
  const categoryIdx = headers.indexOf('category');
  const nameIdx = headers.indexOf('name');
  const priceIdx = headers.indexOf('price');
  const unitIdx = headers.indexOf('unit');

  if (nameIdx === -1 || priceIdx === -1) {
    console.error("Invalid CSV headers. Missing 'Name' or 'Price'.");
    return [];
  }

  const items = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    const cols = line.split(',').map(c => c.trim());
    if (cols.length < headers.length) continue;

    const name = cols[nameIdx];
    const price = parseFloat(cols[priceIdx]);
    
    if (!name || isNaN(price)) continue;

    items.push({
      id: `gs_${i}`,
      category: categoryIdx !== -1 ? cols[categoryIdx] : 'groceries',
      name: name,
      price: price,
      unit: unitIdx !== -1 ? cols[unitIdx] : 'ኪ.ግ'
    });
  }
  return items;
}

// Event Listeners setup
function setupEventListeners() {
  // Search
  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value.toLowerCase().trim();
    renderCatalog();
  });

  // Category Tabs
  categoryTabs.addEventListener('click', (e) => {
    if (e.target.classList.contains('tab-btn')) {
      document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
      e.target.classList.add('active');
      currentCategory = e.target.dataset.category;
      renderCatalog();
    }
  });

  // Drawer Opening/Closing
  openCartBtn.addEventListener('click', openCartDrawer);
  closeCartBtn.addEventListener('click', closeCartDrawer);
  cartDrawerOverlay.addEventListener('click', (e) => {
    if (e.target === cartDrawerOverlay) closeCartDrawer();
  });

  // Submit Order
  submitOrderBtn.addEventListener('click', processCheckout);
}

// Render Products Grid
function renderCatalog() {
  loadingSpinner.style.display = 'none';
  
  const filtered = products.filter(p => {
    const matchesCategory = currentCategory === 'all' || p.category === currentCategory;
    const matchesSearch = p.name.toLowerCase().includes(searchQuery);
    return matchesCategory && matchesSearch;
  });

  if (filtered.length === 0) {
    productsGrid.style.display = 'none';
    noResults.style.display = 'block';
  } else {
    noResults.style.display = 'none';
    productsGrid.style.display = 'grid';
    
    productsGrid.innerHTML = filtered.map(p => {
      const qtyInCart = cart[p.id] || 0;
      
      const actionButton = qtyInCart === 0 
        ? `<button class="add-btn" onclick="addToCart('${p.id}')">አክል (Add)</button>`
        : `<div class="counter-control">
             <button class="counter-btn" onclick="changeQuantity('${p.id}', -1)">-</button>
             <span class="counter-value">${qtyInCart}</span>
             <button class="counter-btn" onclick="changeQuantity('${p.id}', 1)">+</button>
           </div>`;

      return `
        <div class="product-card">
          <div class="product-info">
            <h3>${p.name}</h3>
            <span class="product-unit">ስፍር፦ ${p.unit}</span>
          </div>
          <div class="product-pricing">
            <span class="product-price">${p.price.toFixed(2)} ብር</span>
            ${actionButton}
          </div>
        </div>
      `;
    }).join('');
  }
}

// Cart Actions (Exposed to Global window context for inline onclick handlers)
window.addToCart = function(productId) {
  cart[productId] = 1;
  updateCartUI();
  renderCatalog();
};

window.changeQuantity = function(productId, delta) {
  const currentQty = cart[productId] || 0;
  const newQty = currentQty + delta;
  
  if (newQty <= 0) {
    delete cart[productId];
  } else {
    cart[productId] = newQty;
  }
  
  updateCartUI();
  renderCatalog();
};

// Calculate Cart Math & Update Badges
function updateCartUI() {
  let totalCount = 0;
  let subtotalPrice = 0;

  Object.keys(cart).forEach(id => {
    const qty = cart[id];
    const product = products.find(p => p.id === id);
    if (product) {
      totalCount += qty;
      subtotalPrice += (product.price * qty);
    }
  });

  // Toggle bottom bar visibility
  if (totalCount > 0) {
    floatingCartBar.style.display = 'flex';
    cartCountBadge.innerText = totalCount;
    cartTotalPreview.innerText = `${subtotalPrice.toFixed(2)} ብር`;
  } else {
    floatingCartBar.style.display = 'none';
    closeCartDrawer();
  }

  // Update Drawer Figures
  cartSubtotal.innerText = `${subtotalPrice.toFixed(2)} ብር`;
  
  // Delivery Fee Calculation
  let deliveryFee = FLAT_DELIVERY_FEE;
  if (subtotalPrice >= FREE_SHIPPING_THRESHOLD) {
    deliveryFee = 0;
    cartDeliveryCost.innerText = "በነጻ (Free)";
    cartDeliveryCost.style.color = "#10b981"; // Green color
    deliveryStatusText.innerText = "🎉 እንኳን ደስ አለዎት! ነጻ ማጓጓዣ አግኝተዋል";
    deliveryProgressPercent.innerText = "100%";
    deliveryProgressBar.style.width = "100%";
  } else {
    cartDeliveryCost.innerText = `${deliveryFee.toFixed(2)} ብር`;
    cartDeliveryCost.style.color = "";
    
    // Progress calculation
    const progress = Math.min((subtotalPrice / FREE_SHIPPING_THRESHOLD) * 100, 100);
    const remaining = FREE_SHIPPING_THRESHOLD - subtotalPrice;
    deliveryStatusText.innerText = `ለነጻ ማጓጓዣ ${remaining.toFixed(0)} ብር የሚሆን ምርት ይጨምሩ`;
    deliveryProgressPercent.innerText = `${progress.toFixed(0)}%`;
    deliveryProgressBar.style.width = `${progress}%`;
  }

  const finalTotal = subtotalPrice + deliveryFee;
  cartTotalFinal.innerText = `${finalTotal.toFixed(2)} ብር`;
}

// Drawer management
function openCartDrawer() {
  cartDrawerOverlay.classList.add('active');
  renderCartDrawerItems();
}

function closeCartDrawer() {
  cartDrawerOverlay.classList.remove('active');
}

// Render dynamic cart drawer lines
function renderCartDrawerItems() {
  cartItemsList.innerHTML = Object.keys(cart).map(id => {
    const qty = cart[id];
    const product = products.find(p => p.id === id);
    if (!product) return '';

    const rowTotal = product.price * qty;

    return `
      <div class="cart-item-row">
        <div class="cart-item-details">
          <h4>${product.name}</h4>
          <span>${product.price.toFixed(2)} ብር x ${qty} ${product.unit}</span>
        </div>
        <div class="counter-control">
          <button class="counter-btn" onclick="changeQuantity('${product.id}', -1)">-</button>
          <span class="counter-value">${qty}</span>
          <button class="counter-btn" onclick="changeQuantity('${product.id}', 1)">+</button>
        </div>
      </div>
    `;
  }).join('');
}

// Perform checkout & transmit payload to Telegram Bot
function processCheckout() {
  const name = customerNameInput.value.trim();
  const phone = customerPhoneInput.value.trim();
  const office = customerOfficeInput.value.trim();
  const requestCredit = customerCreditCheckbox.checked;

  if (!name || !phone || !office) {
    if (tg) {
      tg.showAlert("እባክዎ የማድረሻ መረጃዎችን በሙሉ በትክክል ይሙሉ! (Please fill in all delivery details)");
    } else {
      alert("እባክዎ የማድረሻ መረጃዎችን በሙሉ በትክክል ይሙሉ!");
    }
    return;
  }

  // Compile cart array
  const orderItems = [];
  let subtotal = 0;
  Object.keys(cart).forEach(id => {
    const qty = cart[id];
    const product = products.find(p => p.id === id);
    if (product) {
      const itemTotal = product.price * qty;
      subtotal += itemTotal;
      orderItems.push({
        name: product.name,
        qty: qty,
        unit: product.unit,
        price: product.price,
        total: itemTotal
      });
    }
  });

  const deliveryFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_DELIVERY_FEE;
  const grandTotal = subtotal + deliveryFee;

  // Build Payload JSON
  const orderData = {
    customer: {
      name: name,
      phone: phone,
      office: office,
      credit: requestCredit
    },
    items: orderItems,
    totals: {
      subtotal: subtotal,
      delivery: deliveryFee,
      total: grandTotal
    }
  };

  // Transmit payload via SDK
  if (tg) {
    tg.sendData(JSON.stringify(orderData));
  } else {
    // Fallback if testing in web browser outside Telegram
    console.log("Order Data Payload Sent to Telegram:", orderData);
    alert("የሙከራ ትዕዛዝዎ በተሳካ ሁኔታ ተመዝግቧል! (Test checkout payload logged to console)");
  }
}
