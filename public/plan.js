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

        const planKey = user.plan?.toLowerCase().replace(/ /g, '-') || 'e-commerce';
        const planInfo = PLAN_DATA[planKey] || PLAN_DATA['e-commerce'];

        // Update UI
        document.getElementById('planName').innerText = planInfo.name;
        document.getElementById('planPrice').innerText = planInfo.price;
        document.getElementById('planValidity').innerText = planInfo.validity;

        // Mock dates - replace with real data from backend
        const startDate = new Date();
        const endDate = new Date();
        endDate.setDate(endDate.getDate() + 30);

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
    }
});