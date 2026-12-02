/* Browser-local purchasing workflow. No uploads leave this browser. */
const PurchaseCSV = (() => {
  const columns = ['purchase_id','part_number','description','supplier','quantity','unit_price','currency','unit'];
  const normalize = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const aliases = {
    purchase_id: ['purchaseid','transactionid','lineid','recordid','id'],
    part_number: ['partnumber','partno','partnum','mpn','sku','itemnumber','itemcode','materialnumber'],
    description: ['description','partdescription','itemdescription','productdescription','productname','itemname','component','partname','name'],
    supplier: ['supplier','suppliername','vendor','vendorname','manufacturer'],
    quantity: ['quantity','qty','units','orderquantity','purchasedquantity'],
    unit_price: ['unitprice','price','unitcost','costeach','priceeach','unitpriceusd','unitcostusd'],
    currency: ['currency','currencycode','ccy'], unit: ['unit','uom','unitofmeasure']
  };
  // ponytail: explicit keyword rules run locally; ambiguous descriptions remain unclassified.
  const categories = {
    ssd: /\b(ssd|solid[ -]state|nvme|hard[ -]drive|hdd|storage drive)\b/i,
    ram: /\b(ram|sodimm|so-dimm|(?:lp)?ddr[345]|memory modules?)\b/i,
    wifi: /\b(wi-?fi|wlan|wireless (card|module|adapter))\b/i,
    display: /\b(display panel|lcd|oled|screen panel)\b/i,
    camera: /\b(camera|webcam)\b/i,
    keyboard: /\b(keyboard)\b/i, trackpad: /\b(trackpad|touchpad)\b/i,
    casing: /\b(chassis|bottom cover|housing)\b/i,
    motherboard: /\b(motherboard|mainboard|system board)\b/i,
    cpu: /\b(cpu|processor|intel core|ryzen)\b/i,
    gpu: /\b(gpu|graphics card|geforce|radeon)\b/i,
    audio: /\b(speakers?|microphones?|audio assembly|audio board)\b/i,
    ports: /\b(i\/o board|daughterboard|port assembly|usb[ -]?c expansion card|usb[ -]?a expansion card|hdmi expansion card)\b/i,
    cooling: /\b(fan|heatsink|heat sink|heat pipe|cooling assembly)\b/i,
    thermal: /\b(thermal paste|thermal pad|thermal interface)\b/i,
    battery: /\b(battery)\b/i,
    charger: /\b(charger|power adapter|ac adapter)\b/i,
    cable: /\b(charging cable|usb[ -]?c cable)\b/i,
    bezel: /\b(bezel|hinge|display cable)\b/i
  };
  const labels = {ssd:'Storage drives',ram:'Memory modules',wifi:'Wireless modules',display:'Display panels',camera:'Cameras',keyboard:'Keyboards',trackpad:'Trackpads',casing:'Chassis and covers',motherboard:'Motherboards',cpu:'Processors',gpu:'Graphics assemblies',audio:'Audio assemblies',ports:'I/O boards and ports',cooling:'Cooling assemblies',thermal:'Thermal materials',battery:'Battery packs',charger:'Power adapters',cable:'Charging cables',bezel:'Bezels, hinges and display cables'};
  function specifications(description) {
    const patterns = [/\b\d+(?:\.\d+)?\s*(?:TB|GB|MB)\b/gi,/\b(?:LP)?DDR[345](?:[- ]\d{3,5})?\b/gi,/\b\d+(?:\.\d+)?\s*(?:WH|W)\b/gi,/\b(?:NVME|SATA|PCIE(?:\s*\d(?:\.\d)?)?|SODIMM|SO-DIMM)\b/gi,/\b(?:REV(?:ISION)?[ .:-]*[A-Z0-9]+)\b/gi];
    return [...new Set(patterns.flatMap(pattern => description.match(pattern) || []).map(value => value.toUpperCase().replace(/\s+/g,'')))].sort();
  }
  function comparisons(rows) {
    const groups = new Map();
    for (const r of rows) {
      if (r.status !== 'approved' || !r.component || !r.part_number || r.supplier === 'Not supplied') continue;
      const key = JSON.stringify([r.component,r.part_number.trim().toUpperCase(),r.specs]);
      if (!groups.has(key)) groups.set(key,[]);
      groups.get(key).push(r);
    }
    return [...groups].map(([key,items]) => {
      const suppliers = [...new Set(items.map(r => r.supplier))].map(name => {
        const purchases=items.filter(r=>r.supplier===name),units=purchases.reduce((n,r)=>n+r.quantity,0),spend=purchases.reduce((n,r)=>n+r.quantity*r.cents,0);
        return {name,units,spend,price:spend/units};
      }).sort((a,b)=>a.price-b.price);
      return {key,part:items[0].part_number,component:items[0].component,specs:items[0].specs,suppliers};
    }).filter(group=>group.suppliers.length>1);
  }
  function parse(text, catalog) {
    if (typeof text !== 'string' || text.length > 2000000) throw Error('Use a CSV smaller than 2 MB.');
    const records = []; let row = [], value = '', quoted = false, closed = false;
    const field = () => { row.push(value); value = ''; closed = false; };
    const record = () => { field(); if (row.some(v => v.trim())) records.push(row); row = []; };
    text = text.replace(/^\uFEFF/, '');
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"' && text[i+1] === '"') { value += '"'; i++; }
        else if (c === '"') { quoted = false; closed = true; }
        else value += c;
      } else if (c === ',') field();
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i+1] === '\n') i++; record(); }
      else if (c === '"' && !value && !closed) quoted = true;
      else { if (closed || c === '"') throw Error('Malformed CSV quoting. Export a comma-separated CSV and try again.'); value += c; }
    }
    if (quoted) throw Error('A quoted field is missing its closing quote.');
    if (value || row.length || closed) record();
    const rawHeader = records.shift()?.map(v => v.trim());
    if (!rawHeader) throw Error('Include a header row.');
    const header = rawHeader.map(h => Object.keys(aliases).find(k => aliases[k].includes(normalize(h))) || '');
    for (const key of columns) if (header.filter(h => h === key).length > 1) throw Error('More than one column could mean '+key+'. Rename or remove the duplicate column.');
    if (!header.includes('quantity') || !header.includes('unit_price') || (!header.includes('part_number') && !header.includes('description'))) throw Error('Could not recognize quantity, unit price, and a part number or description. Try headers Qty, Unit Cost, Part Number, Description, or download the sample.');
    if (!records.length || records.length > 5000) throw Error('Include between 1 and 5,000 purchase rows.');
    const ids = new Set();
    return records.map((cells, index) => {
      const fail = message => { throw Error(`Record ${index+2}: ${message}`); };
      if (cells.length !== header.length) fail('column count differs from the header.');
      const r = Object.fromEntries(header.flatMap((c,i) => c ? [[c,cells[i].trim()]] : []));
      r.defaults = [];
      for (const [key,value] of Object.entries({purchase_id:'ROW-'+(index+2),supplier:'Not supplied',currency:'USD',unit:'each',part_number:'',description:''})) {
        if (!r[key]) { r[key] = value; if (value) r.defaults.push(key+': '+value); }
      }
      if (!r.purchase_id || !r.supplier || (!r.part_number && !r.description)) fail('purchase_id, supplier, and a part number or description are required.');
      if (Object.values(r).some(v => typeof v === 'string' && v.length > 500)) fail('fields must be 500 characters or fewer.');
      if (ids.has(r.purchase_id)) fail('duplicate purchase_id: ' + r.purchase_id);
      ids.add(r.purchase_id);
      if (r.quantity.includes(',') && !/^\d{1,3}(,\d{3})+$/.test(r.quantity)) fail('invalid quantity thousands separators.');
      r.quantity = r.quantity.replace(/,/g,'');
      r.unit_price = r.unit_price.replace(/^\$\s*/, '');
      if (r.unit_price.includes(',') && !/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(r.unit_price)) fail('invalid price thousands separators.');
      r.unit_price = r.unit_price.replace(/,/g,'');
      if (!/^\d+$/.test(r.quantity) || !Number.isSafeInteger(Number(r.quantity)) || Number(r.quantity) < 1) fail('quantity must be a positive whole number.');
      if (!/^\d+(\.\d{1,2})?$/.test(r.unit_price)) fail('unit_price must be nonnegative with at most two decimal places; an optional leading $ is supported.');
      r.quantity = Number(r.quantity); r.cents = Math.round(Number(r.unit_price)*100);
      if (!Number.isSafeInteger(r.cents) || !Number.isSafeInteger(r.cents*r.quantity) || r.cents*r.quantity > 1e12) fail('extended price exceeds the supported range.');
      if (['ea','pcs','piece','pieces'].includes(r.unit.toLowerCase())) r.unit = 'each';
      if (r.currency.toUpperCase() !== 'USD' || r.unit.toLowerCase() !== 'each') fail('this version supports USD and each only.');
      r.currency = 'USD'; r.unit = 'each'; r.sourceRecord = index+2;
      const exact = Object.entries(catalog).find(([,p]) => p.id.toLowerCase() === r.part_number.toLowerCase());
      const names = Object.entries(catalog).filter(([,p]) => normalize(p.name) === normalize(r.description));
      const accessory = /\b(brackets?|adhesives?|screws?|fasteners?|stickers?|mounting)\b/i.test(r.description) || (/\bcables?\b/i.test(r.description) && !categories.cable.test(r.description) && !categories.bezel.test(r.description));
      const hits = accessory ? [] : Object.keys(categories).filter(k => catalog[k] && categories[k].test(r.description));
      const category = hits.length === 1 ? hits[0] : '';
      r.candidate = exact?.[0] || (names.length === 1 ? names[0][0] : category);
      r.method = exact ? 'Exact catalog part number' : r.candidate ? 'Automatic component category; different specifications may apply' : hits.length > 1 ? 'Ambiguous component categories; review required' : 'Unrecognized part; retained for review';
      r.component = r.candidate; r.status = 'pending';
      r.specs = specifications(r.description);
      r.explanation = exact ? 'Part number equals catalog ID '+exact[1].id : r.candidate ? 'Description matched '+(categories[r.candidate]?.exec(r.description)?.[0] || catalog[r.candidate].name) : accessory ? 'Accessory terms detected; not treated as the main component' : hits.length>1 ? 'Conflicting categories: '+hits.map(k=>labels[k]).join(', ') : 'No supported category term was found';
      return r;
    });
  }
  function summary(rows) {
    const approved = rows.filter(r => r.status === 'approved' && r.component);
    const cents = list => list.reduce((sum,r) => sum+r.cents*r.quantity, 0);
    return {total: cents(rows), approved: cents(approved), held: cents(rows)-cents(approved), count: approved.length};
  }
  function exportCSV(rows, catalog) {
    // Prevent user-controlled cells from becoming spreadsheet formulas.
    const cell = value => '"' + String(value ?? '').replace(/^[\s]*[=+@-]/, "'$&").replace(/"/g, '""') + '"';
    return [['purchase_id','part_number','description','supplier','quantity','unit_price','currency','unit','status','component_id','match_method','source_record','import_defaults','specifications','match_explanation'],
      ...rows.map(r => [r.purchase_id,r.part_number,r.description,r.supplier,r.quantity,(r.cents/100).toFixed(2),'USD','each',r.status,catalog[r.component]?.id || '',r.method,r.sourceRecord,r.defaults.join('; '),r.specs.join('; '),r.explanation])]
      .map(row => row.map(cell).join(',')).join('\r\n');
  }
  return {parse, summary, exportCSV, labels, specifications, comparisons};
})();
if (typeof module !== 'undefined') module.exports = PurchaseCSV;
if (typeof document !== 'undefined') (() => {
  const storageKey = 'partlens-projects-v2';
  let projects = [], activeProject = '', projectScenarios = [], dataMode = 'uploaded';
  let rows = [], originalCSV = '', filename = '', saveWarning = '', page = 0;
  const pageSize = 50;
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const usd = cents => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
  const screen = document.createElement('div'); screen.id = 'purchases'; screen.className = 'view'; screen.hidden = true;
  document.querySelector('footer').before(screen);
  const nav = document.createElement('button'); nav.dataset.view = 'purchases';
  nav.innerHTML = uiIcon('M12 16V3M7 8l5-5 5 5M4 14v7h16v-7') + '<span>Upload purchases</span>'; document.querySelector('nav').append(nav);
  const previousShowView = showView;
  const mode = document.createElement('select'); mode.id='purchase-data-mode'; mode.setAttribute('aria-label','Data source');
  mode.innerHTML='<option value="uploaded">Uploaded project data</option><option value="demo">Synthetic demo data</option>';
  document.querySelector('header').append(mode);
  function syncSource(view) {
    const uploaded=dataMode==='uploaded' && view!=='planner';
    document.querySelector('header .demo').textContent=uploaded?'UPLOADED PROJECT · '+(projects.find(p=>p.id===activeProject)?.name || 'New project'):'SYNTHETIC DEMO DATA';
    document.querySelector('footer span').textContent=uploaded?'Browser-local purchasing data. Illustrative laptop geometry. No compatibility or realized savings claims.':'Fictional manufacturer. Synthetic transactions and scenarios.';
    document.querySelector('#reset').hidden=uploaded;
    document.querySelector('#pending').textContent=uploaded?String(rows.filter(r=>r.status==='pending').length):String(reviewQueue.filter(r=>['suggested','needs-info'].includes(r.status)).length);
    document.querySelector('.footprint').hidden=uploaded;
  }
  showView = function(view) {
    if(view==='purchases' && dataMode!=='uploaded'){dataMode='uploaded';mode.value=dataMode;persist();}
    if(view==='review' && dataMode==='uploaded') view='purchases';
    syncSource(view);
    if (view==='purchases' || (dataMode==='uploaded' && ['suppliers','scenario'].includes(view))) {
      document.querySelectorAll('.view').forEach(v => v.hidden = v.id!==view);
      document.querySelectorAll('nav [data-view]').forEach(b => b.classList.toggle('active',b.dataset.view===view));
      document.querySelector('.tabs').hidden=true;
      document.querySelector('#breadcrumb').textContent=view==='purchases'?'Uploaded purchases':view==='suppliers'?'Project suppliers':'Project sourcing scenario';
      document.querySelector('#title').textContent=view==='purchases'?'Review your purchasing data':view==='suppliers'?'Follow your purchasing evidence':'Compare the same part across suppliers';
      document.querySelector('#subtitle').textContent='Active project data · USD / each · browser-local storage';
      if(view==='purchases') renderPurchases();
      if(view==='suppliers') renderProjectSuppliers();
      if(view==='scenario') renderProjectScenario();
      window.scrollTo({top:0}); return;
    }
    previousShowView(view);
    if(view==='explore') render();
    if(view==='planner' && dataMode==='uploaded') document.querySelector('#subtitle').textContent='Synthetic configuration planner. Switch back to Product explorer for your uploaded purchases.';
  };
  mode.onchange=()=>{dataMode=mode.value;persist();showView('explore');};
  nav.onclick = () => showView('purchases');
  const previousRender = render;
  const demoMetrics = document.querySelector('#explore .metrics').innerHTML;
  render = function() {
    document.querySelector('#explore .metrics').innerHTML=demoMetrics;
    previousRender();
    if(dataMode!=='uploaded') return;
    const selected=rows.filter(r=>r.component===part),approved=selected.filter(r=>r.status==='approved');
    const totals=PurchaseCSV.summary(selected),units=approved.reduce((n,r)=>n+r.quantity,0),all=PurchaseCSV.summary(rows);
    document.querySelector('.tabs').hidden=true;
    document.querySelector('.footprint').hidden=true;
    document.querySelector('#explore .metrics').innerHTML=`<article><span>Project source spend</span><strong>${usd(all.total)}</strong><small>${rows.length} source rows</small></article><article><span>Approved spend</span><strong>${usd(all.approved)}</strong><small>${all.count} approved rows</small></article><article><span>Held out of comparisons</span><strong>${usd(all.held)}</strong><small>Pending, rejected or unclassified</small></article>`;
    document.querySelector('#detail').innerHTML=`<div class="eyebrow">UPLOADED PROJECT DATA</div><h2>${esc(PurchaseCSV.labels[part])}</h2><p>Illustrative component position. Uploaded items retain their own specifications and identifiers.</p><div class="actualstats"><div><small>SOURCE SPEND</small><strong>${usd(totals.total)}</strong></div><div><small>APPROVED SPEND</small><strong>${usd(totals.approved)}</strong></div><div><small>APPROVED UNITS</small><strong>${units}</strong></div><div><small>UPLOADED ROWS</small><strong>${selected.length}</strong></div></div><h3>Distinct parts and specifications</h3>${selected.length ? [...new Set(selected.map(r=>r.part_number+' · '+r.specs.join(', ')))].slice(0,50).map(text=>`<p>${esc(text || 'Unspecified part')}</p>`).join(''):'<p>No uploaded purchases in this category.</p>'}<p>Prices below use approved purchases only. Different specifications are kept separate.</p>${approved.slice(0,20).map(r=>`<div class="costrow"><span>${esc(r.part_number || r.description)}<small>${esc(r.supplier)} · ${esc(r.specs.join(', '))}</small></span><strong>${usd(r.cents)} / each</strong></div>`).join('')}<button class="primary" id="open-uploaded">Review source records</button>`;
    document.querySelector('#open-uploaded').onclick=()=>showView('purchases');
    document.querySelectorAll('#assemblycatalog small').forEach(el=>el.hidden=true);
    document.querySelector('#modeltitle').innerHTML='Laptop component map <span>Illustrative geometry</span>';
    document.querySelector('#pending').textContent=String(rows.filter(r=>r.status==='pending').length);
    document.querySelector('#partstable').innerHTML=`<table><thead><tr><th>Uploaded part</th><th>Category</th><th>Specifications</th><th>Status</th></tr></thead><tbody>${rows.slice(0,50).map(r=>`<tr><td>${esc(r.part_number||r.description)}</td><td>${esc(PurchaseCSV.labels[r.component]||'Unclassified')}</td><td>${esc(r.specs.join(', '))}</td><td>${esc(r.status)}</td></tr>`).join('')}</tbody></table><p>Showing up to 50 project rows. Open Upload purchases for all records.</p>`;
  };
  function projectSnapshot() {
    return {csv:originalCSV,filename,decisions:rows.map(r=>({id:r.purchase_id,status:r.status,component:r.component})),scenarios:projectScenarios};
  }
  function persist() {
    const current=projects.find(p=>p.id===activeProject); if(current) Object.assign(current,projectSnapshot());
    try { localStorage.setItem(storageKey,JSON.stringify({projects,activeProject,dataMode}));saveWarning=''; }
    catch {saveWarning='Browser storage is unavailable or full. Export your results before closing this page.';}
  }
  function restore(project) {
    const parsed=project.csv?PurchaseCSV.parse(project.csv,parts):[];
    const decisions=new Map((project.decisions||[]).map(d=>[d.id,d]));
    parsed.forEach(r=>{const d=decisions.get(r.purchase_id);if(d && ['pending','approved','rejected'].includes(d.status) && (!d.component || Object.hasOwn(parts,d.component))){r.component=d.component;r.status=d.status==='approved'&&!d.component?'pending':d.status;if(r.component!==r.candidate){r.method='Manual category selection';r.explanation='Category selected by the reviewer';}}});
    rows=parsed;originalCSV=project.csv||'';filename=project.filename||'';projectScenarios=project.scenarios||[];activeProject=project.id;page=0;
  }
  try {
    const saved=JSON.parse(localStorage.getItem(storageKey)||'null');
    if(saved?.projects?.length){projects=saved.projects;restore(projects.find(p=>p.id===saved.activeProject)||projects[0]);dataMode=saved.dataMode==='demo'?'demo':'uploaded';}
    else {const legacy=JSON.parse(localStorage.getItem('partlens-purchases-v1')||'null');const first={id:crypto.randomUUID(),name:'Laptop project',...(legacy||{})};projects=[first];restore(first);}
  } catch {saveWarning='Saved project could not be restored. Import the CSV again.';projects=[{id:crypto.randomUUID(),name:'Laptop project'}];activeProject=projects[0].id;}
  mode.value=dataMode;
  function download(name,text) {
    const url = URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));
    const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url),1000);
  }
  function comparisonTable(groups) {
    return groups.length?`<div class="tablescroll"><table><thead><tr><th>Uploaded part number / specifications</th><th>Supplier</th><th>Approved units</th><th>Weighted price</th></tr></thead><tbody>${groups.flatMap(g=>g.suppliers.map(s=>`<tr><td>${esc(g.part)}<small>${esc(g.specs.join(', ') || 'No specifications supplied')}</small></td><td>${esc(s.name)}</td><td>${s.units}</td><td>${usd(s.price)}</td></tr>`)).join('')}</tbody></table></div>`:'<p>No eligible supplier comparisons yet. Approve purchases with the same uploaded part number and specification signature from at least two suppliers.</p>';
  }
  function renderProjectSuppliers() {
    const groups=PurchaseCSV.comparisons(rows),names=[...new Set(rows.map(r=>r.supplier))];
    document.querySelector('#suppliers').innerHTML=`<article class="card uploadcard"><h2>Suppliers in your project</h2><p>Source spend includes every row. Approved spend excludes pending and rejected records.</p><div class="tablescroll"><table><thead><tr><th>Supplier</th><th>Source rows</th><th>Source spend</th><th>Approved spend</th><th>Held out</th></tr></thead><tbody>${names.map(name=>{const items=rows.filter(r=>r.supplier===name),s=PurchaseCSV.summary(items);return `<tr><td>${esc(name)}</td><td>${items.length}</td><td>${usd(s.total)}</td><td>${usd(s.approved)}</td><td>${usd(s.held)}</td></tr>`;}).join('')||'<tr><td colspan="5">Upload a purchasing CSV to see suppliers.</td></tr>'}</tbody></table></div></article><article class="card uploadcard"><h2>Same-part supplier comparisons</h2><p>Only approved rows with the same supplied part number, category and extracted specifications are grouped. Supplier part numbers may differ from manufacturer IDs; verify identity before acting.</p>${comparisonTable(groups)}<p class="notice">USD / each only. Historical purchase prices do not establish current availability, contract terms, dates, capacity or compatibility.</p></article>`;
  }
  function renderProjectScenario() {
    const groups=PurchaseCSV.comparisons(rows);
    document.querySelector('#scenario').innerHTML=`<article class="card uploadcard"><h2>Sourcing scenario from approved purchases</h2><p>Compare historical weighted prices for the same supplied part number and extracted specifications. Future price availability and supplier qualification require confirmation.</p>${groups.length?`<label>Part to compare<select id="project-scenario-part">${groups.map((g,i)=>`<option value="${i}">${esc(g.part)} · ${esc(g.specs.join(', ') || 'Specifications unknown')}</option>`).join('')}</select></label><label>Current supplier<select id="project-current-supplier"></select></label><label>Alternative supplier<select id="project-proposed-supplier"></select></label><label>Planned eligible future units<input id="project-scenario-volume" type="number" min="1" max="1000000" step="1" value="1000"></label><label>Scenario name<input id="project-scenario-name" maxlength="100" placeholder="Supplier price review"></label><div id="project-scenario-result" role="status"></div><button class="primary" id="project-save-scenario">Save scenario to project</button>`:'<p>No eligible same-part supplier comparisons. Upload and approve matching part numbers from two suppliers first.</p>'}</article><article class="card uploadcard"><h2>Saved project scenarios</h2><p>Saved snapshots preserve the assumptions at the time of saving. Recheck approvals and current supplier quotes before acting.</p><div id="project-saved-scenarios"></div></article>`;
    const saved=()=>{document.querySelector('#project-saved-scenarios').innerHTML=(saveWarning?`<p role="status">${esc(saveWarning)}</p>`:'')+projectScenarios.map(s=>`<div class="auditrow"><strong>${esc(s.name)}</strong><span>${esc(s.part)} · ${s.units} units</span><span>${esc(s.current)} → ${esc(s.alternative)} · ${usd(s.gap)} conditional price gap</span><small>${esc(new Date(s.at).toLocaleString('en-US',{timeZone:'America/Chicago'}))} Central · saved assumption snapshot</small></div>`).join('')||'<p>No saved scenarios in this project.</p>';}; saved();
    if(!groups.length)return;
    let currentScenario=null;
    function compute() {
      const group=groups[Number(document.querySelector('#project-scenario-part').value)],a=group.suppliers[Number(document.querySelector('#project-current-supplier').value)],b=group.suppliers[Number(document.querySelector('#project-proposed-supplier').value)],units=Number(document.querySelector('#project-scenario-volume').value);
      currentScenario=null;
      if(!a||!b||a===b||!Number.isSafeInteger(units)||units<1||units>1000000){document.querySelector('#project-scenario-result').textContent='Choose different suppliers and a whole quantity between 1 and 1,000,000.';document.querySelector('#project-save-scenario').disabled=true;return;}
      const gap=Math.round((a.price-b.price)*units);
      currentScenario={part:group.part,specs:group.specs,current:a.name,alternative:b.name,currentPrice:a.price,alternativePrice:b.price,units,gap};
      document.querySelector('#project-scenario-result').innerHTML=`<div class="actualstats"><div><small>CURRENT HISTORICAL PRICE</small><strong>${usd(a.price)}</strong></div><div><small>ALTERNATIVE HISTORICAL PRICE</small><strong>${usd(b.price)}</strong></div><div><small>${gap>=0?'CONDITIONAL COST REDUCTION':'CONDITIONAL COST INCREASE'}</small><strong>${usd(Math.abs(gap))}</strong></div></div><p>Weighted price difference × ${units} future units. Historical prices may not be attainable. This is not realized savings.</p>`;
      document.querySelector('#project-save-scenario').disabled=false;
    }
    function selectPartGroup() {
      const group=groups[Number(document.querySelector('#project-scenario-part').value)];
      const options=group.suppliers.map((s,i)=>`<option value="${i}">${esc(s.name)} · ${usd(s.price)} / each</option>`).join('');
      document.querySelector('#project-current-supplier').innerHTML=options;document.querySelector('#project-current-supplier').value=String(group.suppliers.length-1);
      document.querySelector('#project-proposed-supplier').innerHTML=options;compute();
    }
    document.querySelector('#project-scenario-part').onchange=selectPartGroup;
    for(const id of ['project-current-supplier','project-proposed-supplier','project-scenario-volume']) document.querySelector('#'+id).oninput=compute;
    document.querySelector('#project-save-scenario').onclick=()=>{compute();if(!currentScenario)return;projectScenarios.push({...currentScenario,name:document.querySelector('#project-scenario-name').value.trim()||'Supplier price review',at:new Date().toISOString()});persist();saved();};
    selectPartGroup();
  }

  function renderPurchases() {
    const s = PurchaseCSV.summary(rows);
    const approved = rows.filter(r => r.status === 'approved' && r.component);
    screen.innerHTML = `<article class="card uploadcard"><div class="uploadtools"><label>Saved project<select id="project-select">${projects.map(p=>`<option value="${esc(p.id)}" ${p.id===activeProject?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label><label>Project name<input id="project-name" maxlength="80" value="${esc(projects.find(p=>p.id===activeProject)?.name)}"></label><button id="rename-project">Save name</button><button id="new-project">New project</button></div><div class="eyebrow">PURCHASING CSV</div><h2>Start with a small file</h2><p>Upload your own CSV. Common column names and laptop component descriptions are recognized automatically. Imports replace this upload workspace after validation. Existing demo records remain separate.</p><div class="uploadtools"><a class="outline" href="sample-purchases.csv" download>Download sample CSV</a><button class="outline" id="load-sample">Try sample data</button><button class="outline" id="load-sourcing-sample">Try supplier comparison sample</button><a class="outline" href="sample-flexible-purchases.csv" download>Download alternate-format sample</a><a class="outline" href="sample-sourcing-project.csv" download>Download supplier comparison sample</a><label for="purchase-file">Choose purchasing CSV<input type="file" id="purchase-file" accept=".csv,text/csv" aria-describedby="upload-help"></label></div><p id="upload-help">Up to 2 MB / 5,000 rows. Quantity and unit price required. Missing currency / unit default to USD / each; missing IDs are generated. Automatic categories are suggestions, not exact identities. Files stay in this browser.</p><p id="upload-message" role="status" tabindex="-1">${esc(saveWarning)}</p></article>
      ${rows.length ? `<div class="reconmetrics"><article><small>SOURCE SPEND</small><strong>${usd(s.total)}</strong><span>${rows.length} rows · ${esc(filename)}</span></article><article><small>APPROVED SPEND</small><strong>${usd(s.approved)}</strong><span>${s.count} approved rows</span></article><article><small>HELD OUT</small><strong>${usd(s.held)}</strong><span>Pending and rejected rows</span></article><article><small>AUTO-CATEGORIZED</small><strong>${rows.filter(r => r.candidate).length}</strong><span>Review category suggestions</span></article></div>
      <article class="card uploadcard"><div class="cardhead"><h2>Review imported rows</h2><div class="uploadtools"><button class="outline" id="export-purchases">Export reviewed CSV</button><button class="outline" id="clear-purchases">Clear upload</button></div></div><p>Check the suggested component category, then approve or reject each row. Select a component manually for unmatched records. Approval does not establish engineering compatibility.</p><div class="tablescroll"><table><thead><tr><th>Purchase / source</th><th>Supplier</th><th>Quantity / price</th><th>Component match</th><th>Status / decision</th></tr></thead><tbody>${rows.slice(page*pageSize,(page+1)*pageSize).map((r,offset) => { const i=page*pageSize+offset; return `<tr><td>${esc(r.purchase_id)}<small>${esc(r.part_number || r.description)}</small><small>${esc(r.description)}</small><small>CSV record ${r.sourceRecord}</small></td><td>${esc(r.supplier)}</td><td>${r.quantity} × ${usd(r.cents)}<small>${usd(r.cents*r.quantity)}</small></td><td><label class="sr-only" for="match-${i}">Component for ${esc(r.purchase_id)}</label><select id="match-${i}" data-match="${i}"><option value="">Choose component</option>${Object.entries(parts).map(([k,p]) => `<option value="${k}" ${r.component === k ? 'selected' : ''}>${esc(PurchaseCSV.labels[k] || p.name)}</option>`).join('')}</select><small>${esc(r.method)}</small><small>${esc(r.explanation)}</small><small>${esc(r.specs.join(', ') || 'Specifications not supplied')}</small><small>${esc(r.defaults.join('; '))}</small></td><td><strong>${esc(r.status)}</strong><div class="uploadtools"><button data-approve="${i}" ${!r.component || r.status === 'approved' ? 'disabled' : ''}>Approve</button><button data-reject="${i}" ${r.status === 'rejected' ? 'disabled' : ''}>Reject</button><button data-revoke="${i}" ${r.status === 'pending' ? 'disabled' : ''}>Reset</button></div></td></tr>`; }).join('')}</tbody></table></div><div class="uploadtools"><button id="previous-upload-page" ${page===0?'disabled':''}>Previous rows</button><span>${page*pageSize+1}–${Math.min((page+1)*pageSize,rows.length)} of ${rows.length}</span><button id="next-upload-page" ${(page+1)*pageSize>=rows.length?'disabled':''}>Next rows</button></div></article>
      <article class="card uploadcard"><h2>Automatically organized purchases</h2><p>Upload categories appear immediately. Different models, capacities and revisions stay separate purchase records. Categorized spend includes unapproved suggestions.</p><div class="tablescroll"><table><thead><tr><th>Component category</th><th>Rows</th><th>Source spend</th></tr></thead><tbody>${[...new Set(rows.map(r => r.component))].map(k => { const group = rows.filter(r => r.component === k); return `<tr><td>${k ? `<button class="textbutton" data-inspect="${k}">${esc(PurchaseCSV.labels[k] || parts[k].name)} · category</button>` : 'Unclassified — retained for review'}</td><td>${group.length}</td><td>${usd(group.reduce((n,r) => n+r.quantity*r.cents,0))}</td></tr>`; }).join('')}</tbody></table></div></article>
      <article class="card uploadcard"><h2>Approved spend by component</h2><p>Weighted unit price = approved extended spend ÷ approved units. These totals use uploaded rows only.</p>${approved.length ? `<div class="tablescroll"><table><thead><tr><th>Component</th><th>Units</th><th>Spend</th><th>Weighted unit price</th></tr></thead><tbody>${[...new Set(approved.map(r => r.component))].map(k => { const group = approved.filter(r => r.component === k), quantity = group.reduce((n,r) => n+r.quantity,0), spend = group.reduce((n,r) => n+r.quantity*r.cents,0); return `<tr><td><button class="textbutton" data-inspect="${k}">${esc(PurchaseCSV.labels[k] || parts[k].name)}</button></td><td>${quantity}</td><td>${usd(spend)}</td><td>${usd(spend/quantity)}</td></tr>`; }).join('')}</tbody></table></div>` : '<p>No approved purchases yet. Approve a reviewed identity above to include its spend.</p>'}<p class="notice">Component links, supplier intelligence and sourcing scenarios use this project. The configuration planner remains a separate synthetic demo.</p></article>` : '<article class="card uploadcard"><h2>No purchases imported yet</h2><p>The sample contains six fictional purchases: four exact part-number matches, one name suggestion, and one unmatched cable. No row is automatically approved.</p></article>'}`;
    screen.querySelector('#project-select').onchange=e=>{persist();try{restore(projects.find(p=>p.id===e.target.value));persist();renderPurchases();syncSource('purchases');}catch(err){screen.querySelector('#upload-message').textContent=err.message;}};
    screen.querySelector('#rename-project').onclick=()=>{const name=screen.querySelector('#project-name').value.trim();if(!name)return;projects.find(p=>p.id===activeProject).name=name;persist();renderPurchases();syncSource('purchases');};
    screen.querySelector('#new-project').onclick=()=>{persist();const project={id:crypto.randomUUID(),name:'Laptop project '+(projects.length+1)};projects.push(project);restore(project);dataMode='uploaded';mode.value=dataMode;persist();renderPurchases();syncSource('purchases');};
    const message = text => { const el = screen.querySelector('#upload-message'); el.textContent = text; el.focus(); };
    async function importCSV(text,name) {
      try {
        const parsed = PurchaseCSV.parse(text,parts);
        if (rows.length && !window.confirm('Replace this project’s uploaded rows, review decisions and saved scenarios?')) return;
        rows = parsed; page = 0; originalCSV = text; filename = name; projectScenarios=[]; dataMode='uploaded';mode.value=dataMode; persist(); renderPurchases();syncSource('purchases');
        screen.querySelector('#upload-message').textContent = saveWarning || `Imported ${rows.length} rows. Component categories were detected automatically. Review suggestions and disclosed defaults below.`;
      } catch(e) { message(e.message); }
    }
    screen.querySelector('#purchase-file').onchange = async e => {
      const file = e.target.files[0]; if (!file) return;
      if (file.size > 2000000) { message('Use a CSV smaller than 2 MB.'); e.target.value = ''; return; }
      try { await importCSV(await file.text(),file.name); } catch { message('Could not read the file. Choose a CSV and try again.'); }
      e.target.value = '';
    };
    for (const [id,path] of [['load-sample','sample-purchases.csv'],['load-sourcing-sample','sample-sourcing-project.csv']]) screen.querySelector('#'+id).onclick = async () => {
      try { const response = await fetch(path); if (!response.ok) throw Error(); await importCSV(await response.text(),path+' (fictional)'); }
      catch { message('Could not load the sample. Download it and choose the CSV file above.'); }
    };
    if (!rows.length) return;
    screen.querySelector('#previous-upload-page').onclick = () => { page--; renderPurchases(); };
    screen.querySelector('#next-upload-page').onclick = () => { page++; renderPurchases(); };
    screen.querySelector('#export-purchases').onclick = () => download('partlens-reviewed-purchases.csv',PurchaseCSV.exportCSV(rows,parts));
    screen.querySelector('#clear-purchases').onclick = () => {
      if (!window.confirm('Clear this project’s uploaded purchases, review decisions and saved scenarios? Download an export first if needed.')) return;
      rows = []; page = 0; originalCSV = ''; filename = ''; projectScenarios=[]; persist(); renderPurchases();
    };
    screen.querySelectorAll('[data-match]').forEach(el => el.onchange = () => { const r = rows[Number(el.dataset.match)]; r.component = el.value; r.status = 'pending'; r.explanation='Category selected by the reviewer'; r.method = r.component === r.candidate ? (r.candidate ? 'Original suggested match' : 'No supported match') : 'Manual component selection; verify identity'; persist(); renderPurchases(); });
    for (const [attribute,status] of [['approve','approved'],['reject','rejected'],['revoke','pending']]) screen.querySelectorAll(`[data-${attribute}]`).forEach(el => el.onclick = () => { const r = rows[Number(el.dataset[attribute])]; if (status === 'approved' && !r.component) return; r.status = status; persist(); renderPurchases(); });
    screen.querySelectorAll('[data-inspect]').forEach(el => el.onclick = () => { showView('explore'); selectPart(el.dataset.inspect); });
  }
  syncSource('explore');render();
})();
