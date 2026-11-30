// Shared waitlist handler. POSTs to /api/waitlist (Cloudflare Pages Function). The list name
// "joat" is kept as-is so existing sign-ups and the backend keep working after the rename.
// If the backend isn't configured (404/503/network), the visitor is told sign-ups aren't open yet. Nothing is faked.
function vorWaitlist(formId,inputId,okId,errId,list){
  var f=document.getElementById(formId),i=document.getElementById(inputId),ok=document.getElementById(okId),er=document.getElementById(errId);
  f.addEventListener('submit',function(e){e.preventDefault();er.hidden=true;
    var v=(i.value||'').trim();if(v.length<3||v.length>200){er.textContent='Please enter a valid email or @handle.';er.hidden=false;return;}
    fetch('/api/waitlist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({contact:v,list:list})})
    .then(function(r){if(r.ok){f.hidden=true;ok.hidden=false;}else{throw 0;}})
    .catch(function(){er.textContent="Sign-ups aren't open yet. Please check back soon.";er.hidden=false;});
  });
}
