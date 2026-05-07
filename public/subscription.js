/************************************************
 * Vitaran - SUBSCRIPTION PAGE LOGIC V7.2
 * FIX: Plan not activating after payment - Cache bust + Send plan
 ************************************************/

// 🔥 PLAN MAP - Backend ko exact plan name bhejna hai
const PLAN_MAP = {
    'E-Commerce 1 Month': 'e-commerce',
    'E-Commerce 3 Months': 'e-commerce',
    'E-Commerce 12 Months': 'e-commerce',
    'Food 1 Month': 'food',
    'Food 3 Months': 'food',
    'Food 12 Months': 'food',
    'Grocery 1 Month': 'grocery',
    'Grocery 3 Months': 'grocery',
    'Grocery 12 Months': 'grocery',
    'Food+Grocery 1 Month': 'both',
    'Food+Grocery 3 Months': 'both',
    'Food+Grocery 12 Months': 'both',
    'All-in-One 1 Month': 'all-in-one',
    'All-in-One 3 Months': 'all-in-one',
    'All-in-One 12 Months': 'all-in-one'
};

document.addEventListener("DOMContentLoaded", async () => {
  const token = localStorage.getItem("token");
  const allowUpgrade = localStorage.getItem("allowUpgrade");

  // 🔥 NUCLEAR FIX 1: Agar upgrade nahi hai to sab localStorage clear karo
  if (allowUpgrade!== 'true') {
    localStorage.removeItem("upgradeTarget");
    localStorage.removeItem("allowUpgrade");
  }

  // Logged in user with plan ko dashboard bhejo
  if (token && allowUpgrade!== 'true') {
    try {
      const res = await fetch("/api/auth/me", {
        method: "POST",
        headers: {
          "Content-Type":"application/json",
          "Cache-Control": "no-cache" // 🔥 Cache mat kar
        },
        body: JSON.stringify({ token })
      });
      const data = await res.json();

      if (data.success && data.user.plan!== 'none') {
        window.location.replace("dashboard.html");
        return;
      }
    } catch (err) {
      console.log("Subscription guard error:", err);
    }
  }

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

async function buyPlan(planName, amount){
  try{
    const token = localStorage.getItem("token");
    if(!token){
      alert("Please login first.");
      window.location.href = "login.html";
      return;
    }

    const backendPlan = PLAN_MAP[planName] || 'e-commerce';

    const orderRes = await fetch("/api/payment/create-order",{
      method:"POST",
      headers:{ "Content-Type":"application/json" },
      body: JSON.stringify({ amount, plan: backendPlan }) // 🔥 Plan bhi bhejo
    });

    if(!orderRes.ok){
      alert("Server not responding");
      return;
    }

    const orderData = await orderRes.json();
    if(orderData.status!== "ok"){
      alert("Order creation failed: " + orderData.message);
      return;
    }

    var options = {
      key: orderData.key,
      amount: amount * 100,
      currency: "INR",
      name: "Vitaran",
      description: planName,
      image: "https://vitaran.onrender.com/logos/logo.png",
      order_id: orderData.order.id,

      handler: async function (response) {
        const isUpgrade = localStorage.getItem("allowUpgrade");
        const endpoint = isUpgrade? "/api/subscription/upgrade" : "/api/subscription/save";

        const saveRes = await fetch(endpoint, {
          method:"POST",
          headers:{ "Content-Type":"application/json" },
          body: JSON.stringify({
            token: token,
            plan: backendPlan, // 🔥 Backend wala plan bhejo
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_signature: response.razorpay_signature
          })
        });

        const saveData = await saveRes.json();
        if(saveData.success){
          // 🔥 NUCLEAR CLEAR: Sab cache hatao
          localStorage.removeItem("allowUpgrade");
          localStorage.removeItem("upgradeTarget");
          localStorage.removeItem("vitaranStats");
          localStorage.removeItem("userPlan");
          alert("Payment Successful! Plan activated ✅");

          // 🔥 Cache bust karke dashboard pe bhejo
          setTimeout(() => {
            window.location.replace(`dashboard.html?refresh=${Date.now()}`);
          }, 500);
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