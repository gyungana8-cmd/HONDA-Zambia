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
  if(snap.guest){
   add("Create passenger account","Register with your name, phone number and password","passenger-register","♙");
   add("Passenger login","Already have a passenger account? Sign in","passenger","↪");
   add("Apply as Rider / Driver","Create a driver account for approval","driver-register","🚗");
   add("Rider / Driver login","Sign in to access Go Online","driver","↪");
   add("Apply as Vehicle Owner","Register your vehicle-owner account","owner-register","🔑");
   add("Vehicle owner login","Sign in to manage an approved fleet","owner","↪");
   if(!driverApp&&!adminApp)add("Administrator login","Restricted to authorised administrators","admin","🛡️");
   const logout=$("#twendeRoleSignOut");
   if(logout){logout.classList.toggle("hidden",!(snap.signedIn&&!snap.guest));logout.textContent="Log out";overlay.querySelector(".twende-role-sheet")?.insertBefore(logout,options);}
  }else{
   if(!driverApp&&snap.admin)add("Administrator portal","Manage the TWENDE system","admin","🛡️");
   if(!adminApp&&(snap.role==="driver"||snap.hasDriverRegistration))add("Rider / Driver portal","View requests and Go Online","driver","🚗");
   if(!adminApp&&(snap.role==="owner"||snap.hasOwnerAccess))add("Vehicle owner portal","Manage fleet, drivers and income","owner","🔑");
   add("Passenger home","Return to passenger booking","passenger","♙");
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
 options.addEventListener("click",e=>{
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