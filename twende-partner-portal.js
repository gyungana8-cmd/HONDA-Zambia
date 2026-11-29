/* TWENDE partner onboarding panel. Keeps the existing passenger and marketplace flows intact. */
(()=> {
 const db=window.twendeDb;
 if(!db)return;
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const toast=m=>{if(typeof window.twendeToast==="function")window.twendeToast(m);else{const t=document.getElementById("toast");if(t){t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),4500);}}};
 async function renderDriverApplication(){
  const host=document.getElementById("driverDashboard");
  if(!host||!window.twendeRoleSnapshot?.signedIn||window.twendeRoleSnapshot.guest||window.twendeRoleSnapshot.activePortal!=="driver")return;
  if(host.querySelector("#twendeDriverApplicationStatus"))return;
  const {data:access,error:accessError}=await db.rpc("twende_get_partner_access");
  if(!host.isConnected||window.twendeRoleSnapshot?.activePortal!=="driver"||host.querySelector("#twendeDriverApplicationStatus"))return;
  const item=(access||[]).find(x=>x.partner_type==="driver");
  const panel=document.createElement("section");panel.id="twendeDriverApplicationStatus";panel.className="dash-card";
  if(accessError){
   panel.innerHTML='<h3>Rider / driver application</h3><p class="muted">Partner registration setup is pending. Ask the Primary Administrator to apply the partner lifecycle database migration.</p>';
  }else if(item){
   panel.innerHTML='<h3>Rider / driver application</h3><p>Vehicle categories: <strong>'+esc((item.vehicle_types||[]).join(", ")||"Not specified")+'</strong></p><p>Application status: <strong>'+esc(item.application_status||"pending")+'</strong> • Account status: <strong>'+esc(item.account_status||"pending")+'</strong></p><p class="muted">You can go online after your driver application and vehicle have been approved.</p>';
  }else{
   panel.innerHTML='<h3>Apply to become a TWENDE rider</h3><p class="muted">Tell us which vehicle you will use. You may select a car, motorcycle or both. Your application must be approved before you can go online.</p><form id="twendeDriverApplicationForm" class="twende-partner-application"><label><input type="checkbox" name="driverVehicleType" value="car"> I have a car taxi</label><label><input type="checkbox" name="driverVehicleType" value="motorcycle"> I have a motorcycle taxi</label><button class="btn btn-red" type="submit">Submit rider application</button></form>';
   panel.addEventListener("submit",async e=>{
    if(e.target.id!=="twendeDriverApplicationForm")return;
    e.preventDefault();
    const types=[...e.target.querySelectorAll('input[name="driverVehicleType"]:checked')].map(x=>x.value);
    if(!types.length){toast("Select car taxi, motorcycle taxi or both.");return;}
    const b=e.submitter;b.disabled=true;
    const {error}=await db.rpc("twende_submit_partner_application",{p_partner_type:"driver",p_vehicle_types:types});
    b.disabled=false;
    if(error){toast("Rider application failed: "+error.message);return;}
    toast("Rider application submitted for review.");
    panel.remove();await renderDriverApplication();
   });
  }
  host.appendChild(panel);
 }
 async function renderOwnerApplication(){
  const snap=window.twendeRoleSnapshot||{};
  if(snap.guest||!snap.signedIn||!["driver","owner"].includes(snap.activePortal))return;
  // Applicants without owner approval see the application form inside their
  // current driver dashboard. Approved owners see their status in the owner portal.
  const host=document.getElementById(snap.activePortal==="owner"?"dashboardContent":"driverDashboard");
  if(!host)return;
  if(host.querySelector("#twendeOwnerTaxiApplication"))return;
  const {data:access,error}=await db.rpc("twende_get_partner_access");
  const item=(access||[]).find(x=>x.partner_type==="vehicle_owner");
  const panel=document.createElement("section");panel.id="twendeOwnerTaxiApplication";panel.className="dash-card";
  if(error){
   panel.innerHTML='<h3>TWENDE taxi vehicle-owner registration</h3><p class="muted">Partner registration setup is pending. The database migration must be applied before submitting an application.</p>';
  }else if(item){
   panel.innerHTML='<h3>TWENDE taxi vehicle-owner application</h3><p>Vehicle categories: '+esc((item.vehicle_types||[]).join(", "))+'</p><p>Application: <strong>'+esc(item.application_status)+'</strong> • Account: <strong>'+esc(item.account_status)+'</strong></p><p class="muted">After approval, the fleet registration and driver-assignment tools will be made available in this portal.</p>';
  }else{
   panel.innerHTML='<h3>Register as a TWENDE taxi vehicle owner</h3><p class="muted">Apply to operate car taxis, motorcycle taxis or both. Your account will remain pending until an administrator reviews it.</p><form id="twendeOwnerTaxiApplicationForm"><label><input type="checkbox" name="ownerVehicleType" value="car"> Car taxi</label><label><input type="checkbox" name="ownerVehicleType" value="motorcycle"> Motorcycle taxi</label><button class="btn btn-red" type="submit">Submit owner application</button></form>';
   panel.addEventListener("submit",async e=>{
    if(e.target.id!=="twendeOwnerTaxiApplicationForm")return;
    e.preventDefault();
    const types=[...e.target.querySelectorAll('input[name="ownerVehicleType"]:checked')].map(x=>x.value);
    if(!types.length){toast("Select car taxi, motorcycle taxi or both.");return;}
    const b=e.submitter;b.disabled=true;
    const {error}=await db.rpc("twende_submit_partner_application",{p_partner_type:"vehicle_owner",p_vehicle_types:types});
    b.disabled=false;
    if(error){toast("Owner application failed: "+error.message);return;}
    toast("Vehicle-owner application submitted for review.");
    panel.remove();await renderOwnerApplication();
   });
  }
  host.appendChild(panel);
 }
 const originalDriver=window.loadDriverDashboard;
 if(typeof originalDriver==="function"){
  window.loadDriverDashboard=async function(){await originalDriver();await renderDriverApplication();await renderOwnerApplication();};
 }
 const originalDashboard=window.loadDashboard;
 if(typeof originalDashboard==="function"){
  window.loadDashboard=async function(){await originalDashboard();await renderOwnerApplication();};
 }
 window.addEventListener("load",()=>setTimeout(()=>{
  if(window.twendeRoleSnapshot?.activePortal==="driver"){renderDriverApplication();renderOwnerApplication();}
  if(window.twendeRoleSnapshot?.activePortal==="owner")renderOwnerApplication();
 },500));
})();