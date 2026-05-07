/************************************************
 * Vitaran - SUBSCRIPTION PAGE LOGIC V7.1
 * NUCLEAR FIX: Clear stale data + Force E-Commerce
 ************************************************/

document.addEventListener("DOMContentLoaded", async () => {
  const token = localStorage.getItem("token");
  const allowUpgrade = localStorage.getItem("allowUpgrade");
  
  // 🔥 NUCLEAR FIX 1: Agar upgrade nahi hai to sab localStorage clear karo
  if (allowUpgrade !== 'true') {
    localStorage.removeItem("upgradeTarget");
    localStorage.removeItem("allowUpgrade");
  }

  // Logged in user with plan ko dashboard bhejo
  if (token && allowUpgrade !== 'true') {
    try {
      const res = await fetch("/api/auth/me", {
        method: "POST",
        headers: { "Content-Type":"application/json" },
        body: JSON.stringify({ token })
      });
      const data = await res.json();
      
      if (data.success && data.user.plan) {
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