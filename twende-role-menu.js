/* TWENDE role menu controller: reliable portal sign-in for desktop and Android WebView. */
(()=>{
 const $=s=>document.querySelector(s);
 const overlay=$("#twendeRoleMenu"),options=$("#twendeRoleOptions");
 if(!overlay||!options){console.error("TWENDE role menu markup missing");return;}
 const show=()=>{overlay.classList.remove("hidden");overlay.setAttribute("aria-hidden","false");document.body.classList.add("twende-role-menu-open");};
 const hide=()=>{overlay.classList.add("hidden");overlay.setAttribute("aria-hidden","true");document.body.classList.remove("twende-role-menu-open");};
 function add(label,description,portal,icon){
  const b=document.createElement("button");b.type="button";b.className="twende-role-option";b.dataset.portal=portal;
  const symbol=document.createElement("span");symbol.textContent=icon;
  const copy=document.createElement("span"),strong=document.createElement("b"),small=document.createElement("small");
  strong.textContent=label;small.textContent=description;copy.append(strong,small);
  const arrow=document.createElement("i");arrow.textContent="›";b.append(symbol,copy,arrow);options.append(b);
 }
 function refresh(){
  options.replaceChildren();
  const snap=window.twendeRoleSnapshot||{role:"rider",guest:true,signedIn:false};
  const entryPortal=new URLSearchParams(window.location.search).get("portal");
  const driverApp=entryPortal==="driver"||entryPortal==="partner", adminApp=entryPortal==="admin";
  $("#twendeRoleMenuIntro").textContent=adminApp?"Administrator control centre access.":driverApp?"Choose your approved driver or vehicle-owner workspace.":snap.guest?"Passenger access is ready. Partner portals require an approved account.":"Choose an authorised TWENDE portal.";
  if(snap.guest&&adminApp){
   const logout=$("#twendeRoleSignOut");
   if(logout)logout.classList.add("hidden");
   options.innerHTML=`
    <div class="twende-entry-brand"><img src="twende-logo.svg" alt="TWENDE"><div><strong>TWENDE</strong><small>ADMINISTRATION</small></div></div>
    <section class="twende-entry-hero"><h2>Administrator <em>Control Centre</em></h2><p>Authorised administrators only. Sign in with your registered administrator email and password.</p></section>
    <form id="twendeAdminLoginForm" class="twende-admin-login-form">
     <label for="twendeAdminEmail">Administrator email address</label>
     <input id="twendeAdminEmail" name="email" type="email" autocomplete="username" placeholder="name@example.com" required>
     <label for="twendeAdminPassword">Password</label>
     <input id="twendeAdminPassword" name="password" type="password" autocomplete="current-password" placeholder="Enter your password" required>
     <p id="twendeAdminLoginError" role="alert" aria-live="polite" class="hidden"></p>
     <button type="submit" class="twende-entry-primary">Sign in to Control Centre</button>
    </form>`;
  }else if(snap.guest){
   const logout=$("#twendeRoleSignOut");
   if(logout)logout.classList.add("hidden");
   const passengerSelected=overlay.dataset.entryRole!=="driver";
   overlay.dataset.entryRole=passengerSelected?"passenger":"driver";
   options.innerHTML=`
    <div class="twende-entry-brand"><img src="twende-logo.svg" alt="TWENDE"><div><strong>TWENDE</strong><small>RIDE CONNECTION</small></div></div>
    <div class="twende-entry-location"><span>⌖</span><strong>Strictly serving Mufumbwe District only</strong></div>
    <section class="twende-entry-hero"><h2>Welcome to <em>TWENDE</em></h2><p>Sign in to book a ride, or join our network of trusted riders.</p></section>
    <div class="twende-entry-tabs" role="group" aria-label="Choose how to use TWENDE">
     <button type="button" data-entry-role="passenger" class="${passengerSelected?"is-active":""}">♙ &nbsp; Passenger</button>
     <button type="button" data-entry-role="driver" class="${!passengerSelected?"is-active":""}">◉ &nbsp; Rider</button>
    </div>
    <button type="button" class="twende-entry-primary" data-entry-action="login">${passengerSelected?"Passenger Login":"Rider Login"}</button>
    <button type="button" class="twende-entry-create" data-entry-action="create">${passengerSelected?"New here? Create an account":"Want to ride with TWENDE? Apply here"}</button>
    <button type="button" class="twende-entry-admin" data-entry-action="admin">Administrator access</button>`;
  }else{
   // Administrator entry is shown only inside the dedicated admin portal.
   // Backend role checks remain authoritative.
   if(adminApp)add(snap.admin?"Administrator Control Centre":"Administrator sign in",snap.admin?"Manage the TWENDE system":"Primary administrator and authorised officers","admin","🛡️");
   if(!adminApp&&(snap.role==="driver"||snap.hasDriverRegistration))add("Rider / Driver portal","View requests and Go Online","driver","🚗");
   if(!adminApp&&(snap.role==="owner"||snap.hasOwnerAccess))add("Vehicle owner portal","Manage fleet, drivers and income","owner","🔑");
   if(!adminApp)add("Passenger home","Return to passenger booking","passenger","♙");
   if(!options.children.length){const p=document.createElement("p");p.className="muted";p.textContent="No approved driver or vehicle-owner access is linked to this account yet.";options.append(p);}
   const logout=$("#twendeRoleSignOut");
   if(logout){logout.classList.remove("hidden");logout.textContent="Log out";overlay.querySelector(".twende-role-sheet")?.insertBefore(logout,options);}
  }
  $("#twendeRolePassenger")?.classList.toggle("hidden",driverApp||adminApp);

 }
 function choose(portal){
  window.twendeRequestedPortal=portal;
  const snap=window.twendeRoleSnapshot||{};
  const allowed=portal==="admin"?snap.admin===true:portal==="driver"?(snap.role==="driver"||snap.hasDriverRegistration):portal==="owner"?(snap.role==="owner"||snap.hasOwnerAccess):false;
  hide();
  if(portal==="passenger"&&snap.signedIn&&!snap.guest){
   window.twendeRequestedPortal=null;
   Promise.resolve(window.twendeSetActivePortal?.("passenger")).then(()=>{
    document.querySelector("#ride-services")?.scrollIntoView({behavior:"smooth",block:"start"});
   });
   return;
  }
  if(portal==="passenger"||portal==="passenger-register"||portal==="driver-register"||portal==="owner-register"){
   window.twendeRequestedPortal=null;
   const dlg=$("#authDialog"),login=$("#loginForm"),register=$("#registerForm"),passengerForm=$("#passengerPhoneForm");
   if(!dlg||!login)return;
   login.classList.add("hidden");
   $("#passwordRecoveryForm")?.classList.add("hidden");$("#passwordUpdateForm")?.classList.add("hidden");
   $("#passengerNameForm")?.classList.add("hidden");
   if(portal==="passenger-register"){
    register?.classList.add("hidden");passengerForm?.classList.remove("hidden");
   }else if(portal==="driver-register"||portal==="owner-register"){
    passengerForm?.classList.add("hidden");register?.classList.remove("hidden");
    const roleField=$("#registerRole");
    if(roleField)roleField.value=portal==="owner-register"?"owner":"driver";
    const heading=register?.querySelector("h2");
    if(heading)heading.textContent=portal==="owner-register"?"Create a Vehicle Owner Account":"Apply as a TWENDE Rider / Driver";
   }else{
    register?.classList.add("hidden");passengerForm?.classList.add("hidden");login.classList.remove("hidden");
    $("#twendePassengerTab")?.click();
   }
   requestAnimationFrame(()=>{try{if(!dlg.open)dlg.showModal();}catch(err){dlg.setAttribute("open","");dlg.style.display="block";}});
   return;
  }
  if(allowed){
   if(portal==="driver"||portal==="owner"||portal==="admin"){
    Promise.resolve(window.twendeSetActivePortal?.(portal)).then(()=>{
     const target=portal==="admin"?"#adminPanel":portal==="driver"?"#driver-panel":"#dashboard";
     $(target)?.scrollIntoView({behavior:"smooth",block:"start"});
    });
   }
   return;
  }
  const dlg=$("#authDialog"),login=$("#loginForm"),register=$("#registerForm");
  if(!dlg||!login){console.error("TWENDE sign-in dialog is missing");return;}
  login.classList.remove("hidden");register?.classList.add("hidden");
  $("#passwordRecoveryForm")?.classList.add("hidden");$("#passwordUpdateForm")?.classList.add("hidden");
  $("#passengerPhoneForm")?.classList.add("hidden");$("#passengerNameForm")?.classList.add("hidden");
  if(portal==="driver"||portal==="owner"||portal==="admin")$("#twendeRiderTab")?.click();
  const title=login.querySelector("h2");
  if(title)title.textContent=portal==="admin"?"Administrator sign in":portal==="owner"?"Vehicle owner sign in":"Driver sign in";
  const roleField=$("#registerRole");
  if(roleField&&(portal==="driver"||portal==="owner"))roleField.value=portal;
  // Open after the role sheet has been removed from the screen. This avoids
  // WebView timing issues when switching from a custom overlay to <dialog>.
  requestAnimationFrame(()=>{
   try{if(!dlg.open)dlg.showModal();}
   catch(err){console.warn("Native sign-in dialog unavailable; using visible fallback.",err);dlg.setAttribute("open","");dlg.style.display="block";}
   if(!dlg.open&&!dlg.hasAttribute("open")){dlg.setAttribute("open","");dlg.style.display="block";}
  });
 }
 options.addEventListener("submit",async e=>{
  const form=e.target.closest("#twendeAdminLoginForm");if(!form)return;
  e.preventDefault();e.stopPropagation();
  const button=form.querySelector('button[type="submit"]'),errorBox=form.querySelector("#twendeAdminLoginError");
  button.disabled=true;errorBox.classList.add("hidden");errorBox.textContent="";
  try{
   if(typeof db==="undefined"||!db.auth)throw new Error("Authentication service is not ready. Refresh and try again.");
   window.twendeRequestedPortal="admin";
   const {data,error}=await db.auth.signInWithPassword({email:form.querySelector("#twendeAdminEmail").value.trim(),password:form.querySelector("#twendeAdminPassword").value});
   if(error)throw error;
   if(typeof onSession!=="function")throw new Error("The TWENDE session handler is unavailable. Refresh and try again.");
   await onSession(data.session);
   const snapshot=window.twendeRoleSnapshot||{};
   if(snapshot.admin!==true)throw new Error("This account is not authorised for the Administrator Control Centre. Use the registered administrator email.");
   await window.twendeSetActivePortal?.("admin");
   window.twendeRequestedPortal=null;
  }catch(err){
   console.error("TWENDE administrator sign-in:",err);
   errorBox.textContent=err?.message||"Administrator sign-in failed. Please try again.";
   errorBox.classList.remove("hidden");
  }finally{button.disabled=false;}
 },true);
 options.addEventListener("click",e=>{
  const roleButton=e.target.closest("button[data-entry-role]");
  if(roleButton){overlay.dataset.entryRole=roleButton.dataset.entryRole;refresh();return;}
  const action=e.target.closest("button[data-entry-action]");
  if(action){
   const selected=overlay.dataset.entryRole==="driver"?"driver":"passenger";
   if(action.dataset.entryAction==="login")choose(selected);
   else if(action.dataset.entryAction==="create")choose(selected==="driver"?"driver-register":"passenger-register");
   else choose("admin");
   return;
  }
  const button=e.target.closest("button[data-portal]");if(!button)return;
  e.preventDefault();e.stopPropagation();choose(button.dataset.portal);
 },true);
 window.twendeShowRoleMenu=()=>{
  try{refresh();show();}
  catch(err){console.error("TWENDE account menu could not open:",err);overlay.classList.remove("hidden");overlay.setAttribute("aria-hidden","false");document.body.classList.add("twende-role-menu-open");}
 };
 window.twendeRefreshRoleMenu=refresh;
 const openRoleMenu=e=>{e?.preventDefault?.();e?.stopPropagation?.();refresh();show();};
 $("#menuBtn")?.addEventListener("click",openRoleMenu);
 $("#twendeHeaderProfileButton")?.addEventListener("click",openRoleMenu);
 document.addEventListener("click",e=>{
  if(e.target.closest("#menuBtn")){e.preventDefault();e.stopPropagation();window.twendeShowRoleMenu();return;}
  if(e.target.closest("#twendeRoleMenuClose")||e.target===overlay){hide();return;}
  if(e.target.closest("#twendeRolePassenger")){hide();window.twendeShowPassengerHub?.("profile");return;}
  if(e.target.closest("#twendeRoleSignOut")){hide();const out=$("#signOutButton");if(out){out.click();}else if(window.db?.auth){window.db.auth.signOut().then(()=>window.location.reload()).catch(err=>console.error("TWENDE sign out failed:",err));}}
 },true);
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!overlay.classList.contains("hidden"))hide();});
 refresh();
 // On a fresh Android passenger install, open account selection immediately
 // instead of dropping the user onto the booking screen without registration.
 // Existing signed-in users continue directly to the passenger home screen.
 if(document.documentElement.classList.contains("twende-passenger-app")){
  window.setTimeout(()=>{
   const snapshot=window.twendeRoleSnapshot||{};
   if(!snapshot.signedIn) window.twendeShowRoleMenu();
  },1800);
 }
})();