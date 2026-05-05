// Menu + Dark Mode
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

// 🔥 PLAN MAPPING - DURATION HANDLE
function getPlanInfo(planName) {
    if(!planName || planName === 'none' || planName === '') return null;

    let p = planName.toLowerCase().trim();
    let validityDays = 30;

    // Duration extract karo
    if(p.includes('3 month') || p.includes('3month')) {
        validityDays = 90;
        p = p.replace('3 month', '').replace('3month', '').trim();
    } else if(p.includes('6 month') || p.includes('6month')) {
        validityDays = 180;
        p = p.replace('6 month', '').replace('6month', '').trim();
    } else if(p.includes('1 year') || p.includes('12 month') || p.includes('12month')) {
        validityDays = 365;
        p = p.replace('1 year', '').replace('12 month', '').replace('12month', '').trim();
    }

    if(p === 'all-in-one' || p === 'all in one') return {...PLAN_DATA['all-in-one'], validityDays};
    if(p === 'e-commerce' || p === 'ecommerce') return {...PLAN_DATA['e-commerce'], validityDays};
    if(p === 'food') return {...PLAN_DATA['quick-commerce-food'], validityDays};
    if(p === 'grocery') return {...PLAN_DATA['quick-commerce-grocery'], validityDays};
    if(p === 'both') return {...PLAN_DATA['both'], validityDays};
    if(p.includes('food') && p.includes('e-commerce')) return {...PLAN_DATA['food-ecommerce'], validityDays};
    if(p.includes('grocery') && p.includes('e-commerce')) return {...PLAN_DATA['grocery-ecommerce'], validityDays};

    return null;
}

// 🔥 NAYA FUNCTION: User ke plans nikalne ke liye
function getUserPlans(user) {
    // Case 1: Backend sahi array bhej raha hai
    if(user.plans && Array.isArray(user.plans) && user.plans.length > 0) {
        return user.plans;
    }

    // Case 2: Comma separated string
    if(user.plan && user.plan.includes(',')) {
        return user.plan.split(',').map(p => p.trim());
    }

    // Case 3: Both ko Food + Grocery mein split karo - JUGAAD
    if(user.plan) {
        const p = user.plan.toLowerCase().trim();
        if(p === 'both' || p.startsWith('both ')) {
            // Duration nikal lo
            const duration = user.plan.match(/\d+\s*month|\d+\s*year/i)?.[0] || '3 Month';
            return [`Food ${duration}`, `Grocery ${duration}`]; // 2 alag plan return karo
        }
        return [user.plan];
    }

    return [];
}

// Plan Data
const PLAN_DATA = {
    'e-commerce': {
        name: 'E-Commerce Plan',
        price: '₹999',
        validity: '30 Days',
        features: [
            'Amazon, Flipkart, Meesho, Myntra orders',
            'Up to 50 orders/day',
            'Priority support',
            'Real-time tracking'
        ]
    },
    'quick-commerce-food': {
        name: 'Food Delivery Plan',
        price: '₹799',
        validity: '30 Days',
        features: [
            'Swiggy, Zomato orders',
            'Up to 40 orders/day',
            'Quick delivery slots',
            'High profit orders'
        ]
    },
    'quick-commerce-grocery': {
        name: 'Grocery Delivery Plan',
        price: '₹799',
        validity: '30 Days',
        features: [
            'Zepto, Instamart, Blinkit orders',
            'Up to 40 orders/day',
            'Fast grocery delivery',
            'Peak hour bonus'
        ]
    },
    'both': {
        name: 'Food + Grocery Plan',
        price: '₹1299',
        validity: '30 Days',
        features: [
            'Swiggy, Zomato, Zepto, Instamart, Blinkit',
            'Up to 60 orders/day',
            'All quick commerce platforms',
            'Priority in high demand areas'
        ]
    },
    'food-ecommerce': {
        name: 'Food → E-commerce Plan',
        price: '₹1499',
        validity: '30 Days',
        features: [
            'Swiggy, Zomato + Amazon, Flipkart, Meesho, Myntra',
            'Up to 70 orders/day',
            'Best of both worlds',
            'Maximum earnings potential'
        ]
    },
    'grocery-ecommerce': {
        name: 'Grocery → E-commerce Plan',
        price: '₹1499',
        validity: '30 Days',
        features: [
            'Zepto, Instamart, Blinkit + Amazon, Flipkart, Meesho',
            'Up to 70 orders/day',
            'Flexible delivery options',
            'Premium support'
        ]
    },
    'all-in-one': {
        name: 'All-in-One Plan',
        price: '₹1999',
        validity: '30 Days',
        features: [
            'All platforms: Amazon, Flipkart, Swiggy, Zomato, Zepto & more',
            'Unlimited orders',
            'Highest priority in allocation',
            'Dedicated account manager',
            '24/7 premium support'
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

    try {
        const res = await fetch('/api/auth/me', {
            method: "POST",
            headers: { "Content-Type":"application/json" },
            body: JSON.stringify({ token })
        });

        const data = await res.json();
        const user = data.user || data;

        console.log("🔥 FULL USER DATA:", user);

        const plansContainer = document.getElementById('plansContainer');
        plansContainer.innerHTML = '';

        // 🔥 getUserPlans() use karo - Both ko split karega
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

        // Har plan ka card banao
        userPlans.forEach((planName, index) => {
            const planInfo = getPlanInfo(planName);

            if(!planInfo) {
                plansContainer.innerHTML += `
                    <div class="current-plan-card">
                        <h2 style="color:#ff3d00;">Unknown Plan: ${planName}</h2>
                        <p class="plan-status error">Contact support - Invalid plan</p>
                    </div>
                `;
                return;
            }

            const validityDays = planInfo.validityDays || 30;
            const startDate = user.planStartDates?.[index]? new Date(user.planStartDates[index]) : new Date();
            const endDate = user.planExpiryDates?.[index]? new Date(user.planExpiryDates[index]) : new Date(Date.now() + validityDays*24*60*60*1000);

            const planCard = `
                <div class="current-plan-card">
                    <h2>${planInfo.name}</h2>
                    <p class="plan-status">Active</p>

                    <div class="plan-details">
                        <div class="plan-detail">
                            <span>Plan Price</span>
                            <strong>${planInfo.price}</strong>
                        </div>
                        <div class="plan-detail">
                            <span>Validity</span>
                            <strong>${validityDays} Days</strong>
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
});