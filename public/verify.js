/* =========================================================
   VITARAN — Profile verification page
   Posts to /api/auth/complete-profile (same endpoint the
   dashboard modal uses), so behaviour stays consistent.
   ========================================================= */

var photoData = "";

document.addEventListener("DOMContentLoaded", function () {
  if (!localStorage.getItem("token")) {
    window.location.href = "login.html";
  }
  updateIdHint();
});

function updateIdHint() {
  var type = document.getElementById("idType").value;
  var hint = document.getElementById("idHint");
  var input = document.getElementById("idNumber");
  if (!hint) return;

  if (type === "aadhaar") {
    hint.textContent = "12 digits, no spaces — e.g. 123456789012";
    input.maxLength = 12;
    input.placeholder = "12-digit Aadhaar number";
  } else if (type === "pan") {
    hint.textContent = "10 characters — e.g. ABCDE1234F";
    input.maxLength = 10;
    input.placeholder = "ABCDE1234F";
  } else {
    hint.textContent = "Choose an ID type to see the format.";
    input.maxLength = 12;
    input.placeholder = "Enter ID number";
  }
}

function handlePhoto(event) {
  var file = event.target.files && event.target.files[0];
  if (!file) return;

  if (file.size > 2 * 1024 * 1024) {
    showModal("Photo is larger than 2 MB. Please choose a smaller image.");
    event.target.value = "";
    return;
  }

  var reader = new FileReader();
  reader.onload = function (e) {
    photoData = e.target.result;
    document.getElementById("photoPreview").src = photoData;
    showToast("Photo added", "success");
  };
  reader.readAsDataURL(file);
}

function validateId() {
  var type = document.getElementById("idType").value;
  var num = document.getElementById("idNumber").value.trim().toUpperCase();

  if (!type) {
    showToast("Please select an ID type", "error");
    return false;
  }
  if (type === "aadhaar" && !/^\d{12}$/.test(num)) {
    showToast("Aadhaar must be exactly 12 digits", "error");
    return false;
  }
  if (type === "pan" && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(num)) {
    showToast("PAN format should be ABCDE1234F", "error");
    return false;
  }
  return true;
}

async function verifyUser() {
  var token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "login.html";
    return;
  }
  if (!validateId()) return;

  if (!photoData) {
    showToast("Please upload a profile photo", "error");
    return;
  }

  var type = document.getElementById("idType").value;
  var idType = type === "aadhaar" ? "Aadhar" : "PAN";
  var idNum = document.getElementById("idNumber").value.trim().toUpperCase();

  var btn = document.getElementById("verifyBtn");
  var reset = setLoading(btn, "Verifying…");

  try {
    var res = await fetch("/api/auth/complete-profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token: token,
        plan: (JSON.parse(localStorage.getItem("user") || "{}").plan) || "E-Commerce",
        idType: idType,
        idNum: idNum,
        photo: photoData
      })
    });

    var data = await res.json();

    if (data.success) {
      showModal("Profile verified successfully. Opening your dashboard…", true);
      var user = JSON.parse(localStorage.getItem("user") || "{}");
      user.isVerified = true;
      user.profileCompleted = true;
      user.photo = photoData;
      localStorage.setItem("user", JSON.stringify(user));
      setTimeout(function () { window.location.href = "dashboard.html"; }, 1200);
    } else {
      showModal(data.error || data.message || "Verification failed");
      reset();
    }
  } catch (err) {
    console.error(err);
    showModal("Server error. Please try again.");
    reset();
  }
}
