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

// 🔥 FIX: PLAN MAPPING - EXACT MATCH
function getPlanInfo(planName) {
    if(!planName) return null;
    const p = planName.toLowerCase().trim();

    // Exact match pehle check karo
    if(p === 'all-in-one' || p === 'all in one') return PLAN_DATA['all-in-one'];
    if(p === 'e-commerce' || p === 'ecommerce') return PLAN_DATA['e-commerce'];
    if(p === 'food') return PLAN_DATA['quick-commerce-food'];
    if(p === 'grocery') return PLAN_DATA['quick-commerce-grocery'];
    if(p === 'both') return PLAN_DATA['both'];
    if(p.includes('food') && p.includes('e-commerce')) return PLAN_DATA['food-ecommerce'];
    if(p.includes('grocery') && p.includes('e-commerce')) return PLAN_DATA['grocery-ecommerce'];
    
    return PLAN_DATA['e-commerce']; // fallback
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

        console.log("🔥 User Plan from API:", user.plan);

        // 🔥 FIX: Use proper mapping
        const planInfo = getPlanInfo(user.plan);
        
        if(!planInfo) {
            document.getElementById('planName').innerText = 'No Active Plan';
            return;
        }

        // Update UI
        document.getElementById('planName').innerText = planInfo.name;
        document.getElementById('planPrice').innerText = planInfo.price;
        document.getElementById('planValidity').innerText = planInfo.validity;

        // Dates - agar backend se aaye to use karo warna mock
        const startDate = user.planStartDate ? new Date(user.planStartDate) : new Date();
        const endDate = user.planExpiryDate ? new Date(user.planExpiryDate) : new Date(Date.now() + 30*24*60*60*1000);

        document.getElementById('planStartDate').innerText = startDate.toLocaleDateString('en-IN');
        document.getElementById('planExpiryDate').innerText = endDate.toLocaleDateString('en-IN');
        document.getElementById('planStatus').innerText = 'Active';

        // Features
        const featuresHTML = planInfo.features.map(f => `
            <div class="feature-item">
                <div class="feature-icon">✓</div>
                <span>${f}</span>
            </div>
        `).join('');
        document.getElementById('featuresList').innerHTML = featuresHTML;

        // User photo
        const userPhoto = document.getElementById("userPhoto");
        if(userPhoto && user.photo) userPhoto.src = user.photo;

    } catch (err) {
        console.error(err);
        document.getElementById('planName').innerText = 'Error loading plan';
        document.getElementById('planStatus').innerText = 'Please try again';
    }
});