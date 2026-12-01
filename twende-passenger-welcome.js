/* TWENDE passenger welcome, ride summary and Mufumbwe quick directory. */
(()=> {
 const $=s=>document.querySelector(s);
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const places=[
   "Boma Rural Health Centre",
   "Kalende Rural Health Post",
   "Kalongelo Health Post",
   "Kamazovu Health Post",
   "Kashima Health Centre",
   "Kawama Health Post",
   "Lubilo Health Post",
   "Lumwe Health Post",
   "Mufumbwe Health Centre (HAHC)",
   "Nyansonso Health Post",
   "Shukwe Health Post",
   "Shungulu Health Post",
   "Jivundu Health Post",
   "Kabanda RHC",
   "Kabipupu RHC",
   "Kalengwa Health Centre",
   "Kaminzekenzeke Health Centre",
   "Kikonge Health Post",
   "Lalafuta Health Post",
   "Matushi Health Centre",
   "Miluji Health Post",
   "Munyambala RHC",
   "Mushima Health Centre",
   "Musonweji Health Post"
 ];
 window.TWENDE_MUFUMBWE_LOCATION_NAMES=places;
 const panel=document.createElement("section");
 panel.id="twendePassengerWelcome";
 panel.className="twende-passenger-welcome";
 panel.innerHTML=`
  <div class="twende-home-status"><div class="twende-home-district"><span aria-hidden="true">⌖</span><strong>Strictly serving Mufumbwe District only</strong></div><div class="twende-home-status-row"><span class="twende-network-pill"><i></i> Local Network Status: <b>Active</b></span><span class="twende-home-status-hint">GPS & local destinations</span></div></div>
  <section class="twende-welcome-card" aria-label="Passenger welcome">
   <div class="twende-welcome-avatar" aria-hidden="true">♙</div>
   <div class="twende-welcome-copy"><span>WELCOME TO TWENDE</span><h2 id="twendePassengerGreeting">Hello, Passenger!</h2><p>Your next ride around Mufumbwe is just a tap away.</p></div>
   <button class="twende-passenger-logout" id="twendePassengerLogout" type="button">Sign in / Switch account</button>
  </section>
  <section class="twende-quick-directory" aria-label="Quick book destinations">
   <div class="twende-directory-heading"><div><span>MUFUMBWE TOWN</span><h3>Quick Book Shortcuts</h3><p>Choose a GPS-verified Mufumbwe pickup point. Next, select your drop-off location.</p></div><span class="twende-pin" aria-hidden="true">⌖</span></div>
   <div class="twende-directory-grid">${places.map((p,i)=>'<button type="button" class="twende-place-shortcut" data-twende-place="'+esc(p)+'"><span aria-hidden="true">⌖</span><b>'+esc(p)+'</b><small>Set as pickup point</small></button>').join("")}</div>
   <p class="twende-directory-note">Only GPS pins inside Mufumbwe District are accepted for pickup and drop-off. Places without a verified pin cannot be used yet.</p>
  </section>
  <div class="twende-passenger-stats">
   <article><span>Trips booked this week</span><strong id="twendeTripsWeek">0</strong></article>
   <article><span>Total lifetime rides</span><strong id="twendeTripsTotal">0</strong></article>
  </div>
  <button class="twende-book-primary" id="twendeWelcomeBook" type="button"><span>➤</span> Book a Ride</button>
  <section class="twende-support-strip twende-ceo-support" aria-label="Contact TWENDE support"><img src="assets/gerald-yungana-support.jpg" alt="TWENDE support" loading="lazy"><div class="twende-ceo-support-copy"><b>Contact TWENDE Support</b><p>Need help with a booking? Contact our support team.</p><strong>+260 978 370 448</strong></div><div class="twende-ceo-support-actions"><a href="tel:+260978370448">☎ Call Support</a><a href="https://wa.me/260978370448?text=Hello%20TWENDE%20Support%2C%20I%20need%20help%20with%20my%20booking." target="_blank" rel="noopener">◉ WhatsApp</a></div></section>`;
 const anchor=$("#ride-services .section-heading");
 if(anchor)anchor.insertAdjacentElement("afterend",panel);
 const refresh=async()=>{
  let name="Passenger";
  try{name=window.currentTwendeUser?.user_metadata?.full_name||window.currentTwendeProfile?.full_name||"Passenger";}catch{}
  const greet=$("#twendePassengerGreeting");if(greet)greet.textContent=name&&name!=="Passenger"?"Welcome back, "+name+"!":"Hello, Passenger!";
  const logout=$("#twendePassengerLogout");
  const snapshot=window.twendeRoleSnapshot||{};
  const realAccount=!!snapshot.signedIn&&!snapshot.guest;
  document.body.classList.toggle("twende-passenger-authenticated",realAccount&&(!snapshot.activePortal||snapshot.activePortal==="passenger"));
  if(logout){logout.hidden=false;logout.textContent=realAccount?"Log out":"Sign in / Switch account";logout.dataset.action=realAccount?"logout":"account";}
  let total=0,week=0;
  try{
   if(window.twendeDb&&window.currentTwendeUser){
    const {data,error}=await window.twendeDb.rpc("twende_passenger_ride_history");
    if(!error&&Array.isArray(data)){
     total=data.length;
     const monday=new Date();monday.setHours(0,0,0,0);monday.setDate(monday.getDate()-((monday.getDay()+6)%7));
     week=data.filter(r=>{const stamp=r.created_at||r.requested_at||r.created_on;return stamp&&new Date(stamp)>=monday;}).length;
    }
   }
  }catch(e){console.warn("TWENDE passenger summary:",e);}
  if($("#twendeTripsTotal"))$("#twendeTripsTotal").textContent=String(total);
  if($("#twendeTripsWeek"))$("#twendeTripsWeek").textContent=String(week);
 };
 window.twendeRefreshPassengerWelcome=refresh;
 window.addEventListener("twende:portal-updated",()=>{setTimeout(refresh,0);});
 const networkPill=panel.querySelector(".twende-network-pill");
 const updateNetworkStatus=()=>{if(!networkPill)return;networkPill.innerHTML='<i></i> Local Network Status: <b>'+(navigator.onLine?'Online':'Offline')+'</b>';networkPill.classList.toggle('is-offline',!navigator.onLine);};
 window.addEventListener("online",updateNetworkStatus);window.addEventListener("offline",updateNetworkStatus);updateNetworkStatus();
 refresh();
 window.twendeDb?.auth?.onAuthStateChange(()=>{setTimeout(refresh,250);});
 $("#twendePassengerLogout")?.addEventListener("click",async()=>{
  const button=$("#twendePassengerLogout");
  const realAccount=!!window.twendeRoleSnapshot?.signedIn&&!window.twendeRoleSnapshot?.guest;
  if(!realAccount){window.twendeShowRoleMenu?.();return;}
  if(button){button.disabled=true;button.textContent="Logging out…";}
  try{
   const signOut=$("#signOutButton");
   if(signOut){signOut.click();return;}
   const auth=window.twendeDb?.auth||window.db?.auth;
   if(auth){const {error}=await auth.signOut();if(error)throw error;window.location.reload();return;}
   throw new Error("Sign-out is temporarily unavailable. Please try again.");
  }catch(error){
   console.error("TWENDE passenger logout failed:",error);
   if(button){button.disabled=false;button.textContent="Log out";}
   const toast=document.querySelector("#toast");
   if(toast){toast.textContent=error.message||"Could not log out. Please try again.";toast.classList.add("show");}
  }
 });
 const bookButton=$("#twendeWelcomeBook");
 bookButton?.setAttribute("aria-expanded","false");
 const openBookingSafely=()=>{
  try{
   if(typeof window.twendeOpenBookingDialog==="function"){window.twendeOpenBookingDialog();return true;}
   const dialog=document.querySelector("#twendeBookingDialog");
   const panel=dialog?.querySelector(".twende-live-panel");
   const choice=dialog?.querySelector(".twende-choice-page");
   if(!dialog||!panel)return false;
   if(choice)choice.hidden=true;
   panel.hidden=false;
   const title=dialog.querySelector("#twendeBookingTitle");if(title)title.textContent="Book a Ride";
   const description=dialog.querySelector(".twende-booking-dialog-head p");if(description)description.textContent="Set your pickup and destination, then proceed.";
   if(!dialog.open){if(typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");}
   return true;
  }catch(error){console.error("TWENDE open booking failed:",error);return false;}
 };
 bookButton?.addEventListener("click",event=>{
  event.preventDefault();
  if(!openBookingSafely()){
   const message="TWENDE booking is not ready yet. Please close and reopen the app, then try again.";
   const toastNode=document.querySelector("#toast");if(toastNode){toastNode.textContent=message;toastNode.classList.add("show");}
   else alert(message);
  }
 });
 window.twendePassengerChooseService=service=>{
  window.twendeCloseBookingDialog?.();
  if(typeof window.openTwendeRideDialog==="function")window.openTwendeRideDialog(service==="motorcycle"?"motorcycle":"car");
  else if(typeof toast==="function")toast("TWENDE booking is still loading. Please try again.");
 };
 // Delegate clicks from the actual homepage directory. The directory is
 // created after passenger-map.js, so listening on the booking dialog misses
 // these homepage taps and made the shortcut cards appear unresponsive.
 panel.querySelector(".twende-directory-grid")?.addEventListener("click",event=>{
  const button=event.target.closest("[data-twende-place]");
  if(!button)return;
  event.preventDefault();
  const placeName=button.dataset.twendePlace;
  if(typeof window.twendeSelectQuickDestination==="function"){
    Promise.resolve(window.twendeSelectQuickDestination(placeName)).catch(error=>{
      console.error("TWENDE quick-book failed:",error);
      const toast=document.querySelector("#toast");if(toast){toast.textContent=error.message||"Could not open this pickup point. Please try again.";toast.classList.add("show");}
    });
  }else{
    const opened=openBookingSafely();
    const pickup=document.querySelector("#twendePickupSearch");
    if(pickup){pickup.value=placeName;pickup.dispatchEvent(new Event("input",{bubbles:true}));}
    const status=document.querySelector("#twendeMapStatus");
    if(status)status.textContent="Pickup selected: "+placeName+". Confirm its GPS pin and choose your drop-off location.";
    const toast=document.querySelector("#toast");
    if(!opened&&toast){toast.textContent="TWENDE booking is still loading. Please try again.";toast.classList.add("show");}
  }
 });
 $("#twendeWelcomeSupport")?.addEventListener("click",()=>{
  const tab=$("#twendeTabSupport");
  if(tab)tab.click();
  else window.twendeShowPassengerHub?.("support");
 });
})();
