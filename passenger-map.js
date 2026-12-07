/* TWENDE passenger live map: pickup, destination, route and nearby online taxis. */
(() => {
  const $ = s => document.querySelector(s);
  const home = $("#ride-services");
  if (!home) return;
  /* Google Maps reference supplied for Chizela: https://www.google.com/maps/@-13.1388305,24.9991116,15z */
  const CHIZELA_MAP_CENTER={lat:-13.1388305,lng:24.9991116};
  const CHIZELA_DEFAULT_PICKUP={lat:-13.1373875,lng:25.004703125,label:"V273+2VQ, Chizela, Zambia"};
  let map=null, pickupMarker=null, destinationMarker=null, routeLayer=null, userPoint={...CHIZELA_DEFAULT_PICKUP}, destinationPoint=null, activePinMode="pickup";
  window.twendePickupCoords=userPoint;
  let driverMarkers=new Map(), refreshTimer=null, leafletLoading=null;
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
    .twende-destination-results{display:grid;gap:6px;margin-top:5px;max-height:260px;overflow-y:auto;overscroll-behavior:contain;padding:4px;border:1px solid var(--line);border-radius:12px;background:#fff}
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
    .leaflet-tooltip.twende-vehicle-map-label:before{display:none}\n    .leaflet-tooltip.twende-place-map-label{background:#fff;color:#17212b;border:1px solid #cbd5d0;border-radius:6px;padding:3px 6px;font-size:10px;font-weight:750;line-height:1.2;box-shadow:0 1px 5px #0003;white-space:nowrap;pointer-events:none}.leaflet-tooltip.twende-place-map-label:before{display:none}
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
    .twende-discovery-map-wrap #twendeMapDetails[hidden]{display:block!important}\n    .twende-discovery-map-wrap{position:relative;margin:0 -18px}\n    .twende-discovery-map-wrap #twendeMapDetails{display:block!important}\n    .twende-discovery-map-wrap #twendePassengerMap{height:46vh;min-height:340px;max-height:600px;border-radius:0}\n    .twende-discovery-map-wrap .twende-map-legend{display:none}\n    .twende-discovery-map-controls{display:flex;gap:8px;flex-wrap:wrap;padding:10px 16px;background:#fff}\n    .twende-discovery-map-controls button{flex:1;min-height:42px;border:1px solid #dfe3e5;border-radius:999px;background:#fff;color:#17212b;font-weight:700}\n    .twende-discovery-sheet{display:grid;gap:12px;padding:8px 16px 22px;background:#fff;border-radius:22px 22px 0 0;min-height:0}.twende-booking-dialog{max-height:calc(100dvh - 24px);overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}.twende-booking-dialog[open]{margin:auto}.twende-discovery-route-summary{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 14px;background:#f4f7f5;border-radius:12px;font-size:13px}.twende-discovery-route-summary strong{overflow-wrap:anywhere}\n    .twende-discovery-minimize{border:0;background:transparent;color:#52606a;font-weight:700;padding:5px}\n    .twende-discovery-heading{display:flex;align-items:center;gap:10px;font-size:20px;font-weight:900}\n    .twende-discovery-service-tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px}\n    .twende-discovery-service-tabs button{min-height:44px;border:1px solid #dfe3e5;border-radius:999px;background:#fff;color:#17212b;font-weight:800}\n    .twende-discovery-service-tabs button[aria-pressed=\"true\"]{background:#08783d;color:#fff;border-color:#08783d}\n    .twende-discovery-route{padding:12px;border:1px solid #b9dfd0;border-radius:16px;background:#e8f5ef;font-weight:750;line-height:1.45}\n    .twende-discovery-route small{display:block;color:#5f6e68;font-weight:500;margin-top:4px}
    .twende-discovery-route-line{display:grid;gap:3px}
    .twende-discovery-route-line>span{font-size:10px;letter-spacing:.12em;font-weight:900;color:#527365}
    .twende-discovery-route-line>strong{font-size:15px;line-height:1.35;overflow-wrap:anywhere;color:#17212b}
    .twende-discovery-fares{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
    .twende-discovery-fare-chip{display:flex;align-items:center;gap:6px;padding:7px 10px;border-radius:999px;background:#fff;border:1px solid #c9e2d6;color:#24352d;font-size:12px;font-weight:700}
    .twende-discovery-fare-chip strong{color:#08783d;font-size:15px}
    .twende-nearest-riders{display:grid;gap:12px;min-height:0}.twende-choice-page{max-height:calc(100dvh - 100px);overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}.twende-discovery-page{padding-bottom:max(22px,env(safe-area-inset-bottom))}\n    .twende-nearest-card{display:grid;grid-template-columns:70px minmax(0,1fr) auto;gap:10px;align-items:center;padding:14px;border:1px solid #dfe3e5;border-radius:22px;background:#fff;box-shadow:0 5px 16px #00000008}\n    .twende-nearest-photo{width:70px;height:70px;border-radius:50%;object-fit:cover;background:#edf4ef}\n    .twende-nearest-info{min-width:0;display:grid;gap:4px}\n    .twende-nearest-info strong{font-size:16px;overflow-wrap:anywhere}\n    .twende-nearest-info small{color:#68727b;font-size:12px}\n    .twende-nearest-online{color:#08783d;font-weight:750;font-size:12px}\n    .twende-nearest-fare{text-align:right;color:#08783d;font-weight:900;font-size:20px;white-space:nowrap}\n    .twende-nearest-fare small{display:block;color:#68727b;font-size:11px;font-weight:500}\n    .twende-nearest-request{grid-column:1/-1;width:100%;min-height:48px;border:0;border-radius:999px;background:#08783d;color:#fff;font-weight:850;font-size:15px}\n    .twende-nearest-request:disabled{opacity:.55}\n    .twende-nearest-empty{padding:16px;border-radius:16px;background:#f3f5f6;color:#59636b}
    .twende-fleet-directory{display:grid;gap:10px;border-top:1px solid #e5e9e7;padding-top:16px;margin-top:8px}.twende-fleet-subtitle{margin:0;color:#68727b;font-size:13px;line-height:1.45}.twende-registered-fleet{display:grid;gap:10px}.twende-fleet-card{display:grid;grid-template-columns:58px minmax(0,1fr) auto;gap:10px;align-items:center;padding:12px;border:1px solid #dfe3e5;border-radius:18px;background:#fff}.twende-fleet-photo{width:58px;height:58px;border-radius:13px;object-fit:cover;background:#edf2ef}.twende-fleet-info{min-width:0;display:grid;gap:4px}.twende-fleet-info strong{font-size:14px;overflow-wrap:anywhere}.twende-fleet-info small{font-size:12px;color:#68727b;overflow-wrap:anywhere}.twende-fleet-status{font-size:12px;font-weight:850}.twende-fleet-status.is-online{color:#08783d}.twende-fleet-status.is-offline{color:#78818a}.twende-fleet-request{grid-column:1/-1;width:100%;min-height:42px;border:0;border-radius:999px;background:#08783d;color:#fff;font-weight:800}.twende-fleet-request:disabled{background:#e8ecea;color:#89928d;cursor:not-allowed}.twende-fleet-distance{font-size:11px;color:#68727b;text-align:right}\n    @media(max-width:390px){.twende-nearest-card{grid-template-columns:58px minmax(0,1fr) auto;padding:11px}.twende-nearest-photo{width:58px;height:58px}}\n`;
  style.textContent += `
    /* Passenger discovery: show only the live online fleet, not static service tiles. */
    body.passenger-mode #ride-services>.service-grid,
    .twende-booking-dialog .service-grid{display:none!important}
    .twende-choice-page .twende-discovery-route-summary{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:10px;align-items:center;padding:12px 14px;border:1px solid #eadb9a;border-radius:16px;background:#fff9df}
    .twende-discovery-route-summary>div{display:grid;gap:4px;min-width:0}
    .twende-discovery-route-summary small{font-size:10px;font-weight:900;letter-spacing:.1em;color:#8b7100}
    .twende-discovery-route-summary strong{font-size:13px;line-height:1.35;overflow-wrap:anywhere;color:#171717}
    .twende-discovery-sheet .twende-fleet-subtitle{margin:0;color:#68727b;font-size:13px;line-height:1.45}
    .twende-nearest-card{grid-template-columns:64px minmax(0,1fr) auto}
    .twende-nearest-info>small{display:block}
    .twende-nearest-online{color:#16803c!important;font-weight:900!important}
    .twende-nearest-request{grid-column:1/-1}
    .twende-nearest-fare{color:#08783d}
    @media(max-width:390px){.twende-choice-page .twende-discovery-route-summary{gap:6px;padding:10px}.twende-discovery-route-summary strong{font-size:12px}}
  `;
  style.textContent += `
    .twende-discovery-offer{display:grid;gap:9px;margin:14px 0;padding:16px;border:1px solid #e4e7e5;border-radius:18px;background:#fff}
    .twende-discovery-offer h3{margin:0;font-size:20px;color:#151a17}
    .twende-discovery-offer-input{display:flex;align-items:center;gap:12px;min-height:64px;padding:8px 14px;border:1px solid #cbd2ce;border-radius:12px;background:#fff;color:#b8202b;font-size:22px;font-weight:900}
    .twende-discovery-offer-input input{width:100%;min-width:0;border:0;outline:0;background:transparent;color:#161b18;font-size:24px;font-weight:800}
    .twende-discovery-offer>small{color:#69746e;font-size:12px}
    .twende-discovery-offer .twende-find-riders{width:100%;min-height:54px;border:0;border-radius:12px;background:#a8ef16;color:#15200d;font-size:17px;font-weight:900}
    .twende-discovery-offer .twende-find-riders:disabled{opacity:.6}
    .twende-fare-stepper{display:grid;grid-template-columns:52px minmax(0,1fr) 52px;gap:8px;align-items:center}
    .twende-fare-stepper>button{height:54px;border:0;border-radius:50%;background:#f1f4ef;color:#172019;font-size:28px;font-weight:800}
    .twende-fare-stepper .twende-discovery-offer-input{min-width:0}
    .twende-payment-choice{display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border-radius:12px;background:#f4f5f0;color:#182018}
    .twende-driver-search-status{padding:12px;border-radius:12px;background:#eef5ff;color:#174b83;font-weight:750;text-align:center}
  `;
  style.textContent += `
    .twende-destination-results{display:grid;gap:0;max-height:min(48dvh,430px);overflow-y:auto;background:#fff;border:1px solid #e6e8e5;border-radius:16px;box-shadow:0 8px 26px #17212b18;padding:5px;z-index:30}
    .twende-place-result{display:grid!important;grid-template-columns:42px minmax(0,1fr) auto!important;gap:10px!important;align-items:center!important;min-height:66px!important;padding:10px 9px!important;border:0!important;border-bottom:1px solid #eef0ed!important;border-radius:10px!important;background:#fff!important;color:#171b19!important;text-align:left!important}
    .twende-place-result:last-child{border-bottom:0!important}
    .twende-place-result:active,.twende-place-result:focus{background:#f3f6f2!important;outline:2px solid #d9e8dd}
    .twende-place-result-icon{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:#f2f4f1;color:#6d7771;font-size:22px}
    .twende-place-result-copy{display:grid;gap:3px;min-width:0}
    .twende-place-result-copy strong{font-size:15px;font-weight:750;line-height:1.25;overflow-wrap:anywhere}
    .twende-place-result-copy small{font-size:12px;color:#69736d;line-height:1.25}
    .twende-place-result-distance{font-size:12px;color:#69736d;white-space:nowrap;padding-left:4px}
    .twende-place-map-label{z-index:450!important;font-size:11px!important;font-weight:800!important;white-space:nowrap!important}
    @media(max-width:480px){.twende-destination-results{max-height:44dvh}.twende-place-result{min-height:62px!important}}
  `;
  document.head.append(style);
  const mapLabelStyle=document.createElement("style");
  mapLabelStyle.textContent = `
    .leaflet-marker-icon.twende-map-place-label-marker{
      width:180px!important;height:26px!important;border:0!important;background:transparent!important;
      overflow:visible!important;pointer-events:none!important;
    }
    .twende-map-place-label-marker span{
      display:inline-block;max-width:176px;overflow:hidden;text-overflow:ellipsis;
      padding:4px 7px;border:1px solid #64746a;border-radius:6px;
      background:#fff;color:#111!important;font:800 11px/16px Arial,sans-serif;
      white-space:nowrap;box-shadow:0 2px 7px #0005;text-shadow:none;
    }
    .leaflet-tooltip.twende-place-map-label{
      display:block!important;visibility:visible!important;opacity:1!important;
      background:#fff!important;color:#111!important;border:1px solid #64746a!important;
      font:800 11px/15px Arial,sans-serif!important;box-shadow:0 2px 7px #0005!important;
      z-index:1000!important;
    }
    .leaflet-tooltip.twende-place-map-label:before{display:none!important}
  `;
  document.head.append(mapLabelStyle);
  const panel=document.createElement("section");
  panel.className="twende-live-panel";
  
  panel.innerHTML=`
    <div class="twende-booking-fields">
      <div class="twende-booking-field"><span>📍 From · Pickup point</span><div class="twende-field-control"><input id="twendePickupSearch" type="text" autocomplete="off" value="" placeholder="Current location or search pickup point" aria-label="Search pickup locations in Mufumbwe District"><button type="button" id="twendePickupToggle" aria-label="Show all pickup locations">⌄</button><button id="twendeLocateMe" type="button" aria-label="Use current GPS location">⌖</button></div><div class="twende-destination-results" id="twendePickupResults" role="listbox" hidden></div></div>
      <div class="twende-booking-field"><span>🏁 To · Drop-off point</span><div class="twende-field-control"><input class="twende-destination-input" id="twendeDestinationSearch" type="search" autocomplete="off" autocapitalize="words" placeholder="Where would you like to go?" aria-label="Search Mufumbwe drop-off locations"><button type="button" id="twendeDestinationToggle" aria-label="Show all drop-off locations">⌄</button></div><div class="twende-destination-results" id="twendeDestinationResults" role="listbox" hidden></div></div>
    </div>
    <div class="twende-pin-actions"><button type="button" id="twendeSetPickupPin">◎ Set pickup pin</button><button type="button" id="twendeSetDropoffPin">◎ Set drop-off pin</button></div>
    <button type="button" id="twendeFindRiders" class="twende-find-riders">➜ &nbsp; Proceed</button>
    <p id="twendeMapStatus" class="twende-map-status" role="status">Enter your pickup and destination, or set either pin on the map.</p>
    <div id="twendeMapDetails" hidden><div id="twendePassengerMap" aria-label="Map to select pickup and drop-off points and view available TWENDE taxis"></div><div class="twende-map-legend"><span><i class="twende-map-dot"></i>Pickup</span><span><i class="twende-map-dot car"></i>Car taxi</span><span><i class="twende-map-dot bike"></i>Motorcycle taxi</span></div></div>
  `;
  const serviceGrid=home.querySelector(".service-grid");
  if(serviceGrid)serviceGrid.classList.add("twende-ride-choice-collapsed");
  const bookingDialog=document.createElement("dialog");
  bookingDialog.id="twendeBookingDialog";
  bookingDialog.className="twende-booking-dialog";
  bookingDialog.setAttribute("aria-labelledby","twendeBookingTitle");
  bookingDialog.innerHTML='<div class="twende-booking-dialog-head"><div><span class="eyebrow">TWENDE ZAMBIA</span><h2 id="twendeBookingTitle">Book a Ride</h2><p>Set your pickup and destination, then choose your taxi.</p></div><button type="button" class="twende-booking-close" aria-label="Close booking">×</button></div>';
  document.body.append(bookingDialog);
  bookingDialog.querySelector(".twende-booking-close").addEventListener("click",()=>bookingDialog.close());
  bookingDialog.append(panel);
  $("#ridePickup").value=CHIZELA_DEFAULT_PICKUP.label;
  $("#twendePickupSearch").value=CHIZELA_DEFAULT_PICKUP.label;
  window.twendePickupCoords=userPoint;
  const choicePage=document.createElement("section");
  choicePage.className="twende-choice-page";
  choicePage.hidden=true;
  choicePage.innerHTML='<button type="button" class="twende-choice-back" id="twendeBackToRoute">← Edit pickup and drop-off</button><section class="twende-discovery-page"><div class="twende-discovery-map-wrap" id="twendeDiscoveryMapWrap"></div><div class="twende-discovery-route-summary"><div><small>YOUR PICKUP</small><strong id="twendeChoicePickup">Pickup location</strong></div><span>→</span><div><small>YOUR DROP-OFF</small><strong id="twendeChoiceDestination">Destination</strong></div></div><div class="twende-discovery-sheet"><button type="button" class="twende-discovery-minimize" id="twendeDiscoveryMinimize">⌄ Minimize map</button><div class="twende-discovery-heading">3 Nearest Riders</div><div class="twende-discovery-route" id="twendeDiscoveryRoute"><div class="twende-discovery-route-line"><span>YOUR ROUTE</span><strong id="twendeDiscoveryRouteText">Pickup → Drop-off</strong></div><div class="twende-discovery-fares"><span class="twende-discovery-fare-chip">🚕 Car taxi <strong id="twendeCarRouteFare">Calculating…</strong></span><span class="twende-discovery-fare-chip">🏍️ Motorcycle <strong id="twendeMotorcycleRouteFare">Calculating…</strong></span></div><small id="twendeDiscoveryFareNote">Standard fares · Cash payment · No surge pricing</small></div><section class="twende-passenger-fare-offer twende-discovery-offer" aria-label="Passenger fare offer"><h3>Offer your fare</h3><p class="twende-fleet-subtitle">Choose a fare. Drivers may accept or send a counter-offer.</p><div class="twende-fare-stepper"><button type="button" id="twendeFareMinus" aria-label="Decrease fare">−</button><label class="twende-discovery-offer-input">ZMW <input id="twendeDiscoveryFareOffer" type="number" min="1" step="5" inputmode="decimal" placeholder="Your offer" required></label><button type="button" id="twendeFarePlus" aria-label="Increase fare">+</button></div><small id="twendeDiscoveryFareHint">Payment method: Cash</small><label class="twende-auto-accept"><input type="checkbox" id="twendeAutoAccept"> Automatically accept the nearest driver who agrees to my fare</label><div class="twende-payment-choice"><strong>Payment</strong><span>💵 Cash</span></div><button type="button" id="twendeDiscoveryFindDrivers" class="twende-find-riders">Find drivers</button><div id="twendeDriverSearchStatus" class="twende-driver-search-status" aria-live="polite" hidden></div></section><div class="twende-nearest-riders" id="twendeNearestRiders"><p class="twende-nearest-empty">Nearby available drivers will appear here.</p></div></div></section>';
  bookingDialog.append(choicePage);
  const discoveryMapWrap=choicePage.querySelector("#twendeDiscoveryMapWrap");
  const discoveryMapDetails=$("#twendeMapDetails");
  const discoveryPinActions=panel.querySelector(".twende-pin-actions");
  const discoverySheet=choicePage.querySelector(".twende-discovery-sheet");
  const discoveryMinimize=choicePage.querySelector("#twendeDiscoveryMinimize");
  const discoveryRouteSummary=choicePage.querySelector(".twende-discovery-route-summary");
  const discoveryMapControls=choicePage.querySelector(".twende-discovery-map-controls");
  if(discoveryMapDetails)discoveryMapWrap.append(discoveryMapDetails);
  /* Match Kahonda's map-first layout: map, minimize, pin controls, then live taxi list. */
  if(discoveryPinActions&&discoverySheet)discoverySheet.insertBefore(discoveryPinActions,discoverySheet.querySelector(".twende-discovery-heading"));
  if(discoveryMapControls)discoveryMapControls.remove();
  if(discoveryRouteSummary&&discoverySheet)discoverySheet.insertBefore(discoveryRouteSummary,discoverySheet.querySelector(".twende-discovery-route"));
  if(discoveryMinimize&&discoverySheet)discoverySheet.insertBefore(discoveryMinimize,discoveryPinActions||discoverySheet.firstChild);
  let nearbyDriverRows=[],discoveryFareEstimates={},discoveryFareBusy=false;
  const money=n=>"K"+Number(n||0).toFixed(2);
  const renderNearestRiders=()=>{
    const host=$("#twendeNearestRiders");if(!host)return;
    const rows=nearbyDriverRows.filter(d=>d.is_online!==false&&["car","motorcycle"].includes(d.vehicle_type)).sort((a,b)=>Number(a.distance_km||999)-Number(b.distance_km||999)).slice(0,3);
    const routeText=($("#ridePickup").value||"Pickup")+" → "+($("#rideDestination").value||"Drop-off");
     const offerInput=$("#twendeDiscoveryFareOffer"),offerHint=$("#twendeDiscoveryFareHint");
     if(offerInput&&offerHint)offerHint.textContent=offerInput.value?"Your offer: K"+Number(offerInput.value).toFixed(2)+" · Cash payment":"Enter the amount you are willing to pay. Payment is cash.";
    const routeLabel=$("#twendeDiscoveryRouteText");if(routeLabel)routeLabel.textContent=routeText;
    const carFare=$("#twendeCarRouteFare"),motorcycleFare=$("#twendeMotorcycleRouteFare");
    if(carFare)carFare.textContent=discoveryFareEstimates.car?money(discoveryFareEstimates.car.fare):"Calculating…";
    if(motorcycleFare)motorcycleFare.textContent=discoveryFareEstimates.motorcycle?money(discoveryFareEstimates.motorcycle.fare):"Calculating…";
    const estimates=Object.values(discoveryFareEstimates).filter(Boolean);
    const km=estimates.length?Math.max(...estimates.map(x=>Number(x.km)||0)):0;
    $("#twendeDiscoveryFareNote").textContent=estimates.length?("Approx. "+km.toFixed(1)+" km · Standard fares · Cash payment · No surge pricing"):"Calculating standard route fares · Cash payment · No surge pricing";
    if(!rows.length){host.innerHTML='<p class="twende-nearest-empty">No car taxis or motorcycle taxis are online within 15 km of this pickup. Please refresh shortly or try again later.</p>';return;}
    const safe=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    host.innerHTML=rows.map(d=>{
      const service=d.vehicle_type==="car"?"car":"motorcycle";
      const type=service==="car"?"Car Taxi":"Motorcycle Taxi";
      const name=d.driver_name||"TWENDE Driver";
      const vehicle=[d.vehicle_make,d.vehicle_model].filter(Boolean).join(" ")||type;
      const photo=d.driver_photo_url||d.profile_photo_url||d.avatar_url||d.vehicle_photo_url||"";
      const image=photo?'<img class="twende-nearest-photo" src="'+safe(photo)+'" alt="'+safe(name)+'">':'<div class="twende-nearest-photo" aria-hidden="true" style="display:grid;place-items:center;font-size:28px;color:#08783d">'+(service==="car"?"🚕":"🏍️")+'</div>';
      const estimate=discoveryFareEstimates[service];
      const fare=estimate?money(estimate.fare):"Calculating…";
      return '<article class="twende-nearest-card">'+image+'<div class="twende-nearest-info"><strong>'+safe(name)+'</strong><small>'+safe(type)+' · '+safe(vehicle)+'</small><small>'+safe(d.vehicle_color||"Colour not provided")+(d.plate_number?' · '+safe(d.plate_number):"")+'</small><span class="twende-nearest-online">● ONLINE <span style="color:#68727b;font-weight:500"> · '+Number(d.distance_km||0).toFixed(1)+' km away</span></span></div><div class="twende-nearest-fare">'+fare+'<small>Estimated fare</small></div><button class="twende-nearest-request" type="button" data-request-vehicle="'+safe(d.vehicle_id)+'" data-request-service="'+service+'">Choose this taxi</button></article>';
    }).join("");
    host.querySelectorAll("[data-request-vehicle]").forEach(button=>button.addEventListener("click",()=>{
      const offer=Number($("#twendeDiscoveryFareOffer")?.value);
      if(!Number.isFinite(offer)||offer<=0){setStatus("Enter the amount you are willing to pay before choosing a taxi.");$("#twendeDiscoveryFareOffer")?.focus();return;}
      window.twendePreselectedVehicleId=button.dataset.requestVehicle;
      const fareInput=$("#twendePassengerFareOffer");if(fareInput){fareInput.value=String(offer);fareInput.dispatchEvent(new Event("input",{bubbles:true}));}
      window.openTwendeRideDialog?.(button.dataset.requestService);
    }));
  };
  const updateDiscoveryFare=async()=>{
    if(discoveryFareBusy)return;
    discoveryFareBusy=true;discoveryFareEstimates={};renderNearestRiders();
    const serviceField=$("#rideServiceType"),mode=$("#twendeRideMode");
    try{
      for(const service of ["car","motorcycle"]){
        if(serviceField)serviceField.value=service;
        if(mode)mode.value=service==="car"?"standard_car":"standard_motorcycle";
        if(typeof window.calculateTwendePassengerFare==="function"){
          const result=await window.calculateTwendePassengerFare(true);
          if(result&&Number.isFinite(Number(result.fare)))discoveryFareEstimates[service]=result;
        }
      }
    }catch(error){console.warn("TWENDE discovery fares:",error);}
    finally{discoveryFareBusy=false;renderNearestRiders();}
  };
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
    void updateDiscoveryFare();
  };
  const bookingTitle=$("#twendeBookingTitle");
  const bookingDescription=bookingDialog.querySelector(".twende-booking-dialog-head p");
  const showRouteStep=()=>{
    choicePage.hidden=true;
    panel.hidden=false;
    if(discoveryMapDetails)panel.append(discoveryMapDetails);
    if(discoveryPinActions)panel.insertBefore(discoveryPinActions,$("#twendeFindRiders"));
    if(bookingTitle)bookingTitle.textContent="Enter your route";
    if(bookingDescription)bookingDescription.textContent="Set your pickup and destination, then proceed.";
  };
  const showChoiceStep=()=>{
    panel.hidden=true;
    choicePage.hidden=false;
    const pickupSummary=$("#twendeChoicePickup"),destinationSummary=$("#twendeChoiceDestination");
    if(pickupSummary)pickupSummary.textContent=$("#ridePickup").value.trim()||"Pickup location";
    if(destinationSummary)destinationSummary.textContent=$("#rideDestination").value.trim()||"Destination";
    if(bookingTitle)bookingTitle.textContent="Available TWENDE taxis";
    if(bookingDescription)bookingDescription.textContent="Choose an online car taxi or motorcycle taxi. Pickup and drop-off are shown above.";
    if(discoveryMapDetails){discoveryMapDetails.hidden=false;discoveryMapWrap.append(discoveryMapDetails);}
    choicePage.scrollTop=0;
    setTimeout(()=>map?.invalidateSize(true),160);
    renderNearestRiders();
    void refreshDrivers();
    void updateDiscoveryFare();
  };
  choicePage.querySelector("#twendeBackToRoute").addEventListener("click",showRouteStep);
  let driverSearchTimer=null,driverSearchPoll=null,driverSearchSeconds=60;
  const updateOfferAmount=delta=>{
    const input=$("#twendeDiscoveryFareOffer");if(!input)return;
    const current=Number(input.value)||0;
    input.value=String(Math.max(5,current+delta));
    input.dispatchEvent(new Event("input",{bubbles:true}));
    const hint=$("#twendeDiscoveryFareHint");if(hint)hint.textContent="Your offer: K"+Number(input.value).toFixed(0)+" · Cash payment";
  };
  choicePage.querySelector("#twendeFareMinus")?.addEventListener("click",()=>updateOfferAmount(-5));
  choicePage.querySelector("#twendeFarePlus")?.addEventListener("click",()=>updateOfferAmount(5));
  $("#twendeDiscoveryFareOffer")?.addEventListener("input",()=>{
    const hint=$("#twendeDiscoveryFareHint"),input=$("#twendeDiscoveryFareOffer");
    if(hint)hint.textContent=input.value?"Your offer: K"+Number(input.value).toFixed(0)+" · Cash payment":"Payment method: Cash";
  });
  choicePage.querySelector("#twendeDiscoveryFindDrivers").addEventListener("click",async()=>{
    const offer=Number($("#twendeDiscoveryFareOffer")?.value);
    if(!Number.isFinite(offer)||offer<=0){setStatus("Please enter your fare offer in ZMW.");$("#twendeDiscoveryFareOffer")?.focus();return;}
    const button=$("#twendeDiscoveryFindDrivers"),statusBox=$("#twendeDriverSearchStatus");
    button.disabled=true;button.textContent="Searching…";driverSearchSeconds=60;
    if(statusBox){statusBox.hidden=false;statusBox.textContent="Searching for nearby drivers · "+driverSearchSeconds+"s remaining";}
    if(driverSearchTimer)clearInterval(driverSearchTimer);
    if(driverSearchPoll)clearInterval(driverSearchPoll);
    const tick=()=>{
      driverSearchSeconds--;
      const found=nearbyDriverRows.filter(d=>d.is_online!==false&&["car","motorcycle"].includes(d.vehicle_type));
      if(statusBox)statusBox.textContent=found.length?found.length+" online driver(s) found · Choose a driver below":"Searching for nearby drivers · "+Math.max(0,driverSearchSeconds)+"s remaining";
      if(driverSearchSeconds<=0){
        clearInterval(driverSearchTimer);clearInterval(driverSearchPoll);
        button.disabled=false;button.textContent="Search again";
        if(statusBox&&!found.length)statusBox.textContent="No drivers responded yet. You can adjust your offer or search again.";
      }
    };
    try{
      await refreshDrivers();renderNearestRiders();
      driverSearchPoll=setInterval(async()=>{try{await refreshDrivers();renderNearestRiders();}catch(error){console.warn("TWENDE driver refresh:",error);}},6000);
      driverSearchTimer=setInterval(tick,1000);tick();
      $("#twendeNearestRiders")?.scrollIntoView({behavior:"smooth",block:"start"});
    }catch(error){
      if(statusBox){statusBox.hidden=false;statusBox.textContent=error.message||"Could not search for drivers. Check your connection.";}
      button.disabled=false;button.textContent="Find drivers";
    }
  });
  window.twendeOpenBookingDialog=()=>{
    showRouteStep();
    if(!bookingDialog.open)bookingDialog.showModal();
    $("#twendeMapDetails").hidden=false;
    setTimeout(async()=>{try{await ensureMap();map.invalidateSize(true);if(userPoint){showPickup();map.setView([userPoint.lat,userPoint.lng],14);}}catch(error){setStatus(error.message||"Map could not load. Check your internet connection.");}},220);
  };
  window.twendeCloseBookingDialog=()=>{if(bookingDialog.open)bookingDialog.close();};

  const status=$("#twendeMapStatus");
  const setStatus=s=>{if(status)status.textContent=s;};
  const proceedButton=$("#twendeFindRiders");
  const syncProceedState=()=>{
    const pickup=($("#twendePickupSearch")?.value||"").trim();
    const destination=($("#twendeDestinationSearch")?.value||"").trim();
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
  const cache=new Map();
  const fallbackCenter=[CHIZELA_MAP_CENTER.lat,CHIZELA_MAP_CENTER.lng];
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
      const addCss=href=>{
        if(!document.querySelector('link[data-twende-leaflet-css="'+href+'"]')){
          const css=document.createElement("link");css.rel="stylesheet";css.href=href;css.dataset.twendeLeafletCss=href;document.head.append(css);
        }
      };
      const loadScript=(src,onFail)=>{
        const script=document.createElement("script");
        script.src=src;script.async=false;
        script.onload=()=>window.L?resolve():onFail();
        script.onerror=onFail;
        document.head.append(script);
      };
      const cdns=[
        {css:"https://unpkg.com/leaflet@1.9.4/dist/leaflet.css",js:"https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"},
        {css:"https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css",js:"https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"}
      ];
      const tryCdn=index=>{
        if(index>=cdns.length){reject(new Error("Map library could not load. Check internet access and reload TWENDE."));return;}
        addCss(cdns[index].css);
        loadScript(cdns[index].js,()=>tryCdn(index+1));
      };
      // Android packages Leaflet locally. Prefer that copy so map startup does
      // not depend on a CDN or on document.write inside the WebView.
      if(location.protocol==="file:"){
        addCss("vendor/leaflet.css");
        loadScript("vendor/leaflet.js",()=>{
          if(window.TWENDE_MUFUMBWE_BOUNDARY){tryCdn(0);return;}
          const boundary=document.createElement("script");
          boundary.src="data/twende-mufumbwe-boundary.js";
          boundary.onload=()=>tryCdn(0);
          boundary.onerror=()=>tryCdn(0);
          document.head.append(boundary);
        });
      }else tryCdn(0);
    });
    return leafletLoading;
  }
  function pin(color,emoji){
    return window.L.divIcon({className:"",html:'<div style="width:32px;height:32px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:'+color+';border:2px solid white;box-shadow:0 2px 7px #0005;display:grid;place-items:center"><span style="transform:rotate(45deg);font-size:16px">'+emoji+'</span></div>',iconSize:[32,32],iconAnchor:[16,30]});
  }
  // Official Zambia NSDI district polygon (Surveyor General / GRZ partners).
  // Fail closed if the authoritative boundary cannot be loaded: no GPS, typed
  // place or map pin outside the polygon may be used for a TWENDE booking.
  let mufumbweBoundaryPromise=null,mufumbweBoundaryGeometry=null;
  async function ensureMufumbweBoundary(){
    if(mufumbweBoundaryGeometry)return mufumbweBoundaryGeometry;
    // The Android APK includes this official polygon as a local script asset.
    const bundled=window.TWENDE_MUFUMBWE_BOUNDARY;
    if(bundled&&["Polygon","MultiPolygon"].includes(bundled.type)&&Array.isArray(bundled.coordinates)){
      mufumbweBoundaryGeometry=bundled;
      return mufumbweBoundaryGeometry;
    }
    if(!mufumbweBoundaryPromise){
      const endpoint="https://services3.arcgis.com/BU6Aadhn6tbBEdyk/arcgis/rest/services/Zambia_Administrative_Boundaries_Districts_2020/FeatureServer/0/query";
      const params=new URLSearchParams({where:"DISTRICT='Mufumbwe'",outFields:"DISTRICT,PROVINCE",returnGeometry:"true",outSR:"4326",f:"geojson"});
      mufumbweBoundaryPromise=fetch(endpoint+"?"+params.toString(),{headers:{Accept:"application/geo+json,application/json"},cache:"force-cache"})
        .then(r=>{if(!r.ok)throw new Error("Official Mufumbwe district boundary service is unavailable.");return r.json();})
        .then(data=>{
          const feature=(data.features||[]).find(f=>String(f.properties?.DISTRICT||"").toLowerCase()==="mufumbwe"&&f.geometry?.coordinates);
          if(!feature)throw new Error("The official Mufumbwe district boundary could not be verified.");
          mufumbweBoundaryGeometry=feature.geometry;
          return mufumbweBoundaryGeometry;
        }).catch(error=>{mufumbweBoundaryPromise=null;throw error;});
    }
    return mufumbweBoundaryPromise;
  }
  function pointInRing(point,ring){
    let inside=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const [xi,yi]=ring[i],[xj,yj]=ring[j];
      const crosses=((yi>point.lat)!==(yj>point.lat))&&
        (point.lng<(xj-xi)*(point.lat-yi)/((yj-yi)||Number.EPSILON)+xi);
      if(crosses)inside=!inside;
    }
    return inside;
  }
  function pointInPolygon(point,polygon){
    if(!polygon?.length||!pointInRing(point,polygon[0]))return false;
    // A GeoJSON polygon's first ring is its exterior; remaining rings are holes.
    for(let i=1;i<polygon.length;i++)if(pointInRing(point,polygon[i]))return false;
    return true;
  }
  function geometryContainsPoint(point,geometry){
    if(!geometry||!point||!Number.isFinite(Number(point.lat))||!Number.isFinite(Number(point.lng)))return false;
    if(geometry.type==="Polygon")return pointInPolygon(point,geometry.coordinates);
    if(geometry.type==="MultiPolygon")return geometry.coordinates.some(poly=>pointInPolygon(point,poly));
    return false;
  }
  window.twendeIsMufumbwePoint=async point=>{
    const geometry=await ensureMufumbweBoundary();
    return geometryContainsPoint(point,geometry);
  };
  async function requireMufumbwePoint(point,label){
    if(!await window.twendeIsMufumbwePoint(point)){
      throw new Error((label||"This location")+" is outside Mufumbwe District. TWENDE only accepts pickup and drop-off points inside Mufumbwe District.");
    }
    return true;
  }
  async function ensureMap(){
    await loadLeaflet();
    if(map)return;
    const mapElement=$("#twendePassengerMap");
    map=L.map(mapElement,{zoomControl:true}).setView(userPoint?[userPoint.lat,userPoint.lng]:fallbackCenter,userPoint?15:12);
    if(userPoint)showPickup();
    // A map tap can fine-tune the pickup after GPS has located the passenger.
    map.on("click",async event=>{
      const point={lat:event.latlng.lat,lng:event.latlng.lng};
      try{await requireMufumbwePoint(point,activePinMode==="destination"?"Drop-off pin":"Pickup pin");}
      catch(error){setStatus(error.message);return;}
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
      }
      activePinMode=null;map.setView([point.lat,point.lng],16);
    });
    /* Use the public OpenStreetMap tile endpoint directly. CARTO returned
       branded API-key error tiles in the Android WebView and obscured the map. */
    const tiles=L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{
      maxZoom:19,subdomains:"abc",attribution:"© OpenStreetMap contributors",crossOrigin:true
    }).addTo(map);
    tiles.on("tileerror",()=>setStatus("Map tiles could not load. Check internet access and reload TWENDE."));
    setTimeout(()=>{if(map)map.invalidateSize(true);},250);
    loadLiveMufumbwePlaces().catch(error=>console.warn("TWENDE live places:",error));
    window.addEventListener("resize",()=>{if(map)map.invalidateSize();},{passive:true});
  }
  let livePlaceLayer=null,livePlacesLoaded=false;
  function addVisiblePlaceLabel(lat,lng,safeName){
    // Use a real HTML map marker as well as a tooltip. This remains visible
    // in Android WebView even if Leaflet tooltip CSS is not applied correctly.
    const icon=window.L.divIcon({
      className:"twende-map-place-label-marker",
      html:'<span>'+safeName+'</span>',
      iconSize:[180,26],
      iconAnchor:[90,27]
    });
    window.L.marker([lat,lng],{
      icon,
      interactive:false,
      keyboard:false,
      zIndexOffset:700
    }).addTo(livePlaceLayer);
  }
  async function loadLiveMufumbwePlaces(){
    if(!map||livePlacesLoaded)return;
    livePlacesLoaded=true;
    const center=map.getCenter();
    // Always draw the locally bundled, named Mufumbwe reference points first.
    // This makes map labels available even when Overpass is slow or returns
    // only unnamed road geometry. The coordinates remain marked as references.
    livePlaceLayer=window.L.layerGroup().addTo(map);
    const km=(a,b)=>{const rad=v=>v*Math.PI/180,dLat=rad(b.lat-a.lat),dLng=rad(b.lng-a.lng),h=Math.sin(dLat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLng/2)**2;return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));};
    const centerPoint={lat:center.lat,lng:center.lng};
    const bundled=window.TWENDE_MUFUMBWE_DESTINATIONS||[];
    const labelNames=new Set();
    for(const place of bundled){
      const lat=Number(place.latitude),lng=Number(place.longitude),name=String(place.name||"").trim();
      if(!name||!Number.isFinite(lat)||!Number.isFinite(lng)||km(centerPoint,{lat,lng})>12)continue;
      try{if(!await window.twendeIsMufumbwePoint({lat,lng}))continue;}catch(_){continue;}
      const safe=name.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
      window.L.circleMarker([lat,lng],{radius:4,color:"#fff",weight:1.5,fillColor:"#08783d",fillOpacity:.95}).addTo(livePlaceLayer)
        .bindPopup("<strong>"+safe+"</strong><br><small>Reference location · confirm exact pin</small>")
        .bindTooltip(safe,{permanent:true,direction:"top",offset:[0,-6],className:"twende-place-map-label",opacity:.98});
      addVisiblePlaceLabel(lat,lng,safe);
      labelNames.add(name.toLowerCase());
    }
    const query='[out:json][timeout:18];(node(around:9000,'+center.lat+','+center.lng+')["name"];way(around:9000,'+center.lat+','+center.lng+')["name"];relation(around:9000,'+center.lat+','+center.lng+')["name"];);out center tags;';
    let data=null;
    for(const endpoint of ["https://overpass-api.de/api/interpreter","https://overpass.kumi.systems/api/interpreter"]){
      try{const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8"},body:"data="+encodeURIComponent(query)});if(response.ok){data=await response.json();break;}}catch(error){console.debug("TWENDE place service unavailable",endpoint);}
    }
    if(!data){
      setStatus(labelNames.size?"Showing "+labelNames.size+" named Mufumbwe reference locations. Confirm the exact pin before booking.":"Live place labels are temporarily unavailable; map booking remains available.");
      return;
    }
    const seen=new Set();
    for(const item of data.elements||[]){
      const lat=Number(item.lat??item.center?.lat),lng=Number(item.lon??item.center?.lon),name=item.tags?.name;
      if(!name||!Number.isFinite(lat)||!Number.isFinite(lng)||seen.has(name.toLowerCase()))continue;
      seen.add(name.toLowerCase());
      try{if(!await window.twendeIsMufumbwePoint({lat,lng}))continue;}catch(_){continue;}
      const tags=item.tags||{},category=tags.amenity||tags.shop||tags.tourism||tags.leisure||"place";
      const emoji=tags.amenity==="school"?"🎓":tags.amenity==="hospital"||tags.amenity==="clinic"?"✚":tags.shop?"🛒":tags.tourism?"🏨":tags.amenity==="restaurant"?"🍽️":"📍";
      const safe=String(name).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
      window.L.circleMarker([lat,lng],{radius:5,color:"#fff",weight:2,fillColor:"#1684ff",fillOpacity:.95}).addTo(livePlaceLayer).bindPopup("<strong>"+safe+"</strong><br><small>"+emoji+" "+String(category).replace(/[<>]/g,"")+"</small>").bindTooltip(safe,{permanent:true,direction:"top",offset:[0,-7],className:"twende-place-map-label",opacity:.96});
      addVisiblePlaceLabel(lat,lng,safe);
    }
    setStatus("Live Mufumbwe places loaded. Tap a marker to view a location.");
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
    pickupMarker.bindPopup("Passenger pickup: "+String(userPoint.label||"Pickup").replace(/[&<>]/g,"")).bindTooltip(String(userPoint.label||"Pickup").split(",")[0],{permanent:true,direction:"top",offset:[0,-8],className:"twende-place-map-label"});
  }
  function showDestination(){
    if(!map||!destinationPoint)return;
    const p=[destinationPoint.lat,destinationPoint.lng];
    if(destinationMarker)destinationMarker.setLatLng(p);
    else destinationMarker=L.marker(p,{icon:pin("#7c3aed","🏁")}).addTo(map);
    destinationMarker.bindPopup("Drop-off: "+String(destinationPoint.label||"Destination").replace(/[&<>]/g,"")).bindTooltip(String(destinationPoint.label||"Destination").split(",")[0],{permanent:true,direction:"top",offset:[0,-8],className:"twende-place-map-label"});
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
    const gpsPoint={lat:pos.coords.latitude,lng:pos.coords.longitude};
    await requireMufumbwePoint(gpsPoint,"Your phone GPS location");
    userPoint={...gpsPoint,label:"Current GPS location ("+pos.coords.latitude.toFixed(5)+", "+pos.coords.longitude.toFixed(5)+")"};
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
    const query=String(q||"").trim();
    if(query.length<2)return [];
    await ensureMufumbweBoundary();
    const normalized=query.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
    const fixed=[
      {lat:-13.13683,lng:25.00296,label:"Boma / Town Centre, Mufumbwe, North-Western Province, Zambia"},
      {lat:-13.144667,lng:25.034417,label:"Mufumbwe District Hospital, Mufumbwe, North-Western Province, Zambia"}
    ];
    const directory=await searchMufumbweDirectory(query);
    // Forward geocoding supplements the local directory when a named venue has
    // no stored pin. Every returned point is still checked against the official
    // Mufumbwe polygon; the geocoder is never allowed to move a booking outside it.
    let geocoded=[];
    try{
      const params=new URLSearchParams({q:query+" Mufumbwe Zambia",lat:String(CHIZELA_MAP_CENTER.lat),lon:String(CHIZELA_MAP_CENTER.lng),limit:"15",lang:"en"});
      const response=await fetch("https://photon.komoot.io/api/?"+params.toString(),{headers:{Accept:"application/json"}});
      if(response.ok){
        const payload=await response.json();
        geocoded=(payload.features||[]).map(feature=>{
          const coordinates=feature.geometry?.coordinates||[];
          const properties=feature.properties||{};
          const lng=Number(coordinates[0]),lat=Number(coordinates[1]);
          const label=[properties.name,properties.street,properties.district||properties.city||properties.county,properties.state,"Zambia"].filter(Boolean).join(", ");
          return {lat,lng,label:label||query+", Mufumbwe, Zambia",geocoder:"Photon"};
        }).filter(place=>Number.isFinite(place.lat)&&Number.isFinite(place.lng));
      }
    }catch(error){console.warn("TWENDE forward geocoder unavailable:",error);}
    const all=[...fixed,...directory,...geocoded];
    const unique=new Map();
    for(const place of all){
      if(!geometryContainsPoint(place,mufumbweBoundaryGeometry))continue;
      const name=place.label.split(",")[0].toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
      const exact=name===normalized,starts=name.startsWith(normalized)||normalized.startsWith(name);
      const contains=name.includes(normalized)||normalized.includes(name);
      const words=normalized.split(/\s+/).filter(Boolean);
      const score=exact?4:starts?3:contains?2:(words.length>1&&words.every(w=>name.includes(w))?1:0);
      if(score&&!unique.has(place.label.toLowerCase()))unique.set(place.label.toLowerCase(),{...place,_score:score});
    }
    return [...unique.values()].sort((a,b)=>b._score-a._score||a.label.localeCompare(b.label))
      .slice(0,12).map(({_score,...place})=>place);
  }
  async function resolveDirectoryPlace(name){
    const normalize=value=>String(value||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
    const matches=await searchPlaces(name);
    const target=normalize(name);
    return matches.find(item=>normalize(item.label.split(",")[0])===target)
      ||matches.find(item=>normalize(item.label.split(",")[0]).includes(target)||target.includes(normalize(item.label.split(",")[0])))
      ||{label:name+", Chizela, Mufumbwe, North-Western Province, Zambia",pendingCoordinates:true};
  }
  async function selectPickupLocation(place){
    const label=place.label;
    $("#ridePickup").value=label;$("#ridePickup").dispatchEvent(new Event("change",{bubbles:true}));
    $("#twendePickupSearch").value=label;
    if(Number.isFinite(Number(place.lat))&&Number.isFinite(Number(place.lng))&&!place.pendingCoordinates){
      await requireMufumbwePoint(place,"Pickup");
      userPoint={lat:Number(place.lat),lng:Number(place.lng),label};window.twendePickupCoords=userPoint;
      delete $("#ridePickup").dataset.twendePinRequired;
      $("#twendeMapDetails").hidden=false;await ensureMap();showPickup();
      map.setView([userPoint.lat,userPoint.lng],15);
      if(destinationPoint)await drawRoute().catch(()=>{});
      setStatus("Pickup selected. Your destination is set; proceed to see nearby TWENDE taxis.");
    }else{
      userPoint=null;window.twendePickupCoords=null;$("#ridePickup").dataset.twendePinRequired="true";
      if(quickBookMode)setStatus("Pickup selected. This location needs a verified GPS pin before a route can be calculated.");
      else{activePinMode="pickup";$("#twendeMapDetails").hidden=false;await ensureMap();map.setView(fallbackCenter,15);setStatus("Pickup name selected. Tap its exact position on the Chizela map to confirm the GPS pin.");}
    }
    syncProceedState();
  }
  function makeLocationOption(name,kind="destination"){
    const b=document.createElement("button");b.type="button";b.textContent=name;b.setAttribute("role","option");
    b.addEventListener("pointerdown",event=>event.preventDefault());
    b.addEventListener("click",async event=>{
      event.preventDefault();event.stopPropagation();
      const input=$("#"+(kind==="pickup"?"twendePickupSearch":"twendeDestinationSearch"));
      const results=$("#"+(kind==="pickup"?"twendePickupResults":"twendeDestinationResults"));
      input.value=name;results.hidden=true;results.replaceChildren();
      try{
        const place=await resolveDirectoryPlace(name);
        if(kind==="pickup")await selectPickupLocation(place);else await selectDestination(place);
      }catch(error){setStatus(error.message||"Could not select this "+kind+" location.");}
    });return b;
  }
  async function selectDestination(place){
    const label=place.label;
    $("#rideDestination").value=label;$("#rideDestination").dispatchEvent(new Event("change",{bubbles:true}));
    $("#twendeDestinationSearch").value=label;syncProceedState();
    if(Number.isFinite(Number(place.lat))&&Number.isFinite(Number(place.lng))&&!place.pendingCoordinates){
      await requireMufumbwePoint(place,"Drop-off");destinationPoint={lat:Number(place.lat),lng:Number(place.lng),label};window.twendeDestinationCoords=destinationPoint;
      delete $("#rideDestination").dataset.twendePinRequired;
      $("#twendeMapDetails").hidden=false;await ensureMap();showPickup();showDestination();
      if(userPoint)map.fitBounds([[userPoint.lat,userPoint.lng],[destinationPoint.lat,destinationPoint.lng]],{padding:[30,30]});
      setStatus("Drop-off selected. Confirm the route and proceed.");
    }else{
      destinationPoint=null;window.twendeDestinationCoords=null;$("#rideDestination").dataset.twendePinRequired="true";
      $("#twendeMapDetails").hidden=false;await ensureMap();activePinMode="destination";
      map.setView(userPoint?[userPoint.lat,userPoint.lng]:fallbackCenter,14);
      setStatus("Drop-off selected. Tap the exact destination on the map to confirm its GPS pin.");
    }
  }
  function addSearch(inputId,resultsId,onSelect){
    const input=$("#"+inputId),results=$("#"+resultsId);let timer=null,searchVersion=0;
    const distanceKm=place=>{
      if(!userPoint||!Number.isFinite(Number(place?.lat))||!Number.isFinite(Number(place?.lng)))return "";
      const rad=v=>v*Math.PI/180,dLat=rad(Number(place.lat)-userPoint.lat),dLng=rad(Number(place.lng)-userPoint.lng);
      const h=Math.sin(dLat/2)**2+Math.cos(rad(userPoint.lat))*Math.cos(rad(Number(place.lat)))*Math.sin(dLng/2)**2;
      return (6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h))).toFixed(1)+" km";
    };
    const makeOption=(name,place)=>{
      const b=document.createElement("button");b.type="button";b.className="twende-place-result";b.setAttribute("role","option");
      const icon=document.createElement("span");icon.className="twende-place-result-icon";icon.textContent="⌖";
      const copy=document.createElement("span");copy.className="twende-place-result-copy";
      const title=document.createElement("strong");title.textContent=name;
      const subtitle=document.createElement("small");subtitle.textContent=place?.label?.split(",").slice(1,3).join(", ").trim()||"Mufumbwe District, Zambia";
      copy.append(title,subtitle);b.append(icon,copy);
      const distance=distanceKm(place);if(distance){const d=document.createElement("span");d.className="twende-place-result-distance";d.textContent=distance;b.append(d);}
      b.addEventListener("pointerdown",event=>event.preventDefault());
      b.addEventListener("click",async event=>{
        event.preventDefault();event.stopPropagation();searchVersion++;input.value=place?.label||name;results.replaceChildren();results.hidden=true;
        try{await onSelect(place||await resolveDirectoryPlace(name));}
        catch(e){setStatus(e.message||"Could not select this location.");}
      });
      return b;
    };
    const showAll=()=>{
      const names=window.TWENDE_MUFUMBWE_LOCATION_NAMES||[];
      results.replaceChildren(...names.map(name=>makeOption(name,null)));
      results.hidden=!names.length;
    };
    input.addEventListener("focus",showAll);
    input.addEventListener("click",showAll);
    input.addEventListener("input",()=>{
      clearTimeout(timer);
      const q=input.value.trim(),version=++searchVersion;
      if(q.length<1){showAll();return;}
      const local=(window.TWENDE_MUFUMBWE_LOCATION_NAMES||[]).filter(name=>name.toLowerCase().includes(q.toLowerCase()));
      results.replaceChildren(...local.map(name=>makeOption(name,null)));
      results.hidden=!local.length;
      timer=setTimeout(async()=>{
        try{
          const places=await searchPlaces(q);
          if(version!==searchVersion||input.value.trim()!==q)return;
          const merged=new Map();
          for(const p of places)merged.set(p.label.toLowerCase(),p);
          for(const name of local){
            const key=name.toLowerCase();
            if(![...merged.keys()].some(k=>k.startsWith(key))){
              const resolved=await resolveDirectoryPlace(name);
              merged.set(key,resolved);
            }
          }
          results.replaceChildren(...[...merged.values()].slice(0,60).map(p=>makeOption(p.label.split(",")[0],p)));
          if(!merged.size){
            const empty=document.createElement("p");empty.className="muted";empty.textContent="No matching places in the Mufumbwe directory.";
            results.replaceChildren(empty);results.hidden=false;
          }else results.hidden=false;
        }catch(e){if(version===searchVersion)setStatus(e.message||"Place search is temporarily unavailable.");}
      },220);
    });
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
    if(!userPoint){setStatus("Select a GPS-backed Mufumbwe pickup or use GPS. Locations outside Mufumbwe are not accepted.");return;}
    try{await requireMufumbwePoint(userPoint,"Pickup");if(destinationPoint)await requireMufumbwePoint(destinationPoint,"Drop-off");}catch(error){setStatus(error.message);return;}
    if(!pickup){setStatus("Select your pickup point from the Mufumbwe list or use GPS.");$("#twendePickupSearch").focus();return;}
    if(!userPoint){setStatus("Confirm your pickup point on the map pin, or use GPS, before proceeding.");activePinMode="pickup";$("#twendeMapDetails").hidden=false;await ensureMap();map.setView(fallbackCenter,14);return;}
    if(!destination){setStatus("Please select a drop-off location from the Mufumbwe list.");$("#twendeDestinationSearch").focus();return;}
    if(!destinationPoint){setStatus("Confirm the destination drop-off pin on the map before proceeding.");activePinMode="destination";$("#twendeMapDetails").hidden=false;await ensureMap();map.setView([userPoint.lat,userPoint.lng],14);return;}
    try{
      await ensureMap();showPickup();showDestination();
      try{await drawRoute();}
      catch(routeError){
        console.warn("TWENDE road route service unavailable; retaining map discovery:",routeError);
        if(routeLayer)map.removeLayer(routeLayer);
        routeLayer=window.L.polyline([[userPoint.lat,userPoint.lng],[destinationPoint.lat,destinationPoint.lng]],{color:"#0a9b63",weight:5,dashArray:"10 10",opacity:.9}).addTo(map);
        map.fitBounds(routeLayer.getBounds().pad(.18));
        setStatus("Pickup and drop-off are mapped. Road distance service is temporarily unavailable; showing nearby taxis while it retries.");
      }
    }catch(e){setStatus(e.message||"The map could not be opened. Check your connection and retry.");return;}
    if(!status?.textContent.includes("Road distance service"))setStatus("Route confirmed. Showing online car taxis and motorcycle taxis with their fares.");
    showChoiceStep();
  });
  $("#twendeDestinationToggle")?.addEventListener("click",event=>{
    event.preventDefault();event.stopPropagation();
    const input=$("#twendeDestinationSearch"),results=$("#twendeDestinationResults");
    const names=Array.isArray(window.TWENDE_MUFUMBWE_LOCATION_NAMES)&&window.TWENDE_MUFUMBWE_LOCATION_NAMES.length
      ?window.TWENDE_MUFUMBWE_LOCATION_NAMES:TWENDE_DESTINATION_DIRECTORY;
    if(!results.hidden){results.hidden=true;return;}
    results.replaceChildren(...names.map(name=>makeLocationOption(name)));
    results.hidden=false;
    input.focus({preventScroll:true});
  });
  $("#twendePickupToggle")?.addEventListener("click",event=>{
    event.preventDefault();event.stopPropagation();
    const input=$("#twendePickupSearch"),results=$("#twendePickupResults");
    const names=Array.isArray(window.TWENDE_MUFUMBWE_LOCATION_NAMES)&&window.TWENDE_MUFUMBWE_LOCATION_NAMES.length
      ?window.TWENDE_MUFUMBWE_LOCATION_NAMES:TWENDE_DESTINATION_DIRECTORY;
    if(!results.hidden){results.hidden=true;return;}
    results.replaceChildren(...names.map(name=>makeLocationOption(name,"pickup")));
    results.hidden=false;
    input.focus({preventScroll:true});
  });
  $("#twendePickupSearch").addEventListener("input",()=>{
    const value=$("#twendePickupSearch").value.trim();
    $("#ridePickup").value=value;
    if(!value){userPoint=null;window.twendePickupCoords=null;}
    if(value)$("#ridePickup").dataset.twendePinRequired="true";
    else delete $("#ridePickup").dataset.twendePinRequired;
    syncProceedState();
  });



  // Tap-to-open custom list. Avoid native Android select popups, which in
  // this WebView displayed only the placeholder despite dynamic options.
  const TWENDE_DESTINATION_DIRECTORY=["Boma / Town Centre","Boma Rural Health Centre","Chief Chizela's Palace","Chizela","Chizela Primary School","Council Compound","Dongwe","FTC","Jairos Fumpa","Jairos Fumpa Secondary School","Jolly Bees School","Kabanga Health Post","Kabipupu","Kabipupu RHC","Kajeje Community School","Kakilufya Primary School","Kalambo","Kalambu","Kalende","Kalende Bible College","Kalende Rural Health Post","Kalengwa","Kalengwa Health Centre","Kalengwa Mine","Kalongelo Health Post","Kamabuta","Kamayembe School Site","Kamazovu Health Post","Kaminzekenzeke","Kaminzekenzeke Day Secondary School","Kaminzekenzeke Health Centre","Kamipingo Community School","Kasange Community School","Kashima East","Kashima Health Centre","Kashima West","Kawama Health Post","Kikonge","Kikonge Gold Mining Area","Kikonge Health Post","Kilale","Lalafuta","Lalafuta Health Post","Lubilo Health Post","Lumwe Health Post","Lumwe West Community School","Matushi","Matushi Health Centre","Matushi Police Post","Mpasela Malangulusha School","Mufumbwe Boarding School","Mufumbwe Day Secondary School","Mufumbwe District Administration Office","Mufumbwe District Health Office","Mufumbwe District Hospital","Mufumbwe Health Centre (HAHC)","Mufumbwe Main Market","Mufumbwe Police Station","Mufumbwe Secondary School","Mufumbwe Town Council Civic Centre","Mufumbwe Youth and Skills Development Centre","Munyambala","Munyambala RHC","Mushima","Mushima Health Centre","Mushima Police Post","Ndunga Primary School","Nyansonso Health Post","Shimpandanga","Shongwa","Shukwe","Shukwe Day Secondary School","Shukwe Health Post","Shungulu Health Post","Wishimanga Health Post","ZAWA","ZESCO","Zone A","Zone C"];
  if(!Array.isArray(window.TWENDE_MUFUMBWE_LOCATION_NAMES)||!window.TWENDE_MUFUMBWE_LOCATION_NAMES.length){
    window.TWENDE_MUFUMBWE_LOCATION_NAMES=TWENDE_DESTINATION_DIRECTORY.slice();
  }
  const destinationInput=$("#twendeDestinationSearch");
  destinationInput.readOnly=false;
  addSearch("twendeDestinationSearch","twendeDestinationResults",async place=>{
    try{await selectDestination(place);}
    catch(error){setStatus(error.message||"Could not select this drop-off location.");}
  });
  // Passenger can choose pickup from the same searchable Mufumbwe directory.
  addSearch("twendePickupSearch","twendePickupResults",selectPickupLocation);
  destinationInput.addEventListener("focus",()=>{
    $("#twendeMapDetails").hidden=false;
    ensureMap().then(()=>setTimeout(()=>map.invalidateSize(true),120))
      .catch(()=>setStatus("The Chizela location list is available; map tiles need an internet connection."));
  });
  // Quick destination cards select a coordinate-backed place and reveal taxi choices.
  // A quick-book shortcut is a GPS-backed PICKUP point. The next action
  // is always to choose a Mufumbwe drop-off point; never infer a pickup from
  // the phone's last/global geocoder result.
  // Quick Book cards are destinations; passenger selects pickup separately.
  // Kahonda-style destination-first Quick Book.
  let quickBookMode=false;
  const quickPickupBanner=()=>{
    let banner=$("#twendeQuickPickupDestination");
    if(!banner){
      banner=document.createElement("div");banner.id="twendeQuickPickupDestination";
      banner.style.cssText="margin:0 0 14px;padding:13px 15px;border:1px solid #b8dfce;border-radius:16px;background:#e8f5ee;color:#145b40;font-weight:650";
      const field=$("#twendePickupSearch")?.closest(".twende-booking-field");
      if(field)field.parentElement.insertBefore(banner,field);
    }
    return banner;
  };
  const resetQuickBookForm=()=>{
    quickBookMode=false;
    const dest=$("#twendeDestinationSearch")?.closest(".twende-booking-field");if(dest)dest.hidden=false;
    const pins=panel.querySelector(".twende-pin-actions");if(pins)pins.hidden=false;
    const heading=$("#twendeBookingTitle");if(heading)heading.textContent="Book a Ride";
    const description=bookingDialog.querySelector(".twende-booking-dialog-head p");if(description)description.textContent="Set your pickup and destination, then proceed.";
    const label=$("#twendePickupSearch")?.closest(".twende-booking-field")?.querySelector("span");if(label)label.textContent="🟢 Pickup location";
    const pickup=$("#twendePickupSearch");if(pickup)pickup.placeholder="Choose your pickup point from Chizela locations";
    const banner=$("#twendeQuickPickupDestination");if(banner)banner.remove();
  };
  window.twendeSelectQuickDestination=async name=>{
    resetQuickBookForm();quickBookMode=true;window.twendeOpenBookingDialog?.();
    const dest=$("#twendeDestinationSearch")?.closest(".twende-booking-field");if(dest)dest.hidden=true;
    const pins=panel.querySelector(".twende-pin-actions");if(pins)pins.hidden=true;
    const mapDetails=$("#twendeMapDetails");if(mapDetails)mapDetails.hidden=true;
    const heading=$("#twendeBookingTitle");if(heading)heading.textContent="Enter your pickup point";
    const description=bookingDialog.querySelector(".twende-booking-dialog-head p");if(description)description.textContent="Your destination is selected. Choose your current pickup location from the list.";
    const label=$("#twendePickupSearch")?.closest(".twende-booking-field")?.querySelector("span");if(label)label.textContent="🟢 Current pickup location";
    const pickup=$("#twendePickupSearch");pickup.value="";pickup.placeholder="Select your pickup point";
    const results=$("#twendePickupResults");results.hidden=true;results.replaceChildren();
    quickPickupBanner().textContent="📍 Destination: "+name;
    $("#rideDestination").value=name;$("#twendeDestinationSearch").value=name;
    destinationPoint=null;window.twendeDestinationCoords=null;delete $("#rideDestination").dataset.twendePinRequired;
    try{
      const place=await resolveDirectoryPlace(name);
      if(Number.isFinite(Number(place.lat))&&Number.isFinite(Number(place.lng))&&!place.pendingCoordinates){
        await requireMufumbwePoint(place,"Drop-off");
        destinationPoint={lat:Number(place.lat),lng:Number(place.lng),label:place.label};window.twendeDestinationCoords=destinationPoint;
        $("#rideDestination").value=place.label;$("#twendeDestinationSearch").value=place.label;
      }else $("#rideDestination").dataset.twendePinRequired="true";
    }catch(error){console.warn("TWENDE quick destination geocoding:",error);}
    userPoint=null;window.twendePickupCoords=null;$("#ridePickup").value="";
    syncProceedState();setStatus("Destination selected: "+name+". Choose your current pickup location from the list.");
    pickup.focus({preventScroll:true});renderNativeWebViewLocationList("pickup","");
  };
  // Reliable native-WebView dropdown: render the complete local directory immediately,
  // before any geocoding or map request. This keeps the list usable offline and on Android.
  const locationListNames=()=>{
    const names=Array.isArray(window.TWENDE_MUFUMBWE_LOCATION_NAMES)&&window.TWENDE_MUFUMBWE_LOCATION_NAMES.length
      ?window.TWENDE_MUFUMBWE_LOCATION_NAMES:TWENDE_DESTINATION_DIRECTORY;
    return [...new Set(names.map(name=>String(name||"").trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  };
  const renderNativeWebViewLocationList=(kind,query="")=>{
    const pickup=kind==="pickup";
    const input=$(pickup?"#twendePickupSearch":"#twendeDestinationSearch");
    const results=$(pickup?"#twendePickupResults":"#twendeDestinationResults");
    if(!input||!results)return;
    const q=String(query||"").trim().toLocaleLowerCase();
    const names=locationListNames().filter(name=>!q||name.toLocaleLowerCase().includes(q));
    results.replaceChildren();
    if(!names.length){
      const empty=document.createElement("div");empty.textContent="No matching Mufumbwe or Chizela locations.";empty.style.cssText="padding:14px;color:#58636b;font-size:14px";
      results.append(empty);
    }else{
      const fragment=document.createDocumentFragment();
      for(const name of names){
        const option=document.createElement("button");option.type="button";option.textContent=name;option.style.cssText="display:block;width:100%;min-height:52px;padding:13px 14px;text-align:left;border:0;border-bottom:1px solid #e5e9e7;border-radius:0;background:#fff;color:#17212b;font-size:16px;font-weight:700;cursor:pointer;touch-action:manipulation";
        option.setAttribute("role","option");option.style.cssText="display:block;width:100%;min-height:48px;padding:12px 14px;text-align:left;border:0;border-bottom:1px solid #edf0ee;border-radius:0;background:#fff;color:#17212b;font-size:15px;font-weight:650";
        option.addEventListener("click",async event=>{
          event.preventDefault();event.stopPropagation();
          input.value=name;results.hidden=true;results.style.display="none";
          try{
            const place=await resolveDirectoryPlace(name);
            if(pickup)await selectPickupLocation(place);else await selectDestination(place);
          }catch(error){setStatus(error.message||"Could not select "+name+".");}
        });
        fragment.append(option);
      }
      results.append(fragment);
    }
    const field=input.closest(".twende-booking-field");
    if(field){field.style.position="relative";field.style.zIndex="10060";}
    results.hidden=false;results.style.display="block";results.style.position="absolute";
    results.style.left="0";results.style.right="0";results.style.top="calc(100% + 6px)";
    results.style.width="100%";results.style.maxHeight="min(38vh,320px)";
    results.style.overflowY="auto";results.style.overscrollBehavior="contain";
    results.style.background="#fff";results.style.border="1px solid #b9c8c0";
    results.style.borderRadius="14px";results.style.boxShadow="0 14px 34px #0003";
    results.style.visibility="visible";results.style.pointerEvents="auto";
    results.style.zIndex="10070";results.style.padding="4px";
    input.setAttribute("aria-expanded","true");
    input.scrollIntoView({block:"nearest",behavior:"smooth"});
  };
  // Capture the arrow taps before any legacy listeners. Avoids WebView native
  // select popups and guarantees the full list is displayed on every tap.
  panel.addEventListener("click",event=>{
    const toggle=event.target.closest("#twendeDestinationToggle,#twendePickupToggle");
    if(!toggle)return;
    event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
    const pickup=toggle.id==="twendePickupToggle";
    const results=$(pickup?"#twendePickupResults":"#twendeDestinationResults");
    if(results&&!results.hidden){results.hidden=true;results.style.display="none";return;}
    renderNativeWebViewLocationList(pickup?"pickup":"destination",
      $(pickup?"#twendePickupSearch":"#twendeDestinationSearch").value);
  },true);
  ["twendeDestinationSearch","twendePickupSearch"].forEach(id=>{
    const input=$("#"+id);if(!input)return;
    const kind=id==="twendePickupSearch"?"pickup":"destination";
    input.addEventListener("focus",()=>renderNativeWebViewLocationList(kind,input.value));
    input.addEventListener("input",()=>renderNativeWebViewLocationList(kind,input.value));
  });
  document.addEventListener("click",event=>{
    if(panel.contains(event.target))return;
    ["#twendePickupResults","#twendeDestinationResults"].forEach(selector=>{
      const results=$(selector);if(results){results.hidden=true;results.style.display="none";}
    });
  });

  // Taxi cards open the booking dialog directly from their own click action.
  window.addEventListener("twende-session-ready",()=>{if(map&&userPoint)refreshDrivers();});
  const originalRefresh=window.refreshTwendeRideViews;
  window.refreshTwendeRideViews=async()=>{await originalRefresh?.();if(map&&userPoint)await refreshDrivers();};
  refreshTimer=setInterval(()=>{if(map&&userPoint&&window.currentTwendeUser)refreshDrivers();},20000);

  /* Kahonda dark-green map and booking-sheet adaptation for TWENDE Ride. */
  style.textContent += `
    .twende-booking-dialog{width:min(100%,720px)!important;max-width:720px!important;max-height:calc(100dvh - 18px)!important;margin:auto!important;padding:0!important;border:1px solid #303743!important;border-radius:28px!important;background:#11151e!important;color:#f5f7fa!important;overflow-y:auto!important;overscroll-behavior:contain!important}
    .twende-booking-dialog::backdrop{background:#02050bd9!important;backdrop-filter:blur(3px)}
    .twende-booking-dialog .twende-booking-dialog-head{position:sticky;top:0;z-index:20;display:flex;justify-content:space-between;align-items:center;padding:17px 20px;background:#11151e;border-bottom:1px solid #252c37}
    .twende-booking-dialog .twende-booking-dialog-head .eyebrow{color:#43e883!important}
    .twende-booking-dialog .twende-booking-dialog-head h2{color:#f8fafc!important;margin:4px 0;font-size:23px}
    .twende-booking-dialog .twende-booking-dialog-head p{color:#a4adba!important;margin:4px 0;font-size:13px}
    .twende-booking-close{width:42px;height:42px;border:1px solid #303743!important;border-radius:50%;background:#171c26!important;color:#f5f7fa!important;font-size:26px}
    .twende-booking-dialog .twende-live-panel{padding:18px 18px 24px!important;margin:0!important;background:#11151e!important;color:#f5f7fa!important}
    .twende-booking-dialog .twende-booking-field>span,.twende-booking-dialog .twende-pickup-wrap label{color:#eef2f6!important}
    .twende-booking-dialog .twende-field-control input,.twende-booking-dialog .twende-destination-input,.twende-booking-dialog .twende-pickup-wrap input{background:#090d14!important;color:#f5f7fa!important;border:1px solid #303743!important;border-radius:999px!important;min-height:54px}
    .twende-booking-dialog .twende-field-control button{background:#171d27!important;color:#43e883!important;border-color:#303743!important}
    .twende-booking-dialog .twende-destination-results{background:#151a24!important;border-color:#303743!important;position:absolute!important;left:0!important;right:0!important;top:calc(100% + 6px)!important;z-index:10070!important;max-height:min(38vh,320px)!important;overflow-y:auto!important;box-shadow:0 14px 34px #0008!important}
    .twende-booking-dialog .twende-destination-results button{display:block!important;width:100%!important;min-height:50px!important;text-align:left!important;background:#151a24!important;color:#f5f7fa!important;border-color:#303743!important;touch-action:manipulation!important}
    .twende-booking-dialog .twende-pin-actions{display:flex;gap:9px;flex-wrap:wrap;margin:12px 0}
    .twende-booking-dialog .twende-pin-actions button{flex:1;min-height:44px;border:1px solid #303743!important;border-radius:999px!important;background:#090d14!important;color:#f5f7fa!important}
    .twende-booking-dialog .twende-find-riders,.twende-booking-dialog .twende-nearest-request{background:linear-gradient(100deg,#83f36e,#00dc83)!important;color:#06150d!important;border-radius:999px!important;font-weight:900!important;min-height:58px}
    .twende-booking-dialog .twende-find-riders:disabled{background:#26352e!important;color:#7e9488!important}
    .twende-booking-dialog .twende-map-status{color:#a5afbb!important}
    .twende-discovery-page{background:#11151e!important;color:#f5f7fa!important;gap:0!important}
    .twende-discovery-map-wrap{background:#090d14!important}
    .twende-discovery-map-wrap #twendePassengerMap{height:43vh!important;min-height:300px!important;max-height:520px!important;border-radius:0!important}
    .twende-discovery-sheet{background:#11151e!important;color:#f5f7fa!important;border:1px solid #29313d!important;border-radius:26px 26px 0 0!important;padding:10px 18px max(24px,env(safe-area-inset-bottom))!important;gap:14px!important}
    .twende-discovery-minimize{color:#aab4c0!important}
    .twende-discovery-heading{color:#f5f7fa!important;font-size:21px!important}
    .twende-discovery-route-summary{background:#14271e!important;border:1px solid #285a3d!important;color:#f5f7fa!important}
    .twende-discovery-route-summary small{color:#62e894!important}
    .twende-discovery-route-summary strong{color:#f5f7fa!important}
    .twende-discovery-route{background:#14271e!important;border:1px solid #285a3d!important;color:#f5f7fa!important}
    .twende-discovery-route-line>span{color:#62e894!important}
    .twende-discovery-route-line>strong{color:#f5f7fa!important}
    .twende-discovery-route small,.twende-fleet-subtitle{color:#aab4c0!important}
    .twende-discovery-fare-chip{background:#101720!important;border-color:#303b46!important;color:#eef3f7!important}
    .twende-discovery-fare-chip strong{color:#43e883!important}
    .twende-nearest-riders{background:transparent!important}
    .twende-nearest-card,.twende-fleet-card{background:#151a24!important;border:1px solid #303743!important;color:#f5f7fa!important;box-shadow:none!important;border-radius:24px!important;padding:15px!important}
    .twende-nearest-info strong,.twende-fleet-info strong{color:#f5f7fa!important}
    .twende-nearest-info small,.twende-fleet-info small{color:#a5afbb!important}
    .twende-nearest-online,.twende-fleet-status.is-online{color:#43e883!important}
    .twende-nearest-fare{color:#43e883!important}
    .twende-nearest-fare small,.twende-fleet-distance{color:#a5afbb!important}
    .twende-nearest-empty{background:#171d27!important;color:#aeb8c4!important;border:1px solid #303743!important}
    .twende-choice-back{background:#11151e!important;color:#43e883!important;border:0!important;padding:12px 18px!important}
    #twendePassengerWaitDialog{width:min(100%,520px)!important;max-width:520px!important;background:#11151e!important;color:#f5f7fa!important;border:1px solid #303743!important;border-radius:28px!important}
    #twendePassengerWaitDialog>div:not(.twende-booking-dialog-head){background:#11151e!important;color:#f5f7fa!important}
    #twendePassengerWaitDialog #twendeWaitCountdown{color:#43e883!important;background:#14271e!important;border-radius:50%;width:112px;height:112px;display:grid;place-items:center;margin:8px auto 20px}
    #twendePassengerWaitDialog #twendeWaitStatus{color:#f5f7fa!important;font-size:17px;font-weight:800;line-height:1.5}
    #twendePassengerWaitDialog #twendeWaitFare{color:#43e883!important}
    #twendePassengerWaitDialog .twende-map-status{color:#aab4c0!important}
    #twendePassengerWaitDialog #twendeChooseAnotherRider{background:#202631!important;color:#f5f7fa!important;border:1px solid #303743!important}

    @media(max-width:520px){.twende-booking-dialog{width:100%!important;max-width:none!important;max-height:calc(100dvh - 8px)!important;border-radius:25px 25px 0 0!important;margin:auto 0 0!important}.twende-discovery-map-wrap #twendePassengerMap{height:40vh!important;min-height:270px!important}.twende-nearest-card{grid-template-columns:58px minmax(0,1fr) auto!important;gap:9px!important;padding:12px!important}.twende-nearest-photo{width:58px!important;height:58px!important}}
  `;

  window.addEventListener("beforeunload",()=>clearInterval(refreshTimer));
  $("#twendeMapDetails")?.addEventListener("toggle",()=>{if($("#twendeMapDetails").open)ensureMap().then(()=>setTimeout(()=>map?.invalidateSize(true),100)).catch(e=>setStatus(e.message));});
})();