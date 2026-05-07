/************************************************
 * Vitaran - SUBSCRIPTION PAGE LOGIC V7.1
 * NUCLEAR FIX: Clear stale data + Force E-Commerce
 ************************************************/

/* =========================================
   🔥 NORMALIZE PLAN NAME - Strip duration + standardize format
========================================= */

function normalizePlanName(planName) {
    if (!planName || planName === 'none' || planName === '') return null;

    let p = planName.trim().toLowerCase();

    // Remove duration patterns: "1 Month", "3 Months", "1 Year", "1 Year" etc
    p = p.replace(/\d+\s*(months?|years?)/gi, '').trim();

    // Handle variations of Food + Grocery / Both
    if (p.includes('food') && p.includes('grocery')) {
        return 'both';
    }
    if (p === 'both' || p === 'quick commerce') {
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

// 🔥 Show current plan details for active users
function showCurrentPlan(user) {
    const container = document.querySelector('.subscription-box');
    const normalized = normalizePlanName(user.plan);

    let planDisplayName = 'Unknown Plan';
    let features = [];

    if (normalized === 'both') {
        planDisplayName = 'Food + Grocery Plan';
        features = [
            'Swiggy Orders', 'Zomato Orders',
            'Zepto Orders', 'Instamart Orders', 'Blinkit Orders',
            'Unlimited Deliveries', 'Profitable Order Highlighted'
        ];
    } else if (normalized === 'all-in-one') {
        planDisplayName = 'All-in-One Plan';
        features = [
            'Amazon Orders', 'Flipkart Orders', 'Meesho Orders', 'Myntra Orders',
            'Swiggy Orders', 'Zomato Orders', 'Zepto Orders', 'Instamart Orders', 'Blinkit Orders',
            'Unlimited Deliveries', 'Profitable Order Highlighted'
        ];
    } else if (normalized === 'e-commerce') {
        planDisplayName = 'E-Commerce Plan';
        features = [
            'Amazon Orders', 'Flipkart Orders', 'Meesho Orders', 'Myntra Orders',
            'Unlimited Deliveries', 'Profitable Order Highlighted'
        ];
    } else if (normalized === 'quick-commerce-food') {
        planDisplayName = 'Food Delivery Plan';
        features = [
            'Swiggy Orders', 'Zomato Orders',
            'Unlimited Deliveries', 'Profitable Order Highlighted'
        ];
    } else if (normalized === 'quick-commerce-grocery') {
        planDisplayName = 'Grocery Delivery Plan';
        features = [
            'Zepto Orders', 'Instamart Orders', 'Blinkit Orders',
            'Unlimited Deliveries', 'Profitable Order Highlighted'
        ];
    }

    container.innerHTML = `
        <img src="/logos/logo.png" class="main-logo" alt="Logo">
        <div class="auth-title">Your Current Plan</div>

        <div class="current-plan-display">
            <div class="plan-card active-plan">
                <div class="plan-title">
                    <span class="plan-name">${planDisplayName}</span>
                </div>

                <div class="plan-price">₹${user.planPrice || 'N/A'}</div>

                <div class="plan-details">
                    <div class="plan-detail">
                        <span>Validity</span>
                        <strong>${user.validity || 'N/A'}</strong>
                    </div>
                    <div class="plan-detail">
                        <span>Started On</span>
                        <strong>${formatDate(user.startedOn)}</strong>
                    </div>
                    <div class="plan-detail">
                        <span>Expires On</span>
                        <strong>${formatDate(user.expiresOn)}</strong>
                    </div>
                </div>

                <div class="plan-features">
                    <ul>
                        ${features.map(f => `<li>${f}</li>`).join('')}
                    </ul>
                </div>

                <div class="plan-actions">
                    <button class="subscribe-btn" onclick="window.location.href='dashboard.html'">Go to Dashboard</button>
                    <button class="upgrade-btn" onclick="upgradePlan()">Upgrade Plan</button>
                </div>
            </div>
        </div>
    `;

    console.log("🔥 Showing current plan:", user.plan, "| Normalized:", normalized);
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
    const token = localStorage.getItem("token");
    if(!token){
      alert("Please login first.");
      window.location.href = "login.html";
      return;
    }

    const orderRes = await fetch("/api/payment/create-order",{
      method:"POST",
      headers:{ "Content-Type":"application/json" },
      body: JSON.stringify({ amount })
    });

    if(!orderRes.ok){
      alert("Server not responding");
      return;
    }

    const orderData = await orderRes.json();
    if(orderData.status !== "ok"){
      alert("Order creation failed: " + orderData.message);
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
        const isUpgrade = localStorage.getItem("allowUpgrade");
        const endpoint = isUpgrade ? "/api/subscription/upgrade" : "/api/subscription/save";
        
        const saveRes = await fetch(endpoint, {
          method:"POST",
          headers:{ "Content-Type":"application/json" },
          body: JSON.stringify({ token: token, plan: plan })
        });

        const saveData = await saveRes.json();
        if(saveData.success){
          localStorage.removeItem("allowUpgrade");
          localStorage.removeItem("upgradeTarget");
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

// 🔥 DOMContentLoaded: Check for active plan and show current plan details
document.addEventListener("DOMContentLoaded", async () => {
  const token = localStorage.getItem("token");
  const allowUpgrade = localStorage.getItem("allowUpgrade");

  // 🔥 NUCLEAR FIX 1: Agar upgrade nahi hai to sab localStorage clear karo
  if (allowUpgrade !== 'true') {
    localStorage.removeItem("upgradeTarget");
    localStorage.removeItem("allowUpgrade");
  }

  // 🔥 Check if user has active plan - show current plan instead of purchase options
  if (token && allowUpgrade !== 'true') {
    try {
      const res = await fetch("/api/auth/me", {
        method: "POST",
        headers: { "Content-Type":"application/json" },
        body: JSON.stringify({ token })
      });
      const data = await res.json();

      if (data.success && data.user.plan && data.user.plan !== 'none') {
        console.log("🔥 User has active plan:", data.user.plan);
        showCurrentPlan(data.user);
        return; // Don't show purchase options
      }
    } catch (err) {
      console.log("Subscription guard error:", err);
    }
  }

  // 🔥 Continue with purchase flow if no active plan or upgrade mode
  document.body.style.display = "block";

  const urlParams = new URLSearchParams(window.location.search);
  const tabParam = urlParams.get('tab');

  console.log("🔥 FINAL CHECK | Tab:", tabParam, "| Upgrade:", allowUpgrade);

  // 🔥 NUCLEAR FIX 2: Sirf upgrade flow mein Quick Commerce kholo
  if(allowUpgrade === 'true' && tabParam === 'food') {
    showQuick();
    showFood();
  } else if(allowUpgrade === 'true' && tabParam === 'grocery') {
    showQuick();
    showGrocery();
  } else if(allowUpgrade === 'true' && tabParam === 'all') {
    showAll();
  } else {
    // 🔥 HARD DEFAULT: Har halat mein E-Commerce
    showEcom();
  }
});