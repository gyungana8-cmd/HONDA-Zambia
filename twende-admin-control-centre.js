/* TWENDE Control Centre: administrator appointments and partner lifecycle. */
(function(){
  const db=window.twendeDb;
  if(!db)return;
  const original=window.loadAdminDashboard;
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const toast=m=>{if(typeof window.twendeToast==="function")window.twendeToast(m);else{const t=document.getElementById("toast");if(t){t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),4500);}}};
  const roles={
    primary:"Primary Administrator",
    operations:"Operations Administrator",
    fleet_manager:"Fleet Manager",
    driver_support:"Driver Support Officer",
    finance:"Finance Officer",
    customer_support:"Customer Support Officer",
    compliance:"Compliance Officer",
    dispatcher:"Ride Dispatcher"
  };
  async function appendAdminControls(){
    const host=document.getElementById("adminContent");
    if(!host||host.querySelector("#twendeAdminHierarchy"))return;
    const [{data:isPrimary,error:primaryError},{data:canReview}] = await Promise.all([
      db.rpc("twende_is_primary_admin"),
      db.rpc("twende_admin_has_permission",{p_permission:"partners.review"})
    ]);
    if(host.querySelector("#twendeAdminHierarchy"))return;
    if(primaryError){host.insertAdjacentHTML("beforeend",'<p class="muted">Administrator roles setup is pending. Apply supabase/twende_admin_specialist_roles.sql in Supabase SQL Editor.</p>');return;}
    let rows=[];
    if(isPrimary){
      const {data,error}=await db.rpc("twende_list_admins");
      if(error){host.insertAdjacentHTML("beforeend",'<p class="muted">Could not load administrator accounts: '+esc(error.message)+'</p>');return;}
      rows=data||[];
    }
    const panel=document.createElement("section");
    panel.id="twendeAdminHierarchy";panel.className="dash-card";
    const roleOptions=Object.entries(roles).filter(([key])=>key!=="primary").map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join("");
    panel.innerHTML='<h3>Administrator roles and access</h3><p class="muted">Each specialist account receives only the permissions assigned to its role. The Primary Administrator retains full access and controls administrator appointments.</p>'+
      (isPrimary?'<div class="dash-grid">'+rows.map(a=>'<article class="dash-card"><strong>'+esc(a.email)+'</strong><p>'+esc(roles[a.admin_role]||a.admin_role)+'</p>'+(a.admin_role!=="primary"?'<button class="btn btn-outline" data-remove-admin="'+esc(a.user_id)+'">Remove administrator access</button>':"")+'</article>').join("")+'</div>'+
      '<form id="twendeAddAdminForm" class="dialog-form" style="max-width:560px;margin-top:16px"><h4>Appoint a specialist administrator</h4><label>Registered account email<input id="twendeAdminEmail" type="email" placeholder="registered-account@example.com" required></label><label>Administrator responsibility<select id="twendeAdminRole" required>'+roleOptions+'</select></label><button class="btn btn-red" type="submit">Appoint administrator</button></form>'
      :'<p class="muted">Your assigned administrator role: <strong>'+esc(roles[window.twendeRoleSnapshot?.adminRole]||"Administrator")+'</strong>. Administrator appointments are reserved for the Primary Administrator.</p>');
    host.appendChild(panel);
    panel.addEventListener("submit",async e=>{
      if(e.target.id!=="twendeAddAdminForm")return;
      e.preventDefault();
      const button=e.target.querySelector("button");button.disabled=true;
      const email=document.getElementById("twendeAdminEmail").value.trim();
      const role=document.getElementById("twendeAdminRole").value;
      const {error}=await db.rpc("twende_add_admin_by_role",{p_email:email,p_role:role});
      button.disabled=false;
      if(error){toast("Could not appoint administrator: "+error.message);return;}
      toast(roles[role]+" appointed.");panel.remove();await appendAdminControls();
    });
    panel.addEventListener("click",async e=>{
      const button=e.target.closest("[data-remove-admin]");if(!button)return;
      if(!confirm("Remove this administrator's access to TWENDE?"))return;
      button.disabled=true;
      const {error}=await db.rpc("twende_remove_operations_admin",{p_user_id:button.dataset.removeAdmin});
      if(error){button.disabled=false;toast("Could not remove administrator: "+error.message);return;}
      toast("Administrator access removed.");panel.remove();await appendAdminControls();
    });
  }
  async function appendPartnerApplications(){
    const host=document.getElementById("adminContent");
    if(!host||host.querySelector("#twendePartnerApplications"))return;
    const {data:allowed,error:permissionError}=await db.rpc("twende_admin_has_permission",{p_permission:"partners.review"});
    if(permissionError||!allowed)return;
    const {data:apps,error}=await db.rpc("twende_admin_list_partner_applications");
    const panel=document.createElement("section");
    panel.id="twendePartnerApplications";panel.className="dash-card";
    if(error){
      panel.innerHTML='<h3>Partner applications and account activation</h3><p class="muted">Partner-review permission or database setup is required: '+esc(error.message)+'</p>';
      host.appendChild(panel);return;
    }
    const rows=apps||[];
    panel.innerHTML='<h3>Partner applications and account activation ('+rows.length+')</h3>'+
      (rows.map(a=>'<article class="dash-card"><h4>'+esc(a.applicant_name)+' • '+(a.partner_type==="driver"?"Driver":"Vehicle owner")+'</h4><p>'+esc(a.email)+' • '+esc(a.phone)+'</p><p>Vehicle categories: '+esc((a.vehicle_types||[]).join(", ")||"Driver application")+'</p><p>Application: <strong>'+esc(a.application_status)+'</strong> • Account: <strong>'+esc(a.account_status)+'</strong></p>'+(a.review_note?'<p>Review note: '+esc(a.review_note)+'</p>':"")+(a.partner_type==="driver"&&a.email?'<button class="btn btn-outline" data-partner-password-reset="' + esc(a.email) + '">Send driver password-reset link</button>':a.partner_type==="driver"?'<p class="muted">Password recovery unavailable: this driver has no registered email address. Add and verify an email address to send a secure reset link.</p>':"")+(a.application_status==="pending"?'<div class="dash-actions"><button class="btn btn-red" data-partner-review="approved" data-application-id="'+a.id+'">Approve and activate</button> <button class="btn btn-outline" data-partner-review="rejected" data-application-id="'+a.id+'">Reject</button> <button class="btn btn-outline" data-partner-review="dismissed" data-application-id="'+a.id+'">Dismiss</button></div>':a.account_status==="active"?'<button class="btn btn-outline" data-partner-review="suspended" data-application-id="'+a.id+'">Suspend account</button>':a.account_status==="suspended"?'<button class="btn btn-red" data-partner-review="activated" data-application-id="'+a.id+'">Reactivate account</button>':"")+'</article>').join("")||'<p class="muted">No partner applications have been submitted.</p>');
    panel.addEventListener("click",async e=>{
      const reset=e.target.closest("[data-partner-password-reset]");
      if(reset){
        const email=reset.dataset.partnerPasswordReset;
        if(!email){toast("No registered email address is available for this driver. Add and verify an email address before sending a secure reset link.");return;}
        if(!confirm("Send a secure password-reset link to "+email+"? The driver will choose a new password using the link."))return;
        reset.disabled=true;
        const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin+window.location.pathname});
        reset.disabled=false;
        if(error){toast("Password-reset email could not be sent: "+error.message);return;}
        toast("Password-reset link sent to "+email+". The driver must open the email and choose a new password.");
        return;
      }
      const b=e.target.closest("[data-partner-review]");if(!b)return;
      const decision=b.dataset.partnerReview;
      const note=prompt("Optional review note (leave blank if none):")||"";
      if(!confirm("Confirm "+decision+" for this partner account?"))return;
      b.disabled=true;
      const {error}=await db.rpc("twende_admin_review_partner_application",{p_application_id:b.dataset.applicationId,p_decision:decision,p_review_note:note});
      if(error){b.disabled=false;toast("Partner account update failed: "+error.message);return;}
      toast("Partner application/account updated: "+decision+".");panel.remove();await appendPartnerApplications();
    });
    host.appendChild(panel);
  }
  async function appendDriverPasswordRecovery(){
    const host=document.getElementById("adminContent");
    if(!host||host.querySelector("#twendeDriverPasswordRecovery"))return;
    const {data:allowed,error:permissionError}=await db.rpc("twende_admin_has_permission",{p_permission:"partners.review"});
    if(permissionError||!allowed)return;
    const {data:apps,error}=await db.rpc("twende_admin_list_partner_applications");
    const panel=document.createElement("section");
    panel.id="twendeDriverPasswordRecovery";panel.className="dash-card";
    if(error){panel.innerHTML='<h3>Driver Password Recovery</h3><p class="muted">Could not load driver accounts: '+esc(error.message)+'</p>';host.appendChild(panel);return;}
    const drivers=(apps||[]).filter(a=>a.partner_type==="driver");
    panel.innerHTML='<h3>Driver Password Recovery</h3><p class="muted">Find a driver who has forgotten their password and send a secure reset link to their registered email address. Drivers choose their own new passwords.</p>'+
      (drivers.map(a=>'<article class="dash-card"><strong>'+esc(a.applicant_name||"Driver")+'</strong><p>'+esc(a.phone||"No phone number")+'</p><p>Email: <strong>'+esc(a.email||"Not registered")+'</strong></p><p>Account status: '+esc(a.account_status||"unknown")+'</p>'+
       (a.email?'<button type="button" class="btn btn-outline" data-driver-reset-email="'+esc(a.email)+'">Send password-reset link</button>':'<p class="muted">No email address is registered. Add a verified email address to enable email password recovery.</p>')+'</article>').join("")||'<p class="muted">No driver accounts are listed yet.</p>');
    panel.addEventListener("click",async e=>{
      const button=e.target.closest("[data-driver-reset-email]");if(!button)return;
      const email=button.dataset.driverResetEmail;
      if(!email)return;
      if(!confirm("Send a secure password-reset link to "+email+"?"))return;
      button.disabled=true;
      try{
        const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin+window.location.pathname});
        if(error)throw error;
        toast("Password-reset email sent to "+email+". The driver must open the email and choose a new password.");
      }catch(err){toast("Password-reset email could not be sent: "+(err?.message||"Please try again."));}
      finally{button.disabled=false;}
    });
    host.appendChild(panel);
  }
  async function appendChizelaMap(){
    const host=document.getElementById("adminContent");
    if(!host||host.querySelector("#twendeAdminChizelaMapSection"))return;
    const section=document.createElement("section");
    section.id="twendeAdminChizelaMapSection";
    section.className="dash-card";
    section.style.cssText="margin:18px 0;padding:16px;border:1px solid var(--line,#ddd);border-radius:16px;background:#fff";
    section.innerHTML='<div style="display:flex;gap:12px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap"><div><span class="eyebrow">GEOGRAPHIC OPERATIONS</span><h3 style="margin:5px 0">Chizela Map</h3><p class="muted" style="margin:0">Interactive map centred on the Chizela pickup reference point. Zoom and pan to inspect the surrounding area.</p></div><a class="btn btn-outline" href="https://www.openstreetmap.org/?mlat=-13.1388305&mlon=24.9991116#map=15/-13.1388305/24.9991116" target="_blank" rel="noopener">Open larger map ↗</a></div><div id="twendeAdminChizelaMap" role="region" aria-label="Interactive map centred on Chizela, Mufumbwe District, Zambia" style="height:440px;min-height:320px;margin-top:14px;border-radius:12px;overflow:hidden;background:#eef1f3"></div><p id="twendeAdminChizelaMapStatus" class="muted" role="status" style="margin:10px 0 0">Loading Chizela map…</p><p class="muted" style="font-size:12px;margin:6px 0 0">The Chizela pin uses the app’s configured pickup reference coordinate. Nearby directory pins are indicative and require on-the-ground verification. This view does not represent an official ward or district boundary.</p>';
    host.prepend(section);
    const status=section.querySelector("#twendeAdminChizelaMapStatus");
    const loadLeaflet=async()=>{
      if(window.L)return true;
      if(!document.querySelector('link[data-twende-admin-leaflet]')){
        const link=document.createElement("link");link.rel="stylesheet";link.href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";link.dataset.twendeAdminLeaflet="1";document.head.append(link);
      }
      if(!document.querySelector('script[data-twende-admin-leaflet]')){
        await new Promise((resolve,reject)=>{
          const script=document.createElement("script");script.src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";script.dataset.twendeAdminLeaflet="1";script.onload=resolve;script.onerror=reject;document.head.append(script);
        });
      }else if(!window.L){
        await new Promise((resolve,reject)=>{
          const existing=document.querySelector('script[data-twende-admin-leaflet]');
          if(existing.dataset.loaded==="1"){resolve();return;}
          existing.addEventListener("load",resolve,{once:true});existing.addEventListener("error",reject,{once:true});
        });
      }
      return !!window.L;
    };
    try{
      if(!await loadLeaflet())throw new Error("Map library did not initialise.");
      const node=section.querySelector("#twendeAdminChizelaMap");
      const center=[-13.1388305,24.9991116];
      const map=L.map(node,{scrollWheelZoom:true}).setView(center,15);
      node._twendeLeafletMap=map;
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap contributors"}).addTo(map);
      L.marker(center).addTo(map).bindPopup("<strong>Chizela</strong><br>User-supplied Google Maps reference point<br>-13.1388305, 24.9991116").openPopup();
      const directory=Array.isArray(window.TWENDE_MUFUMBWE_DESTINATIONS)?window.TWENDE_MUFUMBWE_DESTINATIONS:[];
      const mappedLocations=directory.filter(place=>{
        const lat=Number(place.latitude),lng=Number(place.longitude);
        return Number.isFinite(lat)&&Number.isFinite(lng)&&lat>=-90&&lat<=90&&lng>=-180&&lng<=180&&place.name;
      });
      const mapBounds=L.latLngBounds([center]);
      mappedLocations.forEach(place=>{
        const position=[Number(place.latitude),Number(place.longitude)];
        const marker=L.circleMarker(position,{radius:7,color:"#8a6500",weight:2,fillColor:"#ffcc00",fillOpacity:.9}).addTo(map);
        marker.bindPopup("<strong>"+esc(place.name)+"</strong><br>Directory location · "+esc(place.category||"Location")+"<br>Coordinates require on-the-ground verification");
        mapBounds.extend(position);
      });
      if(mapBounds.isValid())map.fitBounds(mapBounds,{padding:[28,28],maxZoom:15});
      const allNames=Array.isArray(window.TWENDE_MUFUMBWE_LOCATION_NAMES)?window.TWENDE_MUFUMBWE_LOCATION_NAMES:[];
      const normaliseName=name=>String(name||"").toLocaleLowerCase().replace(/[^a-z0-9]+/g," ").trim();
      const mappedNames=new Set(mappedLocations.map(place=>normaliseName(place.name)));
      const directoryPanel=document.createElement("div");
      directoryPanel.id="twendeAdminAllLocationDirectory";
      directoryPanel.style.cssText="margin-top:14px;padding:14px;border:1px solid #e1e5e8;border-radius:12px;background:#fff";
      directoryPanel.innerHTML='<div style="display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap"><strong>All Mufumbwe locations</strong><span class="muted" id="twendeAdminLocationCounts"></span></div><label for="twendeAdminLocationSearch" class="muted" style="display:block;margin:10px 0 5px">Search the full location directory</label><input id="twendeAdminLocationSearch" type="search" placeholder="Type a location name…" style="width:100%;min-height:44px;padding:10px 12px;border:1px solid #ccd3d8;border-radius:10px"><div id="twendeAdminLocationList" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:7px;margin-top:10px;max-height:360px;overflow:auto"></div><p class="muted" style="font-size:12px;margin:10px 0 0">Locations marked “GPS needed” are in the directory but are not placed on the map yet. Their exact positions must be supplied or verified before a pin is added.</p>';
      section.querySelector("#twendeAdminChizelaMap").insertAdjacentElement("afterend",directoryPanel);
      const listNode=directoryPanel.querySelector("#twendeAdminLocationList");
      const countsNode=directoryPanel.querySelector("#twendeAdminLocationCounts");
      const searchNode=directoryPanel.querySelector("#twendeAdminLocationSearch");
      const renderDirectory=()=>{
        const query=normaliseName(searchNode.value);
        const filtered=allNames.filter(name=>normaliseName(name).includes(query));
        listNode.innerHTML=filtered.map(name=>{
          const hasPin=mappedNames.has(normaliseName(name));
          return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 10px;border:1px solid #e4e8eb;border-radius:9px"><span style="font-weight:650;font-size:13px">'+esc(name)+'</span><span style="white-space:nowrap;font-size:11px;font-weight:750;color:'+(hasPin?'#08783d':'#946200')+'">'+(hasPin?'● On map':'○ GPS needed')+'</span></div>';
        }).join("")||'<p class="muted">No matching locations.</p>';
        countsNode.textContent=allNames.length+" listed · "+mappedLocations.length+" mapped · "+Math.max(0,allNames.length-mappedLocations.length)+" awaiting GPS";
      };
      searchNode.addEventListener("input",renderDirectory);
      renderDirectory();
      setTimeout(()=>map.invalidateSize(),150);
      status.textContent="Map loaded. "+mappedLocations.length+" coordinate-backed locations are pinned; the searchable directory lists all "+allNames.length+" locations.";
    }catch(error){
      console.warn("TWENDE Chizela admin map:",error);
      status.textContent="The Chizela map could not load. Check the internet connection and refresh the Administrator Control Centre.";
    }
  }
  if(typeof original==="function"){
    window.loadAdminDashboard=async function(){
      const previous=document.getElementById("twendeAdminChizelaMap");
      if(previous?._twendeLeafletMap){previous._twendeLeafletMap.remove();previous._twendeLeafletMap=null;}
      await original();
      if(window.twendeRoleSnapshot?.admin){await appendChizelaMap();await appendAdminControls();await appendPartnerApplications();await appendDriverPasswordRecovery();await window.twendeHomepageMedia?.renderAdminPanel?.();}
    };
  }
  window.addEventListener("load",()=>setTimeout(()=>window.loadAdminDashboard?.(),250));
})();