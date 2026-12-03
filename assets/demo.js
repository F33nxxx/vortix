// Free 30-day beta demo signup + Stripe $0 card verification handoff.
// Never collects raw card numbers on vor7ix.org — hands off prefilled email directly to Stripe.
(function () {
  var STRIPE_VERIFY_URL = "https://buy.stripe.com/test_aFa4gB6PyaWI5xmeLs8k802";
  var form = document.getElementById("demo-form");
  if (!form) return;
  var emailEl = document.getElementById("demo-email");
  var nameEl = document.getElementById("demo-name");
  var agreeEl = document.getElementById("demo-agree");
  var errEl = document.getElementById("demo-err");
  var btn = document.getElementById("demo-submit");
  var ready = document.getElementById("demo-ready");
  var savedEmail = document.getElementById("demo-saved-email");
  var stripeLink = document.getElementById("demo-stripe-link");

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    errEl.hidden = true;
    var email = (emailEl.value || "").trim();
    var name = (nameEl.value || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errEl.textContent = "Please enter a valid email address.";
      errEl.hidden = false;
      emailEl.focus();
      return;
    }
    if (name.length < 2) {
      errEl.textContent = "Please enter your name for cardholder verification.";
      errEl.hidden = false;
      nameEl.focus();
      return;
    }
    if (!agreeEl.checked) {
      errEl.textContent = "Please confirm the beta demo terms above before continuing.";
      errEl.hidden = false;
      return;
    }

    btn.disabled = true;
    btn.textContent = "Saving signup...";

    var verifyUrl = STRIPE_VERIFY_URL + "?prefilled_email=" + encodeURIComponent(email);

    // Record email signup via /api/waitlist (non-blocking if backend is not yet connected).
    fetch("/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contact: email, name: name, list: "demo30" })
    }).catch(function () {}).finally(function () {
      savedEmail.textContent = email;
      stripeLink.href = verifyUrl;
      form.hidden = true;
      ready.hidden = false;
    });
  });
})();
