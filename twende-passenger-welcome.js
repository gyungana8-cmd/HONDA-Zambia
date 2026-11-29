/* TWENDE passenger welcome, ride summary and Mufumbwe quick directory. */
(()=> {
 const $=s=>document.querySelector(s);
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const places=[
  "Boma / Town Centre","Mufumbwe District Hospital","Mufumbwe Main Market",
  "Mufumbwe Secondary School","Mufumbwe Day Secondary School","Council Compound",
  "Mufumbwe Town Council Civic Centre","ZESCO","Mufumbwe Police Station",
  "Mufumbwe District Administration Office","Mufumbwe District Health Office",
  "Mufumbwe Youth and Skills Development Centre","Kalende Bible College",
  "Jolly Bees School","FTC","Chizela Primary School"
 ];
 const panel=document.createElement("section");
 panel.id="twendePassengerWelcome";
 panel.className="twende-passenger-welcome";
 panel.innerHTML=`
  <section class="twende-welcome-card" aria-label="Passenger welcome">
   <div class="twende-welcome-avatar" aria-hidden="true">♙</div>
   <div class="twende-welcome-copy"><span>WELCOME TO TWENDE</span><h2 id="twendePassengerGreeting">Hello, Passenger!</h2><p>Your next ride around Mufumbwe is just a tap away.</p></div>
  </section>
  <div class="twende-passenger-stats">
   <article><span>Trips booked this week</span><strong id="twendeTripsWeek">0</strong></article>
   <article><span>Total lifetime rides</span><strong id="twendeTripsTotal">0</strong></article>
  </div>
  <button class="twende-book-primary" id="twendeWelcomeBook" type="button"><span>➤</span> Book a Ride</button>
  <section class="twende-quick-directory" aria-label="Quick book destinations">
   <div class="twende-directory-heading"><div><span>MUFUMBWE TOWN</span><h3>Quick Book Shortcuts</h3><p>Choose a popular destination to prefill your taxi request.</p></div><span class="twende-pin" aria-hidden="true">⌖</span></div>
   <div class="twende-directory-grid">${places.map((p,i)=>'<button type="button" class="twende-place-shortcut" data-twende-place="'+esc(p)+'"><span aria-hidden="true">⌖</span><b>'+esc(p)+'</b><small>Set as destination</small></button>').join("")}</div>
   <p class="twende-directory-note">Pickup and destination routes must be confirmed by GPS before a fare can be calculated. Some local place coordinates still require field verification.</p>
  </section>
  <section class="twende-support-strip"><div class="twende-support-symbol">☏</div><div><b>Need help with your ride?</b><p>Contact TWENDE Support for booking assistance.</p></div><button type="button" id="twendeWelcomeSupport">Contact Support</button></section>`;
 const anchor=$("#ride-services .section-heading");
 if(anchor)anchor.insertAdjacentElement("afterend",panel);
 const refresh=async()=>{
  let name="Passenger";
  try{name=window.currentTwendeUser?.user_metadata?.full_name||window.currentTwendeProfile?.full_name||"Passenger";}catch{}
  const greet=$("#twendePassengerGreeting");if(greet)greet.textContent=name&&name!=="Passenger"?"Welcome back, "+name+"!":"Hello, Passenger!";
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
 refresh();
 window.twendeDb?.auth?.onAuthStateChange(()=>{setTimeout(refresh,250);});
 const serviceGrid=$(".service-grid");
 const bookButton=$("#twendeWelcomeBook");
 if(serviceGrid)serviceGrid.classList.add("twende-ride-choice-collapsed");
 const setRideChoicesVisible=visible=>{
  if(serviceGrid)serviceGrid.classList.toggle("twende-ride-choice-collapsed",!visible);
  if(bookButton){
   bookButton.setAttribute("aria-expanded",String(visible));
   bookButton.innerHTML=visible?'<span aria-hidden="true">×</span> Hide Ride Options':'<span aria-hidden="true">➤</span> Book a Ride';
  }
  if(visible)serviceGrid?.scrollIntoView({behavior:"smooth",block:"center"});
 };
 bookButton?.setAttribute("aria-controls","twendeRideChoices");
 serviceGrid?.setAttribute("id","twendeRideChoices");
 bookButton?.setAttribute("aria-expanded","false");
 bookButton?.addEventListener("click",()=>{
  setRideChoicesVisible(serviceGrid?.classList.contains("twende-ride-choice-collapsed"));
 });
 window.twendePassengerChooseService=service=>{
  setRideChoicesVisible(false);
  if(typeof window.openTwendeRideDialog==="function")window.openTwendeRideDialog(service==="motorcycle"?"motorcycle":"car");
  else if(typeof toast==="function")toast("TWENDE booking is still loading. Please try again.");
 };
 panel.addEventListener("click",event=>{
  const button=event.target.closest("[data-twende-place]");
  if(!button)return;
  const destination=button.dataset.twendePlace;
  const search=$("#twendeDestinationSearch");
  if(search){
   search.value=destination;
   search.dispatchEvent(new Event("input",{bubbles:true}));
   search.focus({preventScroll:true});
   search.scrollIntoView({behavior:"smooth",block:"center"});
   const status=$("#twendeMapStatus");
   if(status)status.textContent="Choose the matching "+destination+" result to confirm its map location, then select a taxi service.";
  }else{
   const field=$("#rideDestination");
   if(field){field.value=destination;field.dispatchEvent(new Event("change",{bubbles:true}));}
   window.openTwendeRideDialog?.("car");
  }
 });
 $("#twendeWelcomeSupport")?.addEventListener("click",()=>{
  const tab=$("#twendeTabSupport");
  if(tab)tab.click();
  else window.twendeShowPassengerHub?.("support");
 });
})();
