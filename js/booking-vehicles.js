// Populate the Book a Viewing vehicle selector from the same available inventory as the public inventory page.
(()=> {
  const select=document.querySelector('#booking-vehicle');
  if(!select || typeof loadCars!=='function') return;
  const requested=new URLSearchParams(location.search).get('vehicle')||'';
  const label=v=>[v.year,v.make,v.model,v.trim].filter(Boolean).join(' ');
  loadCars().then(cars=>{
    const available=(cars||[]).filter(v=>v.status!=='sold' && v.status!=='draft');
    const options=available.map(v=>({value:label(v),text:label(v)})).filter(v=>v.value);
    select.innerHTML='<option value="">Choose a vehicle (optional)</option>';
    options.forEach(item=>{
      const option=document.createElement('option');
      option.value=item.value;
      option.textContent=item.text;
      select.appendChild(option);
    });
    const other=document.createElement('option');
    other.value='__other__';
    other.textContent='A vehicle not listed / not sure yet';
    select.appendChild(other);
    if(requested){
      const match=options.find(item=>item.value.toLowerCase()===requested.toLowerCase());
      if(match) select.value=match.value;
      else {
        const custom=document.createElement('option');
        custom.value=requested;
        custom.textContent=requested+' (from vehicle page)';
        select.insertBefore(custom,other);
        select.value=requested;
      }
    }
    if(!options.length){
      select.options[0].textContent='No vehicles currently listed';
    }
  }).catch(error=>{
    console.error('Could not load vehicle choices:',error);
    select.options[0].textContent='Inventory unavailable — please contact us';
  });
})();