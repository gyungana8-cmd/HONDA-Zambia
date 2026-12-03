/* TWENDE passenger welcome and inDrive-style ride discovery. */
(()=> {
 const $=s=>document.querySelector(s);
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const places=[
   "Sante Comfort Lodge",
   "Mufumbwe Bus Station",
   "Moon Lite Bar & Guest House",
   "Mufumbwe Police",
   "Mufumbwe Council Rest House",
   "Neem Tree Guest House",
   "Mufumbwe ZESCO",
   "Catholic Church",
   "Jairos Fumpa Secondary School",
   "Ngayo Epiphany Catholic School",
   "Winners Chapel Church Mufumbwe Branch",
   "Mufumbwe Boarding School",
   "Kingdom of Jehovah's Witnesses",
   "Sambukila Lodge",
   "Dream Come True Lodge Mufumbwe",
   "Chizela Seventh Day Adventist Church",
   "Mufumbwe Main Market",
   "Mufumbwe Secondary School",
   "Mufumbwe General Hospital",
   "Mufumbwe Town Council"
 ];
 window.TWENDE_MUFUMBWE_LOCATION_NAMES=places;
 const panel=document.createElement("section");
 panel.id="twendePassengerWelcome";
 panel.className="twende-passenger-welcome";
 panel.innerHTML=`
  <div class="twende-home-status"><div class="twende-home-district"><span aria-hidden="true">⌖</span><strong>Strictly serving Mufumbwe District only</strong></div><div class="twende-home-status-row"><span class="twende-network-pill"><i></i> Local Network Status: <b>Active</b></span><span class="twende-home-status-hint">GPS & local destinations</span></div></div>
  <section class="twende-home-map-card" aria-label="TWENDE live map and ride search">
   <div class="twende-home-map-head"><button type="button" id="twendeHomeMenu" aria-label="Open TWENDE navigation">☰</button><span><b>TWENDE</b><small>RIDE CONNECTION</small></span><span class="twende-home-district-chip">Chizela • Mufumbwe</span></div>
   <div id="twendeHomeMap" role="img" aria-label="Map centered on Chizela, Mufumbwe"></div>
   <div class="twende-home-map-bottom"><div class="twende-home-mode-row"><button type="button" class="is-active" aria-pressed="true">🚕 Ride</button><span>🚫 City-to-City unavailable</span></div><button type="button" id="twendeHomeSearch" class="twende-home-search"><span>⌕</span><span><b>Where to &amp; for how much?</b><small>Choose your destination and offer your fare</small></span><span>›</span></button></div>
  </section>
  <div class="twende-home-drawer-backdrop" id="twendeHomeDrawerBackdrop" hidden></div>
  <aside class="twende-home-drawer" id="twendeHomeDrawer" aria-label="TWENDE navigation" aria-hidden="true">
   <div class="twende-home-drawer-profile"><div class="twende-home-drawer-avatar">♙</div><div><b id="twendeDrawerName">Passenger</b><small>TWENDE Ride Connection</small></div><button type="button" id="twendeHomeDrawerClose" aria-label="Close navigation">×</button></div>
   <nav>
    <button type="button" data-drawer-action="rides">🚕 <span>Local rides</span></button>
    <button type="button" data-drawer-action="history">◷ <span>Order history</span></button>
    <button type="button" data-drawer-action="saved">☆ <span>Saved places</span></button>
    <button type="button" data-drawer-action="notifications">♧ <span>Notifications</span></button>
    <button type="button" data-drawer-action="safety">♢ <span>Safety</span></button>
    <button type="button" data-drawer-action="settings">⚙ <span>Settings</span></button>
    <button type="button" data-drawer-action="help">ⓘ <span>Help</span></button>
    <button type="button" data-drawer-action="support">☏ <span>Support</span></button>
   </nav>
   <button type="button" id="twendeHomeDriverMode">Driver mode</button>
   <button type="button" id="twendeHomeLogout">Log out / Switch account</button>
  </aside>
  <section class="twende-welcome-card" aria-label="Passenger welcome">
   <div class="twende-welcome-avatar" aria-hidden="true">♙</div>
   <div class="twende-welcome-copy"><span>WELCOME TO TWENDE</span><h2 id="twendePassengerGreeting">Hello, Passenger!</h2><p>Your next ride around Mufumbwe is just a tap away.</p></div>
   <button class="twende-passenger-logout" id="twendePassengerLogout" type="button">Sign in / Switch account</button>
  </section>
  <div class="twende-passenger-stats">
   <article><span>Trips booked this week</span><strong id="twendeTripsWeek">0</strong></article>
   <article><span>Total lifetime rides</span><strong id="twendeTripsTotal">0</strong></article>
  </div>
  <section class="twende-support-strip twende-ceo-support" aria-label="Contact TWENDE support"><img src="assets/gerald-yungana-support.jpg" alt="TWENDE support" loading="lazy"><div class="twende-ceo-support-copy"><b>Contact TWENDE Support</b><p>Need help with a booking? Contact our support team.</p><strong>+260 978 370 448</strong></div><div class="twende-ceo-support-actions"><a href="tel:+260978370448">☎ Call Support</a><a href="https://wa.me/260978370448?text=Hello%20TWENDE%20Support%2C%20I%20need%20help%20with%20my%20booking." target="_blank" rel="noopener">◉ WhatsApp</a></div></section>`;

 const anchor=$("#ride-services .section-heading");
 if(anchor)anchor.insertAdjacentElement("afterend",panel);
 // Kahonda-inspired Mufumbwe map home and navigation drawer.
 const drawer=$("#twendeHomeDrawer"),backdrop=$("#twendeHomeDrawerBackdrop");
 const openDrawer=()=>{drawer?.classList.add("is-open");drawer?.setAttribute("aria-hidden","false");if(backdrop)backdrop.hidden=false;};
 const closeDrawer=()=>{drawer?.classList.remove("is-open");drawer?.setAttribute("aria-hidden","true");if(backdrop)backdrop.hidden=true;};
 $("#twendeHomeMenu")?.addEventListener("click",openDrawer);
 $("#twendeHomeDrawerClose")?.addEventListener("click",closeDrawer);
 backdrop?.addEventListener("click",closeDrawer);
 const drawerName=$("#twendeDrawerName");
 const refreshDrawerName=()=>{const n=window.currentTwendeUser?.user_metadata?.full_name||window.currentTwendeProfile?.full_name||"Passenger";if(drawerName)drawerName.textContent=n;};
 refreshDrawerName();window.addEventListener("twende:portal-updated",refreshDrawerName);
 $("#twendeHomeDriverMode")?.addEventListener("click",()=>{closeDrawer();window.twendeShowRoleMenu?.();});
 $("#twendeHomeLogout")?.addEventListener("click",()=>{closeDrawer();$("#twendePassengerLogout")?.click();});
 drawer?.querySelectorAll("[data-drawer-action]").forEach(b=>b.addEventListener("click",()=>{
  const action=b.dataset.drawerAction;closeDrawer();
  if(action==="rides"){panel.scrollIntoView({behavior:"smooth",block:"start"});return;}
  if(action==="history"){$("#twendeTabOrders")?.click();return;}
  if(action==="notifications"){$("#twendeNotificationsButton")?.click();return;}
  if(action==="support"){$("#twendeTabSupport")?.click();return;}
  if(action==="help"){const t=$("#toast");if(t){t.textContent="TWENDE Support: call +260 978 370 448 or use WhatsApp support.";t.classList.add("show");}return;}
  if(action==="safety"||action==="settings"){const t=$("#toast");if(t){t.textContent=action==="safety"?"Safety: verify your driver and vehicle details before boarding. For urgent help, contact TWENDE Support.":"Settings: use My Profile to manage your passenger account.";t.classList.add("show");}return;}
  if(action==="saved"){const saved=JSON.parse(localStorage.getItem("twendeSavedPlaces")||"[]");const msg=saved.length?"Saved places: "+saved.join(", "):"No saved places yet. Save a destination from the destination search.";const t=$("#toast");if(t){t.textContent=msg;t.classList.add("show");}return;}
 }));
   const openHomeBooking=()=>{
   try{
    if(typeof window.twendeOpenBookingDialog==="function"){window.twendeOpenBookingDialog();return;}
    const dialog=$("#twendeBookingDialog"),bookingPanel=dialog?.querySelector(".twende-live-panel"),choice=dialog?.querySelector(".twende-choice-page");
    if(!dialog||!bookingPanel){const t=$("#toast");if(t){t.textContent="Booking is loading. Please try again in a moment.";t.classList.add("show");}return;}
    if(choice)choice.hidden=true;
    bookingPanel.hidden=false;
    const details=$("#twendeMapDetails");if(details)details.hidden=false;
    const title=$("#twendeBookingTitle");if(title)title.textContent="Where to & for how much?";
    if(!dialog.open){if(typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");}
    setTimeout(()=>window.dispatchEvent(new Event("resize")),180);
   }catch(error){console.error("TWENDE home booking open failed:",error);const t=$("#toast");if(t){t.textContent="Could not open booking. Please close and reopen TWENDE.";t.classList.add("show");}}
  };
  $("#twendeHomeSearch")?.addEventListener("click",event=>{event.preventDefault();openHomeBooking();});
 // A lightweight map preview is separate from the booking map, so it remains
 // visible on the home screen while the route picker opens in its own sheet.
 const initHomeMap=()=>{
  const host=$("#twendeHomeMap");if(!host||host.dataset.initializing==="true"||host.dataset.ready==="true")return;
  // Exact Chizela map reference supplied from Google Maps (zoom 15).
 const center=[-13.1388305,24.9991116];
  const showMapError=message=>{host.dataset.initializing="";host.dataset.ready="";host.innerHTML='<div class="twende-home-map-error" role="status">'+esc(message)+'</div>';};
  const buildMap=()=>{
   if(!window.L)throw new Error("Map library did not initialize.");
   host.replaceChildren();host.dataset.initializing="true";
   const map=window.L.map(host,{zoomControl:false,attributionControl:true}).setView(center,16);
   /* Avoid CARTO tiles: Android was receiving API KEY REQUIRED images. */
   const tileLayer=window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{
    maxZoom:19,subdomains:"abc",attribution:"© OpenStreetMap contributors",crossOrigin:true
   }).addTo(map);
   tileLayer.on("tileerror",()=>{
    showMapError("OpenStreetMap tiles could not load. Check your internet connection and tap the map area again.");
   });
   window.L.circleMarker(center,{radius:8,color:"#ffffff",weight:3,fillColor:"#1684ff",fillOpacity:1}).addTo(map).bindPopup("TWENDE pickup area — Chizela").openPopup();
   const landmarks=["Sante Comfort Lodges, Chizela, Mufumbwe, Zambia","Mufumbwe Bus Station, Chizela, Mufumbwe, Zambia","Mufumbwe Council Rest House, Chizela, Mufumbwe, Zambia","Magistrate Court, Chizela, Mufumbwe, Zambia","New Apostolic Church, Chizela, Mufumbwe, Zambia"];
   landmarks.forEach(async name=>{
    try{
     const url="https://photon.komoot.io/api/?q="+encodeURIComponent(name)+"&lat="+center[0]+"&lon="+center[1]+"&limit=1&lang=en";
     const response=await fetch(url);if(!response.ok)return;
     const data=await response.json(),feature=data.features?.[0];if(!feature)return;
     const coords=feature.geometry?.coordinates||[];const lng=Number(coords[0]),lat=Number(coords[1]);
     if(!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat-center[0])>.04||Math.abs(lng-center[1])>.04)return;
     window.L.marker([lat,lng]).addTo(map).bindPopup("<strong>"+esc(name.split(",")[0])+"</strong>");
    }catch(error){console.debug("TWENDE landmark lookup skipped:",name,error);}
   });
   /* Live named OSM places around Chizela; pins are boundary-checked. */
   (async()=>{
    const q='[out:json][timeout:18];(node(around:9000,'+center[0]+','+center[1]+')["name"];way(around:9000,'+center[0]+','+center[1]+')["name"];relation(around:9000,'+center[0]+','+center[1]+')["name"];);out center tags;';
    let payload=null;
    for(const endpoint of ["https://overpass-api.de/api/interpreter","https://overpass.kumi.systems/api/interpreter"]){
     try{const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8"},body:"data="+encodeURIComponent(q)});if(response.ok){payload=await response.json();break;}}catch(error){console.debug("TWENDE home POI source unavailable",endpoint);}
    }
    if(!payload)return;
    const layer=window.L.layerGroup().addTo(map),seen=new Set();
    for(const item of payload.elements||[]){
     const lat=Number(item.lat??item.center?.lat),lng=Number(item.lon??item.center?.lon),name=item.tags?.name;
     if(!name||!Number.isFinite(lat)||!Number.isFinite(lng)||seen.has(name.toLowerCase()))continue;
     seen.add(name.toLowerCase());
     try{if(typeof window.twendeIsMufumbwePoint==="function"&&!await window.twendeIsMufumbwePoint({lat,lng}))continue;}catch(_){continue;}
     layer.addLayer(window.L.circleMarker([lat,lng],{radius:4,color:"#fff",weight:2,fillColor:"#1684ff",fillOpacity:.95}).bindPopup("<strong>"+esc(name)+"</strong>"));
    }
   })().catch(error=>console.debug("TWENDE home live places:",error));
   window.L.control.zoom({position:"bottomright"}).addTo(map);
   host.dataset.initializing="";host.dataset.ready="true";
   setTimeout(()=>map.invalidateSize(true),180);
   window.addEventListener("resize",()=>map.invalidateSize(true),{passive:true});
  };
  const loadLeaflet=()=>{
   if(window.L)return Promise.resolve();
   if(window.__twendeHomeLeafletPromise)return window.__twendeHomeLeafletPromise;
   window.__twendeHomeLeafletPromise=new Promise((resolve,reject)=>{
    const providers=[
     {css:"https://unpkg.com/leaflet@1.9.4/dist/leaflet.css",js:"https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"},
     {css:"https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css",js:"https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"}
    ];
    const tryProvider=index=>{
     if(window.L){resolve();return;}
     if(index>=providers.length){window.__twendeHomeLeafletPromise=null;reject(new Error("Map library could not load from either provider."));return;}
     const provider=providers[index];
     if(!document.querySelector('link[data-twende-home-leaflet="'+index+'"]')){
      const css=document.createElement("link");css.rel="stylesheet";css.href=provider.css;css.dataset.twendeHomeLeaflet=String(index);document.head.append(css);
     }
     const script=document.createElement("script");script.src=provider.js;script.async=true;
     script.onload=()=>window.L?resolve():tryProvider(index+1);
     script.onerror=()=>tryProvider(index+1);
     document.head.append(script);
    };
    tryProvider(0);
   });
   return window.__twendeHomeLeafletPromise;
  };
  loadLeaflet().then(buildMap).catch(error=>{
   console.warn("TWENDE Chizela homepage map:",error);
   showMapError("Chizela map is temporarily unavailable. Check your connection, then reload TWENDE.");
  });
 };
 initHomeMap();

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
 $("#twendeWelcomeSupport")?.addEventListener("click",()=>{
  const tab=$("#twendeTabSupport");
  if(tab)tab.click();
  else window.twendeShowPassengerHub?.("support");
 });
})();
