/* TWENDE passenger live map: pickup, destination, route and nearby online taxis. */
(() => {
  const $ = s => document.querySelector(s);
  const home = $("#ride-services");
  if (!home) return;
  const style = document.createElement("style");
  style.textContent = `
    .twende-live-panel{margin:10px 0 18px;padding:0;border:0;background:transparent}
    .twende-location-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:#fff}
    .twende-location-symbol{font-size:20px;color:#d71920}
    .twende-location-copy{display:flex;flex:1;min-width:150px;flex-direction:column;gap:2px}
    .twende-location-copy strong{font-size:14px;color:var(--ink)}
    .twende-location-copy span{font-size:12px;color:var(--muted)}
    .twende-location-action{border:0;background:#fff3bf;color:#6f5700;border-radius:10px;padding:9px 12px;font-weight:800}
    .twende-pickup-wrap{display:grid;gap:6px;margin:4px 0 10px}
    .twende-pickup-wrap label{font-size:14px;font-weight:800;color:var(--ink)}
    .twende-pickup-wrap input{width:100%;min-height:52px;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:#fff;color:var(--ink);font-size:15px}
    .twende-destination-wrap{margin:12px 0 14px}
    .twende-destination-wrap label{display:block;font-size:19px;font-weight:850;margin-bottom:8px;color:var(--ink)}
    .twende-destination-input{width:100%;min-height:58px;padding:15px 16px;border:1px solid var(--line);border-radius:14px;background:#fff;color:var(--ink);font-size:16px;box-shadow:0 5px 18px #1018200a}
    .twende-destination-results{display:grid;gap:6px;margin-top:5px}
     .twende-destination-results[hidden]{display:none!important}
    .twende-destination-results button{width:100%;text-align:left;padding:12px;border:1px solid var(--line);border-radius:10px;background:#fff;color:var(--ink);min-height:44px}
    .twende-map-status{font-size:13px;color:var(--muted);margin:8px 2px}
    .twende-find-riders{width:100%;min-height:54px;border:0;border-radius:999px;background:#08783d;color:#fff;font-weight:850;font-size:16px;cursor:pointer;transition:opacity .15s,background .15s}
    .twende-find-riders:disabled{background:#a9cdbb;color:#fff;opacity:.82;cursor:not-allowed}
    .twende-find-riders.is-ready{background:#08783d;color:#fff;opacity:1}
    #twendeMapDetails{margin-top:12px}
    #twendePassengerMap{height:300px;min-height:260px;border-radius:14px;background:#edf0f2;overflow:hidden;z-index:1}
    .twende-map-legend{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--muted);margin-top:10px}
    .twende-map-dot{display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:5px;background:#d71920}
    .twende-map-dot.car{background:#1769aa}.twende-map-dot.bike{background:#198754}
    /* Persistent vehicle identity labels beside live taxi markers. */
    .leaflet-tooltip.twende-vehicle-map-label{background:#fff;color:#17212b;border:1px solid #1769aa;border-radius:7px;padding:5px 8px;font-size:12px;font-weight:800;line-height:1.25;box-shadow:0 2px 8px #0003;white-space:nowrap;pointer-events:none}
    .leaflet-tooltip.twende-vehicle-map-label:before{display:none}
    .twende-available-heading{margin:22px 0 10px;font-weight:800}
    .service-grid.twende-services-hidden{display:none!important}
    .service-grid{display:grid!important;grid-template-columns:1fr!important;gap:12px!important;margin-top:14px}
    .service-grid .service-card{display:grid!important;grid-template-columns:minmax(0,1.2fr) minmax(130px,.8fr)!important;align-items:center;min-height:170px;padding:12px!important;gap:12px!important;border-radius:18px!important;background:#fff!important}
    .service-grid .service-vehicle-image{width:100%!important;height:145px!important;object-fit:contain!important}
    .service-grid .twende-service-copy{min-width:0}
    .service-grid .twende-service-copy h3{margin:4px 0;font-size:21px}
    .service-grid .twende-vehicle-type{font-size:15px;margin:4px 0 10px}
    .service-grid .service-card .btn{width:100%;min-height:48px;white-space:normal}
    @media(max-width:420px){.service-grid .service-card{grid-template-columns:minmax(0,1fr) minmax(118px,.9fr)!important}.service-grid .service-vehicle-image{height:125px!important}}
  `;
  style.textContent += `\n    .twende-discovery-page{display:grid;gap:12px;padding:0 0 14px}
    .twende-choice-page>.service-grid{display:none!important}
    .twende-discovery-map-wrap #twendeMapDetails[hidden]{display:block!important}\n    .twende-discovery-map-wrap{position:relative;margin:0 -18px}\n    .twende-discovery-map-wrap #twendeMapDetails{display:block!important}\n    .twende-discovery-map-wrap #twendePassengerMap{height:42vh;min-height:280px;max-height:440px;border-radius:0}\n    .twende-discovery-map-wrap .twende-map-legend{display:none}\n    .twende-discovery-map-controls{display:flex;gap:8px;flex-wrap:wrap;padding:10px 16px;background:#fff}\n    .twende-discovery-map-controls button{flex:1;min-height:42px;border:1px solid #dfe3e5;border-radius:999px;background:#fff;color:#17212b;font-weight:700}\n    .twende-discovery-sheet{display:grid;gap:12px;padding:8px 16px 22px;background:#fff;border-radius:22px 22px 0 0;min-height:0}.twende-booking-dialog{max-height:calc(100dvh - 24px);overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}.twende-booking-dialog[open]{margin:auto}.twende-discovery-route-summary{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 14px;background:#f4f7f5;border-radius:12px;font-size:13px}.twende-discovery-route-summary strong{overflow-wrap:anywhere}\n    .twende-discovery-minimize{border:0;background:transparent;color:#52606a;font-weight:700;padding:5px}\n    .twende-discovery-heading{display:flex;align-items:center;gap:10px;font-size:20px;font-weight:900}\n    .twende-discovery-service-tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px}\n    .twende-discovery-service-tabs button{min-height:44px;border:1px solid #dfe3e5;border-radius:999px;background:#fff;color:#17212b;font-weight:800}\n    .twende-discovery-service-tabs button[aria-pressed=\"true\"]{background:#08783d;color:#fff;border-color:#08783d}\n    .twende-discovery-route{padding:12px;border:1px solid #b9dfd0;border-radius:16px;background:#e8f5ef;font-weight:750;line-height:1.45}\n    .twende-discovery-route small{display:block;color:#5f6e68;font-weight:500;margin-top:4px}\n    .twende-nearest-riders{display:grid;gap:12px;min-height:0}.twende-choice-page{max-height:calc(100dvh - 100px);overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}.twende-discovery-page{padding-bottom:max(22px,env(safe-area-inset-bottom))}\n    .twende-nearest-card{display:grid;grid-template-columns:70px minmax(0,1fr) auto;gap:10px;align-items:center;padding:14px;border:1px solid #dfe3e5;border-radius:22px;background:#fff;box-shadow:0 5px 16px #00000008}\n    .twende-nearest-photo{width:70px;height:70px;border-radius:50%;object-fit:cover;background:#edf4ef}\n    .twende-nearest-info{min-width:0;display:grid;gap:4px}\n    .twende-nearest-info strong{font-size:16px;overflow-wrap:anywhere}\n    .twende-nearest-info small{color:#68727b;font-size:12px}\n    .twende-nearest-online{color:#08783d;font-weight:750;font-size:12px}\n    .twende-nearest-fare{text-align:right;color:#08783d;font-weight:900;font-size:20px;white-space:nowrap}\n    .twende-nearest-fare small{display:block;color:#68727b;font-size:11px;font-weight:500}\n    .twende-nearest-request{grid-column:1/-1;width:100%;min-height:48px;border:0;border-radius:999px;background:#08783d;color:#fff;font-weight:850;font-size:15px}\n    .twende-nearest-request:disabled{opacity:.55}\n    .twende-nearest-empty{padding:16px;border-radius:16px;background:#f3f5f6;color:#59636b}
    .twende-fleet-directory{display:grid;gap:10px;border-top:1px solid #e5e9e7;padding-top:16px;margin-top:8px}.twende-fleet-subtitle{margin:0;color:#68727b;font-size:13px;line-height:1.45}.twende-registered-fleet{display:grid;gap:10px}.twende-fleet-card{display:grid;grid-template-columns:58px minmax(0,1fr) auto;gap:10px;align-items:center;padding:12px;border:1px solid #dfe3e5;border-radius:18px;background:#fff}.twende-fleet-photo{width:58px;height:58px;border-radius:13px;object-fit:cover;background:#edf2ef}.twende-fleet-info{min-width:0;display:grid;gap:4px}.twende-fleet-info strong{font-size:14px;overflow-wrap:anywhere}.twende-fleet-info small{font-size:12px;color:#68727b;overflow-wrap:anywhere}.twende-fleet-status{font-size:12px;font-weight:850}.twende-fleet-status.is-online{color:#08783d}.twende-fleet-status.is-offline{color:#78818a}.twende-fleet-request{grid-column:1/-1;width:100%;min-height:42px;border:0;border-radius:999px;background:#08783d;color:#fff;font-weight:800}.twende-fleet-request:disabled{background:#e8ecea;color:#89928d;cursor:not-allowed}.twende-fleet-distance{font-size:11px;color:#68727b;text-align:right}\n    @media(max-width:390px){.twende-nearest-card{grid-template-columns:58px minmax(0,1fr) auto;padding:11px}.twende-nearest-photo{width:58px;height:58px}}\n`;
  document.head.append(style);
  const panel=document.createElement("section");
  panel.className="twende-live-panel";
  panel.innerHTML=`
    <div class="twende-booking-fields">
      <label class="twende-booking-field"><span>🟢 Pickup location</span><div class="twende-field-control"><input id="twendePickupSearch" type="text" autocomplete="off" placeholder="Select your pickup point"><button id="twendeLocateMe" type="button" aria-label="Use current GPS location">⌖</button></div><div class="twende-destination-results" id="twendePickupResults" role="listbox" hidden></div></label>
      <label class="twende-booking-field"><span>🟢 Drop-off location</span><div class="twende-field-control"><input class="twende-destination-input" id="twendeDestinationSearch" type="search" autocomplete="off" placeholder="Where are you going?" aria-label="Search a destination or local landmark"><span aria-hidden="true">⌄</span></div><div class="twende-destination-results" id="twendeDestinationResults" role="listbox" hidden></div></label>
    </div>
    <div class="twende-pin-actions"><button type="button" id="twendeSetPickupPin">◎ Set pickup pin</button><button type="button" id="twendeSetDropoffPin">◎ Set drop-off pin</button></div>
    <button type="button" id="twendeFindRiders" class="twende-find-riders">➜ &nbsp; Find Available Riders</button>
    <p id="twendeMapStatus" class="twende-map-status" role="status">Enter your pickup and destination, or set either pin on the map.</p>
    <div id="twendeMapDetails" hidden><div id="twendePassengerMap" aria-label="Map to select pickup and drop-off points and view available TWENDE taxis"></div><div class="twende-map-legend"><span><i class="twende-map-dot"></i>Pickup</span><span><i class="twende-map-dot car"></i>Car taxi</span><span><i class="twende-map-dot bike"></i>Motorcycle taxi</span></div></div>
  `;
  const serviceGrid=home.querySelector(".service-grid");
  const bookingDialog=document.createElement("dialog");
  bookingDialog.id="twendeBookingDialog";
  bookingDialog.className="twende-booking-dialog";
  bookingDialog.setAttribute("aria-labelledby","twendeBookingTitle");
  bookingDialog.innerHTML='<div class="twende-booking-dialog-head"><div><span class="eyebrow">TWENDE ZAMBIA</span><h2 id="twendeBookingTitle">Book a Ride</h2><p>Set your pickup and destination, then choose your taxi.</p></div><button type="button" class="twende-booking-close" aria-label="Close booking">×</button></div>';
  document.body.append(bookingDialog);
  bookingDialog.querySelector(".twende-booking-close").addEventListener("click",()=>bookingDialog.close());
  bookingDialog.append(panel);
  const quickDirectory=document.querySelector("#twendePassengerWelcome .twende-quick-directory");
  if(quickDirectory)bookingDialog.append(quickDirectory);
  const choicePage=document.createElement("section");
  choicePage.className="twende-choice-page";
  choicePage.hidden=true;
  choicePage.innerHTML='<button type="button" class="twende-choice-back" id="twendeBackToRoute">← Edit pickup and destination</button><section class="twende-discovery-page"><div class="twende-discovery-map-wrap" id="twendeDiscoveryMapWrap"></div><div class="twende-discovery-route-summary"><strong id="twendeChoicePickup">Pickup location</strong><span>→</span><strong id="twendeChoiceDestination">Destination</strong></div><div class="twende-discovery-map-controls"><button type="button" id="twendeDiscoveryPickupPin">◎ Set pickup pin</button><button type="button" id="twendeDiscoveryDropoffPin">◎ Set drop-off pin</button></div><div class="twende-discovery-sheet"><button type="button" class="twende-discovery-minimize" id="twendeDiscoveryMinimize">⌄ Minimize map</button><div class="twende-discovery-heading">♧ <span id="twendeNearestHeading">3 Nearest TWENDE Riders</span></div><div class="twende-discovery-service-tabs"><button type="button" data-discovery-service="motorcycle" aria-pressed="true">Motorcycle Taxi</button><button type="button" data-discovery-service="car" aria-pressed="false">Car Taxi</button></div><div class="twende-discovery-route" id="twendeDiscoveryRoute">Pickup → Destination<small id="twendeDiscoveryFareNote">Distance-based fare • Cash payment</small></div><div class="twende-nearest-riders" id="twendeNearestRiders"><p class="twende-nearest-empty">Finding the nearest available TWENDE riders…</p></div><section class="twende-fleet-directory"><div class="twende-discovery-heading">All Registered TWENDE Drivers &amp; Taxis</div><p class="twende-fleet-subtitle">Approved car and motorcycle taxis serving Mufumbwe District, including those currently offline.</p><div id="twendeRegisteredFleet" class="twende-registered-fleet"><p class="twende-nearest-empty">Loading registered TWENDE vehicles…</p></div></section></div></section>';
  if(serviceGrid){
    serviceGrid.classList.remove("twende-ride-choice-collapsed","twende-services-hidden");
    choicePage.append(serviceGrid);
  }
  bookingDialog.append(choicePage);
  const discoveryMapWrap=choicePage.querySelector("#twendeDiscoveryMapWrap");
  const discoveryMapDetails=$("#twendeMapDetails");
  const discoveryPinActions=panel.querySelector(".twende-pin-actions");
  if(discoveryMapDetails)discoveryMapWrap.append(discoveryMapDetails);
  if(discoveryPinActions)choicePage.querySelector(".twende-discovery-map-controls").append(discoveryPinActions);
  let discoveryService="motorcycle",nearbyDriverRows=[],registeredFleetRows=[],discoveryFareEstimate=null,discoveryFareBusy=false,registeredFleetBusy=false;
  const money=n=>"K"+Number(n||0).toFixed(2);
  const renderNearestRiders=()=>{
    const host=$("#twendeNearestRiders");if(!host)return;
    const rows=nearbyDriverRows.filter(d=>d.vehicle_type===discoveryService).sort((a,b)=>Number(a.distance_km||999)-Number(b.distance_km||999)).slice(0,3);
    $("#twendeNearestHeading").textContent=rows.length+" Nearest "+(discoveryService==="car"?"Car Taxis":"Motorcycle Riders");
    $("#twendeDiscoveryRoute").childNodes[0].textContent=($("#ridePickup").value||"Pickup")+" → "+($("#rideDestination").value||"Destination");
    $("#twendeDiscoveryFareNote").textContent=discoveryFareEstimate?("Distance-based fare · approx. "+Number(discoveryFareEstimate.km||0).toFixed(1)+" km · same price with any rider below. Cash payment."):"Calculating route fare…";
    if(!rows.length){host.innerHTML='<p class="twende-nearest-empty">No '+(discoveryService==="car"?"car taxis":"motorcycle taxis")+' are online within 15 km of your pickup. Try the other taxi service or refresh shortly.</p>';return;}
    const safe=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    host.innerHTML=rows.map(d=>{
      const name=d.driver_name||"TWENDE Driver";
      const vehicle=[d.vehicle_make,d.vehicle_model].filter(Boolean).join(" ")||(discoveryService==="car"?"Car taxi":"Motorcycle taxi");
      const photo=d.driver_photo_url||d.profile_photo_url||d.avatar_url||d.vehicle_photo_url||"";
      const image=photo?'<img class="twende-nearest-photo" src="'+safe(photo)+'" alt="'+safe(name)+'">':'<div class="twende-nearest-photo" aria-hidden="true" style="display:grid;place-items:center;font-size:28px;color:#08783d">♙</div>';
      const fare=discoveryFareEstimate?money(discoveryFareEstimate.fare):"—";
      return '<article class="twende-nearest-card">'+image+'<div class="twende-nearest-info"><strong>'+safe(name)+'</strong><small>'+safe(d.vehicle_color||vehicle)+(d.plate_number?' · '+safe(d.plate_number):"")+'</small><span class="twende-nearest-online">● Online <span style="color:#68727b;font-weight:500"> · '+Number(d.distance_km||0).toFixed(1)+' km away</span></span></div><div class="twende-nearest-fare">'+fare+'<small>'+Number(d.distance_km||0).toFixed(1)+' km</small></div><button class="twende-nearest-request" type="button" data-request-vehicle="'+safe(d.vehicle_id)+'" data-request-service="'+discoveryService+'">➤ Request Ride</button></article>';
    }).join("");
    host.querySelectorAll("[data-request-vehicle]").forEach(button=>button.addEventListener("click",()=>{
      window.twendePreselectedVehicleId=button.dataset.requestVehicle;
      window.openTwendeRideDialog?.(button.dataset.requestService);
    }));
  };
  const refreshRegisteredFleet=async()=>{
    const host=$("#twendeRegisteredFleet");
    if(!host||registeredFleetBusy)return;
    if(!window.twendeDb||!window.currentTwendeUser){host.innerHTML='<p class="twende-nearest-empty">Sign in to view registered TWENDE vehicles.</p>';return;}
    registeredFleetBusy=true;
    try{
      const args={p_latitude:userPoint?.lat??null,p_longitude:userPoint?.lng??null};
      const {data,error}=await window.twendeDb.rpc("get_registered_twende_fleet",args);
      if(error)throw error;
      registeredFleetRows=Array.isArray(data)?data:[];
      renderRegisteredFleet();
    }catch(error){
      console.warn("TWENDE registered fleet directory:",error);
      host.innerHTML='<p class="twende-nearest-empty">The registered taxi directory could not be loaded. Apply the passenger registered-fleet SQL migration in Supabase.</p>';
    }finally{registeredFleetBusy=false;}
  };
  const renderRegisteredFleet=()=>{
    const host=$("#twendeRegisteredFleet");if(!host)return;
    const safe=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    if(!registeredFleetRows.length){host.innerHTML='<p class="twende-nearest-empty">No approved TWENDE vehicles are registered for Mufumbwe yet.</p>';return;}
    host.innerHTML=registeredFleetRows.map(d=>{
      const online=d.is_online===true;
      const type=d.vehicle_type==="car"?"Car Taxi":"Motorcycle Taxi";
      const name=d.driver_name||"TWENDE Driver";
      const vehicle=[d.vehicle_make,d.vehicle_model].filter(Boolean).join(" ")||type;
      const photo=d.vehicle_photo_url?'<img class="twende-fleet-photo" src="'+safe(d.vehicle_photo_url)+'" alt="'+safe(vehicle)+'">':'<div class="twende-fleet-photo" aria-hidden="true" style="display:grid;place-items:center;font-size:25px">'+(d.vehicle_type==="car"?"🚕":"🏍️")+'</div>';
      const distance=Number.isFinite(Number(d.distance_km))?Number(d.distance_km).toFixed(1)+" km away":"Location unavailable";
      const canRequest=online&&Number.isFinite(Number(d.distance_km))&&Number(d.distance_km)<=15;
      return '<article class="twende-fleet-card">'+photo+'<div class="twende-fleet-info"><strong>'+safe(name)+'</strong><small>'+safe(type)+' · '+safe(vehicle)+'</small><small>'+safe(d.vehicle_color||"Colour not provided")+(d.plate_number?" · "+safe(d.plate_number):"")+'</small><span class="twende-fleet-status '+(online?"is-online":"is-offline")+'">● '+(online?"ONLINE":"NOT ONLINE")+'</span></div><div class="twende-fleet-distance">'+safe(distance)+'</div><button class="twende-fleet-request" type="button" '+(canRequest?'data-fleet-request="'+safe(d.vehicle_id)+'" data-fleet-service="'+safe(d.vehicle_type)+'"':'disabled')+'>'+(canRequest?"Request Ride":online?"Outside 15 km / location unavailable":"Currently unavailable")+'</button></article>';
    }).join("");
    host.querySelectorAll("[data-fleet-request]").forEach(button=>button.addEventListener("click",()=>{
      window.twendePreselectedVehicleId=button.dataset.fleetRequest;
      window.openTwendeRideDialog?.(button.dataset.fleetService);
    }));
  };
  const updateDiscoveryFare=async()=>{
    if(discoveryFareBusy)return;discoveryFareBusy=true;discoveryFareEstimate=null;renderNearestRiders();
    const serviceField=$("#rideServiceType"),mode=$("#twendeRideMode");
    if(serviceField)serviceField.value=discoveryService;
    if(mode)mode.value=discoveryService==="car"?"standard_car":"standard_motorcycle";
    try{
      if(typeof window.calculateTwendePassengerFare==="function"){
        const result=await window.calculateTwendePassengerFare(true);
        if(result&&Number.isFinite(Number(result.fare)))discoveryFareEstimate=result;
      }
    }catch(error){console.warn("TWENDE discovery fare:",error);}
    finally{discoveryFareBusy=false;renderNearestRiders();}
  };
  choicePage.querySelectorAll("[data-discovery-service]").forEach(button=>button.addEventListener("click",()=>{
    discoveryService=button.dataset.discoveryService;
    choicePage.querySelectorAll("[data-discovery-service]").forEach(b=>b.setAttribute("aria-pressed",String(b===button)));
    void updateDiscoveryFare();
  }));
  choicePage.querySelector("#twendeDiscoveryPickupPin").addEventListener("click",()=>activatePin("pickup"));
  choicePage.querySelector("#twendeDiscoveryDropoffPin").addEventListener("click",()=>activatePin("destination"));
  choicePage.querySelector("#twendeDiscoveryMinimize").addEventListener("click",()=>{
    const wrap=$("#twendeDiscoveryMapWrap"),button=$("#twendeDiscoveryMinimize");
    const minimized=wrap.dataset.minimized==="true";
    wrap.dataset.minimized=String(!minimized);wrap.style.display=minimized?"block":"none";
    button.textContent=minimized?"⌄ Minimize map":"⌃ Show map";
    setTimeout(()=>map?.invalidateSize(true),120);
  });
  window.twendeOpenDiscoveryRiders=()=>{
    showChoiceStep();
    if(!bookingDialog.open)bookingDialog.showModal();
    void refreshDrivers();
    void refreshRegisteredFleet();
    void updateDiscoveryFare();
  };
  const bookingTitle=$("#twendeBookingTitle");
  const bookingDescription=bookingDialog.querySelector(".twende-booking-dialog-head p");
  const showRouteStep=()=>{
    choicePage.hidden=true;
    panel.hidden=false;
    if(discoveryMapDetails)panel.append(discoveryMapDetails);
    if(discoveryPinActions)panel.insertBefore(discoveryPinActions,$("#twendeFindRiders"));
    if(quickDirectory)quickDirectory.hidden=false;
    if(bookingTitle)bookingTitle.textContent="Book a Ride";
    if(bookingDescription)bookingDescription.textContent="Set your pickup and destination, then proceed.";
  };
  const showChoiceStep=()=>{
    panel.hidden=true;
    if(quickDirectory)quickDirectory.hidden=true;
    choicePage.hidden=false;
    const pickupSummary=$("#twendeChoicePickup"),destinationSummary=$("#twendeChoiceDestination");
    if(pickupSummary)pickupSummary.textContent=$("#ridePickup").value.trim()||"Pickup location";
    if(destinationSummary)destinationSummary.textContent=$("#rideDestination").value.trim()||"Destination";
    if(bookingTitle)bookingTitle.textContent="Choose your taxi";
    if(bookingDescription)bookingDescription.textContent="Select car taxi or motorcycle taxi to continue.";
    if(serviceGrid)serviceGrid.classList.remove("twende-services-hidden","twende-ride-choice-collapsed");
    if(discoveryMapDetails){discoveryMapDetails.hidden=false;discoveryMapWrap.append(discoveryMapDetails);}
    choicePage.scrollTop=0;
    setTimeout(()=>map?.invalidateSize(true),160);
    renderNearestRiders();
    void refreshDrivers();
    void updateDiscoveryFare();
  };
  choicePage.querySelector("#twendeBackToRoute").addEventListener("click",showRouteStep);
  window.twendeOpenBookingDialog=()=>{
    showRouteStep();
    if(!bookingDialog.open)bookingDialog.showModal();
    setTimeout(()=>{if(map)map.invalidateSize(true);},180);
  };
  window.twendeCloseBookingDialog=()=>{if(bookingDialog.open)bookingDialog.close();};

  const status=$("#twendeMapStatus");
  const setStatus=s=>{if(status)status.textContent=s;};
  const proceedButton=$("#twendeFindRiders");
  const syncProceedState=()=>{
    const pickup=($("#ridePickup")?.value||$("#twendePickupSearch")?.value||"").trim();
    const destination=($("#rideDestination")?.value||$("#twendeDestinationSearch")?.value||"").trim();
    const ready=Boolean(pickup&&destination);
    if(proceedButton){
      proceedButton.disabled=!ready;
      proceedButton.setAttribute("aria-disabled",String(!ready));
      proceedButton.classList.toggle("is-ready",ready);
      proceedButton.textContent=ready?"➜  Proceed":"Select pickup and destination";
    }
  };
  window.addEventListener("offline",()=>setStatus("You are offline. Connect to the internet to search places and see live taxis."));
  window.addEventListener("online",()=>{setStatus("Connection restored. Refreshing nearby TWENDE taxis…");if(userPoint)refreshDrivers();});
  let map=null, pickupMarker=null, destinationMarker=null, routeLayer=null, userPoint=null, destinationPoint=null, activePinMode="pickup";
  let driverMarkers=new Map(), refreshTimer=null, leafletLoading=null;
  const cache=new Map();
  const fallbackCenter=[-13.13683,25.00296];
  // Maintained Mufumbwe directory: only destinations with recorded GPS pins
  // are selectable. Entries without coordinates remain pending field checks.
  let mufumbweDirectoryPromise=null;
  async function searchMufumbweDirectory(query){
    if(!mufumbweDirectoryPromise){
      // The Android APK loads this app from file://. A local JSON fetch can be
      // blocked by WebView file-origin rules, so prefer the bundled JS directory.
      const bundled=window.TWENDE_MUFUMBWE_DESTINATIONS;
      const loadBundled=()=>{
        const unique=new Map();
        for(const place of (bundled||[])){
          const lat=Number(place.latitude),lng=Number(place.longitude);
          if(!place.location_id||!place.name||!Number.isFinite(lat)||!Number.isFinite(lng))continue;
          if(lat>=0||lng<=0||lat < -18.5||lat > -8||lng < 21||lng > 34)continue;
          if(!unique.has(place.location_id))unique.set(place.location_id,{
            lat,lng,label:place.name+", Mufumbwe, North-Western Province, Zambia",
            directoryId:place.location_id,category:place.category||"landmark",
            coordinateStatus:place.coordinates_status||"pending_verification"
          });
        }
        return [...unique.values()];
      };
      mufumbweDirectoryPromise=Array.isArray(bundled)
        ?Promise.resolve(loadBundled())
        :fetch("data/twende-mufumbwe-routes.json",{cache:"no-cache"})
          .then(response=>{if(!response.ok)throw new Error("Mufumbwe directory unavailable.");return response.json();})
          .then(payload=>{
            const unique=new Map();
            for(const route of (payload.routes||[])){
              const place=route.destination||{};
              const lat=Number(place.latitude),lng=Number(place.longitude);
              if(!place.location_id||!place.name||!Number.isFinite(lat)||!Number.isFinite(lng))continue;
              if(lat>=0||lng<=0||lat < -18.5||lat > -8||lng < 21||lng > 34)continue;
              if(!unique.has(place.location_id))unique.set(place.location_id,{
                lat,lng,label:place.name+", Mufumbwe, North-Western Province, Zambia",
                directoryId:place.location_id,category:place.category||"landmark",
                coordinateStatus:place.coordinates_status||"pending_verification"
              });
            }
            return [...unique.values()];
          })
          .catch(error=>{console.warn("TWENDE Mufumbwe directory:",error);mufumbweDirectoryPromise=null;return [];});
    }
    const places=await mufumbweDirectoryPromise;
    const normalized=query.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
    const words=normalized.split(/\s+/).filter(Boolean);
    return places.map(place=>{
      const name=place.label.split(",")[0].toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
      const exact=name===normalized;
      const starts=name.startsWith(normalized)||normalized.startsWith(name);
      const contains=name.includes(normalized)||normalized.includes(name);
      const wordMatch=words.length>1&&words.every(word=>name.includes(word));
      return {...place,_score:exact?4:starts?3:contains?2:wordMatch?1:0};
    }).filter(place=>place._score>0)
      .sort((a,b)=>b._score-a._score||a.label.localeCompare(b.label))
      .slice(0,12)
      .map(({_score,...place})=>place);
  }
  if(!navigator.onLine)setStatus("You are offline. Connect to the internet to search places and see live taxis.");

  function loadLeaflet(){
    if(window.L)return Promise.resolve();
    if(leafletLoading)return leafletLoading;
    leafletLoading=new Promise((resolve,reject)=>{
      const cdns=[
        {css:"https://unpkg.com/leaflet@1.9.4/dist/leaflet.css",js:"https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"},
        {css:"https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css",js:"https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"}
      ];
      const tryCdn=index=>{
        if(index>=cdns.length){reject(new Error("Map library could not load from either map provider. Check internet access and reload TWENDE."));return;}
        const provider=cdns[index];
        if(!document.querySelector('link[data-twende-leaflet-css="'+index+'"]')){
          const css=document.createElement("link");css.rel="stylesheet";css.href=provider.css;css.dataset.twendeLeafletCss=String(index);document.head.append(css);
        }
        const script=document.createElement("script");script.src=provider.js;script.async=true;
        script.onload=()=>window.L?resolve():tryCdn(index+1);
        script.onerror=()=>tryCdn(index+1);
        document.head.append(script);
      };
      tryCdn(0);
    });
    return leafletLoading;
  }
  function pin(color,emoji){
    return window.L.divIcon({className:"",html:'<div style="width:32px;height:32px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:'+color+';border:2px solid white;box-shadow:0 2px 7px #0005;display:grid;place-items:center"><span style="transform:rotate(45deg);font-size:16px">'+emoji+'</span></div>',iconSize:[32,32],iconAnchor:[16,30]});
  }
  async function ensureMap(){
    await loadLeaflet();
    if(map)return;
    const mapElement=$("#twendePassengerMap");
    map=L.map(mapElement,{zoomControl:true}).setView(userPoint?[userPoint.lat,userPoint.lng]:fallbackCenter,userPoint?15:12);
    // A map tap can fine-tune the pickup after GPS has located the passenger.
    map.on("click",async event=>{
      const point={lat:event.latlng.lat,lng:event.latlng.lng};
      const label=await reverse(point.lat,point.lng);
      if(activePinMode==="destination"){
        destinationPoint={...point,label};window.twendeDestinationCoords=destinationPoint;
        $("#rideDestination").value=label;delete $("#rideDestination").dataset.twendePinRequired;$("#rideDestination").dispatchEvent(new Event("change",{bubbles:true}));
        if($("#twendeDestinationSearch"))$("#twendeDestinationSearch").value=label;
        showDestination();setStatus("Drop-off pin saved. Now tap Proceed.");syncProceedState();
      }else{
        userPoint={...point,label};window.twendePickupCoords=userPoint;
        $("#ridePickup").value=label;$("#ridePickup").dispatchEvent(new Event("change",{bubbles:true}));
        if($("#twendePickupSearch"))$("#twendePickupSearch").value=label;
        showPickup();setStatus("Pickup pin saved. Now set your drop-off location.");syncProceedState();
        refreshDrivers().catch(error=>console.warn("TWENDE nearby drivers:",error));
    refreshRegisteredFleet().catch(error=>console.warn("TWENDE registered fleet:",error));
      }
      activePinMode=null;map.setView([point.lat,point.lng],16);
    });
    const tileProviders=[
      {url:"https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",options:{maxZoom:19,attribution:"© OpenStreetMap"}},
      {url:"https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",options:{maxZoom:20,subdomains:"abcd",attribution:"© OpenStreetMap © CARTO"}}
    ];
    let tileProviderIndex=0,tileFallbackStarted=false;
    let tiles=L.tileLayer(tileProviders[0].url,tileProviders[0].options).addTo(map);
    tiles.on("tileerror",()=>{
      if(tileProviderIndex===0&&!tileFallbackStarted){
        tileFallbackStarted=true;tileProviderIndex=1;
        setStatus("Switching map provider…");
        map.removeLayer(tiles);
        tiles=L.tileLayer(tileProviders[1].url,tileProviders[1].options).addTo(map);
        tiles.once("load",()=>setStatus(userPoint?"Map loaded. Searching for nearby online TWENDE drivers…":"Map loaded. Set your pickup location to find taxis."));
        tiles.on("tileerror",()=>setStatus("Map tiles are blocked or unavailable. Check internet access, then reload TWENDE."));
      }
    });
    setTimeout(()=>{if(map)map.invalidateSize(true);},250);
    window.addEventListener("resize",()=>{if(map)map.invalidateSize();},{passive:true});
  }
  async function reverse(lat,lng){
    const fallback="GPS pin ("+Number(lat).toFixed(5)+", "+Number(lng).toFixed(5)+")";
    try{
      const url="https://photon.komoot.io/reverse?lat="+encodeURIComponent(lat)+"&lon="+encodeURIComponent(lng)+"&lang=en";
      const response=await fetch(url,{headers:{Accept:"application/json"}});
      if(response.ok){
        const data=await response.json();
        const p=data.features?.[0]?.properties||{};
        const road=[p.housenumber,p.street].filter(Boolean).join(" ");
        const local=[p.name,road,p.district,p.city||p.county].filter(Boolean);
        if(local.length)return [...new Set([...local,p.state,p.country||"Zambia"].filter(Boolean))].join(", ");
      }
    }catch(error){console.warn("TWENDE Photon reverse lookup:",error);}
    return fallback;
  }
  function showPickup(){
    if(!map||!userPoint)return;
    const p=[userPoint.lat,userPoint.lng];
    if(pickupMarker)pickupMarker.setLatLng(p);
    else pickupMarker=L.marker(p,{icon:pin("#d71920","📍")}).addTo(map);
    pickupMarker.bindPopup("Passenger pickup");
  }
  function showDestination(){
    if(!map||!destinationPoint)return;
    const p=[destinationPoint.lat,destinationPoint.lng];
    if(destinationMarker)destinationMarker.setLatLng(p);
    else destinationMarker=L.marker(p,{icon:pin("#7c3aed","🏁")}).addTo(map);
    destinationMarker.bindPopup("Selected destination");
  }
  async function getDevicePosition(){
    // The Android wrapper loads a local file:// WebView. Use its native
    // LocationManager bridge first; browser geolocation remains the web fallback.
    if(window.TwendeAndroid && typeof window.TwendeAndroid.requestCurrentLocation==="function"){
      return new Promise((resolve,reject)=>{
        let settled=false;
        const timer=setTimeout(()=>finish(new Error("Android GPS did not respond. Turn on Precise Location and try again outdoors.")),45000);
        function finish(error,position){
          if(settled)return;settled=true;clearTimeout(timer);
          window.onTwendeNativeLocation=null;
          if(error)reject(error);else resolve(position);
        }
        window.onTwendeNativeLocation=(lat,lng,accuracy,error)=>{
          if(error){finish(new Error(error));return;}
          if(!Number.isFinite(Number(lat))||!Number.isFinite(Number(lng))){finish(new Error("Android returned an invalid location. Check your phone GPS."));return;}
          const metres=Number(accuracy)||Infinity;
          if(metres>100){finish(new Error("Your GPS accuracy is about "+Math.round(metres)+" metres. Enable Precise Location and wait for a stronger GPS signal outdoors."));return;}
          finish(null,{coords:{latitude:Number(lat),longitude:Number(lng),accuracy:metres}});
        };
        try{window.TwendeAndroid.requestCurrentLocation();}
        catch(error){finish(new Error("Could not start Android GPS: "+error.message));}
      });
    }
    if(!navigator.geolocation)throw new Error("This browser does not support GPS. Please enable location services or select your pickup on the map.");
    return new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(position=>{
      const accuracy=Number(position.coords.accuracy)||Infinity;
      if(accuracy>100){reject(new Error("Your location is only accurate to about "+Math.round(accuracy)+" metres. Turn on Precise Location and GPS, then try again outdoors."));return;}
      resolve(position);
    },error=>{
      if(error.code===1)reject(new Error("Location permission is blocked. Allow precise location access for TWENDE in Android settings."));
      else if(error.code===2)reject(new Error("Your device could not determine its location. Turn on Location/GPS and try again, or tap your pickup point on the map."));
      else if(error.code===3)reject(new Error("GPS took too long. Move somewhere with a clearer sky view and try again, or tap your pickup point on the map."));
      else reject(new Error("GPS could not find your location. Check device location settings and try again."));
    },{enableHighAccuracy:true,timeout:45000,maximumAge:0}));
  }
  async function locate(){
    setStatus("Requesting your phone's GPS location…");
    const pos=await getDevicePosition();
    userPoint={lat:pos.coords.latitude,lng:pos.coords.longitude,label:"Current GPS location ("+pos.coords.latitude.toFixed(5)+", "+pos.coords.longitude.toFixed(5)+")"};
    window.twendePickupCoords=userPoint;
    $("#ridePickup").value=userPoint.label;
    syncProceedState();
    $("#ridePickup").dispatchEvent(new Event("change",{bubbles:true}));
    if($("#twendePickupSearch"))$("#twendePickupSearch").value=userPoint.label;
    const locationLabel=$("#twendeCurrentLocation");
    if(locationLabel)locationLabel.textContent="Finding your address…";
    destinationPoint=null;
    window.twendeDestinationCoords=null;
    $("#rideDestination").value="";
    $("#twendePickupSearch").value=userPoint.label;
    setStatus("GPS found your pickup. Updating the address…");
    $("#twendeMapDetails").hidden=false;

    try{
      await ensureMap();
      showPickup();
      map.setView([userPoint.lat,userPoint.lng],16);
      setTimeout(()=>map&&map.invalidateSize(true),120);
      await refreshDrivers();
    }catch(error){
      console.warn("TWENDE map display:",error);
      setStatus("Your GPS pickup is saved, but the map could not load. You can still book a TWENDE taxi.");
    }
    reverse(userPoint.lat,userPoint.lng).then(address=>{
      if(address){
        userPoint.label=address;
        $("#ridePickup").value=address;
        if(locationLabel)locationLabel.textContent=address;
      }else if(locationLabel)locationLabel.textContent="Current GPS location";
      setStatus("Pickup located by GPS. Enter your destination under Where to?.");
    }).catch(()=>{
      if(locationLabel)locationLabel.textContent="Current GPS location";
      setStatus("Pickup located by GPS. Enter your destination under Where to?.");
    });
    return userPoint;
  }
  async function searchPlaces(q){
    const query=q.trim();
    if(query.length<3)return [];
    const normalizedInput=query.toLowerCase();
    // Known Mufumbwe destinations take priority over broad geocoder hits.
    // This keeps the district hospital selectable even if Photon returns a
    // generic "hospital" or a less relevant place first.
    const localQuery=query.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
    const isNearMufumbwe=!userPoint || (Math.abs(userPoint.lat+13.14)<0.35 && Math.abs(userPoint.lng-25.02)<0.45);
    if(/^mufumbwe(?: district)?(?:,.*)?$/i.test(query)){
      return [{lat:-13.13683,lng:25.00296,label:"Mufumbwe Town Centre, Mufumbwe, North-Western Province, Zambia"}];
    }
    if((localQuery.includes("mufumbwe") && (localQuery.includes("hospital") || localQuery.includes("district"))) ||
       (isNearMufumbwe && (localQuery==="hospital" || localQuery==="district hospital" || localQuery==="mufumbwe hospital"))){
      return [{lat:-13.144667,lng:25.034417,label:"Mufumbwe District Hospital, Mufumbwe, North-Western Province, Zambia"}];
    }
    const directoryMatches=await searchMufumbweDirectory(query);
    if(directoryMatches.length)return directoryMatches;
    const normalized=normalizedInput.replace(/\s+/g," ");
    if(cache.has(normalized))return cache.get(normalized);
    const center=userPoint||{lat:fallbackCenter[0],lng:fallbackCenter[1]};
    const found=[],seen=new Set();
    const add=(lat,lng,label)=>{
      lat=Number(lat);lng=Number(lng);
      if(!Number.isFinite(lat)||!Number.isFinite(lng)||lat < -18.5||lat > -8||lng < 21||lng > 34)return;
      const key=lat.toFixed(4)+","+lng.toFixed(4);
      if(seen.has(key))return;
      seen.add(key);found.push({lat,lng,label});
    };
    // Search globally across Zambia: never force results to Mufumbwe.
    
    // Photon provides towns, streets, landmarks, businesses and many public places.
    try{
      const url="https://photon.komoot.io/api/?q="+encodeURIComponent(query+", Zambia")+"&lat="+center.lat+"&lon="+center.lng+"&limit=15&lang=en";
      const r=await fetch(url);if(r.ok){
        const j=await r.json();
        for(const f of (j.features||[])){
          const p=f.properties||{};
          const label=[p.name,p.street,p.city,p.district,p.county,p.state,"Zambia"].filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i).join(", ");
          add(f.geometry?.coordinates?.[1],f.geometry?.coordinates?.[0],label||query);
        }
      }
    }catch(e){console.warn("Photon search:",e);}
    // Search named OpenStreetMap features across Mufumbwe and North-Western Province.
    // Coverage depends on what local contributors have mapped.
    try{
      const qLower=query.toLowerCase();
      const categoryWords=/\b(schools?|primary|secondary|colleges?|universities|academies|hospitals?|clinics?|health|medical|dispensaries|pharmacies|markets?|trading|shops?|roads?|streets?|avenues?|highways?|compounds?|townships?|residential|neighbourhoods?|neighborhoods?)\b/gi;
      const term=query.replace(categoryWords," ").replace(/[^a-zA-Z0-9 ]/g," ").replace(/\s+/g," ").trim().slice(0,70);
      const nameFilter=term.length>=3&&!/mufumbwe|north western|zambia/i.test(term)?'["name"~"'+term+'",i]':"";
      const bbox="(-14.8,21.5,-8.0,26.8)"; // south,west,north,east
      const namedDistrict=/\b(solwezi|mufumbwe|kasempa|kabompo|manyinga|mwinilunga|zambezi|chavuma|ikelenge|kalumbila)\b/i.test(query);
      const userInNorthWest=userPoint&&userPoint.lat<=-8&&userPoint.lat>=-14.8&&userPoint.lng>=21.5&&userPoint.lng<=26.8;
      const localCenter=/mufumbwe/i.test(query)?{lat:-13.13683,lng:25.00296}:userPoint;
      const searchArea=!namedDistrict&&userInNorthWest?"(around:60000,"+localCenter.lat+","+localCenter.lng+")":bbox;
      const selectors=[];
      if(/school|primary|secondary|college|university|academy/.test(qLower)) selectors.push('nwr["amenity"~"school|college|university|kindergarten",i]'+nameFilter+searchArea+';');
      if(/hospital|clinic|health|medical|dispensary|pharmacy/.test(qLower)) selectors.push('nwr["amenity"~"hospital|clinic|doctors|health_post|pharmacy",i]'+nameFilter+searchArea+';');
      if(/market|trading|shop/.test(qLower)){selectors.push('nwr["amenity"="marketplace"]'+nameFilter+searchArea+';');selectors.push('nwr["shop"="market"]'+nameFilter+searchArea+';');}
      if(/road|street|avenue|highway/.test(qLower)) selectors.push('way["highway"]'+nameFilter+searchArea+';');
      if(/compound|township|residential|neighbourhood|neighborhood/.test(qLower)){selectors.push('nwr["place"~"suburb|neighbourhood|quarter|residential",i]'+nameFilter+searchArea+';');selectors.push('nwr["landuse"="residential"]'+nameFilter+searchArea+';');}
      if(!selectors.length) selectors.push('nwr["name"~"'+term+'",i]'+bbox+';');
      const overpassQuery='[out:json][timeout:18];('+selectors.join('')+');out center 50;';
      const body=new URLSearchParams({data:overpassQuery});
      const response=await fetch("https://overpass-api.de/api/interpreter",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8"},body});
      if(response.ok){
        const data=await response.json();
        for(const element of (data.elements||[])){
          const tags=element.tags||{};
          const lat=element.lat??element.center?.lat,lng=element.lon??element.center?.lon;
          const name=tags.name||tags["name:en"]||query;
          const category=tags.amenity||tags.shop||tags.highway||tags.place||tags.landuse||"landmark";
          const label=[name,category,tags["addr:suburb"]||tags["addr:district"]||"","North-Western Province","Zambia"].filter(Boolean).join(", ");
          add(lat,lng,label);
        }
      }
    }catch(e){console.warn("North-Western OpenStreetMap place search:",e);}
    if(found.length){const result=found.slice(0,15);cache.set(normalized,result);return result;}
    // Zambia GRID3/NSDI operational school point register. This is a
    // province-wide school dataset compiled from ZamStats and Ministry of
    // General Education sources; query North-Western Province by school name.
    try{
      const term=query.replace(/'/g,"''").toUpperCase();
      const where="Province = 'North-Western' AND (UPPER(Name) LIKE '%"+term+"%' OR UPPER(Orig_Name) LIKE '%"+term+"%')";
      const params=new URLSearchParams({where,outFields:"Name,Orig_Name,Type,SubType,Province,District,LAT,LONG",returnGeometry:"false",resultRecordCount:"100",f:"json"});
      const url="https://services3.arcgis.com/BU6Aadhn6tbBEdyk/arcgis/rest/services/GRID3_ZMB_School_v01beta/FeatureServer/0/query?"+params.toString();
      const r=await fetch(url);if(r.ok){
        const j=await r.json();
        for(const feature of (j.features||[])){
          const a=feature.attributes||{};
          const name=a.Name||a.Orig_Name||query;
          add(a.LAT,a.LONG,[name,a.District,a.Province,"Zambia"].filter(Boolean).join(", "));
        }
      }
    }catch(e){console.warn("North-Western school register search:",e);}
    // Explicitly support the Mufumbwe school names supplied for TWENDE.
    // The official school register and geocoder provide the coordinates;
    // these aliases improve matching when names differ slightly.
    const mufumbweSchools=[
      "Shukwe West","Shukwe East","Katumba Primary","Chizela Primary","Mufumbwe Secondary",
      "Kakikasa Primary","Kalende Secondary","Kalende Bible College","Mufumbwe Boarding",
      "Kafwebu","Kakilufya Primary","Kyamwina Primary","Kabambo Primary","Kamabuta Primary",
      "Kamabuta Secondary","Kifuwe Primary","Kamahembe Primary","Matushi Primary",
      "Wishimanga Secondary","Kamazovu Primary","Kashima East Primary","Kashima West Secondary",
      "Chilemba Secondary","Lumwe Primary","Lumwe East Primary","Munyambala Primary","Kalengwa Primary"
    ];
    const normalizedSchoolQuery=query.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
    const matchingMufumbweSchools=mufumbweSchools.filter(name=>{
      const n=name.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
      return n.includes(normalizedSchoolQuery)||normalizedSchoolQuery.includes(n);
    });
    // School matches are sourced from the GRID3 point register, Photon and regional OSM results.\n    // Verified official facility entry: Mufumbwe District Hospital.
    // Keep this local record so the exact hospital remains searchable even when
    // third-party geocoders omit or mislabel the facility.
    const normalizedQuery=query.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
    if(normalizedQuery.includes("mufumbwe") && (normalizedQuery.includes("hospital") || normalizedQuery.includes("district"))){
      add(-13.144667,25.034417,"Mufumbwe District Hospital, Mufumbwe, North-Western Province, Zambia");
    }
    // Verified directory fallback for Mufumbwe District Hospital.
    // Coordinates cross-checked against Zambia's consolidated health-facility register.
    if (/mufumbwe.*district.*hospital|district.*hospital.*mufumbwe|mufumbwe hospital/i.test(query)) {
      add(-13.144667,25.034417,"Mufumbwe District Hospital, Mufumbwe, North-Western Province, Zambia");
    }
    const result=found.slice(0,15);cache.set(normalized,result);return result;
  }
  function addSearch(inputId,resultsId,onSelect){
    const input=$("#"+inputId),results=$("#"+resultsId);let timer=null,searchVersion=0;
    input.addEventListener("focus",()=>{if(input.value.trim().length<1){results.replaceChildren(...(window.TWENDE_MUFUMBWE_LOCATION_NAMES||[]).map(name=>{const b=document.createElement("button");b.type="button";b.textContent=name+", Mufumbwe";b.setAttribute("role","option");b.addEventListener("click",async()=>{searchVersion++;input.value=name;results.replaceChildren();results.hidden=true;const matches=await searchPlaces(name);const n=name.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();const p=matches.find(x=>x.label.toLowerCase().replace(/[^a-z0-9]+/g," ").trim().startsWith(n))||matches[0]||{label:name+", Mufumbwe, North-Western Province, Zambia",pendingCoordinates:true};onSelect(p);});return b;}));results.hidden=false;}});
    input.addEventListener("input",()=>{
      clearTimeout(timer);
      const q=input.value.trim(),version=++searchVersion;
      if(q.length<1){results.replaceChildren();results.hidden=true;return;}
      const local=(window.TWENDE_MUFUMBWE_LOCATION_NAMES||[]).filter(name=>name.toLowerCase().includes(q.toLowerCase())).slice(0,12);
      results.replaceChildren(...local.map(name=>{const b=document.createElement("button");b.type="button";b.textContent=name+", Mufumbwe";b.setAttribute("role","option");b.addEventListener("click",async()=>{searchVersion++;input.value=name;results.replaceChildren();results.hidden=true;try{const matches=await searchPlaces(name);const n=name.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();const p=matches.find(x=>x.label.toLowerCase().replace(/[^a-z0-9]+/g," ").trim().startsWith(n))||matches[0]||{label:name+", Mufumbwe, North-Western Province, Zambia",pendingCoordinates:true};onSelect(p);}catch(e){setStatus(e.message);}});return b;}));
      results.hidden=!local.length;
      timer=setTimeout(async()=>{
        try{
          const places=await searchPlaces(q);
          if(version!==searchVersion || input.value.trim()!==q)return;
          const merged=new Map();for(const p of places)merged.set(p.label.toLowerCase(),p);
          for(const name of local){const key=name.toLowerCase();if(![...merged.keys()].some(k=>k.startsWith(key)))merged.set(key,{label:name+", Mufumbwe, North-Western Province, Zambia",pendingCoordinates:true});}
          results.replaceChildren(...[...merged.values()].slice(0,12).map(p=>{
            const b=document.createElement("button");b.type="button";b.textContent=p.label;b.setAttribute("role","option");
            b.addEventListener("click",()=>{searchVersion++;input.value=p.label;results.replaceChildren();results.hidden=true;onSelect(p);});
            return b;
          }));
          if(!merged.size){const p=document.createElement("p");p.className="muted";p.textContent="No matching places in the Mufumbwe directory.";results.replaceChildren(p);results.hidden=false;}
        }catch(e){if(version===searchVersion)setStatus(e.message);}
      },300);
    });
    input.addEventListener("blur",()=>setTimeout(()=>{if(document.activeElement!==input)results.hidden=true;},180));
  }
  async function drawRoute(){
    if(!userPoint||!destinationPoint)return;
    await ensureMap();
    const url="https://router.project-osrm.org/route/v1/driving/"+userPoint.lng+","+userPoint.lat+";"+destinationPoint.lng+","+destinationPoint.lat+"?overview=full&geometries=geojson";
    const r=await fetch(url);if(!r.ok)throw new Error("Could not calculate the route.");
    const j=await r.json();if(j.code!=="Ok"||!j.routes?.length)throw new Error("No road route was found for those locations.");
    if(routeLayer)map.removeLayer(routeLayer);
    routeLayer=L.geoJSON(j.routes[0].geometry,{style:{color:"#d71920",weight:5,opacity:.8}}).addTo(map);
    map.fitBounds(routeLayer.getBounds().pad(.15));
    setStatus("Route found: "+(j.routes[0].distance/1000).toFixed(1)+" km • "+Math.round(j.routes[0].duration/60)+" min estimated driving time.");
  }
  async function refreshDrivers(){
    if(!userPoint)return;
    if(!window.twendeDb||!window.currentTwendeUser){setStatus("Map is ready. Sign in or set your pickup to see available TWENDE drivers.");return;}
    try{
      const {data,error}=await window.twendeDb.rpc("get_nearby_twende_drivers",{p_latitude:userPoint.lat,p_longitude:userPoint.lng,p_radius_km:15});
      if(error)throw error;
      const rows=data||[];nearbyDriverRows=rows.slice();renderNearestRiders();
      const active=new Set(rows.map(x=>x.vehicle_id||[x.driver_id,x.vehicle_type].join(":")));
      for(const [id,m] of driverMarkers){if(!active.has(id)){map.removeLayer(m);driverMarkers.delete(id);}}
      for(const d of rows){
        const p=[Number(d.latitude),Number(d.longitude)];
        const markerId=d.vehicle_id||[d.driver_id,d.vehicle_type].join(":");
        let marker=driverMarkers.get(markerId);
        const car=d.vehicle_type==="car";
        if(!marker){marker=L.marker(p,{icon:pin(car?"#1769aa":"#198754",car?"🚕":"🏍️")}).addTo(map);driverMarkers.set(markerId,marker);}
        else marker.setLatLng(p);
        const safe=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
        const photo=d.vehicle_photo_url?'<img src="'+safe(d.vehicle_photo_url)+'" alt="Vehicle photo" style="width:100%;max-width:230px;height:125px;object-fit:cover;border-radius:9px;margin-bottom:7px">':'';
        const vehicleName=[d.vehicle_make,d.vehicle_model].filter(Boolean).map(safe).join(" ")|| (car?"Car taxi":"Motorcycle taxi");
        const details='<div style="min-width:190px;max-width:245px">'+photo+
          '<strong>'+vehicleName+'</strong><br>'+
          'Colour: <strong>'+safe(d.vehicle_color||"Not provided")+'</strong><br>'+
          'Registration: <strong>'+safe(d.plate_number||"Not provided")+'</strong><br>'+
          '<span style="color:#16803c;font-weight:700">Available • Online</span><br>'+
          '<span>Distance: <strong>'+Number(d.distance_km||0).toFixed(1)+' km</strong></span><br>'+
          '<span>Driver: <strong>'+safe(d.driver_name||"TWENDE driver")+'</strong></span></div>';
        marker.bindPopup(details);
        // Keep the actual vehicle identity visible beside its map marker,
        // rather than showing only a generic car/motorcycle icon.
        const markerLabel=vehicleName+" • "+Number(d.distance_km||0).toFixed(1)+" km";
        marker.bindTooltip(markerLabel,{permanent:true,direction:"top",offset:[0,-24],opacity:0.96,className:"twende-vehicle-map-label"});
      }
      setStatus(rows.length?rows.length+" nearby TWENDE driver"+(rows.length===1?"":"s")+" online within 15 km.":"No online TWENDE taxis found within 15 km yet. Try again shortly.");
    }catch(e){console.warn("Nearby TWENDE drivers:",e);setStatus("Nearby taxis could not be loaded. Apply the passenger nearby-drivers database migration and check your connection.");}
  }
  // GPS is the only initial pickup action. Once located, the map and both
  // branded service cards are revealed; their original app.js booking handlers
  // open the matching booking dialog directly.
  $("#twendeLocateMe").addEventListener("click",async()=>{
    const button=$("#twendeLocateMe");
    button.disabled=true;
    button.textContent="Locating…";
    try{
      await locate();
      setStatus("Your location is set. Enter where you want to go, then choose a TWENDE taxi.");
    }catch(error){
      setStatus(error.message||"Could not get your current location. Check device GPS permissions and try again.");
    }finally{
      button.disabled=false;
      button.textContent="Use GPS";
    }
  });
  const activatePin=async mode=>{
    activePinMode=mode;$("#twendeMapDetails").hidden=false;
    setStatus(mode==="pickup"?"Tap the map where you want the driver to pick you up.":"Tap the map where you want to be dropped off.");
    try{await ensureMap();map.invalidateSize(true);if(userPoint)map.setView([userPoint.lat,userPoint.lng],15);}
    catch(error){setStatus(error.message||"Map unavailable. You can still type your location.");}
  };
  $("#twendeSetPickupPin").addEventListener("click",()=>activatePin("pickup"));
  $("#twendeSetDropoffPin").addEventListener("click",()=>activatePin("destination"));
  syncProceedState();
  $("#twendeFindRiders").addEventListener("click",async()=>{
    syncProceedState();
    if($("#twendeFindRiders").disabled){
      setStatus("Choose both a pickup location and a Mufumbwe drop-off location to continue.");
      return;
    }
    const pickup=$("#ridePickup").value.trim(),destination=$("#rideDestination").value.trim();
    if(!pickup){setStatus("Select your pickup point from the Mufumbwe list or use GPS.");$("#twendePickupSearch").focus();return;}
    if(!userPoint){setStatus("Confirm your pickup point on the map pin, or use GPS, before proceeding.");activePinMode="pickup";$("#twendeMapDetails").hidden=false;await ensureMap();map.setView(fallbackCenter,14);return;}
    if(!destination){setStatus("Please select a drop-off location from the Mufumbwe list.");$("#twendeDestinationSearch").focus();return;}
    if(!destinationPoint){setStatus("Confirm the destination drop-off pin on the map before proceeding.");activePinMode="destination";$("#twendeMapDetails").hidden=false;await ensureMap();map.setView([userPoint.lat,userPoint.lng],14);return;}
    try{await ensureMap();showPickup();showDestination();await drawRoute();}
    catch(e){setStatus(e.message||"The route could not be confirmed. Adjust the pickup or drop-off pin.");return;}
    setStatus("Route confirmed. Finding the three nearest available TWENDE riders.");
    showChoiceStep();
  });
  $("#twendePickupSearch").addEventListener("input",()=>{
    const value=$("#twendePickupSearch").value.trim();
    $("#ridePickup").value=value;
    userPoint=null;window.twendePickupCoords=null;
    if(value)$("#ridePickup").dataset.twendePinRequired="true";
    else delete $("#ridePickup").dataset.twendePinRequired;
    syncProceedState();
  });
  addSearch("twendePickupSearch","twendePickupResults",async place=>{
    const label=place.label;
    $("#ridePickup").value=label;$("#ridePickup").dispatchEvent(new Event("change",{bubbles:true}));
    syncProceedState();
    if(Number.isFinite(Number(place.lat))&&Number.isFinite(Number(place.lng))&&!place.pendingCoordinates){
      userPoint={lat:Number(place.lat),lng:Number(place.lng),label};window.twendePickupCoords=userPoint;
      delete $("#ridePickup").dataset.twendePinRequired;
      $("#twendeMapDetails").hidden=false;await ensureMap();showPickup();if(destinationPoint)await drawRoute().catch(()=>{});
      setStatus("Pickup selected. Choose your destination, then proceed.");
    }else{
      userPoint=null;window.twendePickupCoords=null;$("#ridePickup").dataset.twendePinRequired="true";
      $("#twendeMapDetails").hidden=false;await ensureMap();activePinMode="pickup";map.setView(fallbackCenter,14);
      setStatus("Pickup selected. Its exact point needs confirmation on the map before a fare can be calculated.");
    }
  });
  $("#twendeDestinationSearch").addEventListener("input",()=>{
    const typed=$("#twendeDestinationSearch").value.trim();
    if(typed){$("#rideDestination").value=typed;}
    else{$("#rideDestination").value="";destinationPoint=null;window.twendeDestinationCoords=null;}
  });
  addSearch("twendeDestinationSearch","twendeDestinationResults",async place=>{
    const label=place.label;
    $("#rideDestination").value=label;$("#rideDestination").dispatchEvent(new Event("change",{bubbles:true}));
    syncProceedState();
    if(Number.isFinite(Number(place.lat))&&Number.isFinite(Number(place.lng))&&!place.pendingCoordinates){
      destinationPoint={lat:Number(place.lat),lng:Number(place.lng),label};window.twendeDestinationCoords=destinationPoint;
      delete $("#rideDestination").dataset.twendePinRequired;
      if(userPoint){try{await ensureMap();showPickup();showDestination();map.fitBounds([[userPoint.lat,userPoint.lng],[destinationPoint.lat,destinationPoint.lng]],{padding:[30,30]});await drawRoute();}catch(error){setStatus("Destination selected. Please confirm its drop-off pin on the map.");}}
      else setStatus("Destination selected. Now set your pickup location.");
    }else{
      destinationPoint=null;window.twendeDestinationCoords=null;$("#rideDestination").dataset.twendePinRequired="true";
      $("#twendeMapDetails").hidden=false;await ensureMap();activePinMode="destination";map.setView(userPoint?[userPoint.lat,userPoint.lng]:fallbackCenter,14);
      setStatus("Destination selected. Its exact point needs confirmation on the map before a fare can be calculated.");
    }
  });
  // Quick destination cards select a coordinate-backed place and reveal taxi choices.
  window.twendeSelectQuickDestination=async name=>{
    window.twendeOpenBookingDialog?.();
    setStatus("Preparing "+name+"…");
    try{
      userPoint=null;window.twendePickupCoords=null;
      $("#ridePickup").value="";delete $("#ridePickup").dataset.twendePinRequired;
      $("#twendePickupSearch").value="";
      $("#twendeMapDetails").hidden=true;
      const matches=await searchPlaces(name);
      const normalized=value=>String(value||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
      const target=normalized(name);
      const place=matches.find(item=>{
        const label=normalized(item.label);
        return label.startsWith(target)||target.startsWith(label)||target.split(" ").every(word=>label.includes(word));
      })||matches[0]||null;
      const destinationLabel=place?.label||name+", Mufumbwe, North-Western Province, Zambia";
      $("#rideDestination").value=destinationLabel;
      if(place)delete $("#rideDestination").dataset.twendePinRequired;else $("#rideDestination").dataset.twendePinRequired="true";
      $("#rideDestination").dispatchEvent(new Event("change",{bubbles:true}));
      $("#twendeDestinationSearch").value=destinationLabel;
      syncProceedState();
      $("#twendeDestinationResults").replaceChildren();
      $("#twendeDestinationResults").hidden=true;
      $("#twendeMapDetails").hidden=false;
      if(place){
        destinationPoint={lat:Number(place.lat),lng:Number(place.lng),label:destinationLabel};
        window.twendeDestinationCoords=destinationPoint;
        showDestination();
        if(userPoint){await ensureMap();showPickup();showDestination();map.fitBounds([[userPoint.lat,userPoint.lng],[destinationPoint.lat,destinationPoint.lng]],{padding:[34,34]});}
        try{
          await drawRoute();
          setStatus("Destination selected: "+destinationLabel+". Choose a car taxi or motorcycle taxi to see your fare.");
        }catch(routeError){
          setStatus("Destination selected, but the road route could not be calculated. Set or adjust the drop-off pin on the map.");
        }
      }else{
        destinationPoint=null;window.twendeDestinationCoords=null;
        activePinMode="destination";
        setStatus("Destination added: "+name+". Its exact map point still needs confirmation. Tap the map to set the drop-off pin; the fare will calculate once the route is confirmed.");
      }
      setStatus("Destination selected: "+destinationLabel+". Now select your pickup location from the Mufumbwe list or use GPS, then tap Proceed.");
      $("#twendePickupSearch").focus();
      if(serviceGrid)serviceGrid.classList.add("twende-ride-choice-collapsed");
      return destinationPoint||{label:destinationLabel,pendingPin:true};
    }catch(error){
      setStatus(error.message||"Could not prepare this destination. Please try searching for it.");
      return null;
    }
  };
  // Taxi cards open the booking dialog directly from their own click action.
  window.addEventListener("twende-session-ready",()=>{if(map&&userPoint)refreshDrivers();});
  const originalRefresh=window.refreshTwendeRideViews;
  window.refreshTwendeRideViews=async()=>{await originalRefresh?.();if(map&&userPoint)await refreshDrivers();};
  refreshTimer=setInterval(()=>{if(map&&userPoint&&window.currentTwendeUser)refreshDrivers();},20000);
  window.addEventListener("beforeunload",()=>clearInterval(refreshTimer));
  $("#twendeMapDetails")?.addEventListener("toggle",()=>{if($("#twendeMapDetails").open)ensureMap().then(()=>setTimeout(()=>map?.invalidateSize(true),100)).catch(e=>setStatus(e.message));});
})();