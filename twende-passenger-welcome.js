/* TWENDE passenger welcome, ride summary and Mufumbwe quick directory. */
(()=> {
 const $=s=>document.querySelector(s);
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const places=[
   "Boma / Town Centre",
   "Boma Rural Health Centre",
   "Chief Chizela's Palace",
   "Chizela",
   "Chizela Primary School",
   "Council Compound",
   "Dongwe",
   "FTC",
   "Jairos Fumpa",
   "Jairos Fumpa Secondary School",
   "Jivundu",
   "Jivundu Health Post",
   "Jolly Bees School",
   "Kabanda",
   "Kabanda RHC",
   "Kabanga Health Post",
   "Kabipupu",
   "Kabipupu RHC",
   "Kajeje Community School",
   "Kakilufya Primary School",
   "Kalambo",
   "Kalambu",
   "Kalende",
   "Kalende Bible College",
   "Kalende Rural Health Post",
   "Kalengwa",
   "Kalengwa Health Centre",
   "Kalengwa Mine",
   "Kalongelo Health Post",
   "Kamabuta",
   "Kamayembe School Site",
   "Kamazovu Health Post",
   "Kaminzekenzeke",
   "Kaminzekenzeke Day Secondary School",
   "Kaminzekenzeke Health Centre",
   "Kamipingo Community School",
   "Kasange Community School",
   "Kashima East",
   "Kashima Health Centre",
   "Kashima West",
   "Kawama Health Post",
   "Kikonge",
   "Kikonge Gold Mining Area",
   "Kikonge Health Post",
   "Kilale",
   "Lalafuta",
   "Lalafuta Health Post",
   "Lubilo Health Post",
   "Lumwe Health Post",
   "Lumwe West Community School",
   "Matushi",
   "Matushi Health Centre",
   "Matushi Police Post",
   "Miluji",
   "Miluji Health Post",
   "Mpasela Malangulusha School",
   "Mufumbwe Boarding School",
   "Mufumbwe Day Secondary School",
   "Mufumbwe District Administration Office",
   "Mufumbwe District Health Office",
   "Mufumbwe District Hospital",
   "Mufumbwe Health Centre (HAHC)",
   "Mufumbwe Main Market",
   "Mufumbwe Police Station",
   "Mufumbwe Secondary School",
   "Mufumbwe Town Council Civic Centre",
   "Mufumbwe Youth and Skills Development Centre",
   "Munyambala",
   "Munyambala RHC",
   "Mushima",
   "Mushima Health Centre",
   "Mushima Police Post",
   "Musonweji",
   "Musonweji Health Post",
   "Ndunga Primary School",
   "Nyansonso Health Post",
   "Shimpandanga",
   "Shongwa",
   "Shukwe",
   "Shukwe Day Secondary School",
   "Shukwe Health Post",
   "Shungulu Health Post",
   "Wishimanga Health Post",
   "ZAWA",
   "ZESCO",
   "Zone A",
   "Zone C"
 ];
 window.TWENDE_MUFUMBWE_LOCATION_NAMES=places;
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
 const bookButton=$("#twendeWelcomeBook");
 bookButton?.setAttribute("aria-expanded","false");
 bookButton?.addEventListener("click",()=>{
  if(typeof window.twendeOpenBookingDialog==="function")window.twendeOpenBookingDialog();
  else if(typeof toast==="function")toast("TWENDE booking is still loading. Please try again.");
 });
 window.twendePassengerChooseService=service=>{
  window.twendeCloseBookingDialog?.();
  if(typeof window.openTwendeRideDialog==="function")window.openTwendeRideDialog(service==="motorcycle"?"motorcycle":"car");
  else if(typeof toast==="function")toast("TWENDE booking is still loading. Please try again.");
 };
 document.querySelector("#twendeBookingDialog")?.addEventListener("click",event=>{
  const button=event.target.closest("[data-twende-place]");
  if(!button)return;
  window.twendeSelectQuickDestination?.(button.dataset.twendePlace);
 });
 $("#twendeWelcomeSupport")?.addEventListener("click",()=>{
  const tab=$("#twendeTabSupport");
  if(tab)tab.click();
  else window.twendeShowPassengerHub?.("support");
 });
})();
