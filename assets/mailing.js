// Mailing list signup: POSTs to /api/mailing (Cloudflare Pages Function, MAILING KV ledger).
// Nothing is faked: if the back end is unreachable the visitor is told to try again.
(function () {
  var f = document.getElementById("ml"), email = document.getElementById("ml-email"), consent = document.getElementById("ml-consent"),
    trap = document.getElementById("ml-site"), ok = document.getElementById("ml-ok"), er = document.getElementById("ml-err"), btn = document.getElementById("ml-btn");
  if (!f) return;
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    er.hidden = true;
    var v = (email.value || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || v.length > 200) { er.textContent = "Please enter a valid email address."; er.hidden = false; return; }
    if (!consent.checked) { er.textContent = "Please tick the box to agree to receive emails."; er.hidden = false; return; }
    btn.disabled = true; btn.textContent = "Joining...";
    fetch("/api/mailing", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: v, consent: true, source: "mailing-page", website: trap.value }) })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function () { f.hidden = true; ok.hidden = false; })
      .catch(function () { er.textContent = "Couldn't save your signup. Please try again in a moment."; er.hidden = false; btn.disabled = false; btn.textContent = "Join the mailing list"; });
  });
})();
