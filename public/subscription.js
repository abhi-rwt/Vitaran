/************************************************
 * Vitaran - SUBSCRIPTION PAGE LOGIC V7.6
 * FIX: Handle food-ecommerce & grocery-ecommerce plans
 ************************************************/

console.time('PageLoad');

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

        const response = await fetch('/api/auth/me', {
            method: "POST",
            headers: { "Content-Type":"application/json" },
            body: JSON.stringify({ token })
        });

        if (!response.ok) throw new Error('API failed');

        const data = await response.json();
        const user = data.user || data;

        localStorage.setItem('user', JSON.stringify(user));
        localStorage.setItem('userCacheTime', now);
        console.log('🔥 Fresh user cached:', user.plan);

        return user;
    }
}

/* =========================================
   🔥 NORMALIZE PLAN NAME - Strip duration + standardize format
========================================= */

function normalizePlanName(planName) {
    if (!planName || planName === 'none' || planName === '') return null;

    let p = planName.trim().toLowerCase();

    // Remove duration patterns: "1 Month", "3 Months", "1 Year", "1 Year" etc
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

// 🔥 Format date to DD/MM/YYYY
function formatDate(dateStr) {
    if (!dateStr) return 'N/A';
    try {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-IN'); // DD/MM/YYYY format
    } catch (err) {
        return 'N/A';
    }
}

// 🔥 Show current plan details for active users - BUG 3 & 4 FIX
// BUG 3 FIX: Support multiple separate plans (don't auto-merge)
// BUG 4 FIX: Only show All-in-One if user.plan === "all-in-one", not auto-merge
function showCurrentPlan(user) {
    // console.log('Plan from API:', user.plan);
    // console.log('Subscriptions array:', user.subscriptions);
    // console.log('Plans array:', user.plans);

    const container = document.querySelector('.subscription-box');
    const normalized = normalizePlanName(user.plan);

    // 🔥 Check if backend sends subscriptions or plans array
    let plansToShow = [];

    if (Array.isArray(user.subscriptions) && user.subscriptions.length > 0) {
        // Backend sends subscriptions array - show each separately
        // console.log("🔥 User has multiple subscriptions array:", user.subscriptions);
        plansToShow = user.subscriptions;
    } else if (Array.isArray(user.plans) && user.plans.length > 0) {
        // Backend sends plans array - show each separately
        // console.log("🔥 User has multiple plans array:", user.plans);
        plansToShow = user.plans;
    } else if (user.plan && user.plan!== 'none') {
        // Single plan - wrap in array
        plansToShow = [{ plan: user.plan, price: user.planPrice, validity: user.validity, startedOn: user.startedOn, expiresOn: user.expiresOn }];
    }

    // 🔥 BUG 4 FIX: Only show All-in-One if explicitly "all-in-one", never auto-merge
    const isAllInOne = normalized === 'all-in-one';
    const isBoth = normalized === 'both';

    let planCardsHTML = '';

    plansToShow.forEach(planObj => {
        const planNorm = normalizePlanName(planObj.plan || planObj);
        let planDisplayName = 'Unknown Plan';
        let features = [];

        if (planNorm === 'both') {
            planDisplayName = 'Food + Grocery Plan';
            features = [
                'Swiggy Orders', 'Zomato Orders',
                'Zepto Orders', 'Instamart Orders', 'Blinkit Orders',
                'Unlimited Deliveries', 'Profitable Order Highlighted'
            ];
        } else if (planNorm === 'all-in-one') {
            planDisplayName = 'All-in-One Plan';
            features = [
                'Amazon Orders', 'Flipkart Orders', 'Meesho Orders', 'Myntra Orders',
                'Swiggy Orders', 'Zomato Orders', 'Zepto Orders', 'Instamart Orders', 'Blinkit Orders',
                'Unlimited Deliveries', 'Profitable Order Highlighted'
            ];
        } else if (planNorm === 'food-ecommerce') {
            planDisplayName = 'Food + E-Commerce Plan';
            features = [
                'Swiggy Orders', 'Zomato Orders',
                'Amazon Orders', 'Flipkart Orders', 'Meesho Orders', 'Myntra Orders',
                'Unlimited Deliveries', 'Profitable Order Highlighted'
            ];
        } else if (planNorm === 'grocery-ecommerce') {
            planDisplayName = 'Grocery + E-Commerce Plan';
            features = [
                'Zepto Orders', 'Instamart Orders', 'Blinkit Orders',
                'Amazon Orders', 'Flipkart Orders', 'Meesho Orders', 'Myntra Orders',
                'Unlimited Deliveries', 'Profitable Order Highlighted'
            ];
        } else if (planNorm === 'e-commerce') {
            planDisplayName = 'E-Commerce Plan';
            features = [
                'Amazon Orders', 'Flipkart Orders', 'Meesho Orders', 'Myntra Orders',
                'Unlimited Deliveries', 'Profitable Order Highlighted'
            ];
        } else if (planNorm === 'quick-commerce-food') {
            planDisplayName = 'Food Delivery Plan';
            features = [
                'Swiggy Orders', 'Zomato Orders',
                'Unlimited Deliveries', 'Profitable Order Highlighted'
            ];
        } else if (planNorm === 'quick-commerce-grocery') {
            planDisplayName = 'Grocery Delivery Plan';
            features = [
                'Zepto Orders', 'Instamart Orders', 'Blinkit Orders',
                'Unlimited Deliveries', 'Profitable Order Highlighted'
            ];
        }

        const price = planObj.price || planObj.planPrice || 'N/A';
        const validity = planObj.validity || 'N/A';
        const startedOn = formatDate(planObj.startedOn || planObj.startedOn);
        const expiresOn = formatDate(planObj.expiresOn || planObj.expiresOn);

        planCardsHTML += `
            <div class="plan-card active-plan">
                <div class="plan-title">
                    <span class="plan-name">${planDisplayName}</span>
                </div>

                <div class="plan-price">₹${price}</div>

                <div class="plan-details">
                    <div class="plan-detail">
                        <span>Validity</span>
                        <strong>${validity}</strong>
                    </div>
                    <div class="plan-detail">
                        <span>Started On</span>
                        <strong>${startedOn}</strong>
                    </div>
                    <div class="plan-detail">
                        <span>Expires On</span>
                        <strong>${expiresOn}</strong>
                    </div>
                </div>

                <div class="plan-features">
                    <ul>
                        ${features.map(f => `<li>${f}</li>`).join('')}
                    </ul>
                </div>
            </div>
        `;
    });

    container.innerHTML = `
        <img src="/logos/logo.png" class="main-logo" alt="Logo">
        <div class="auth-title">Your Current Plan${plansToShow.length > 1? 's' : ''}</div>

        <div class="current-plan-display">
            ${planCardsHTML}

            <div class="plan-actions" style="display: flex; gap: 10px; margin-top: 20px;">
                <button class="subscribe-btn" onclick="window.location.href='dashboard.html'">Go to Dashboard</button>
                <button class="upgrade-btn" onclick="upgradePlan()">Upgrade Plan</button>
            </div>
        </div>
    `;

    // console.log("🔥 Showing current plan(s):", user.plan, "| Plans array:", user.plans, "| Normalized:", normalized);
}

function upgradePlan() {
    localStorage.setItem("allowUpgrade", "true");
    window.location.href = 'subscription.html';
}

function showEcom() {
  document.getElementById('ecomPlans').style.display = 'block';
  document.getElementById('quickPlans').style.display = 'none';
  document.getElementById('allPlans').style.display = 'none';
  document.getElementById('tab-ecom').classList.add('active');
  document.getElementById('tab-quick').classList.remove('active');
  document.getElementById('tab-all').classList.remove('active');
}

function showQuick() {
  document.getElementById('ecomPlans').style.display = 'none';
  document.getElementById('quickPlans').style.display = 'block';
  document.getElementById('allPlans').style.display = 'none';
  document.getElementById('tab-quick').classList.add('active');
  document.getElementById('tab-ecom').classList.remove('active');
  document.getElementById('tab-all').classList.remove('active');
}

function showAll() {
  document.getElementById('ecomPlans').style.display = 'none';
  document.getElementById('quickPlans').style.display = 'none';
  document.getElementById('allPlans').style.display = 'block';
  document.getElementById('tab-all').classList.add('active');
  document.getElementById('tab-ecom').classList.remove('active');
  document.getElementById('tab-quick').classList.remove('active');
}

function showFood() {
  document.getElementById('foodPlans').style.display = 'block';
  document.getElementById('groceryPlans').style.display = 'none';
  document.getElementById('bothPlans').style.display = 'none';
  setQuick(0);
}

function showGrocery() {
  document.getElementById('foodPlans').style.display = 'none';
  document.getElementById('groceryPlans').style.display = 'block';
  document.getElementById('bothPlans').style.display = 'none';
  setQuick(1);
}

function showBoth() {
  document.getElementById('foodPlans').style.display = 'none';
  document.getElementById('groceryPlans').style.display = 'none';
  document.getElementById('bothPlans').style.display = 'block';
  setQuick(2);
}

function setQuick(i) {
  document.querySelectorAll('.switch-btn2').forEach((btn, idx) => {
    btn.classList.toggle('active', idx === i);
  });
}

async function buyPlan(plan, amount){
  try{
    console.log("🔥 buyPlan called with plan:", plan, "| amount:", amount);

    const token = localStorage.getItem("token");
    if(!token){
      showToast("Please login first.", "error");
      window.location.href = "login.html";
      return;
    }

    const orderRes = await fetch("/api/payment/create-order",{
      method:"POST",
      headers:{ "Content-Type":"application/json" },
      body: JSON.stringify({ amount })
    });

    if(!orderRes.ok){
      showToast("Server not responding. Please retry.", "error");
      return;
    }

    const orderData = await orderRes.json();
    if(orderData.status!== "ok"){
      showToast("Order creation failed: " + orderData.message, "error");
      return;
    }

    var options = {
      key: orderData.key,
      amount: amount * 100,
      currency: "INR",
      name: "Vitaran",
      description: plan,
      image: "https://vitaran.onrender.com/logos/logo.png",
      order_id: orderData.order.id,

      handler: async function () {
        // 🔥 FIX: Auto-detect if user has existing plan
        const user = await getCachedUser();
        const hasExistingPlan = user.plan && user.plan!== 'none';
        const isUpgrade = localStorage.getItem("allowUpgrade") === 'true' || hasExistingPlan;

        const endpoint = isUpgrade? "/api/subscription/upgrade" : "/api/subscription/save";

        console.log("🔥 Sending to backend - endpoint:", endpoint, "| plan:", plan, "| hasExistingPlan:", hasExistingPlan);

        const saveRes = await fetch(endpoint, {
          method:"POST",
          headers:{ "Content-Type":"application/json" },
          body: JSON.stringify({ token: token, plan: plan })
        });

        const saveData = await saveRes.json();
        if(saveData.success){
          console.log("🔥 Plan saved successfully:", saveData);
          // 🔥 FIX: Clear ONLY user cache, preserve token
          localStorage.removeItem("allowUpgrade");
          localStorage.removeItem("upgradeTarget");
          localStorage.removeItem("user");
          localStorage.removeItem("userCacheTime");
          localStorage.removeItem("userId");
          // Don't clear token: localStorage.getItem("token") stays
          sessionStorage.setItem('forceRefresh', 'true');
          sessionStorage.setItem('newPlan', saveData.user?.plan || plan);
          console.log("🔥 User cache cleared, token preserved - redirecting with new plan:", saveData.user?.plan || plan);
          window.location.replace("dashboard.html");
        } else {
          alert("Plan save failed: " + saveData.error);
        }
      },
      theme: { color:"#0093FF" }
    };

    var rzp = new Razorpay(options);
    rzp.open();

  } catch(err){
    console.log("Payment Error:", err);
    alert("Something went wrong");
  }
}

// 🔥 DOMContentLoaded: Check for active plan and show current plan details - UPGRADE FLOW FIX
document.addEventListener('DOMContentLoaded', async () => {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            window.location.href = '/login.html';
            return;
        }

        // 🔥 FIX: Check upgrade flow from dashboard + force refresh flag
        const urlParams = new URLSearchParams(window.location.search);
        const isUpgradeFlow = urlParams.get('upgrade') === 'true' ||
                              sessionStorage.getItem('upgradeFlow') === 'true';
        const forceRefresh = sessionStorage.getItem('forceRefresh') === 'true';

        console.log('🔥 Upgrade flow detected:', isUpgradeFlow, '| Force refresh:', forceRefresh);

        // Clear force refresh flag
        if (forceRefresh) {
            sessionStorage.removeItem('forceRefresh');
        }

        const user = await getCachedUser(forceRefresh);
        console.log('API Response:', { user });

        const allowUpgrade = localStorage.getItem("allowUpgrade");

        if (allowUpgrade!== 'true') {
            localStorage.removeItem("upgradeTarget");
            localStorage.removeItem("allowUpgrade");
        }

        // 🔥 FIX: Upgrade flow mein current plan skip karo
        if (user.plan && user.plan!== 'none' && allowUpgrade!== 'true' &&!isUpgradeFlow) {
            document.body.style.display = "block";
            showCurrentPlan(user);
            return;
        }

        // Upgrade flow - flag clear karo
        if (isUpgradeFlow) {
            sessionStorage.removeItem('upgradeFlow');
            console.log('🔥 Showing plans grid for upgrade');
        }

        document.body.style.display = "block";

        const tabParam = urlParams.get('tab');

        if(allowUpgrade === 'true' && tabParam === 'food') {
            showQuick();
            showFood();
        } else if(allowUpgrade === 'true' && tabParam === 'grocery') {
            showQuick();
            showGrocery();
        } else if(allowUpgrade === 'true' && tabParam === 'all') {
            showAll();
        } else {
            showEcom();
        }

    } catch (error) {
        console.error('Subscription page error:', error);
        document.body.innerHTML = `
            <div style="text-align:center;padding:50px;font-family:sans-serif">
                <h2>Loading Dashboard...</h2>
                <p>Redirecting you to dashboard</p>
            </div>
        `;
        setTimeout(() => {
            window.location.href = '/dashboard.html';
        }, 1500);
    }
});

console.timeEnd('PageLoad');