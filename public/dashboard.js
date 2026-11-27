/************************************************
 * Vitaran - FINAL PRO DASHBOARD (PRODUCTION) V7.5
 * FIX: Handle food-ecommerce & grocery-ecommerce plans
 ************************************************/

console.time('PageLoad');

// Remove console.logs for production
// console.log("🔥🔥🔥 JS FILE V7.5 LOADED 🔥🔥🔥");

let currentPlan = null;
let currentFilter = null;
let currentStatsFilter = "all";
let map;
let markers = [];
let routeLine;
let currentStep = "pickup";
let activeToast = null;
let currentUserId = null; // 🔥 NEW: User-specific data storage

/* =========================================
   🔥 NEW: HIDE PROFILE NOTICE FUNCTION
========================================= */

function hideProfileNotice() {
    const profileNotice = document.getElementById("profileNotice");
    if (profileNotice) {
        profileNotice.style.display = "none";
    }
}

/* =========================================
   🔥 3-DASH MENU + DARK MODE SYSTEM
========================================= */

function toggleMenu() {
  document.getElementById('dropdown').classList.toggle('show');
}

function toggleDarkMode() {
  document.body.classList.toggle('dark');
  const isDark = document.body.classList.contains('dark');
  localStorage.setItem('darkMode', isDark);

  const btn = document.getElementById('darkModeBtn');
  if(btn) btn.innerText = isDark ? 'Light mode' : 'Dark mode';
}

window.onclick = function(e) {
  if (!e.target.matches('.user-photo')) {
    const dropdown = document.getElementById('dropdown');
    if(dropdown) dropdown.classList.remove('show');
  }
}

/* =========================================
   CACHED USER FETCH - Performance Optimization
========================================= */

async function getCachedUser(forceRefresh = false) {
    const cachedUser = localStorage.getItem('user');
    const cacheTime = localStorage.getItem('userCacheTime');
    const now = Date.now();

    // Use cache if less than 5 minutes old AND not force refresh
    if (!forceRefresh && cachedUser && cacheTime && (now - cacheTime < 5 * 60 * 1000)) {
        console.log('🔥 Using cached user:', JSON.parse(cachedUser).plan);
        return JSON.parse(cachedUser);
    } else {
        // Fetch fresh and cache it
        console.log('🔥 Fetching fresh user from API, forceRefresh:', forceRefresh);
        const token = localStorage.getItem("token");
        if (!token) throw new Error('No token');

        const res = await fetch('/api/auth/me', {
            method: "POST",
            headers: { "Content-Type":"application/json" },
            body: JSON.stringify({ token })
        });

        if (!res.ok) throw new Error('Auth failed');

        const data = await res.json();
        const user = data.user || data;

        localStorage.setItem('user', JSON.stringify(user));
        localStorage.setItem('userCacheTime', now);
        console.log('🔥 Fresh user cached:', user.plan);

        return user;
    }
}

let stats = {
  totalOrders: 0,
  active: 0,
  completed: 0,
  earnings: 0
};

let statsByCategory = {
  all: { totalOrders: 0, active: 0, completed: 0, earnings: 0 },
  ecommerce: { totalOrders: 0, active: 0, completed: 0, earnings: 0 },
  food: { totalOrders: 0, active: 0, completed: 0, earnings: 0 },
  grocery: { totalOrders: 0, active: 0, completed: 0, earnings: 0 }
};

function saveLocalStats() {
  if (!currentUserId) {
    return;
  }

  try {
    localStorage.setItem(`statsByCategory_${currentUserId}`, JSON.stringify(statsByCategory));
    localStorage.setItem(`stats_${currentUserId}`, JSON.stringify(stats));
  } catch (err) {
    // console.log("🔥 saveLocalStats error:", err);
  }
}

function loadUserLockState() {
  if (!currentUserId) {
    return;
  }

  lastDelivered = localStorage.getItem(`lastDelivered_${currentUserId}`) || "none";
}

function loadDutyStatus() {
  if (!currentUserId) {
    return;
  }

  dutyStatus = localStorage.getItem(`dutyStatus_${currentUserId}`) || 'off';

  // 🔥 FIX: Set default "On Duty" if user has a plan and no saved status
  const savedDutyStatus = localStorage.getItem(`dutyStatus_${currentUserId}`);
  if (!savedDutyStatus && currentPlan && currentPlan!== 'none') {
    dutyStatus = 'on';
    localStorage.setItem(`dutyStatus_${currentUserId}`, 'on');
    console.log('🔥 Setting default On Duty for user with plan:', currentPlan);
  }

  updateDutyButton();
}

function toggleDutyStatus() {
  dutyStatus = dutyStatus === 'on'? 'off' : 'on';
  localStorage.setItem(`dutyStatus_${currentUserId}`, dutyStatus);
  updateDutyButton();
  updateOrdersVisibility();
}

function updateDutyButton() {
  const btn = document.getElementById('dutyToggleBtn');
  if (btn) {
    btn.textContent = dutyStatus === 'on' ? 'On Duty' : 'Off Duty';
    btn.classList.toggle('on-duty', dutyStatus === 'on');
  }

  const chip = document.getElementById('dutyChip');
  if (chip) {
    chip.innerHTML = dutyStatus === 'on'
      ? '<span class="dot-live"></span> On duty — orders are live'
      : '<span class="dot-live" style="background:var(--bad);animation:none"></span> Off duty — orders paused';
  }
}

function updateOrdersVisibility() {
  const ordersCard = document.getElementById('ordersCard');
  const offDutyMsg = document.getElementById('offDutyMessage');

  if (dutyStatus === 'off') {
    if (ordersCard) ordersCard.style.display = 'none';
    if (offDutyMsg) offDutyMsg.style.display = 'block';
  } else {
    if (ordersCard) ordersCard.style.display = 'block';
    if (offDutyMsg) offDutyMsg.style.display = 'none';
  }
}

async function loadUserStats() {
  if (!currentUserId) {
    return;
  }

  const storedStatsByCategory = localStorage.getItem(`statsByCategory_${currentUserId}`);
  const storedStats = localStorage.getItem(`stats_${currentUserId}`);

  if (storedStatsByCategory) {
    try {
      statsByCategory = JSON.parse(storedStatsByCategory);
    } catch (err) {
      console.warn("🔥 loadUserStats parse error for statsByCategory:", err);
    }
  }

  if (storedStats) {
    try {
      stats = JSON.parse(storedStats);
    } catch (err) {
      console.warn("🔥 loadUserStats parse error for stats:", err);
    }
  }

  if (!statsByCategory.all) {
    statsByCategory.all = { totalOrders: 0, active: 0, completed: 0, earnings: 0 };
  }

  stats = statsByCategory.all || stats;
  updateStatsUI();
}

let statsElements = null; // Cache DOM elements

function updateStatsUI(){
    // Cache elements on first call
    if (!statsElements) {
        statsElements = {
            total: document.getElementById("stat-total"),
            active: document.getElementById("stat-active"),
            completed: document.getElementById("stat-completed"),
            earnings: document.getElementById("stat-earnings"),
            title: document.getElementById("statsTitle")
        };
    }

    const currentStats = statsByCategory[currentStatsFilter] || stats || {};
    statsElements.total.textContent = currentStats.totalOrders || 0;
    statsElements.active.textContent = currentStats.active || 0;
    statsElements.completed.textContent = currentStats.completed || 0;
    statsElements.earnings.textContent = `₹${currentStats.earnings || 0}`;

    const titles = {
        all: "Dashboard Stats",
        ecommerce: "E-Commerce Stats",
        food: "Food Delivery Stats",
        grocery: "Grocery Delivery Stats"
    };
    if (statsElements.title) statsElements.title.textContent = titles[currentStatsFilter] || "Dashboard Stats";
}

/* =========================================
   🔥 NEW: CHECK AND SHOW VERIFY POPUP
========================================= */

function checkAndShowVerifyPopup(user) {
    const hasPlan = user.plan && user.plan!== 'none' && user.plan!== '';
    const isVerified = user.isVerified || user.profileCompleted;

    console.log("🔥 User Plan:", user.plan, "| Has Plan:", hasPlan, "| Is Verified:", isVerified);

    if (!hasPlan ||!isVerified) {
        console.log("🔥 User needs verification - showing popup");
        setTimeout(() => {
            document.getElementById('verifyModal').style.display = 'flex';
            document.body.classList.add('modal-open');
        }, 500);
    }
}

// 🔥 MAIN INIT - FIXED WITH FORCE REFRESH
document.addEventListener("DOMContentLoaded", async () => {
    // console.log("🔥 Dashboard JS V7.5 DOM Loaded");

    if(localStorage.getItem('darkMode') === 'true') {
      document.body.classList.add('dark');
      const btn = document.getElementById('darkModeBtn');
      if(btn) btn.innerText = '☀️ Light Mode';
    }

    updateStatsUI();
    initMap();
    initActionFlow();
    initVerificationUI();
    initStatsFilter();

    const token = localStorage.getItem("token");
    if(!token){
        window.location.href = "login.html";
        return;
    }

    try {
        // 🔥 FIX: Check force refresh flag from subscription
        const forceRefresh = sessionStorage.getItem('forceRefresh') === 'true';
        const newPlan = sessionStorage.getItem('newPlan');

        if (forceRefresh) {
            console.log('🔥 Force refresh detected from upgrade - New plan:', newPlan);
            sessionStorage.removeItem('forceRefresh');
            sessionStorage.removeItem('newPlan');
        }

        const user = await getCachedUser(forceRefresh);
        console.log("🔥 User Verified:", user.isVerified, "| ProfileCompleted:", user.profileCompleted, "| Plan:", user.plan);

        const userId = user._id;
        localStorage.setItem('userId', userId);
        currentUserId = userId;

        currentPlan = user.plan;
        console.log('🔥 Dashboard - User plan from API:', user.plan);
        updatePlanBadge(user.plan);
        paintHeader(user);
        prefillVerification(user);

        // 🔥 FIX: Agar verified hai toh card hamesha hide kar do
        if (user.profileCompleted || user.isVerified) {
            hideProfileNotice();
        } else {
            // Sirf first time popup dikhao
            checkAndShowVerifyPopup(user);
        }

        const userPhoto = document.getElementById("userPhoto");
        if(userPhoto && user.photo) userPhoto.src = user.photo;

        await loadUserStats();
        renderEarningsSummary();
        loadUserLockState();
        loadDutyStatus();
        initFilterButtons();
        initDashboard();

    } catch (err) {
        console.error(err);
        localStorage.removeItem("token");
        window.location.href = "login.html";
    }
});

console.timeEnd('PageLoad');

/* =========================================
   🔥 FIX 1: PLAN BADGE WITH ARROW
========================================= */

function updatePlanBadge(plan) {
    const planBadge = document.getElementById("planBadge");
    if (!planBadge) return;

    let displayPlan = plan || 'No Plan';
    const normalized = normalizePlanName(plan);

    if (normalized === 'all-in-one') {
        displayPlan = 'All-in-One Active';
    } else if (normalized === 'both') {
        displayPlan = 'Food + Grocery Active';
    } else if (normalized === 'food-ecommerce') {
        displayPlan = 'Food + E-Commerce Active';
    } else if (normalized === 'grocery-ecommerce') {
        displayPlan = 'Grocery + E-Commerce Active';
    } else if (normalized === 'e-commerce') {
        displayPlan = 'E-Commerce Active';
    } else if (normalized === 'quick-commerce-food') {
        displayPlan = 'Food Delivery Active';
    } else if (normalized === 'quick-commerce-grocery') {
        displayPlan = 'Grocery Delivery Active';
    } else {
        displayPlan = (plan || 'No Plan') + ' Active';
    }

    planBadge.textContent = displayPlan;
    planBadge.style.display = 'inline-flex';
}

/* =========================================
   STATS FILTER INIT
========================================= */

function initStatsFilter(){
    const statsFilter = document.getElementById('statsFilter');
    if(statsFilter){
        statsFilter.onchange = (e) => {
            currentStatsFilter = e.target.value;
            updateStatsUI();
        };
    }
}

/* =========================================
   LOCK SYSTEM - 🔥 USER-SPECIFIC (BUG 2 FIX)
========================================= */

let lastDelivered = "none"; // 🔥 Will be loaded per user

/* =========================================
   ON DUTY / OFF DUTY SYSTEM - BUG 5 FIX
========================================= */

let dutyStatus = 'off'; // Default: Off Duty

/* ================= TOAST ================= */

function showToast(msg, type="success"){
    if(activeToast) activeToast.remove();

    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.innerText = msg;

    document.body.appendChild(toast);
    activeToast = toast;

    setTimeout(()=>toast.classList.add("show"),50);

    setTimeout(()=>{
        toast.classList.remove("show");
        setTimeout(()=>{
            toast.remove();
            activeToast = null;
        },300);
    },2500);
}

/* ================= KM ================= */

function getSmartKM(platform){
    if(["Swiggy","Zomato"].includes(platform)) return (Math.random()*2 + 1).toFixed(1);
    if(["Zepto","Instamart","Blinkit"].includes(platform)) return (Math.random()*2 + 1.5).toFixed(1);
    if(["Amazon","Flipkart","Meesho","Myntra"].includes(platform)) return (Math.random()*5 + 3).toFixed(1);
    return (Math.random()*4 + 2).toFixed(1);
}

/* ================= MAP ================= */

function initMap(){
    const mapDiv = document.getElementById('map');
    if(!mapDiv) return;

    // Leaflet CDN block ho jaye to poora dashboard na toote
    if(typeof L === 'undefined'){
        mapDiv.innerHTML = '<div style="display:grid;place-items:center;height:100%;padding:24px;text-align:center;color:#5d6b82;font-size:.85rem;line-height:1.5">Map load nahi hua.<br>Internet check karke page refresh karein.</div>';
        console.warn('Leaflet not loaded - map disabled');
        return;
    }

    map = L.map('map').setView([28.6139,77.2090], 12);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{
        attribution:'© OpenStreetMap'
    }).addTo(map);
}

/* ================= ADDRESS ================= */

async function getAddress(lat,lng){
    try{
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
        const data = await res.json();
        return data.display_name?.split(",").slice(0,3).join(",") || "Location";
    }catch{
        return "Location";
    }
}

/* ================= PLATFORM CONFIG ================= */

const PLATFORM_CONFIG = {
    ecommerce: ["Amazon","Flipkart","Meesho","Myntra"],
    food: ["Swiggy","Zomato"],
    grocery: ["Zepto","Instamart","Blinkit"],
    all: ["Amazon","Flipkart","Meesho","Myntra","Swiggy","Zomato","Zepto","Instamart","Blinkit"]
};

/* =========================================
   🔥 NORMALIZE PLAN NAME - Strip duration + standardize format
========================================= */

function normalizePlanName(planName) {
    if (!planName || planName === 'none' || planName === '') return null;

    let p = planName.trim().toLowerCase();

    // Remove duration patterns: "1 Month", "3 Months", "1 Year" etc
    p = p.replace(/\d+\s*(months?|years?)/gi, '').trim();

    // 🔥 FIX: Handle Food/Grocery E-commerce combinations FIRST
    if (p.includes('food') && p.includes('e-commerce')) {
        return 'food-ecommerce';
    }
    if (p.includes('grocery') && p.includes('e-commerce')) {
        return 'grocery-ecommerce';
    }

    // Handle variations of Food + Grocery / Both
    if (p.includes('food') && p.includes('grocery')) {
        return 'both';
    }
    if (p === 'both' || p === 'quick commerce' || p === 'food + grocery') {
        return 'both';
    }

    // Handle exact matches
    if (p === 'all-in-one' || p === 'all in one') return 'all-in-one';
    if (p === 'e-commerce' || p === 'ecommerce') return 'e-commerce';
    if (p === 'food') return 'quick-commerce-food';
    if (p === 'grocery') return 'quick-commerce-grocery';
    if (p === 'both') return 'both';

    return null;
}

// 🔥 BUG 1 FIX: updateLocalStats - NO DOUBLE COUNTING
function updateLocalStats(platform, action) {
    let category = 'all';
    if (PLATFORM_CONFIG.food.includes(platform)) category = 'food';
    else if (PLATFORM_CONFIG.grocery.includes(platform)) category = 'grocery';
    else if (PLATFORM_CONFIG.ecommerce.includes(platform)) category = 'ecommerce';

    if (action === 'accept') {
        if (category!== 'all') {
            statsByCategory[category].totalOrders++;
            statsByCategory[category].active++;
        }
        statsByCategory.all.totalOrders++;
        statsByCategory.all.active++;
    }
    else if (action === 'complete') {
        const profit = parseInt(localStorage.getItem("currentOrderProfit") || "0");

        if (category!== 'all') {
            statsByCategory[category].active--;
            statsByCategory[category].completed++;
            statsByCategory[category].earnings += profit;
        }
        statsByCategory.all.active--;
        statsByCategory.all.completed++;
        statsByCategory.all.earnings += profit;

        logOrderHistory(platform, profit);
    }

    stats = {...statsByCategory.all };

    updateStatsUI();
    saveLocalStats();
}
window.updateLocalStats = updateLocalStats;

function getLogo(name){
    const map = {
        Swiggy: "swiggy.png",
        Zomato: "zomato.png",
        Blinkit: "blinkit.png",
        Instamart: "Instamart.png",
        Zepto: "zepto.jpeg",
        Amazon: "amazon.png",
        Flipkart: "flipkart.png",
        Meesho: "meesho.png",
        Myntra: "myntra.jpeg"
    };
    return `/logos/${map[name] || "default.png"}`;
}

// 🔥 FIX 2: GET ALLOWED PLATFORMS - FOOD-ECOMMERCE SUPPORT
function getAllowedPlatforms(plan){
    if(!plan) return [];

    const normalized = normalizePlanName(plan);
    console.log("🔥 getAllowedPlatforms - Plan:", plan, "| Normalized:", normalized);

    if(normalized === 'all-in-one') {
        return PLATFORM_CONFIG.all;
    }
    if(normalized === 'both') {
        return [...PLATFORM_CONFIG.food,...PLATFORM_CONFIG.grocery];
    }
    if(normalized === 'food-ecommerce') {
        return [...PLATFORM_CONFIG.food,...PLATFORM_CONFIG.ecommerce];
    }
    if(normalized === 'grocery-ecommerce') {
        return [...PLATFORM_CONFIG.grocery,...PLATFORM_CONFIG.ecommerce];
    }
    if(normalized === 'e-commerce') {
        return PLATFORM_CONFIG.ecommerce;
    }
    if(normalized === 'quick-commerce-food') {
        return PLATFORM_CONFIG.food;
    }
    if(normalized === 'quick-commerce-grocery') {
        return PLATFORM_CONFIG.grocery;
    }

    return [];
}

function getPlatformsFromFilter(filter){
    if(filter === "All-in-One") return PLATFORM_CONFIG.all;
    if(filter === "E-Commerce") return PLATFORM_CONFIG.ecommerce;
    if(filter === "Food") return PLATFORM_CONFIG.food;
    if(filter === "Grocery") return PLATFORM_CONFIG.grocery;
    if(filter === "Both") return [...PLATFORM_CONFIG.food,...PLATFORM_CONFIG.grocery];
    if(filter === "Quick Commerce") return [...PLATFORM_CONFIG.food,...PLATFORM_CONFIG.grocery];
    return PLATFORM_CONFIG.all;
}

function getSubscriptionCategory(platform){
    if(PLATFORM_CONFIG.ecommerce.includes(platform)) return "e-commerce";
    if(PLATFORM_CONFIG.food.includes(platform)) return "quick-commerce-food";
    if(PLATFORM_CONFIG.grocery.includes(platform)) return "quick-commerce-grocery";
    return "all-in-one";
}

/* ================= 🔥 UPGRADE LOGIC - V6.5 FINAL ================= */

function getUpgradeCategory(targetPlatform){
    const currentPlanLower = currentPlan? currentPlan.toLowerCase().trim() : "";
    const targetCategory = getSubscriptionCategory(targetPlatform);

    console.log("🔥 Current Plan:", currentPlanLower, "| Target Platform:", targetPlatform, "| Target Category:", targetCategory);

    if(!currentPlanLower || currentPlanLower === 'none') {
        return targetCategory;
    }

    if(currentPlanLower.includes("all-in-one")) {
        return "all-in-one";
    }

    if(currentPlanLower.includes("food") &&!currentPlanLower.includes("grocery") &&!currentPlanLower.includes("e-commerce")) {
        if(targetCategory === "quick-commerce-food") return "quick-commerce-food";
        if(targetCategory === "quick-commerce-grocery") return "both";
        if(targetCategory === "e-commerce") return "food-ecommerce";
    }

    if(currentPlanLower.includes("grocery") &&!currentPlanLower.includes("food") &&!currentPlanLower.includes("e-commerce")) {
        if(targetCategory === "quick-commerce-grocery") return "quick-commerce-grocery";
        if(targetCategory === "quick-commerce-food") return "both";
        if(targetCategory === "e-commerce") return "grocery-ecommerce";
    }

    if(currentPlanLower.includes("e-commerce") || currentPlanLower.includes("ecommerce")) {
        if(targetCategory === "e-commerce") return "e-commerce";
        if(targetCategory === "quick-commerce-food") return "food-ecommerce";
        if(targetCategory === "quick-commerce-grocery") return "grocery-ecommerce";
    }

    if(currentPlanLower.includes("both")) {
        return "all-in-one";
    }

    if(currentPlanLower.includes("food-ecommerce")) {
        if(targetCategory === "quick-commerce-grocery") return "all-in-one";
        return "food-ecommerce";
    }

    if(currentPlanLower.includes("grocery-ecommerce")) {
        if(targetCategory === "quick-commerce-food") return "all-in-one";
        return "grocery-ecommerce";
    }

    return targetCategory;
}

/* ================= 🔥 FILTER BUTTON HANDLERS - V6.6 FINAL ================= */

function handleMainFilter(plan){
    console.log("🔥 Main button clicked:", plan);
    const subPlanRow = document.getElementById('subPlanFilters');

    if(plan === "Quick Commerce"){
        subPlanRow.style.display = "flex";
        renderSubFilters();
        currentFilter = "Food";
    } else {
        subPlanRow.style.display = "none";
        currentFilter = plan;
    }

    updateFilterUI();
    initDashboard();
}

function handleSubFilter(subplan){
    console.log("🔥 Sub button clicked:", subplan);
    currentFilter = subplan;
    updateFilterUI();
    initDashboard();
}

/* ================= 🔥 FIX: ALWAYS SHOW ALL 3 SUB-TABS ================= */

function renderSubFilters() {
  const subPlanRow = document.getElementById('subPlanFilters');
  if (!subPlanRow) return;

  let html = `
    <button class="filter-btn ${currentFilter === 'Food'? 'active' : ''}" data-subplan="Food" onclick="handleSubFilter('Food')">Food</button>
    <button class="filter-btn ${currentFilter === 'Grocery'? 'active' : ''}" data-subplan="Grocery" onclick="handleSubFilter('Grocery')">Grocery</button>
    <button class="filter-btn ${currentFilter === 'Both'? 'active' : ''}" data-subplan="Both" onclick="handleSubFilter('Both')">Both</button>
  `;

  subPlanRow.innerHTML = html;
}

/* ================= FILTER BUTTONS INIT ================= */

function initFilterButtons(){
    const mainBtns = document.querySelectorAll('.main-plans.filter-btn');
    const subPlanRow = document.getElementById('subPlanFilters');

    const normalized = normalizePlanName(currentPlan);
    console.log("🔥 initFilterButtons - Plan:", currentPlan, "| Normalized:", normalized);

    if(normalized === "all-in-one"){
        currentFilter = "All-in-One";
    } else if(normalized === "both"){
        currentFilter = "Both";
        subPlanRow.style.display = "flex";
        renderSubFilters();
        updateFilterUI();
        initDashboard();
    } else if(normalized === "quick-commerce-food"){
        currentFilter = "Food";
        subPlanRow.style.display = "flex";
        renderSubFilters();
        updateFilterUI();
        initDashboard();
    } else if(normalized === "quick-commerce-grocery"){
        currentFilter = "Grocery";
        subPlanRow.style.display = "flex";
        renderSubFilters();
        updateFilterUI();
        initDashboard();
    } else if(normalized === "e-commerce"){
        currentFilter = "E-Commerce";
    } else {
        currentFilter = "E-Commerce";
    }

    console.log("🔥 Plan:", currentPlan, "| Auto Filter:", currentFilter);

    mainBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            handleMainFilter(this.dataset.plan);
        });
    });

    if(currentFilter!== "Quick Commerce" && normalized!== "both" && normalized!== "quick-commerce-food" && normalized!== "quick-commerce-grocery"){
        subPlanRow.style.display = "none";
    }

    updateFilterUI();
}

function updateFilterUI(){
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');

        if(btn.dataset.plan === currentFilter){
            btn.classList.add('active');
        }
        if(btn.dataset.plan === "Quick Commerce" && ["Food","Grocery","Both"].includes(currentFilter)){
            btn.classList.add('active');
        }

        if(btn.dataset.subplan === currentFilter){
            btn.classList.add('active');
        }
    });
}

/* ================= DASHBOARD - UPGRADE BUTTON - 🔥 FIXED V7.5 ================= */

function initDashboard(){
    const tbody = document.getElementById("ordersTableBody");
    if(!tbody) return;
    tbody.innerHTML = "";

    const allowedPlatforms = getAllowedPlatforms(currentPlan);
    const filterPlatforms = getPlatformsFromFilter(currentFilter);
    console.log("🔥 Filter Platforms:", filterPlatforms);

    let allOrders = [];
    for(let i=0; i<20; i++){
        const allPlatforms = PLATFORM_CONFIG.all;
        const name = allPlatforms[Math.floor(Math.random()*allPlatforms.length)];
        const profit = Math.floor(Math.random()*90 + 10);
        const km = getSmartKM(name);

        allOrders.push({
            platform: name,
            id: Math.floor(Math.random()*9000),
            amount: Math.floor(Math.random()*800 + 100),
            km: km,
            profit: profit,
            isAllowed: allowedPlatforms.includes(name)
        });
    }

    let orders = allOrders.filter(o => filterPlatforms.includes(o.platform));

    if(orders.length === 0 && filterPlatforms.length > 0) {
        for(let i=0; i<8; i++){
            const name = filterPlatforms[Math.floor(Math.random()*filterPlatforms.length)];
            const profit = Math.floor(Math.random()*90 + 10);
            const km = getSmartKM(name);

            orders.push({
                platform: name,
                id: Math.floor(Math.random()*9000),
                amount: Math.floor(Math.random()*800 + 100),
                km: km,
                profit: profit,
                isAllowed: allowedPlatforms.includes(name)
            });
        }
    }

    orders = applyOrderFilters(orders);
    updateOrdersMeta(orders.length);

    if(orders.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="orders-empty">
                    No orders match your filters.<br>
                    <small>Try clearing the search or lowering the profit filter.</small>
                </td>
            </tr>
        `;
        return;
    }

    orders.forEach((o,index)=>{
        const tr = document.createElement("tr");
        const isHigh = o.profit >= 50;

        if(index < 2 && o.isAllowed) tr.classList.add("high-profit-row");
        if(!o.isAllowed) tr.style.opacity = "0.7";

        const planLocked =!o.isAllowed;
        const profitLocked = (lastDelivered === "high" && isHigh);

        tr.innerHTML = `
        <td data-label="Platform">
            <img src="${getLogo(o.platform)}" alt="${o.platform}">
            ${o.platform}
        </td>
        <td data-label="Order">#VT${o.id}</td>
        <td data-label="Payment">COD</td>
        <td data-label="Amount">₹${o.amount}</td>
        <td data-label="Distance">${o.km} KM</td>
        <td data-label="Profit" class="${isHigh && o.isAllowed? "green" : ""}">₹${o.profit}</td>
        <td data-label="Action">
            <button class="btn accept"
                    ${profitLocked &&!planLocked? 'disabled' : ''}>
                ${planLocked? 'Upgrade' : (profitLocked? 'Locked' : 'Accept')}
            </button>
        </td>
        `;

        const btn = tr.querySelector("button");
        btn.onclick = () => {
            if(planLocked){
                // 🔥 FIX: Upgrade flow flag set karo
                console.log('🔥 Upgrade clicked for platform:', o.platform);
                sessionStorage.setItem('upgradeFlow', 'true');
                window.location.href = 'subscription.html?upgrade=true';
                return;
            }
            if(profitLocked){
                showToast("Low profit order complete karo ❌","error");
                return;
            }
            acceptOrder(parseFloat(o.km), o.profit, o.platform);
        };
        tbody.appendChild(tr);
    });
}

/* ================= ACCEPT ORDER ================= */

async function acceptOrder(orderKM,profit,platform){
    console.log("🔥 acceptOrder called:", {orderKM, profit, platform});

    if(typeof map === 'undefined' || !map){
        showToast("Map load nahi hua — order accept nahi ho sakta", "error");
        return;
    }

    localStorage.setItem("currentOrderProfit", profit);
    localStorage.setItem("currentOrderPlatform", platform);
    updateLocalStats(platform, "accept");

    try {
      const token = localStorage.getItem("token");
      await fetch('/api/user/update-stats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ action: 'accept', platform: platform })
      });
    } catch(err) {
      console.log('Stats update error:', err);
    }

    document.getElementById("mapContainer").classList.add("map-full");
    document.getElementById("ordersCard")?.classList.add("fade");

    setTimeout(()=>{
        document.getElementById("actionBar").style.display="flex";
        map.invalidateSize();
    },500);

    markers.forEach(m=>map.removeLayer(m));
    markers=[];
    if(routeLine) map.removeLayer(routeLine);

    navigator.geolocation.getCurrentPosition(async pos=>{
        const user = [pos.coords.latitude,pos.coords.longitude];
        const angle = Math.random()*Math.PI*2;
        const dist = orderKM/111;

        const pickup = [user[0] + Math.cos(angle)*(dist/2), user[1] + Math.sin(angle)*(dist/2)];
        const drop = [pickup[0] + Math.cos(angle)*(dist), pickup[1] + Math.sin(angle)*(dist)];

        const pickupName = await getAddress(pickup[0],pickup[1]);
        const dropName = await getAddress(drop[0],drop[1]);

        document.getElementById("pickupText").innerText = "Pickup: " + pickupName.split(",")[0];
        document.getElementById("dropText").innerText = "Drop: " + dropName.split(",")[0];

        markers.push(L.marker(user).addTo(map).bindPopup("You"));
        markers.push(L.marker(pickup).addTo(map).bindPopup("Pickup"));
        markers.push(L.marker(drop).addTo(map).bindPopup("Drop"));

        try{
            const url = `https://router.project-osrm.org/route/v1/driving/${user[1]},${user[0]};${pickup[1]},${pickup[0]};${drop[1]},${drop[0]}?overview=full&geometries=geojson`;
            const res = await fetch(url);
            const data = await res.json();
            const coords = data.routes[0].geometry.coordinates.map(c=>[c[1],c[0]]);

            routeLine = L.polyline(coords,{color:"#0a58ff",weight:6,opacity:0.9,dashArray:"5,10"}).addTo(map);

            const riderIcon = L.icon({
                iconUrl: "https://cdn-icons-png.flaticon.com/512/2972/2972185.png",
                iconSize: [40,40],
                iconAnchor: [20,20]
            });

            let rider = L.marker(user, {icon:riderIcon}).addTo(map);
            const mid = Math.floor(coords.length/2);
            window.deliveryData = { rider, pickupCoords: coords.slice(0, mid), dropCoords: coords.slice(mid) };
        }catch{
            routeLine = L.polyline([user,pickup,drop],{color:"red",weight:5}).addTo(map);
        }
        map.fitBounds(routeLine.getBounds(),{padding:[50,50]});
    },()=>showToast("Allow location ❌","error"));
}

/* ================= ACTION ================= */

function initActionFlow(){
    document.getElementById("pickupBtn").onclick = ()=>{
        currentStep="pickup";
        openCamera();
        const data = window.deliveryData;
        if(!data) return;
        const {rider, pickupCoords} = data;
        let i = 0;
        const move = setInterval(()=>{
            if(i >= pickupCoords.length){ clearInterval(move); showToast("Reached Pickup ✅"); return; }
            rider.setLatLng(pickupCoords[i]); i++;
        },100);
    };

    document.getElementById("dropBtn").onclick = ()=>{
        currentStep="drop";
        openCamera();
        const data = window.deliveryData;
        if(!data) return;
        const {rider, dropCoords} = data;
        let i = 0;
        const move = setInterval(()=>{
            if(i >= dropCoords.length){ clearInterval(move); showToast("Order Delivered ✅"); return; }
            rider.setLatLng(dropCoords[i]); i++;
        },100);
    };

    document.getElementById("payBtn").onclick = async ()=>{
        const profit = parseInt(localStorage.getItem("currentOrderProfit") || "0");
        const platform = localStorage.getItem("currentOrderPlatform") || "";
        console.log("🔥 payBtn clicked:", {profit, platform});
        updateLocalStats(platform, "complete");

        try {
          const token = localStorage.getItem("token");
          await fetch('/api/user/update-stats', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ action: 'complete', profit: profit, platform: platform })
          });
        } catch(err) {
          console.log('Stats update error:', err);
        }

        lastDelivered = (profit >= 50)? "high" : "none";
        localStorage.setItem(`lastDelivered_${currentUserId}`, lastDelivered);
        showToast("Payment received 💰");
        setTimeout(()=>location.reload(),1000);
    };
}

/* ================= CAMERA ================= */

function openCamera(){
    const modal = document.createElement("div");
    modal.className = "modal";
    modal.style.display="flex";
    modal.innerHTML = `
        <div class="modal-box">
            <div id="camBox" style="width:100%; height:250px; background:#000; border-radius:12px;"></div>
            <h3>Capture Photo</h3>
            <button class="btn primary">Capture</button>
        </div>
    `;
    document.body.appendChild(modal);

    navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}})
.then(stream=>{
        const video = document.createElement("video");
        video.srcObject = stream;
        video.play();
        modal.querySelector("#camBox").appendChild(video);
        video.style.width="100%"; video.style.height="100%";

        modal.querySelector("button").onclick = ()=>{
            stream.getTracks().forEach(t=>t.stop());
            modal.remove();
            if(currentStep==="pickup"){
                document.getElementById("pickupBtn").style.display="none";
                document.getElementById("dropBtn").style.display="inline-block";
            }else{
                document.getElementById("dropBtn").style.display="none";
                document.getElementById("payBtn").style.display="inline-block";
            }
        };
    });
}

/* ================= VERIFY SYSTEM ================= */

function initVerificationUI(){
    const dpUpload = document.getElementById("dpUpload");
    const photoInput = document.getElementById("profilePhoto");
    const previewImg = document.getElementById("preview");
    const verifyBtn = document.getElementById("verifyBtn");

    if(dpUpload && photoInput){
        dpUpload.onclick = () => photoInput.click();

        photoInput.onchange = (e) => {
            const file = e.target.files[0];
            if(file){
                const reader = new FileReader();
                reader.onload = (ev) => {
                    previewImg.src = ev.target.result;
                };
                reader.readAsDataURL(file);
            }
        };
    }

    if(verifyBtn){
        verifyBtn.onclick = verifyUser;
    }

    const idTypeSelect = document.getElementById("idType");
    const idNumberInput = document.getElementById("idNumber");

    if(idTypeSelect && idNumberInput){
        idTypeSelect.onchange = () => {
            const type = idTypeSelect.value;

            if(type === 'Aadhar' || type === 'Aadhaar Card' || type === 'aadhaar'){
                idNumberInput.type = 'text';
                idNumberInput.inputMode = 'numeric';
                idNumberInput.maxLength = 12;
                idNumberInput.placeholder = 'Enter 12 digit Aadhar';
                idNumberInput.value = '';
            }
            else if(type === 'PAN' || type === 'PAN Card' || type === 'pan'){
                idNumberInput.type = 'text';
                idNumberInput.inputMode = 'text';
                idNumberInput.maxLength = 10;
                idNumberInput.placeholder = 'Enter PAN: ABCDE1234F';
                idNumberInput.value = '';
            }
        };

        idNumberInput.oninput = (e) => {
            const type = idTypeSelect.value;

            if(type === 'Aadhar' || type === 'Aadhaar Card' || type === 'aadhaar'){
                e.target.value = e.target.value.replace(/[^0-9]/g, '');
            }
            else if(type === 'PAN' || type === 'PAN Card' || type === 'pan'){
                e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
            }
        };
    }
}

function validateId() {
  let idType = document.getElementById("idType").value;
  const idNum = document.getElementById("idNumber").value.toUpperCase();

  if(idType === 'Aadhaar Card' || idType === 'aadhaar') idType = 'Aadhar';
  if(idType === 'PAN Card' || idType === 'pan') idType = 'PAN';

  if(idType === 'Aadhar') {
    if(!/^\d{12}$/.test(idNum)) {
      showToast('Aadhar must be 12 digits only', 'error');
      return false;
    }
  }
  else if(idType === 'PAN') {
    if(!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(idNum)) {
      showToast('PAN format: ABCDE1234F', 'error');
      return false;
    }
  } else {
    showToast('Please select ID type', 'error');
    return false;
  }

  return true;
}

// 🔥 FIXED: planSelect hata diya, currentPlan use karo
async function verifyUser(){
    console.log("🔥 Verify button clicked");

    if(!validateId()) {
        console.log("🔥 ID validation failed");
        return;
    }

    let idType = document.getElementById("idType").value;
    const idNum = document.getElementById("idNumber").value.toUpperCase();
    const token = localStorage.getItem("token");
    const previewImg = document.getElementById("preview");
    const photo = previewImg.src;

    // 🔥 FIX: Plan already exist karta hai, HTML mein nahi mangna
    const plan = currentPlan || "E-Commerce";

    console.log("🔥 Data:", { idType, idNum, plan, token: token? "exists" : "missing" });

    if(idType === 'Aadhaar Card' || idType === 'aadhaar') idType = 'Aadhar';
    if(idType === 'PAN Card' || idType === 'pan') idType = 'PAN';

    if(!photo || photo.includes('149071.png') || photo.includes('/logos/default.png')){
        showToast("Upload Profile Photo 📸", "error");
        return;
    }

    if(!token){
        showToast("Please login again", "error");
        window.location.href = "/login.html";
        return;
    }

    try {
        showToast("Processing...", "info");

        const res = await fetch('/api/auth/complete-profile', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                token,
                plan,
                idType,
                idNum,
                photo
            })
        });

        const data = await res.json();
        console.log("🔥 API Response:", data);

        if (!res.ok ||!data.success) {
          throw new Error(data.error || 'Verify failed');
        }

        // Update localStorage
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        user.profileCompleted = true;
        user.isVerified = true;
        user.photo = data.user?.photo || photo;
        localStorage.setItem('user', JSON.stringify(user));
        localStorage.setItem('userCacheTime', Date.now());

        showToast("Verification Successful! ✅");

        setTimeout(() => {
            document.getElementById("verifyModal").style.display = "none";
            document.body.classList.remove("modal-open");

            // 🔥 FIX: Card ko turant hide kar do
            hideProfileNotice();

            // Cache clear karo taaki next time sahi data aaye
            localStorage.removeItem('user');
            localStorage.removeItem('userCacheTime');

            location.reload();
        }, 1000);
    } catch (err) {
        console.error("🔥 Verify Error:", err);
        showToast(err.message || "Verification failed ❌", "error");
    }
}

function openVerify(){
    document.getElementById("verifyModal").style.display = "flex";
    document.body.classList.add("modal-open");
}

function showSubscriptionModal(){
    const modal = document.getElementById("subscriptionModal");
    if(!modal) return;
    modal.style.display = "flex";
    document.body.classList.add("modal-open");
}

function closeSubscriptionModal(){
    const modal = document.getElementById("subscriptionModal");
    if(modal) modal.style.display = "none";
    document.body.classList.remove("modal-open");
}

async function submitSubscriptionForm(){
    const name = document.getElementById("subName").value.trim();
    const phone = document.getElementById("subPhone").value.trim();
    const address = document.getElementById("subAddress").value.trim();
    const subscription = document.getElementById("subPlan").value;

    if(!name ||!phone ||!address ||!subscription){
        showToast("Please fill all fields", "error");
        return;
    }
    if(!/^[0-9]{10}$/.test(phone)){
        showToast("Phone must be 10 digits", "error");
        return;
    }

    const token = localStorage.getItem("token");
    if(!token){
        showToast("Authentication required", "error");
        window.location.href = "login.html";
        return;
    }

    try {
        const res = await fetch("/api/auth/complete-profile", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token, name, phone, address, subscription })
        });

        const data = await res.json();
        if(!res.ok ||!data.success){
            throw new Error(data.error || "Subscription submission failed");
        }

        const updatedUser = data.user || {};
        localStorage.setItem('user', JSON.stringify(updatedUser));
        localStorage.setItem('userCacheTime', Date.now());
        if(updatedUser._id) localStorage.setItem('userId', updatedUser._id);
        currentUserId = updatedUser._id || currentUserId;
        currentPlan = updatedUser.plan || currentPlan;
        updatePlanBadge(currentPlan);
        closeSubscriptionModal();

        document.getElementById("profileNotice").style.display = "none";
        document.getElementById("ordersCard").style.display = "block";
        document.body.classList.remove("modal-open");

        await loadUserStats();
        loadUserLockState();
        loadDutyStatus();
        initFilterButtons();
        initDashboard();

        showToast("Subscription saved successfully!");
    } catch (err) {
        showToast(err.message || "Subscription failed", "error");
    }
}

function logout(){
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
    localStorage.removeItem("user");
    localStorage.removeItem("userCacheTime");
    window.location.href="login.html";
}

/* ========================================
   🔥 BUG 6 FIX: PROFILE MODAL FUNCTIONS
======================================== */

let currentUserData = {}; // Store user data for profile updates

function openProfileModal() {
    // Load current user data from API
    fetch("/api/auth/me", {
        method: "POST",
        headers: { "Content-Type":"application/json" },
        body: JSON.stringify({ token: localStorage.getItem("token") })
    })
.then(res => res.json())
.then(data => {
        if (data.success) {
            currentUserData = data.user;

            // Populate fields
            document.getElementById("emailField").value = currentUserData.email || '';
            document.getElementById("phoneField").value = currentUserData.phone || '';

            // Display masked aadhar
            const aadhar = currentUserData.idNumber || currentUserData.aadhar || '';
            if (aadhar.length > 4) {
                const masked = 'XXXX-XXXX-' + aadhar.slice(-4);
                document.getElementById("aadharField").value = masked;
            }

            // Set profile photo
            if (currentUserData.photo) {
                document.getElementById("profilePhotoPreview").src = currentUserData.photo;
                document.getElementById("userPhoto").src = currentUserData.photo;
            }

            // Show modal
            document.getElementById("profileModal").style.display = "flex";
        }
    })
.catch(err => console.log("Error loading profile:", err));
}

function closeProfileModal() {
    document.getElementById("profileModal").style.display = "none";
}

function handlePhotoUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        const preview = document.getElementById("profilePhotoPreview");
        preview.src = e.target.result;
        currentUserData.photoDataURL = e.target.result;
    };
    reader.readAsDataURL(file);
}

function enableEmailEdit() {
    // Email is readonly - show toast
    showToast("Email cannot be changed", "info");
}

function enableAadharEdit() {
    const aadharField = document.getElementById("aadharField");
    const aadharEditField = document.getElementById("aadharEditField");

    aadharEditField.value = currentUserData.aadhar || '';
    aadharField.style.display = 'none';
    aadharEditField.style.display = 'block';
    aadharEditField.type = 'text';
    aadharEditField.placeholder = 'Enter 12-digit Aadhar number';
    aadharEditField.maxLength = 12;
    aadharEditField.oninput = (e) => {
        e.target.value = e.target.value.replace(/[^0-9]/g, '');
    };
}

async function saveProfile() {
    try {
        const token = localStorage.getItem("token");
        const phone = document.getElementById("phoneField").value;
        const aadharEditField = document.getElementById("aadharEditField");
        const aadhar = aadharEditField.style.display === 'block' ? aadharEditField.value : (currentUserData.idNumber || currentUserData.aadhar || '');

        if (phone &&!/^\d{10}$/.test(phone)) {
            showToast("Invalid phone number (10 digits)", "error");
            return;
        }

        if (aadhar &&!/^\d{12}$/.test(aadhar)) {
            showToast("Invalid aadhar number (12 digits)", "error");
            return;
        }

        const updateData = {
            token,
            phone,
            aadhar
        };

        const res = await fetch("/api/user/update", {
            method: "POST",
            headers: { "Content-Type":"application/json" },
            body: JSON.stringify(updateData)
        });

        const data = await res.json();
        if (data.success) {
            showToast("Profile updated successfully ✅");
            closeProfileModal();
            currentUserData.phone = phone;
            currentUserData.idNumber = aadhar;
        } else {
            showToast("Profile update failed: " + data.error, "error");
        }
    } catch (err) {
        console.log("Error saving profile:", err);
        showToast("Error saving profile ❌", "error");
    }
}

// 🔥 UPGRADE FLOW FUNCTION
function goToUpgrade() {
    console.log('🔥 Upgrade clicked');
    sessionStorage.setItem('upgradeFlow', 'true');
    window.location.href = 'subscription.html?upgrade=true';
}


/* =========================================
   🔎 ORDER TOOLBAR — search / sort / min profit
========================================= */

function getOrderToolbarState(){
    const searchEl = document.getElementById('orderSearch');
    const sortEl = document.getElementById('orderSort');
    const minEl = document.getElementById('orderMinProfit');

    return {
        search: searchEl ? searchEl.value.trim().toLowerCase() : '',
        sort: sortEl ? sortEl.value : 'profit',
        minProfit: minEl ? (parseInt(minEl.value, 10) || 0) : 0
    };
}

function applyOrderToolbar(){
    initDashboard();
}
window.applyOrderToolbar = applyOrderToolbar;

function applyOrderFilters(orders){
    const state = getOrderToolbarState();

    let list = orders.filter(function(o){
        if (o.profit < state.minProfit) return false;
        if (!state.search) return true;

        const q = state.search.replace('#', '').replace('vt', '');
        return (o.platform || '').toLowerCase().indexOf(state.search) > -1
            || String(o.id).indexOf(q) > -1;
    });

    if (state.sort === 'km') {
        list.sort(function(a,b){ return parseFloat(a.km) - parseFloat(b.km); });
    } else if (state.sort === 'amount') {
        list.sort(function(a,b){ return b.amount - a.amount; });
    } else {
        list.sort(function(a,b){ return b.profit - a.profit; });
    }

    return list;
}

function updateOrdersMeta(count){
    const meta = document.getElementById('ordersMeta');
    if (!meta) return;
    const label = currentFilter || 'All categories';
    meta.textContent = count + (count === 1 ? ' order' : ' orders') + ' · ' + label;
}

/* =========================================
   💰 EARNINGS SUMMARY — 7 day trend + platform split
========================================= */

function historyKey(){
    return 'orderHistory_' + currentUserId;
}

function loadOrderHistory(){
    try {
        const raw = localStorage.getItem(historyKey());
        const arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
    } catch (err) {
        return [];
    }
}

function logOrderHistory(platform, profit){
    if (!currentUserId) return;

    const history = loadOrderHistory();
    history.push({ platform: platform, profit: Number(profit) || 0, at: Date.now() });

    try {
        localStorage.setItem(historyKey(), JSON.stringify(history.slice(-400)));
    } catch (err) {
        console.warn('Could not save order history', err);
    }

    renderEarningsSummary();
}

function setText(id, value){
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}

function renderEarningsSummary(){
    const chart = document.getElementById('earnChart');
    const split = document.getElementById('earnSplit');
    if (!chart || !split) return;

    const history = loadOrderHistory();

    const midnight = new Date();
    midnight.setHours(0, 0, 0, 0);

    const days = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date(midnight.getTime() - i * 86400000);
        days.push({ date: d, total: 0 });
    }

    history.forEach(function(entry){
        const when = new Date(entry.at);
        const dayStart = new Date(when.getFullYear(), when.getMonth(), when.getDate()).getTime();
        const idx = Math.round((dayStart - days[0].date.getTime()) / 86400000);
        if (idx >= 0 && idx < 7) days[idx].total += Number(entry.profit) || 0;
    });

    const weekTotal = days.reduce(function(s, d){ return s + d.total; }, 0);
    const todayTotal = days[6].total;

    const allStats = statsByCategory.all || {};
    const completed = allStats.completed || 0;
    const totalEarn = allStats.earnings || 0;
    const avg = completed > 0 ? Math.round(totalEarn / completed) : 0;

    const byPlatform = {};
    history.forEach(function(e){
        const p = e.platform || 'Other';
        byPlatform[p] = (byPlatform[p] || 0) + (Number(e.profit) || 0);
    });

    let best = '—';
    let bestVal = 0;
    Object.keys(byPlatform).forEach(function(p){
        if (byPlatform[p] > bestVal) { bestVal = byPlatform[p]; best = p; }
    });

    setText('earnToday', '₹' + Math.round(todayTotal));
    setText('earnWeek', '₹' + Math.round(weekTotal));
    setText('earnAvg', '₹' + avg);
    setText('earnBest', best);

    const max = Math.max.apply(null, days.map(function(d){ return d.total; }).concat([1]));
    const dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

    chart.innerHTML = days.map(function(d, i){
        const pct = d.total > 0 ? Math.max(8, Math.round((d.total / max) * 100)) : 3;
        return '<div class="bar-wrap" title="₹' + Math.round(d.total) + ' on ' + d.date.toDateString() + '">'
            + '<span class="bar-val">₹' + Math.round(d.total) + '</span>'
            + '<div class="bar' + (i === 6 ? ' today' : '') + '" style="height:' + pct + '%"></div>'
            + '<span class="bar-day">' + dayNames[d.date.getDay()] + '</span>'
            + '</div>';
    }).join('');

    const rows = Object.keys(byPlatform)
        .map(function(p){ return { platform: p, value: byPlatform[p] }; })
        .sort(function(a, b){ return b.value - a.value; })
        .slice(0, 4);

    if (!rows.length) {
        split.innerHTML = '<div class="earn-empty" style="padding:16px 12px">Complete a delivery to see your split by platform.</div>';
        return;
    }

    const top = rows[0].value || 1;
    split.innerHTML = rows.map(function(r){
        return '<div class="split-row">'
            + '<div class="split-top"><b>' + r.platform + '</b><span>₹' + Math.round(r.value) + '</span></div>'
            + '<div class="split-bar"><i style="width:' + Math.round((r.value / top) * 100) + '%"></i></div>'
            + '</div>';
    }).join('');
}

/* =========================================
   🪪 VERIFY MODAL PREFILL (signup pe liya tha)
========================================= */

function prefillVerification(user){
    if (!user) return;

    if (user.phone) {
        const phoneField = document.getElementById('phoneField');
        if (phoneField && !phoneField.value) phoneField.value = user.phone;
    }

    if (!user.idNumber) return;

    const numInput = document.getElementById('idNumber');
    const typeSelect = document.getElementById('idType');

    if (typeSelect) {
        const t = String(user.idType || '').toLowerCase();
        typeSelect.value = t.indexOf('pan') === 0 ? 'pan' : 'aadhaar';
    }
    if (numInput) numInput.value = user.idNumber;
}

/* =========================================
   👋 HEADER / GREETING PAINT
========================================= */

function paintHeader(user){
    if (!user) return;

    const nameEl = document.getElementById('userName');
    if (nameEl && user.name) nameEl.textContent = String(user.name).trim().split(' ')[0];

    const ddUser = document.getElementById('ddUser');
    if (ddUser) ddUser.textContent = user.email || 'Signed in';

    const sub = document.getElementById('greetSub');
    if (sub) {
        const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' });
        const planLabel = currentPlan && currentPlan !== 'none' ? currentPlan : 'No plan yet';
        sub.textContent = today + ' · ' + planLabel;
    }
}

// 🔥 GLOBAL FIX
window.initDashboard = initDashboard;
window.acceptOrder = acceptOrder;
window.updateLocalStats = updateLocalStats;
window.openVerify = openVerify;
window.openProfileModal = openProfileModal;
window.closeProfileModal = closeProfileModal;
window.handlePhotoUpload = handlePhotoUpload;
window.enableEmailEdit = enableEmailEdit;
window.enableAadharEdit = enableAadharEdit;
window.saveProfile = saveProfile;
window.toggleMenu = toggleMenu;
window.toggleDarkMode = toggleDarkMode;
window.logout = logout;
window.handleMainFilter = handleMainFilter;
window.handleSubFilter = handleSubFilter;
window.goToUpgrade = goToUpgrade;
