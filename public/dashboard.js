/************************************************
 * Vitaran - FINAL PRO DASHBOARD (PRODUCTION) V7.0
 * FIX: Hoisting issues, Stats Logic, and Plan Defaulting
 ************************************************/

console.log("🔥🔥🔥 JS FILE V7.0 LOADED 🔥🔥🔥");

// --- 1. GLOBALS & CONFIG (DECLARED FIRST TO PREVENT REFERENCE ERRORS) ---
const PLATFORM_CONFIG = {
    ecommerce: ["Amazon", "Flipkart", "Meesho", "Myntra"],
    food: ["Swiggy", "Zomato"],
    grocery: ["Zepto", "Instamart", "Blinkit"],
    all: ["Amazon", "Flipkart", "Meesho", "Myntra", "Swiggy", "Zomato", "Zepto", "Instamart", "Blinkit"]
};

let currentPlan = null;
let currentFilter = null;
let currentStatsFilter = "all";
let map;
let markers = [];
let routeLine;
let currentStep = "pickup";
let activeToast = null;

// --- 2. STATS SYSTEM (RESTRUCTURED FOR LOCAL-FIRST UPDATES) ---
let statsByCategory = JSON.parse(localStorage.getItem('vitaran_stats')) || {
    all: { totalOrders: 0, active: 0, completed: 0, earnings: 0 },
    ecommerce: { totalOrders: 0, active: 0, completed: 0, earnings: 0 },
    food: { totalOrders: 0, active: 0, completed: 0, earnings: 0 },
    grocery: { totalOrders: 0, active: 0, completed: 0, earnings: 0 }
};

/**
 * FIX 1: Defined after PLATFORM_CONFIG to prevent ReferenceError
 * Updates both category-specific and global 'all' stats.
 */
function updateLocalStats(platform, action, profit = 0) {
    let category = "all";
    if (PLATFORM_CONFIG.food.includes(platform)) category = "food";
    else if (PLATFORM_CONFIG.grocery.includes(platform)) category = "grocery";
    else if (PLATFORM_CONFIG.ecommerce.includes(platform)) category = "ecommerce";

    console.log(`📊 Updating Stats | Platform: ${platform} | Category: ${category} | Action: ${action}`);

    const targets = ["all", category];

    targets.forEach(cat => {
        if (action === 'accept') {
            statsByCategory[cat].totalOrders++;
            statsByCategory[cat].active++;
        } else if (action === 'complete') {
            statsByCategory[cat].active = Math.max(0, statsByCategory[cat].active - 1);
            statsByCategory[cat].completed++;
            statsByCategory[cat].earnings += profit;
        }
    });

    localStorage.setItem('vitaran_stats', JSON.stringify(statsByCategory));
    updateStatsUI();
}

function updateStatsUI() {
    const currentStats = statsByCategory[currentStatsFilter] || statsByCategory.all;
    
    // Safety check for UI elements
    const els = {
        total: document.getElementById("stat-total"),
        active: document.getElementById("stat-active"),
        completed: document.getElementById("stat-completed"),
        earnings: document.getElementById("stat-earnings")
    };

    if (els.total) els.total.innerText = currentStats.totalOrders;
    if (els.active) els.active.innerText = currentStats.active;
    if (els.completed) els.completed.innerText = currentStats.completed;
    if (els.earnings) els.earnings.innerText = `₹${currentStats.earnings}`;

    const titles = {
        all: "Dashboard Stats",
        ecommerce: "E-Commerce Stats",
        food: "Food Delivery Stats",
        grocery: "Grocery Delivery Stats"
    };
    const titleEl = document.getElementById("statsTitle");
    if (titleEl) titleEl.innerText = titles[currentStatsFilter] || "Dashboard Stats";
}

/* =========================================
   CORE UI LOGIC
========================================= */

function toggleMenu() { document.getElementById('dropdown').classList.toggle('show'); }

function toggleDarkMode() {
    document.body.classList.toggle('dark');
    const isDark = document.body.classList.contains('dark');
    localStorage.setItem('darkMode', isDark);
    const btn = document.getElementById('darkModeBtn');
    if (btn) btn.innerText = isDark ? '☀️ Light Mode' : '🌙 Dark Mode';
}

function showToast(msg, type = "success") {
    if (activeToast) activeToast.remove();
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.innerText = msg;
    document.body.appendChild(toast);
    activeToast = toast;
    setTimeout(() => toast.classList.add("show"), 50);
    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => { toast.remove(); activeToast = null; }, 300);
    }, 2500);
}

/* =========================================
   PLAN & FILTER LOGIC
========================================= */

function getAllowedPlatforms(plan) {
    if (!plan) return [];
    const p = plan.toLowerCase();
    if (p.includes("all-in-one")) return PLATFORM_CONFIG.all;
    if (p.includes("both")) return [...PLATFORM_CONFIG.food, ...PLATFORM_CONFIG.grocery];
    if (p.includes("food") && p.includes("e-commerce")) return [...PLATFORM_CONFIG.food, ...PLATFORM_CONFIG.ecommerce];
    if (p.includes("grocery") && p.includes("e-commerce")) return [...PLATFORM_CONFIG.grocery, ...PLATFORM_CONFIG.ecommerce];
    if (p.includes("food")) return PLATFORM_CONFIG.food;
    if (p.includes("grocery")) return PLATFORM_CONFIG.grocery;
    if (p.includes("e-commerce") || p.includes("ecommerce")) return PLATFORM_CONFIG.ecommerce;
    return [];
}

function getPlatformsFromFilter(filter) {
    if (filter === "All-in-One") return PLATFORM_CONFIG.all;
    if (filter === "E-Commerce") return PLATFORM_CONFIG.ecommerce;
    if (filter === "Food") return PLATFORM_CONFIG.food;
    if (filter === "Grocery") return PLATFORM_CONFIG.grocery;
    if (filter === "Both") return [...PLATFORM_CONFIG.food, ...PLATFORM_CONFIG.grocery];
    return PLATFORM_CONFIG.all;
}

/**
 * FIX 3: Default filter logic for "Both" plan
 */
function initFilterButtons() {
    const subPlanRow = document.getElementById('subPlanFilters');
    const planLower = (currentPlan || "").toLowerCase();

    // Default Filter Logic
    if (planLower.includes("all-in-one")) {
        currentFilter = "All-in-One";
    } else if (planLower.includes("both")) {
        currentFilter = "Both"; // FIX: Set to Both instead of Food
        subPlanRow.style.display = "flex";
        renderSubFilters();
    } else if (planLower.includes("food") || planLower.includes("grocery")) {
        currentFilter = planLower.includes("food") ? "Food" : "Grocery";
        subPlanRow.style.display = "flex";
        renderSubFilters();
    } else {
        currentFilter = "E-Commerce";
    }

    document.querySelectorAll('.main-plans.filter-btn').forEach(btn => {
        btn.onclick = () => handleMainFilter(btn.dataset.plan);
    });

    updateFilterUI();
}

function handleMainFilter(plan) {
    const subPlanRow = document.getElementById('subPlanFilters');
    if (plan === "Quick Commerce") {
        subPlanRow.style.display = "flex";
        currentFilter = currentPlan.toLowerCase().includes("both") ? "Both" : "Food";
        renderSubFilters();
    } else {
        subPlanRow.style.display = "none";
        currentFilter = plan;
    }
    updateFilterUI();
    initDashboard();
}

function handleSubFilter(sub) {
    currentFilter = sub;
    updateFilterUI();
    initDashboard();
}

function renderSubFilters() {
    const subPlanRow = document.getElementById('subPlanFilters');
    if (!subPlanRow) return;
    subPlanRow.innerHTML = `
        <button class="filter-btn ${currentFilter === 'Food' ? 'active' : ''}" onclick="handleSubFilter('Food')">Food</button>
        <button class="filter-btn ${currentFilter === 'Grocery' ? 'active' : ''}" onclick="handleSubFilter('Grocery')">Grocery</button>
        <button class="filter-btn ${currentFilter === 'Both' ? 'active' : ''}" onclick="handleSubFilter('Both')">Both</button>
    `;
}

function updateFilterUI() {
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.plan === currentFilter || btn.innerText === currentFilter) btn.classList.add('active');
        if (btn.dataset.plan === "Quick Commerce" && ["Food", "Grocery", "Both"].includes(currentFilter)) btn.classList.add('active');
    });
}

/* =========================================
   DASHBOARD & ORDER LOGIC
========================================= */

function initDashboard() {
    const tbody = document.getElementById("ordersTableBody");
    if (!tbody) return;
    tbody.innerHTML = "";

    const allowed = getAllowedPlatforms(currentPlan);
    const filterList = getPlatformsFromFilter(currentFilter);

    // Generate Mock Orders
    let orders = [];
    for (let i = 0; i < 15; i++) {
        const platform = filterList[Math.floor(Math.random() * filterList.length)];
        const profit = Math.floor(Math.random() * 80 + 15);
        orders.push({
            platform,
            id: Math.floor(Math.random() * 8999 + 1000),
            amount: Math.floor(Math.random() * 500 + 100),
            km: (Math.random() * 5 + 1).toFixed(1),
            profit,
            isAllowed: allowed.includes(platform)
        });
    }

    orders.sort((a, b) => b.profit - a.profit).forEach(o => {
        const tr = document.createElement("tr");
        const isLocked = !o.isAllowed;
        tr.innerHTML = `
            <td><img src="/logos/${o.platform.toLowerCase()}.png" onerror="this.src='/logos/default.png'" style="width:24px;margin-right:8px">${o.platform}</td>
            <td>#VT${o.id}</td>
            <td>COD</td>
            <td>₹${o.amount}</td>
            <td>${o.km} KM</td>
            <td class="${o.profit > 40 ? 'green' : ''}">₹${o.profit}</td>
            <td><button class="btn accept">${isLocked ? 'Upgrade' : 'Accept'}</button></td>
        `;
        tr.querySelector('button').onclick = () => {
            if (isLocked) {
                showToast("Upgrade required for " + o.platform, "error");
            } else {
                acceptOrder(o.km, o.profit, o.platform);
            }
        };
        tbody.appendChild(tr);
    });
}

async function acceptOrder(km, profit, platform) {
    console.log("🔥 Order Accepted:", platform);
    localStorage.setItem("currentOrderProfit", profit);
    localStorage.setItem("currentOrderPlatform", platform);

    // FIX 2: Local stats update called immediately
    updateLocalStats(platform, 'accept');

    document.getElementById("mapContainer").classList.add("map-full");
    document.getElementById("ordersCard").style.display = "none";
    document.getElementById("actionBar").style.display = "flex";
    
    initMap(); // Ensure map is ready
    showToast(`Order Accepted: ${platform}`);
}

function initActionFlow() {
    document.getElementById("payBtn").onclick = async () => {
        const profit = parseInt(localStorage.getItem("currentOrderProfit") || "0");
        const platform = localStorage.getItem("currentOrderPlatform") || "";

        // FIX 2: Complete action updates earnings
        updateLocalStats(platform, 'complete', profit);
        
        showToast("Payment Processed! 💰");
        setTimeout(() => location.reload(), 1200);
    };
    
    // Setup camera buttons
    document.getElementById("pickupBtn").onclick = () => openCamera("pickup");
    document.getElementById("dropBtn").onclick = () => openCamera("drop");
}

/* =========================================
   INITIALIZATION
========================================= */

document.addEventListener("DOMContentLoaded", async () => {
    updateStatsUI();
    initActionFlow();

    const token = localStorage.getItem("token");
    if (!token) { window.location.href = "login.html"; return; }

    try {
        const res = await fetch('/api/auth/me', {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token })
        });
        const data = await res.json();
        const user = data.user || data;
        
        currentPlan = user.plan || "None";
        document.getElementById("planBadge").innerText = currentPlan + " Active";

        initFilterButtons();
        initDashboard();
        
        // Stats Filter Dropdown
        const sf = document.getElementById('statsFilter');
        if(sf) sf.onchange = (e) => {
            currentStatsFilter = e.target.value;
            updateStatsUI();
        };

    } catch (err) {
        console.error("Auth Error:", err);
        window.location.href = "login.html";
    }
});

// Helper for map (Leaflet)
function initMap() {
    if (map) return;
    map = L.map('map').setView([28.6139, 77.2090], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
}

function openCamera(step) {
    showToast(`${step === 'pickup' ? 'Items Picked' : 'Items Delivered'}!`);
    if(step === 'pickup') {
        document.getElementById("pickupBtn").style.display = "none";
        document.getElementById("dropBtn").style.display = "inline-block";
    } else {
        document.getElementById("dropBtn").style.display = "none";
        document.getElementById("payBtn").style.display = "inline-block";
    }
}