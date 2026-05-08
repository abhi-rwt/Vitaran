// Menu + Dark Mode
console.time('PageLoad');

/* =========================================
   CACHED USER FETCH - Performance Optimization
========================================= */

async function getCachedUser() {
    const cachedUser = localStorage.getItem('user');
    const cacheTime = localStorage.getItem('userCacheTime');
    const now = Date.now();

    // Use cache if less than 5 minutes old
    if (cachedUser && cacheTime && (now - cacheTime < 5 * 60 * 1000)) {
        return JSON.parse(cachedUser);
    } else {
        // Fetch fresh and cache it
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

        return user;
    }
}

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

function logout(){
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
    localStorage.removeItem("user");
    localStorage.removeItem("userCacheTime");
    window.location.href="login.html";
}

// 🔥 FIX: DAYS LEFT CALCULATE KARO - +1 day for today
function getDaysRemaining(endDate) {
    if (!endDate) return 0;
    const now = new Date();
    const end = new Date(endDate);
    // Time reset karo dono ka - sirf date compare ho
    now.setHours(0, 0);
    end.setHours(0, 0, 0, 0);
    const diffTime = end - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0? diffDays : 0;
}

// 🔥 SAHI PRICES - ALAG-ALAG PLANS KE LIYE
const PLAN_PRICES = {
    'e-commerce': {
        '1m': 199,
        '3m': 499,
        '12m': 1199
    },
    'quick-commerce-food': {
        '1m': 149,
        '3m': 399,
        '12m': 999
    },
    'quick-commerce-grocery': {
        '1m': 149,
        '3m': 399,
        '12m': 999
    },
    'both': {
        '1m': 249,
        '3m': 599,
        '12m': 1599
    },
    'food-ecommerce': {
        '1m': 299,
        '3m': 749,
        '12m': 1899
    },
    'grocery-ecommerce': {
        '1m': 299,
        '3m': 749,
        '12m': 1899
    },
    'all-in-one': {
        '1m': 299,
        '3m': 799,
        '12m': 1999
    }
};

// 🔥 Plan Data - Features
const PLAN_DATA = {
    'e-commerce': {
        name: 'E-Commerce Plan',
        features: [
            'Amazon Orders',
            'Flipkart Orders',
            'Meesho Orders',
            'Myntra Orders',
            'Unlimited Deliveries',
            'Profitable Order Highlighted'
        ]
    },
    'quick-commerce-food': {
        name: 'Food Delivery Plan',
        features: [
            'Swiggy Orders',
            'Zomato Orders',
            'Unlimited Deliveries',
            'Profitable Order Highlighted'
        ]
    },
    'quick-commerce-grocery': {
        name: 'Grocery Delivery Plan',
        features: [
            'Zepto Orders',
            'Instamart Orders',
            'Blinkit Orders',
            'Unlimited Deliveries',
            'Profitable Order Highlighted'
        ]
    },
    'both': {
        name: 'Food + Grocery Plan',
        features: [
            'Swiggy Orders',
            'Zomato Orders',
            'Zepto Orders',
            'Instamart Orders',
            'Blinkit Orders',
            'Unlimited Deliveries',
            'Profitable Order Highlighted'
        ]
    },
    'food-ecommerce': {
        name: 'Food + E-Commerce Plan',
        features: [
            'Swiggy Orders', 'Zomato Orders',
            'Amazon Orders', 'Flipkart Orders', 'Meesho Orders', 'Myntra Orders',
            'Unlimited Deliveries',
            'Profitable Order Highlighted'
        ]
    },
    'grocery-ecommerce': {
        name: 'Grocery + E-Commerce Plan',
        features: [
            'Zepto Orders', 'Instamart Orders', 'Blinkit Orders',
            'Amazon Orders', 'Flipkart Orders', 'Meesho Orders', 'Myntra Orders',
            'Unlimited Deliveries',
            'Profitable Order Highlighted'
        ]
    },
    'all-in-one': {
        name: 'All-in-One Plan',
        features: [
            'Amazon Orders',
            'Flipkart Orders',
            'Meesho Orders',
            'Myntra Orders',
            'Swiggy Orders',
            'Zomato Orders',
            'Zepto Orders',
            'Instamart Orders',
            'Blinkit Orders',
            'Unlimited Deliveries',
            'Profitable Order Highlighted'
        ]
    }
};

// PLAN MAPPING - SAHI DAYS + PRICE
function getPlanInfo(planName, userApiData = null) {
    if(!planName || planName === 'none' || planName === '') return null;

    let originalPlanName = planName.trim();
    let p = originalPlanName.toLowerCase();

    let duration = 1; // months
    let validityDays = 30;
    let displayValidity = '1 Month';

    const monthMatch = p.match(/(\d+)\s*month/i);
    const yearMatch = p.match(/(\d+)\s*year/i);

    if(monthMatch) {
        duration = parseInt(monthMatch[1]);
        validityDays = duration * 30;
        displayValidity = `${duration} ${duration === 1? 'Month' : 'Months'}`;
        p = p.replace(/\d+\s*months?/i, '').trim();
    } else if(yearMatch) {
        duration = parseInt(yearMatch[1]) * 12;
        validityDays = parseInt(yearMatch[1]) * 365;
        displayValidity = `${yearMatch[1]} ${yearMatch[1] === '1'? 'Year' : 'Years'}`;
        p = p.replace(/\d+\s*years?/i, '').trim();
    }

    // Use normalizePlanName to handle all variations
    const basePlanKey = normalizePlanName(planName);

    if(!basePlanKey ||!PLAN_PRICES[basePlanKey]) {
        console.log("🔥 Plan not found in PLAN_PRICES:", basePlanKey, "Original:", planName);
        return null;
    }

    const planPrices = PLAN_PRICES[basePlanKey];
    let price = planPrices[duration + 'm'] || planPrices['1m'];

    // If API provides planPrice, use that instead
    if(userApiData && userApiData.planPrice) {
        price = userApiData.planPrice;
    }

    const planDetails = PLAN_DATA[basePlanKey];

    return {
    ...planDetails,
        validityDays,
        displayValidity,
        price: `₹${price}`,
        duration: duration,
        basePlanKey: basePlanKey // 🔥 Add this for splitting
    };
}

function goToUpgrade() {
    localStorage.setItem("allowUpgrade", "true");
    window.location.href = 'subscription.html';
}

// 🔥 CREATE PLAN CARD - ALAG DATA HAR CARD KE LIYE + CORRECT PRICES
function createPlanCard(plan, price, validity, startDate, endDate) {
    const planInfo = getPlanInfo(plan, { planPrice: price });
    if(!planInfo) {
        return `
            <div class="current-plan-card">
                <h2 style="color:#ff3d00;">Unknown Plan: ${plan}</h2>
                <p class="plan-status error">Contact support - Invalid plan</p>
            </div>
        `;
    }

    const start = startDate? new Date(startDate).toLocaleDateString('en-IN') : 'N/A';
    const end = endDate? new Date(endDate).toLocaleDateString('en-IN') : 'N/A';
    const displayValidity = validity || planInfo.displayValidity || 'N/A';

    const endDateObj = endDate? new Date(endDate) : null;
    const daysLeft = endDateObj? getDaysRemaining(endDateObj) : 'N/A';

    // 🔥 FIX: Split food-ecommerce & grocery-ecommerce into 2 cards with CORRECT individual prices
    if (planInfo.basePlanKey === 'food-ecommerce') {
        let cardsHTML = '';

        // Get duration for price lookup
        const duration = planInfo.duration || 1;

        // Food Card - Use actual food plan price
        const foodPrice = PLAN_PRICES['quick-commerce-food'][duration + 'm'] || 149;
        const foodInfo = PLAN_DATA['quick-commerce-food'];
        cardsHTML += `
            <div class="current-plan-card">
                <div class="plan-header">
                    <h2>Food Delivery Plan</h2>
                    <div class="plan-price">₹${foodPrice}</div>
                </div>
                <div class="plan-details">
                    <div class="detail-row"><span>Validity:</span><strong>${displayValidity}</strong></div>
                    <div class="detail-row"><span>Started:</span><strong>${start}</strong></div>
                    <div class="detail-row"><span>Expires:</span><strong>${end}</strong></div>
                    <div class="detail-row"><span>Days Left:</span><strong style="color: ${typeof daysLeft === 'number' && daysLeft < 7? '#ff3d00' : '#00aa00'}">${daysLeft} days</strong></div>
                </div>
                <div class="plan-features">
                    <h3>Features</h3>
                    <ul>${foodInfo.features.map(f => `<li>${f}</li>`).join('')}</ul>
                </div>
                <div class="plan-actions">
                    <button class="upgrade-btn" onclick="goToUpgrade()">Upgrade Plan</button>
                </div>
            </div>
        `;

        // E-Commerce Card - Use actual ecom plan price
        const ecomPrice = PLAN_PRICES['e-commerce'][duration + 'm'] || 199;
        const ecomInfo = PLAN_DATA['e-commerce'];
        cardsHTML += `
            <div class="current-plan-card">
                <div class="plan-header">
                    <h2>E-Commerce Plan</h2>
                    <div class="plan-price">₹${ecomPrice}</div>
                </div>
                <div class="plan-details">
                    <div class="detail-row"><span>Validity:</span><strong>${displayValidity}</strong></div>
                    <div class="detail-row"><span>Started:</span><strong>${start}</strong></div>
                    <div class="detail-row"><span>Expires:</span><strong>${end}</strong></div>
                    <div class="detail-row"><span>Days Left:</span><strong style="color: ${typeof daysLeft === 'number' && daysLeft < 7? '#ff3d00' : '#00aa00'}">${daysLeft} days</strong></div>
                </div>
                <div class="plan-features">
                    <h3>Features</h3>
                    <ul>${ecomInfo.features.map(f => `<li>${f}</li>`).join('')}</ul>
                </div>
                <div class="plan-actions">
                    <button class="upgrade-btn" onclick="goToUpgrade()">Upgrade Plan</button>
                </div>
            </div>
        `;
        return cardsHTML;
    }
    else if (planInfo.basePlanKey === 'grocery-ecommerce') {
        let cardsHTML = '';
        const duration = planInfo.duration || 1;

        // Grocery Card - Use actual grocery plan price
        const groceryPrice = PLAN_PRICES['quick-commerce-grocery'][duration + 'm'] || 149;
        const groceryInfo = PLAN_DATA['quick-commerce-grocery'];
        cardsHTML += `
            <div class="current-plan-card">
                <div class="plan-header">
                    <h2>Grocery Delivery Plan</h2>
                    <div class="plan-price">₹${groceryPrice}</div>
                </div>
                <div class="plan-details">
                    <div class="detail-row"><span>Validity:</span><strong>${displayValidity}</strong></div>
                    <div class="detail-row"><span>Started:</span><strong>${start}</strong></div>
                    <div class="detail-row"><span>Expires:</span><strong>${end}</strong></div>
                    <div class="detail-row"><span>Days Left:</span><strong style="color: ${typeof daysLeft === 'number' && daysLeft < 7? '#ff3d00' : '#00aa00'}">${daysLeft} days</strong></div>
                </div>
                <div class="plan-features">
                    <h3>Features</h3>
                    <ul>${groceryInfo.features.map(f => `<li>${f}</li>`).join('')}</ul>
                </div>
                <div class="plan-actions">
                    <button class="upgrade-btn" onclick="goToUpgrade()">Upgrade Plan</button>
                </div>
            </div>
        `;

        // E-Commerce Card - Use actual ecom plan price
        const ecomPrice = PLAN_PRICES['e-commerce'][duration + 'm'] || 199;
        const ecomInfo = PLAN_DATA['e-commerce'];
        cardsHTML += `
            <div class="current-plan-card">
                <div class="plan-header">
                    <h2>E-Commerce Plan</h2>
                    <div class="plan-price">₹${ecomPrice}</div>
                </div>
                <div class="plan-details">
                    <div class="detail-row"><span>Validity:</span><strong>${displayValidity}</strong></div>
                    <div class="detail-row"><span>Started:</span><strong>${start}</strong></div>
                    <div class="detail-row"><span>Expires:</span><strong>${end}</strong></div>
                    <div class="detail-row"><span>Days Left:</span><strong style="color: ${typeof daysLeft === 'number' && daysLeft < 7? '#ff3d00' : '#00aa00'}">${daysLeft} days</strong></div>
                </div>
                <div class="plan-features">
                    <h3>Features</h3>
                    <ul>${ecomInfo.features.map(f => `<li>${f}</li>`).join('')}</ul>
                </div>
                <div class="plan-actions">
                    <button class="upgrade-btn" onclick="goToUpgrade()">Upgrade Plan</button>
                </div>
            </div>
        `;
        return cardsHTML;
    }

    // Normal single card for other plans
    const displayPrice = price || planInfo.price.replace('₹', '') || 'N/A';
    return `
        <div class="current-plan-card">
            <div class="plan-header">
                <h2>${planInfo.name}</h2>
                <div class="plan-price">₹${displayPrice}</div>
            </div>

            <div class="plan-details">
                <div class="detail-row">
                    <span>Validity:</span>
                    <strong>${displayValidity}</strong>
                </div>
                <div class="detail-row">
                    <span>Started:</span>
                    <strong>${start}</strong>
                </div>
                <div class="detail-row">
                    <span>Expires:</span>
                    <strong>${end}</strong>
                </div>
                <div class="detail-row">
                    <span>Days Left:</span>
                    <strong style="color: ${typeof daysLeft === 'number' && daysLeft < 7? '#ff3d00' : '#00aa00'}">${daysLeft} days</strong>
                </div>
            </div>

            <div class="plan-features">
                <h3>Features</h3>
                <ul>
                    ${planInfo.features.map(f => `<li>${f}</li>`).join('')}
                </ul>
            </div>

            <div class="plan-actions">
                <button class="upgrade-btn" onclick="goToUpgrade()">Upgrade Plan</button>
            </div>
        </div>
    `;
}

// Load Plan Data
document.addEventListener("DOMContentLoaded", async () => {
    if(localStorage.getItem('darkMode') === 'true') {
        document.body.classList.add('dark');
        const btn = document.getElementById('darkModeBtn');
        if(btn) btn.innerText = '☀️ Light Mode';
    }

    const token = localStorage.getItem("token");
    if(!token){
        window.location.href = "login.html";
        return;
    }

    // Show skeleton loader immediately
    const plansContainer = document.getElementById('plansContainer');
    plansContainer.innerHTML = `
        <div class="current-plan-card skeleton">
            <div class="skeleton-title"></div>
            <div class="skeleton-text"></div>
            <div class="skeleton-text short"></div>
        </div>
    `;

    try {
        const user = await getCachedUser();
        console.log("🔥 User plan from API:", user.plan);

        // 🔥 FIX: Check for no plan at the start
        if (!user.plan || user.plan === 'none' || user.plan === '') {
            plansContainer.innerHTML = `
                <div class="no-plan-card">
                    <h2>No Active Plan</h2>
                    <p>You haven't purchased any subscription yet.</p>
                    <button class="buy-subscription-btn" onclick="window.location.href='subscription.html'">Buy Subscription</button>
                </div>
            `;
            return; // Exit early, don't show plan cards
        }

        plansContainer.innerHTML = '';

        // Check if user has subscriptions array - show separate cards
        if (user.subscriptions && user.subscriptions.length > 0) {
            user.subscriptions.forEach(sub => {
                const card = createPlanCard(sub.plan, sub.price, sub.validity, sub.startedOn, sub.expiresOn);
                plansContainer.innerHTML += card;
            });
        } else if (user.plan && user.plan!== 'none') {
            // Single plan - calculate dates from planActivatedAt
            const planInfo = getPlanInfo(user.plan, { planPrice: user.planPrice });
            let startDate = user.planActivatedAt || user.createdAt; // 🔥 FIX: Fallback to createdAt
            let endDate = null;

            if (startDate) {
                const start = new Date(startDate);
                // 🔥 FIX: Add validityDays to start date
                endDate = new Date(start.getTime() + (planInfo.validityDays * 24 * 60 * 60 * 1000));
            }

            const card = createPlanCard(user.plan, user.planPrice, user.validity, startDate, endDate);
            plansContainer.innerHTML += card;
        } else {
            // No plan
            plansContainer.innerHTML = `
                <div class="current-plan-card">
                    <h2>No Active Plan</h2>
                    <p class="plan-status error">Please purchase a plan</p>
                </div>
            `;
        }

        const userPhoto = document.getElementById("userPhoto");
        if(userPhoto && user.photo) userPhoto.src = user.photo;

    } catch (err) {
        console.error('Plan page error:', err);
        document.getElementById('plansContainer').innerHTML = `
            <div class="current-plan-card">
                <h2>Error loading plans</h2>
                <p class="plan-status error">Redirecting to dashboard...</p>
            </div>
        `;
        setTimeout(() => {
            window.location.href = '/dashboard.html';
        }, 2000);
    }
});

console.timeEnd('PageLoad');