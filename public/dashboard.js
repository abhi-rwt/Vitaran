/************************************************
 * Vitaran - FINAL PRO DASHBOARD (PRODUCTION) V7.0
 * FIX: Bulletproof verify popup + Backend fail-safe
 ************************************************/

console.log("🔥🔥🔥 JS FILE V7.0 LOADED 🔥🔥🔥");

let currentPlan = null;
let currentFilter = null;
let currentStatsFilter = "all";
let map;
let markers = [];
let routeLine;
let currentStep = "pickup";
let activeToast = null;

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
  if(btn) btn.innerText = isDark? '☀️ Light Mode' : '🌙 Dark Mode';
}

window.onclick = function(e) {
  if (!e.target.matches('.user-photo')) {
    const dropdown = document.getElementById('dropdown');
    if(dropdown) dropdown.classList.remove('show');
  }
}

/* =========================================
   STATS SYSTEM - LOCAL STORAGE FIXED
========================================= */

let statsByCategory = JSON.parse(localStorage.getItem("vitaranStats")) || {
  all: { totalOrders: 0, active: 0, completed: 0, earnings: 0 },
  ecommerce: { totalOrders: 0, active: 0, completed: 0, earnings: 0 },
  food: { totalOrders: 0, active: 0, completed: 0, earnings: 0 },
  grocery: { totalOrders: 0, active: 0, completed: 0, earnings: 0 }
};

let stats = statsByCategory.all;

/* =========================================
   PLATFORM CATEGORY DETECT
========================================= */

function getPlatformCategory(platform){
    if(["Swiggy","Zomato"].includes(platform)){
        return "food";
    }
    if(["Zepto","Instamart","Blinkit"].includes(platform)){
        return "grocery";
    }
    if(["Amazon","Flipkart","Meesho","Myntra"].includes(platform)){
        return "ecommerce";
    }
    return "all";
}

/* =========================================
   UPDATE LOCAL STATS
========================================= */

function updateLocalStats(platform, action, profit = 0){
    const category = getPlatformCategory(platform);

    // ===== ACCEPT ORDER =====
    if(action === "accept"){
        statsByCategory.all.totalOrders += 1;
        statsByCategory.all.active += 1;
        statsByCategory[category].totalOrders += 1;
        statsByCategory[category].active += 1;
    }

    // ===== COMPLETE ORDER =====
    if(action === "complete"){
        if(statsByCategory.all.active > 0){
            statsByCategory.all.active -= 1;
        }
        statsByCategory.all.completed += 1;
        statsByCategory.all.earnings += profit;

        if(statsByCategory[category].active > 0){
            statsByCategory[category].active -= 1;
        }
        statsByCategory[category].completed += 1;
        statsByCategory[category].earnings += profit;
    }

    localStorage.setItem("vitaranStats", JSON.stringify(statsByCategory));
    stats = statsByCategory.all;
    updateStatsUI();
}

/* =========================================
   LOAD STATS FROM LOCAL STORAGE
========================================= */

function loadUserStats(){
    const savedStats = JSON.parse(localStorage.getItem("vitaranStats"));
    if(savedStats){
        statsByCategory = savedStats;
        stats = savedStats.all;
    }
    updateStatsUI();
}

/* =========================================
   UPDATE UI
========================================= */

function updateStatsUI(){
    const currentStats = statsByCategory[currentStatsFilter] || statsByCategory.all;
    document.getElementById("stat-total").innerText = currentStats.totalOrders || 0;
    document.getElementById("stat-active").innerText = currentStats.active || 0;
    document.getElementById("stat-completed").innerText = currentStats.completed || 0;
    document.getElementById("stat-earnings").innerText = `₹${currentStats.earnings || 0}`;

    const titles = {
        all: "Dashboard Stats",
        ecommerce: "E-Commerce Stats",
        food: "Food Delivery Stats",
        grocery: "Grocery Delivery Stats"
    };
    const titleEl = document.getElementById("statsTitle");
    if(titleEl) titleEl.innerText = titles[currentStatsFilter] || "Dashboard Stats";
}

// 🔥 MAIN INIT - BULLETPROOF V7.0
document.addEventListener("DOMContentLoaded", async () => {
    console.log("🔥 Dashboard JS V7.0 DOM Loaded");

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
        const res = await fetch('/api/auth/me', {
            method: "POST",
            headers: {
                "Content-Type":"application/json",
                "Cache-Control": "no-cache, no-store, must-revalidate",
                "Pragma": "no-cache"
            },
            body: JSON.stringify({ token })
        });

        if (!res.ok) throw new Error('Auth failed');

        const data = await res.json();
        console.log("🔥🔥🔥 FULL API RESPONSE:", data);

        const user = data.user || data;
        console.log("🔥 User Plan:", user.plan);
        console.log("🔥 isVerified RAW:", user.isVerified);
        console.log("🔥 isVerified TYPE:", typeof user.isVerified);

        const userId = user._id;
        localStorage.setItem('userId', userId);

        currentPlan = user.plan;
        updatePlanBadge(user.plan);

        // 🔥 BULLETPROOF CHECK: Only true = verified, everything else = not verified
        const isUserVerified = user.isVerified === true;
        console.log("🔥 FINAL isUserVerified:", isUserVerified);

        if (!isUserVerified) {
            console.log("🔥🔥🔥 OPENING VERIFY MODAL 🔥🔥🔥");
            document.getElementById("ordersCard").style.display = "none";
            document.getElementById("profileNotice").style.display = "flex";
            document.getElementById("verifyModal").style.display = "flex";
            document.body.classList.add("modal-open");
            initFilterButtons();
        } else {
            console.log("🔥 User verified, showing dashboard");
            document.getElementById("profileNotice").style.display = "none";
            document.getElementById("verifyModal").style.display = "none";
            document.getElementById("ordersCard").style.display = "block";
            document.body.classList.remove("modal-open");

            const userPhoto = document.getElementById("userPhoto");
            if(userPhoto && user.photo) userPhoto.src = user.photo;

            loadUserStats();
            initFilterButtons();
            initDashboard();
        }
    } catch (err) {
        console.error("🔥 ERROR:", err);
        localStorage.removeItem("token");
        window.location.href = "login.html";
    }
});

/* =========================================
   🔥 FIX 1: PLAN BADGE WITH ARROW
========================================= */

function updatePlanBadge(plan) {
    const planBadge = document.getElementById("planBadge");
    if (!planBadge) return;

    let displayPlan = plan || 'No Plan';
    const planLower = plan? plan.toLowerCase() : '';

    if (planLower.includes('food') && planLower.includes('e-commerce')) {
        displayPlan = 'Food → E-commerce Active';
    } else if (planLower.includes('grocery') && planLower.includes('e-commerce')) {
        displayPlan = 'Grocery → E-commerce Active';
    } else if (planLower.includes('food') && planLower.includes('grocery') && planLower.includes('e-commerce')) {
        displayPlan = 'All-in-One Active';
    } else if (planLower.includes('both')) {
        displayPlan = 'Food + Grocery Active';
    } else if (planLower.includes('all-in-one')) {
        displayPlan = 'All-in-One Active';
    } else {
        displayPlan = plan + ' Active';
    }

    planBadge.textContent = displayPlan;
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
   LOCK SYSTEM
========================================= */

let lastDelivered = localStorage.getItem("lastDelivered") || "none";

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
    plan = plan.toString().toLowerCase().trim();
    console.log("🔥 getAllowedPlatforms input:", plan);

    if(plan.includes("all-in-one") || plan.includes("all in one")) {
        console.log("🔥 Allowed: ALL");
        return PLATFORM_CONFIG.all;
    }
    // 🔥 FOOD + E-COMMERCE
    if(plan.includes("food") && plan.includes("e-commerce")) {
        console.log("🔥 Allowed: FOOD + E-COMMERCE");
        return [...PLATFORM_CONFIG.food,...PLATFORM_CONFIG.ecommerce];
    }
    // 🔥 GROCERY + E-COMMERCE
    if(plan.includes("grocery") && plan.includes("e-commerce")) {
        console.log("🔥 Allowed: GROCERY + E-COMMERCE");
        return [...PLATFORM_CONFIG.grocery,...PLATFORM_CONFIG.ecommerce];
    }
    if(plan.includes("e-commerce") || plan.includes("ecommerce")) {
        console.log("🔥 Allowed: E-COMMERCE");
        return PLATFORM_CONFIG.ecommerce;
    }
    if(plan.includes("both")) {
        console.log("🔥 Allowed: BOTH - Food + Grocery");
        return [...PLATFORM_CONFIG.food,...PLATFORM_CONFIG.grocery];
    }
    if(plan.includes("food")) {
        console.log("🔥 Allowed: FOOD");
        return PLATFORM_CONFIG.food;
    }
    if(plan.includes("grocery")) {
        console.log("🔥 Allowed: GROCERY");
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

    // Case 1: Koi plan nahi hai
    if(!currentPlanLower || currentPlanLower === 'none') {
        return targetCategory;
    }

    // Case 2: Already All-in-One
    if(currentPlanLower.includes("all-in-one")) {
        return "all-in-one";
    }

    // Case 3: Food plan hai
    if(currentPlanLower.includes("food") &&!currentPlanLower.includes("grocery") &&!currentPlanLower.includes("e-commerce")) {
        if(targetCategory === "quick-commerce-food") return "quick-commerce-food";
        if(targetCategory === "quick-commerce-grocery") return "both";
        if(targetCategory === "e-commerce") return "food-ecommerce";
    }

    // Case 4: Grocery plan hai
    if(currentPlanLower.includes("grocery") &&!currentPlanLower.includes("food") &&!currentPlanLower.includes("e-commerce")) {
        if(targetCategory === "quick-commerce-grocery") return "quick-commerce-grocery";
        if(targetCategory === "quick-commerce-food") return "both";
        if(targetCategory === "e-commerce") return "grocery-ecommerce";
    }

    // Case 5: E-commerce plan hai
    if(currentPlanLower.includes("e-commerce") || currentPlanLower.includes("ecommerce")) {
        if(targetCategory === "e-commerce") return "e-commerce";
        if(targetCategory === "quick-commerce-food") return "food-ecommerce";
        if(targetCategory === "quick-commerce-grocery") return "grocery-ecommerce";
    }

    // Case 6: Both plan hai - koi bhi click = All-in-One
    if(currentPlanLower.includes("both")) {
        return "all-in-one";
    }

    // Case 7: food-ecommerce ya grocery-ecommerce hai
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
        currentFilter = "Food"; // Default Food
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

  // 🔥 HAMESHA 3 BUTTONS DIKHAO - PLAN CHECK MAT KARO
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

    const planLower = currentPlan? currentPlan.toLowerCase() : "";
    console.log("🔥 initFilterButtons planLower:", planLower);

    // 🔥 FIX 4: FILTER LOGIC - DEFAULT SELECTION
    if(planLower.includes("all-in-one") || planLower.includes("all in one")){
        currentFilter = "All-in-One";
    } else if(planLower.includes("food") && planLower.includes("e-commerce")) {
        currentFilter = "E-Commerce";
    } else if(planLower.includes("grocery") && planLower.includes("e-commerce")) {
        currentFilter = "E-Commerce";
    } else if(planLower.includes("e-commerce") || planLower.includes("ecommerce")){
        currentFilter = "E-Commerce";
    } else if(planLower.includes("both")){
        currentFilter = "Quick Commerce";
        setTimeout(() => {
            subPlanRow.style.display = "flex";
            renderSubFilters();
            currentFilter = "Food"; // Default Food
            updateFilterUI();
            initDashboard();
        }, 100);
    } else if(planLower.includes("food")){
        currentFilter = "Quick Commerce";
        setTimeout(() => {
            subPlanRow.style.display = "flex";
            renderSubFilters();
            currentFilter = "Food";
            updateFilterUI();
            initDashboard();
        }, 100);
    } else if(planLower.includes("grocery")){
        currentFilter = "Quick Commerce";
        setTimeout(() => {
            subPlanRow.style.display = "flex";
            renderSubFilters();
            currentFilter = "Grocery";
            updateFilterUI();
            initDashboard();
        }, 100);
    } else {
        currentFilter = "E-Commerce";
    }

    console.log("🔥 Plan:", currentPlan, "| Auto Filter:", currentFilter);

    mainBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            handleMainFilter(this.dataset.plan);
        });
    });

    // 🔥 FIX: Quick Commerce pe hamesha sub-tabs dikhao
    if(currentFilter!== "Quick Commerce" &&!planLower.includes("food") &&!planLower.includes("grocery") &&!planLower.includes("both")){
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

/* ================= DASHBOARD - UPGRADE BUTTON - 🔥 FIXED V6.8 ================= */

function initDashboard(){
    const tbody = document.getElementById("ordersTableBody");
    if(!tbody) return;
    tbody.innerHTML = "";

    console.log("🔥 Current Plan:", currentPlan, "| Filter:", currentFilter);

    const allowedPlatforms = getAllowedPlatforms(currentPlan);
    const filterPlatforms = getPlatformsFromFilter(currentFilter);
    console.log("🔥 Allowed Platforms:", allowedPlatforms);
    console.log("🔥 Filter Platforms:", filterPlatforms);

    // 🔥 FIX: Pehle sab orders banao, phir filter karo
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

    // 🔥 FILTER: Sirf current filter ke orders dikhao
    let orders = allOrders.filter(o => filterPlatforms.includes(o.platform));

    // Agar filter ke baad 0 hai to random se bharo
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

    orders.sort((a,b)=>b.profit - a.profit);

    console.log(`🔥 Showing ${orders.length} orders for ${currentFilter}`);

    if(orders.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center;padding:20px;">
                    No orders available for ${currentFilter}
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
        <td>
            <img src="${getLogo(o.platform)}" alt="${o.platform}">
            ${o.platform}
        </td>
        <td>#VT${o.id}</td>
        <td>COD</td>
        <td>₹${o.amount}</td>
        <td>${o.km} KM</td>
        <td class="${isHigh && o.isAllowed? "green" : ""}">₹${o.profit}</td>
        <td>
            <button class="btn accept"
                    ${profitLocked &&!planLocked? 'disabled' : ''}>
                ${planLocked? 'Upgrade' : (profitLocked? 'Locked' : 'Accept')}
            </button>
        </td>
        `;

        const btn = tr.querySelector("button");
        btn.onclick = () => {
            if(planLocked){
                let category = getUpgradeCategory(o.platform);
                console.log("🔥 Platform:", o.platform, "| Final Category:", category);

                let targetTab = 'ecom';
                if(['Swiggy','Zomato'].includes(o.platform)) targetTab = 'food';
                else if(['Zepto','Instamart','Blinkit'].includes(o.platform)) targetTab = 'grocery';
                else if(['Amazon','Flipkart','Meesho','Myntra'].includes(o.platform)) targetTab = 'ecom';

                showToast(`Upgrade to ${category} plan`);
                localStorage.setItem("allowUpgrade", "true");
                localStorage.setItem("upgradeTarget", targetTab);
                setTimeout(()=>{
                    window.location.href = `subscription.html?plan=${category}&tab=${targetTab}`;
                }, 800);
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

        updateLocalStats(platform, "complete", profit);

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
        localStorage.setItem("lastDelivered", lastDelivered);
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

async function verifyUser(){
    if(!validateId()) return;

    let idType = document.getElementById("idType").value;
    const idNum = document.getElementById("idNumber").value.toUpperCase();
    const token = localStorage.getItem("token");
    const previewImg = document.getElementById("preview");
    const photo = previewImg.src;

    if(idType === 'Aadhaar Card' || idType === 'aadhaar') idType = 'Aadhar';
    if(idType === 'PAN Card' || idType === 'pan') idType = 'PAN';

    if(!photo || photo.includes('149071.png')){
        showToast("Upload Profile Photo 📸", "error");
        return;
    }

    try {
        const res = await fetch('/api/user/verify-profile', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ idType, idNum, photo })
        });

        const data = await res.json();

        if (!res.ok ||!data.success) {
          throw new Error(data.error || 'Verify failed');
        }

        showToast("Verification Successful! ✅");

        setTimeout(() => {
            document.getElementById("verifyModal").style.display = "none";
            location.reload();
        }, 1000);
    } catch (err) {
        showToast(err.message || "Verification failed ❌", "error");
    }
}

function openVerify(){
    document.getElementById("verifyModal").style.display = "flex";
    document.body.classList.add("modal-open");
}

function logout(){
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
    localStorage.removeItem("vitaranStats");
    window.location.href="login.html";
}