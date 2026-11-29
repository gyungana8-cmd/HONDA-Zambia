/* TWENDE GPS + route-distance + configurable fare estimates.
   Requires supabase/gps_fares_phase2.sql. Geolocation requires HTTPS and user permission.
   OSRM demo routing and Nominatim geocoding are prototype services; production needs a contracted provider. */
(() => {
  const $ = s => document.querySelector(s);
  const money = n => "K" + Number(n).toFixed(2);
  let driverWatchId = null;
  let lastGps = null;
  let driverHeartbeatTimer = null;
  let locationPublishBusy = false;

  function notify(msg) {
    const t=$("#toast"); if(!t) return;
    t.textContent=msg; t.classList.add("show");
    setTimeout(()=>t.classList.remove("show"),3500);
  }
  function getPosition(options={}) {
    return new Promise((resolve,reject)=>{
      if(!navigator.geolocation) return reject(new Error("This device/browser does not support GPS."));
      navigator.geolocation.getCurrentPosition(position=>{
        const accuracy=Number(position.coords.accuracy)||Infinity;
        if(accuracy>100){
          reject(new Error("Your location is only accurate to about "+Math.round(accuracy)+" metres. Turn on Precise Location and GPS, then try again outdoors."));
          return;
        }
        resolve(position);
      },reject,{enableHighAccuracy:true,timeout:45000,maximumAge:0,...options});
    });
  }

  async function reverseGeocode(lat,lng) {
    const url="https://photon.komoot.io/reverse?lat="+encodeURIComponent(lat)+"&lon="+encodeURIComponent(lng)+"&lang=en";
    const response=await fetch(url,{headers:{Accept:"application/json"}});
    if(!response.ok) throw new Error("GPS found your position, but the nearby place name could not be identified. Use the map pin or enter your pickup manually.");
    const data=await response.json(),p=data.features?.[0]?.properties||{};
    const road=[p.housenumber,p.street].filter(Boolean).join(" ");
    const parts=[p.name,road,p.district,p.city||p.county,p.state,p.country||"Zambia"].filter(Boolean);
    return parts.length? [...new Set(parts)].join(", "):"GPS pin ("+Number(lat).toFixed(5)+", "+Number(lng).toFixed(5)+")";
  }
  window.twendeCapturePassengerLocation=async()=>{
    const p=await getPosition();
    const label=await reverseGeocode(p.coords.latitude,p.coords.longitude);
    return {lat:p.coords.latitude,lng:p.coords.longitude,label};
  };
  // Mufumbwe-focused place search. Photon provides live suggestions; selected
  // results retain their exact coordinates so fare routing does not geocode a label again.
  const placeCache = new Map();
  const MUFUMBWE_BIAS = {lat:-13.13683, lon:25.00296};
  function placeLabel(p) {
    const parts=[p.name,p.street,p.district,p.city,p.county,p.state,p.country].filter(Boolean);
    return [...new Set(parts)].join(", ");
  }
  async function searchPlaces(query) {
    const q=query.trim();
    if(q.length<3) return [];
    const center=window.twendePickupCoords||MUFUMBWE_BIAS;
    const localResults=[];
    // "Mufumbwe District" is a large administrative area, not a usable
    // passenger pickup point. For this broad town-only query, offer the
    // documented Mufumbwe Town Centre coordinates first.
    if(/^mufumbwe(?: district)?$/i.test(q)) {
      const town={lat:-13.13683,lng:25.00296,label:"Mufumbwe Town Centre, Mufumbwe, North-Western Province, Zambia"};
      placeCache.set(town.label.toLowerCase(),town);
      localResults.push(town);
    }
    const url="https://photon.komoot.io/api/?q="+encodeURIComponent(q+", Zambia")+
      "&lat="+center.lat+"&lon="+(center.lng??center.lon)+"&limit=8&lang=en";
    const response=await fetch(url,{headers:{Accept:"application/json"}});
    if(!response.ok) throw new Error("Destination search is temporarily unavailable.");
    const data=await response.json();
    const remote=(data.features||[]).filter(f=>{
      const lng=Number(f.geometry?.coordinates?.[0]),lat=Number(f.geometry?.coordinates?.[1]);
      // Accept valid Zambia coordinates even when Photon omits its country label.
      return Number.isFinite(lng)&&Number.isFinite(lat)&&lat>=-18.5&&lat<=-8&&lng>=21&&lng<=34;
    }).map(f=>{
      const p=f.properties||{}, label=placeLabel(p)||q;
      const point={lat:Number(f.geometry.coordinates[1]),lng:Number(f.geometry.coordinates[0]),label};
      placeCache.set(label.toLowerCase(),point);
      return point;
    });
    return [...localResults,...remote.filter(p=>!localResults.some(x=>x.label.toLowerCase()===p.label.toLowerCase()))];
  }
  async function geocode(address) {
    const q=address.trim();
    if(!q) throw new Error("Enter a destination in Zambia.");
    if(/^mufumbwe(?: district)?$/i.test(q)) {
      return {lat:-13.13683,lng:25.00296,label:"Mufumbwe Town Centre, Mufumbwe, North-Western Province, Zambia"};
    }
    const cached=placeCache.get(q.toLowerCase());
    if(cached) return cached;
    // First try the Mufumbwe-biased search service.
    try {
      const matches=await searchPlaces(q);
      if(matches.length) return matches[0];
    } catch(err) { console.warn("Photon place search:",err.message); }
    // Fallback to Zambia-restricted Nominatim search with a Mufumbwe view bias.
    const params=new URLSearchParams({format:"jsonv2",limit:"5",countrycodes:"zm",q:q+", Zambia"});
    const response=await fetch("https://nominatim.openstreetmap.org/search?"+params.toString(),{headers:{Accept:"application/json"}});
    if(!response.ok) throw new Error("Could not search destinations in Zambia. Check your internet connection and try again.");
    const rows=await response.json();
    if(!rows.length) throw new Error("Destination not found in Zambia. Try a nearby school, clinic, market, village or landmark name.");
    return {lat:Number(rows[0].lat),lng:Number(rows[0].lon),label:rows[0].display_name};
  }
  function attachDestinationSuggestions() {
    const input=$("#rideDestination");
    if(!input) return;
    const list=document.createElement("datalist");
    list.id="twendeDestinationSuggestions";
    input.setAttribute("list",list.id);
    input.setAttribute("autocomplete","off");
    input.setAttribute("placeholder","Search a town, hospital, school or landmark in Zambia…");
    input.insertAdjacentElement("afterend",list);
    let timer=null, lastQuery="";
    input.addEventListener("input",()=>{
      clearTimeout(timer);
      const q=input.value.trim();
      if(q.length<3){list.replaceChildren();return;}
      timer=setTimeout(async()=>{
        if(q===lastQuery) return;
        lastQuery=q;
        try {
          const places=await searchPlaces(q);
          list.replaceChildren(...places.map(place=>{
            const option=document.createElement("option");
            option.value=place.label;
            return option;
          }));
        } catch(err) { console.warn("TWENDE destination suggestions:",err.message); }
      },450);
    });
    input.addEventListener("change",()=>{
      const selected=placeCache.get(input.value.trim().toLowerCase());
      if(selected) input.dataset.latitude=String(selected.lat),input.dataset.longitude=String(selected.lng);
      else {delete input.dataset.latitude;delete input.dataset.longitude;}
    });
  }
  attachDestinationSuggestions();
  async function resolvePickup(pickupLabel) {
    const selected=window.twendePickupCoords;
    if(selected && selected.label===pickupLabel &&
       Number.isFinite(Number(selected.lat)) && Number.isFinite(Number(selected.lng))) {
      return {lat:Number(selected.lat),lng:Number(selected.lng)};
    }
    // Only use device GPS when the passenger explicitly chose a current-location
    // pickup. A manually entered address must never be silently replaced by GPS.
    if(/^(my )?(current|present) (gps )?location$|^gps location$/i.test(pickupLabel.trim())) {
      const pos=await getPosition();
      return {lat:pos.coords.latitude,lng:pos.coords.longitude};
    }
    throw new Error("GPS pickup is required. Use your current GPS location or confirm your pickup pin on the map.");
  }
  async function routeDistance(from,to) {
    const url="https://router.project-osrm.org/route/v1/driving/"+from.lng+","+from.lat+";"+to.lng+","+to.lat+"?overview=false&alternatives=false&steps=false";
    const response=await fetch(url);
    if(!response.ok) throw new Error("Route service is temporarily unavailable. Try again.");
    const data=await response.json();
    if(data.code!=="Ok"||!data.routes?.length) throw new Error("A road route could not be found for those locations.");
    return data.routes[0].distance/1000;
  }
  // Resolve the shared Supabase client defensively. The booking screen can
  // open in the Android WebView even when app.js has not exposed its client
  // yet; never call .from() on an undefined global.
  function getTwendeFareDb() {
    if(window.twendeDb && typeof window.twendeDb.from==="function") return window.twendeDb;
    if(window.supabase && typeof window.supabase.createClient==="function") {
      const url="https://obgteeruczqlebllrafr.supabase.co";
      const key="sb_publishable_PeUZGgiMW02w0jstoKhICA_cXw83_Ic";
      window.twendeDb=window.supabase.createClient(url,key);
      return window.twendeDb;
    }
    throw new Error("TWENDE could not connect to its fare service. Please check your internet connection and reopen the app.");
  }
  async function assertInsideMufumbwe(point,label) {
    const lat=Number(point?.lat),lng=Number(point?.lng);
    if(!Number.isFinite(lat)||!Number.isFinite(lng)) throw new Error(label+" coordinates are missing or invalid.");
    const {data,error}=await getTwendeFareDb().rpc("twende_is_inside_mufumbwe",{
      longitude:lng,latitude:lat
    });
    if(error) throw new Error("TWENDE could not verify "+label.toLowerCase()+" against the Mufumbwe boundary. "+error.message);
    if(data!==true) throw new Error(label+" is outside Mufumbwe District. TWENDE accepts trips only within Mufumbwe.");
    return {lat,lng};
  }
  const normalizePlaceName=value=>String(value||"").trim().replace(/\\s+/g," ").toLocaleLowerCase();
  async function resolveDestination(destinationLabel) {
    const db=getTwendeFareDb();
    const selected=window.twendeDestinationCoords;
    let point=null;
    if(selected && selected.label===destinationLabel) {
      point={lat:Number(selected.lat),lng:Number(selected.lng),label:destinationLabel};
    } else {
      const {data:catalogue,error}=await db.from("twende_manual_destinations")
        .select("destination_name,aliases,latitude,longitude")
        .eq("is_active",true);
      if(error) throw new Error("TWENDE could not load its approved Mufumbwe destination directory. "+error.message);
      const wanted=normalizePlaceName(destinationLabel);
      const match=(catalogue||[]).find(item=>
        normalizePlaceName(item.destination_name)===wanted ||
        (Array.isArray(item.aliases)&&item.aliases.some(alias=>normalizePlaceName(alias)===wanted))
      );
      if(match) {
        point={lat:Number(match.latitude),lng:Number(match.longitude),label:destinationLabel};
      } else {
        // Free-text destination search is allowed only when its resolved point
        // passes the authoritative Mufumbwe polygon check below.
        point=await geocode(destinationLabel);
      }
    }
    const verified=await assertInsideMufumbwe(point,"Destination");
    return {...point,lat:verified.lat,lng:verified.lng};
  }
  async function fareFor(type,km) {
    const service=String(type||"").trim().toLowerCase();
    if(!["car","motorcycle"].includes(service)) throw new Error("Please select a valid TWENDE taxi type.");
    const db=getTwendeFareDb();
    // Fetch the active public tariff rows in one request, then normalize the
    // service key locally. This avoids a false "not configured" result caused
    // by mismatched/cached hidden service values in older Android WebViews.
    const {data:rows,error}=await db.from("taxi_fare_settings")
      .select("service_type,base_fare,per_km,minimum_fare,is_active")
      .eq("is_active",true);
    if(error) {
      console.error("TWENDE fare settings lookup:",error);
      throw new Error("TWENDE could not load fare settings ("+(error.code||"database error")+"). Please check your connection and try again.");
    }
    const data=(rows||[]).find(row=>String(row.service_type||"").trim().toLowerCase()===service);
    if(!data) {
      console.error("TWENDE active fare rows did not include service:",service,rows);
      throw new Error("TWENDE could not find an active "+service+" fare in the live fare table. Please refresh the app and try again.");
    }
    const base=Number(data.base_fare), rate=Number(data.per_km), minimum=Number(data.minimum_fare);
    if(!Number.isFinite(base)||!Number.isFinite(rate)||!Number.isFinite(minimum)) {
      throw new Error("The "+service+" fare settings contain an invalid amount. Please contact TWENDE support.");
    }
    const calculated=Math.max(minimum,base+Number(km)*rate);
    // TWENDE uses standard published fares only. Surge/demand multipliers are disabled.
    return {fare:Math.round(calculated*100)/100,multiplier:1};
  }
  async function publishDriverLocation(coords){
    if(!coords||!window.twendeDb||locationPublishBusy)return;
    locationPublishBusy=true;
    try{
      const {error}=await window.twendeDb.rpc("update_twende_driver_location",{
        p_latitude:coords.latitude,p_longitude:coords.longitude,
        p_accuracy_m:coords.accuracy,p_heading:coords.heading,
        p_speed_mps:coords.speed
      });
      if(error)console.warn("TWENDE GPS heartbeat:",error.message);
      else{
        const status=$("#driverGpsStatus");
        if(status)status.textContent="GPS sharing active • accuracy ±"+Math.round(Number(coords.accuracy)||0)+" m";
      }
    }catch(error){console.warn("TWENDE GPS heartbeat:",error);}
    finally{locationPublishBusy=false;}
  }
  function startDriverGps() {
    if(driverWatchId!==null || !navigator.geolocation) return;
    driverWatchId=navigator.geolocation.watchPosition(p=>{
      lastGps=p.coords;
      publishDriverLocation(lastGps);
    },err=>{
      notify("GPS unavailable: "+err.message);
      stopDriverGps();
    },{enableHighAccuracy:true,maximumAge:10000,timeout:20000});
    // watchPosition may not fire again while a taxi is stationary. Send a
    // 30-second heartbeat so passengers can still see an online parked taxi.
    if(driverHeartbeatTimer===null)driverHeartbeatTimer=setInterval(()=>{
      if(lastGps)publishDriverLocation(lastGps);
    },30000);
    let status=$("#driverGpsStatus"); if(!status){status=document.createElement("p");status.id="driverGpsStatus";status.className="muted";$("#driverDashboard")?.prepend(status);} status.textContent="Waiting for GPS fix…";
  }
  function stopDriverGps() {
    if(driverWatchId!==null) navigator.geolocation.clearWatch(driverWatchId);
    driverWatchId=null;
    if(driverHeartbeatTimer!==null)clearInterval(driverHeartbeatTimer);
    driverHeartbeatTimer=null;
    lastGps=null;
    const status=$("#driverGpsStatus"); if(status) status.textContent="GPS sharing stopped";
  }

  // Start/stop GPS from the current multi-vehicle availability control.
  window.addEventListener("twende-vehicle-online",event=>{
    if(event.detail?.online) startDriverGps();
    else stopDriverGps();
  });
  // Retain compatibility with the legacy single-driver control.
  const driverPanel=$("#driverDashboard");
  if(driverPanel) driverPanel.addEventListener("click",e=>{
    const b=e.target.closest("#driverOnlineBtn"); if(!b) return;
    if(b.dataset.online==="true") {
      // The existing dashboard handler performs the online RPC; start tracking after it returns.
      setTimeout(()=>startDriverGps(),1200);
    } else stopDriverGps();
  },true);

  // The app's normal ride submit handler is intercepted so we can attach GPS, route distance and fare.
  const rideForm=$("#rideForm");
  if(rideForm) {
    const estimate=document.createElement("p");
    estimate.id="gpsFareEstimate"; estimate.className="muted";
    estimate.textContent="Select a car or motorcycle taxi to calculate your fare automatically.";
    const routeSummary=rideForm.querySelector(".twende-route-summary");
    const submit=rideForm.querySelector('button[type="submit"]');
    if(routeSummary)routeSummary.insertAdjacentElement("afterend",estimate);
    else submit?.before(estimate);

    // Keep a passenger fare estimate visible before submission and reuse the
    // exact same estimate when the ride request is saved.
    let passengerFareEstimate=null;
    let estimateTimer=null;
    let fareCalculationVersion=0;
    const coordinateSignature=()=>{
      const p=window.twendePickupCoords||null,d=window.twendeDestinationCoords||null;
      return JSON.stringify([
        p? [Number(p.lat),Number(p.lng),p.label||""]:null,
        d? [Number(d.lat),Number(d.lng),d.label||""]:null
      ]);
    };
    async function calculatePassengerFare(showMessages=false) {
      const calculationVersion=++fareCalculationVersion;
      const pickupLabel=$("#ridePickup")?.value.trim()||"";
      const destinationLabel=$("#rideDestination")?.value.trim()||"";
      const type=$("#rideServiceType")?.value||"";
      const startingCoordinates=coordinateSignature();
      if(!pickupLabel||!destinationLabel||!type) {
        passengerFareEstimate=null;
        estimate.textContent="Enter pickup and destination to calculate your fare.";
        return null;
      }
      const pickup=await resolvePickup(pickupLabel);
      const verifiedPickup=await assertInsideMufumbwe(pickup,"GPS pickup");
      if($("#rideDestination")?.dataset.twendePinRequired==="true")throw new Error("Please select an approved Mufumbwe destination or confirm its drop-off pin.");
      const destination=await resolveDestination(destinationLabel);
      const km=await routeDistance(verifiedPickup,destination);
      // Show both live tariff estimates for every confirmed road route. The
      // selected service's amount remains the value attached to the booking.
      const [carFare,motorcycleFare]=await Promise.all([
        fareFor("car",km),fareFor("motorcycle",km)
      ]);
      const selectedFare=type==="car"?carFare:motorcycleFare;
      const fare=selectedFare.fare;
      // Discard late responses if the passenger changed either field, service,
      // or selected map coordinates while routing/fare lookup was in progress.
      if(calculationVersion!==fareCalculationVersion ||
         pickupLabel!==($("#ridePickup")?.value.trim()||"") ||
         destinationLabel!==($("#rideDestination")?.value.trim()||"") ||
         type!==($("#rideServiceType")?.value||"") ||
         startingCoordinates!==coordinateSignature()) return null;
      passengerFareEstimate={pickupLabel,destinationLabel,type,pickup:verifiedPickup,destination,km,fare,surgeMultiplier:1};
      estimate.textContent="Estimated road distance: "+km.toFixed(1)+" km • Car: "+money(carFare.fare)+" • Motorcycle: "+money(motorcycleFare.fare)+" • Selected "+(type==="car"?"car":"motorcycle")+" standard fare: "+money(fare)+" • No surge pricing (cash to driver)";
      estimate.classList.add("fare-ready");
      return passengerFareEstimate;
    }
    // Expose the exact fare calculation to the canonical booking submit handler.
    window.calculateTwendePassengerFare=calculatePassengerFare;
    window.getTwendePassengerFareEstimate=()=>passengerFareEstimate;
    function schedulePassengerFare() {
      clearTimeout(estimateTimer);
      fareCalculationVersion++;
      passengerFareEstimate=null;
      estimate.textContent="Updating your route and fare estimate…";
      estimateTimer=setTimeout(()=>{
        calculatePassengerFare(false).catch(err=>{
          passengerFareEstimate=null;
          estimate.textContent=err.message||"Fare estimate is temporarily unavailable. Check your pickup and destination.";
          estimate.classList.remove("fare-ready");
        });
      },350);
    }
    ["input","change"].forEach(eventName=>{
      $("#ridePickup")?.addEventListener(eventName,schedulePassengerFare);
      $("#rideDestination")?.addEventListener(eventName,schedulePassengerFare);
      $("#rideServiceType")?.addEventListener(eventName,schedulePassengerFare);
    });
    document.querySelectorAll("[data-ride-service]").forEach(button=>{
      button.addEventListener("click",()=>setTimeout(schedulePassengerFare,450),true);
    });
    $("#rideDialog")?.addEventListener("close",()=>{passengerFareEstimate=null;});
    $("#rideDialog")?.addEventListener("toggle",()=>{
      if($("#rideDialog").open)setTimeout(schedulePassengerFare,300);
    });
    // Booking submission is handled by app.js. Do not intercept it here:
    // the previous capture-phase handler blocked the canonical insert and
    // made third-party route/fare APIs a hard requirement for every booking.

  }

  // Show the assigned driver's latest shared location on a passenger's accepted ride.
  async function refreshDriverLocation() {
    const host=$("#passengerRides");
    const user=window.currentTwendeUser;
    if(!host||!user) return;
    const {data:rides}=await window.twendeDb.from("ride_requests")
      .select("id,driver_id,status").eq("rider_id",user.id).eq("status","accepted");
    for(const ride of rides||[]) {
      if(!ride.driver_id) continue;
      const {data:loc}=await window.twendeDb.from("driver_locations")
        .select("latitude,longitude,updated_at").eq("driver_id",ride.driver_id).maybeSingle();
      if(!loc) continue;
      const link="https://www.openstreetmap.org/?mlat="+loc.latitude+"&mlon="+loc.longitude+"#map=16/"+loc.latitude+"/"+loc.longitude;
      let el=host.querySelector('[data-driver-gps="'+ride.id+'"]');
      if(!el){el=document.createElement("p");el.dataset.driverGps=ride.id;host.append(el);}
      el.innerHTML='Driver shared location: <a target="_blank" rel="noopener" href="'+link+'">View on map</a> • Updated '+new Date(loc.updated_at).toLocaleTimeString();
    }
  }
  window.refreshTwendeRideViews=async()=>{
    await window.loadTwendePassengerRides?.();
    await refreshDriverLocation();
  };
  // Expose only the minimum existing app state/functions needed by this extension.
  window.addEventListener("twende-session-ready",()=>{refreshDriverLocation();});
  setInterval(refreshDriverLocation,15000);
  window.addEventListener("beforeunload",stopDriverGps);
})();
