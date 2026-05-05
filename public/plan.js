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

// 🔥 FIX: PLAN MAPPING - DURATION HANDLE KARO
function getPlanInfo(planName) {
    if(!planName || planName === 'none' || planName === '') return null;
    
    let p = planName.toLowerCase().trim();
    let validityDays = 30; // default

    // Duration extract karo: "Both 3 Month" → "both" + 90 days
    if(p.includes('3 month') || p.includes('3month')) {
        validityDays = 90;
        p = p.replace('3 month', '').replace('3month', '').trim();
    } else if(p.includes('6 month') || p.includes('6month')) {
        validityDays = 180;
        p = p.replace('6 month', '').replace('6month', '').trim();
    } else if(p.includes('1 year') || p.includes('12 month')) {
        validityDays = 365;
        p = p.replace('1 year', '').replace('12 month', '').replace('12month', '').trim();
    }

    // Exact match pehle check karo
    if(p === 'all-in-one' || p === 'all in one') return {...PLAN_DATA['all-in-one'], validityDays};
    if(p === 'e-commerce' || p === 'ecommerce') return {...PLAN_DATA['e-commerce'], validityDays};
    if(p === 'food') return {...PLAN_DATA['quick-commerce-food'], validityDays};
    if(p === 'grocery') return {...PLAN_DATA['quick-commerce-grocery'], validityDays};
    if(p === 'both') return {...PLAN_DATA['both'], validityDays};
    if(p.includes('food') && p.includes('e-commerce')) return {...PLAN_DATA['food-ecommerce'], validityDays};
    if(p.includes('grocery') && p.includes('e-commerce')) return {...PLAN_DATA['grocery-ecommerce'], validityDays};
    
    return null;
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
        console.log("🔥 User Plan from API:", user.plan);

        if(!user.plan || user.plan === 'none' || user.plan === '') {
            document.getElementById('planName').innerText = 'No Active Plan';
            document.getElementById('planStatus').innerText = 'Please purchase a plan';
            document.getElementById('planStatus').style.color = '#ff3d00';
            document.getElementById('planPrice').innerText = '₹0';
            document.getElementById('planValidity').innerText = '0 Days';
            document.getElementById('planStartDate').innerText = '--';
            document.getElementById('planExpiryDate').innerText = '--';
            document.getElementById('featuresList').innerHTML = `
                <div class="feature-item">
                    <div class="feature-icon" style="background:#ffebee;color:#ff3d00;">!</div>
                    <span>No active subscription found. Click Upgrade to buy a plan.</span>
                </div>
            `;
            const userPhoto = document.getElementById("userPhoto");
            if(userPhoto && user.photo) userPhoto.src = user.photo;
            return;
        }

        const planInfo = getPlanInfo(user.plan);
        
        if(!planInfo) {
            document.getElementById('planName').innerText = `Unknown Plan: ${user.plan}`;
            document.getElementById('planStatus').innerText = 'Contact support - Invalid plan';
            document.getElementById('planStatus').style.color = '#ff3d00';
            document.getElementById('planPrice').innerText = '₹?';
            document.getElementById('planValidity').innerText = '? Days';
            document.getElementById('featuresList').innerHTML = `
                <div class="feature-item">
                    <div class="feature-icon" style="background:#ffebee;color:#ff3d00;">!</div>
                    <span>Plan "${user.plan}" not recognized. Please contact support.</span>
                </div>
            `;
            const userPhoto = document.getElementById("userPhoto");
            if(userPhoto && user.photo) userPhoto.src = user.photo;
            return;
        }

        // Update UI
        document.getElementById('planName').innerText = planInfo.name;
        document.getElementById('planPrice').innerText = planInfo.price;
        
        // 🔥 Validity days from plan name
        const validityDays = planInfo.validityDays || 30;
        document.getElementById('planValidity').innerText = validityDays + ' Days';

        const startDate = user.planStartDate? new Date(user.planStartDate) : new Date();
        const endDate = user.planExpiryDate? new Date(user.planExpiryDate) : new Date(Date.now() + validityDays*24*60*60*1000);

        document.getElementById('planStartDate').innerText = startDate.toLocaleDateString('en-IN');
        document.getElementById('planExpiryDate').innerText = endDate.toLocaleDateString('en-IN');
        document.getElementById('planStatus').innerText = 'Active';
        document.getElementById('planStatus').style.color = '#00a65a';

        const featuresHTML = planInfo.features.map(f => `
            <div class="feature-item">
                <div class="feature-icon">✓</div>
                <span>${f}</span>
            </div>
        `).join('');
        document.getElementById('featuresList').innerHTML = featuresHTML;

        const userPhoto = document.getElementById("userPhoto");
        if(userPhoto && user.photo) userPhoto.src = user.photo;

    } catch (err) {
        console.error(err);
        document.getElementById('planName').innerText = 'Error loading plan';
        document.getElementById('planStatus').innerText = 'Please try again';
        document.getElementById('planStatus').style.color = '#ff3d00';
    }
});