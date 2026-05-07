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

    // Remove duration patterns: "1 Month", "3 Months", "1 Year", "1 Year" etc
    p = p.replace(/\d+\s*(months?|years?)/gi, '').trim();

    // Handle variations of Food + Grocery / Both - ONLY if explicitly "both"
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
    window.location.href="login.html";
}

// 🔥 DAYS LEFT CALCULATE KARO
function getDaysRemaining(endDate) {
    const now = new Date();
    const end = new Date(endDate);
    // Time reset karo dono ka - sirf date compare ho
    now.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);
    const diffTime = end - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0? diffDays : 0;
}

// 🔥 PLAN MAPPING - SAHI DAYS + PRICE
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
        // console.log("🔥 Invalid plan name:", planName, "| Normalized:", basePlanKey);
        return null;
    }

    const planPrices = PLAN_PRICES[basePlanKey];
    let price = planPrices[duration + 'm'] || planPrices['1m'];

    // 🔥 If API provides planPrice, use that instead (for "both" plan with combined price)
    if(userApiData && userApiData.planPrice) {
        price = userApiData.planPrice;
        // console.log("🔥 Using API planPrice:", price, "for plan:", basePlanKey);
    }

    const planDetails = PLAN_DATA[basePlanKey];

    return {
    ...planDetails,
        validityDays,
        displayValidity,
        price: `₹${price}`,
        duration: duration
    };
}

// 🔥 User ke plans nikalne ke liye - FIX: Don't split "both" plans
function getUserPlans(user) {
    if(user.plans && Array.isArray(user.plans) && user.plans.length > 0) {
        return user.plans;
    }
    if(user.plan && user.plan.includes(',')) {
        return user.plan.split(',').map(p => p.trim());
    }
    if(user.plan) {
        // Return plan as-is - don't split "both" into 2 cards
        return [user.plan];
    }
    return [];
}

// 🔥 SAHI PRICES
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
    'all-in-one': {
        '1m': 299,
        '3m': 799,
        '12m': 1999
    }
};

// Plan Data - Features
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

function goToUpgrade() {
    localStorage.setItem("allowUpgrade", "true");
    window.location.href = 'subscription.html';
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
        <div class="current-plan-card skeleton">
            <div class="skeleton-title"></div>
            <div class="skeleton-text"></div>
            <div class="skeleton-text short"></div>
        </div>
    `;

    try {
        const user = await getCachedUser();
        // console.log("🔥 FULL USER DATA:", user);

        const plansContainer = document.getElementById('plansContainer');
        plansContainer.innerHTML = '';

        const userPlans = getUserPlans(user);

        if(userPlans.length === 0) {
            plansContainer.innerHTML = `
                <div class="current-plan-card">
                    <h2>No Active Plan</h2>
                    <p class="plan-status error">Please purchase a plan</p>
                </div>
            `;
            return;
        }

        userPlans.forEach((planName, index) => {
            const planInfo = getPlanInfo(planName, user);

            if(!planInfo) {
                plansContainer.innerHTML += `
                    <div class="current-plan-card">
                        <h2 style="color:#ff3d00;">Unknown Plan: ${planName}</h2>
                        <p class="plan-status error">Contact support - Invalid plan</p>
                    </div>
                `;
                return;
            }

            // 🔥 Use API data for dates if available
            let startDate = new Date();
            let endDate = new Date();

            // Prefer API startedOn/expiresOn over planStartDates array
            if(user.startedOn) {
                startDate = new Date(user.startedOn);
            } else if(user.planStartDates?.[index]) {
                startDate = new Date(user.planStartDates[index]);
            }

            if(user.expiresOn) {
                endDate = new Date(user.expiresOn);
            } else if(user.planExpiryDates?.[index]) {
                endDate = new Date(user.planExpiryDates[index]);
            } else {
                // Calculate endDate if not provided
                endDate = new Date(startDate);
                if(planInfo.duration >= 12) {
                    endDate.setFullYear(endDate.getFullYear() + Math.floor(planInfo.duration / 12));
                } else {
                    endDate.setMonth(endDate.getMonth() + planInfo.duration);
                }
            }

            // 🔥 DAYS LEFT CALCULATE
            const daysLeft = getDaysRemaining(endDate);
            const daysLeftText = daysLeft > 0? `${daysLeft} days left` : 'Expired';
            const daysLeftColor = daysLeft > 7? '#00a65a' : daysLeft > 0? '#ff9800' : '#ff3d00';

// console.log("🔥 Rendering plan:", planName, "| Normalized:", normalizePlanName(planName));

            const planCard = `
                <div class="current-plan-card">
                    <h2>${planInfo.name}</h2>
                    <p class="plan-status" style="color:${daysLeftColor};font-weight:700;">
                        ${daysLeft > 0? 'Active' : 'Expired'} • ${daysLeftText}
                    </p>

                    <div class="plan-details">
                        <div class="plan-detail">
                            <span>Plan Price</span>
                            <strong>${planInfo.price}</strong>
                        </div>
                        <div class="plan-detail">
                            <span>Validity</span>
                            <strong>${planInfo.displayValidity}</strong>
                        </div>
                        <div class="plan-detail">
                            <span>Started On</span>
                            <strong>${startDate.toLocaleDateString('en-IN')}</strong>
                        </div>
                        <div class="plan-detail">
                            <span>Expires On</span>
                            <strong>${endDate.toLocaleDateString('en-IN')}</strong>
                        </div>
                    </div>

                    <div class="features-list">
                        <h3>Plan Features</h3>
                        ${planInfo.features.map(f => `
                            <div class="feature-item">
                                <div class="feature-icon">✓</div>
                                <span>${f}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
            plansContainer.innerHTML += planCard;
        });

        const userPhoto = document.getElementById("userPhoto");
        if(userPhoto && user.photo) userPhoto.src = user.photo;

    } catch (err) {
        console.error(err);
        document.getElementById('plansContainer').innerHTML = `
            <div class="current-plan-card">
                <h2>Error loading plans</h2>
                <p class="plan-status error">Please try again</p>
            </div>
        `;
    }
});c o n s o l e . t i m e E n d ( ' P a g e L o a d ' ) ; 
 
 c o n s o l e . t i m e E n d ( ' P a g e L o a d ' ) ; 
 
 