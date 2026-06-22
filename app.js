// ═══════════════════════════════════════════
//  STATE
// ═══════════════════════════════════════════
const MIN_YEAR = 2027, MAX_YEAR = 2050;
let currentYear = 2027;
let dynastyData = {};
let sortState = { roster: { col: 'ovr', dir: -1 }, recruits: { col: 'natRank', dir: 1 }, portal: { col: 'natRank', dir: 1 } };
let filterState = { roster: { pos: 'ALL', search: '' }, recruits: { status: 'ALL', pos: 'ALL', type: 'ALL', search: '' } };
let activeSchool = 'ALL';

function getYD(y) {
  if (!dynastyData[y]) dynastyData[y] = {
    record:'0-0', rank:'--', confRecord:'0-0', ovr:'--', streak:'--', recruitRank:'--',
    teamName:null, teamConference:null,
    ppg:'0.0', yardspg:'0.0', defppg:'0.0',
    ppgRank:'National Rank: --', yardspgRank:'National Rank: --', defppgRank:'National Rank: --',
    seasonNotes:'', recruitingNotes:'',
    schedule:[], roster:[], recruits:[], portalRecruits:[], awards:[], photos:[],
    stats: defaultStats()
  };
  return dynastyData[y];
}

function defaultStats() {
  return [
    { cat:'Offense', rows:[{label:'Points/Game',val:'0.0',rank:''},{label:'Total Yards/Game',val:'0',rank:''},{label:'Pass Yards/Game',val:'0.0',rank:''},{label:'Rush Yards/Game',val:'0.0',rank:''},{label:'3rd Down %',val:'0.0%',rank:''},{label:'Red Zone %',val:'0.0%',rank:''}]},
    { cat:'Defense', rows:[{label:'Points Allowed/Game',val:'0.0',rank:''},{label:'Yards Allowed/Game',val:'0',rank:''},{label:'Sacks',val:'0',rank:''},{label:'Turnovers Forced',val:'0',rank:''},{label:'Opp 3rd Down %',val:'0.0%',rank:''}]},
    { cat:'Special Teams', rows:[{label:'FG %',val:'0.0%',rank:''},{label:'Punt Average',val:'0.0',rank:''},{label:'KO Return Avg',val:'0.0',rank:''}]}
  ];
}

const CLASS_NEXT = {'HS':'FR','TR (FR)':'SO','TR (SO)':'JR','TR (JR)':'SR','TR (SR)':'GR','FR':'SO','SO':'JR','JR':'SR','SR':'GR','GR':'GRADUATED'};
const POS_GROUPS = { OL:['OT','LT','RT','OG','LG','RG','C','OL'], DL:['DE','DT','DL','LEDG','REDG'], DB:['CB','S','FS','SS'], LB:['LB','MLB','MIKE','WILL','SAM','OLB'], RB:['RB','HB'], ATH:['ATH','K','P','LS'] };

// ═══════════════════════════════════════════
//  YEAR
// ═══════════════════════════════════════════
function buildYearDropdown() {
  const dd = document.getElementById('year-dropdown'); dd.innerHTML = '';
  for (let y = MIN_YEAR; y <= MAX_YEAR; y++) {
    const d = document.createElement('div');
    d.className = 'year-option' + (y === currentYear ? ' active' : '') + (dynastyData[y] ? ' has-data' : '');
    d.textContent = y;
    d.onclick = () => { setYear(y); toggleYearDropdown(); };
    dd.appendChild(d);
  }
}
function toggleYearDropdown() {
  const dd = document.getElementById('year-dropdown');
  dd.classList.toggle('hidden');
  if (!dd.classList.contains('hidden')) buildYearDropdown();
}
function changeYear(d) { setYear(Math.max(MIN_YEAR, Math.min(MAX_YEAR, currentYear + d))); }
function setYear(y) {
  saveCurrentYear(); currentYear = y;
  document.getElementById('year-display').textContent = y;
  const st = document.getElementById('schedule-title');
  if (st) st.textContent = y + ' Season Schedule';
  loadYear(y);
}

// ═══════════════════════════════════════════
//  SAVE / LOAD
// ═══════════════════════════════════════════
function saveCurrentYear() {
  const d = getYD(currentYear);
  const g = id => { const el = document.getElementById(id); return el ? el.textContent : ''; };
  d.record=g('sb-record'); d.rank=g('sb-rank'); d.confRecord=g('sb-conf');
  d.ovr=g('sb-ovr'); d.streak=g('sb-streak'); d.recruitRank=g('sb-recruit');
  d.teamName=g('team-name'); d.teamConference=g('team-conference');
  d.seasonNotes=document.getElementById('season-notes').innerHTML;
  d.recruitingNotes=document.getElementById('recruiting-notes').innerHTML;
  d.ppg=g('ov-ppg'); d.yardspg=g('ov-yardspg'); d.defppg=g('ov-defppg');
  d.ppgRank=g('ov-ppg-rank'); d.yardspgRank=g('ov-yardspg-rank'); d.defppgRank=g('ov-defppg-rank');
  persist();
}
function loadYear(y) {
  const d = getYD(y);
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val || ''; };
  set('sb-record',d.record||'0-0'); set('sb-rank',d.rank||'--'); set('sb-conf',d.confRecord||'0-0');
  set('sb-ovr',d.ovr||'--'); set('sb-streak',d.streak||'--'); set('sb-recruit',d.recruitRank||'--');
  if (d.teamName) set('team-name', d.teamName);
  if (d.teamConference) set('team-conference', d.teamConference);
  document.getElementById('season-notes').innerHTML = d.seasonNotes || '';
  document.getElementById('recruiting-notes').innerHTML = d.recruitingNotes || '';
  set('ov-ppg',d.ppg||'0.0'); set('ov-yardspg',d.yardspg||'0.0'); set('ov-defppg',d.defppg||'0.0');
  set('ov-ppg-rank',d.ppgRank||'National Rank: --'); set('ov-yardspg-rank',d.yardspgRank||'National Rank: --'); set('ov-defppg-rank',d.defppgRank||'National Rank: --');
  renderSchedule(); renderRoster(); renderRecruitsTable(); renderStats(); renderPhotos(); renderHistory();
}
function persist() { try { localStorage.setItem('cfb27-dynasty', JSON.stringify(dynastyData)); } catch(e) {} }
function saveData() { saveCurrentYear(); showToast('💾 Saved!'); }
function exportData() {
  saveCurrentYear();
  const b = new Blob([JSON.stringify(dynastyData, null, 2)], {type:'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'cfb27-dynasty.json'; a.click();
  showToast('⬇️ Exported');
}
function handleImport(e) {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = ev => { try { dynastyData = JSON.parse(ev.target.result); loadYear(currentYear); showToast('✅ Imported!'); } catch { showToast('❌ Invalid file'); } };
  r.readAsText(f); e.target.value = '';
}

// ═══════════════════════════════════════════
//  ROSTER ROLLOVER
// ═══════════════════════════════════════════
function rolloverRoster() {
  const nextYear = currentYear + 1;
  if (nextYear > MAX_YEAR) { showToast('Already at max year'); return; }
  saveCurrentYear();
  const curr = getYD(currentYear), next = getYD(nextYear);
  let carried = 0, graduated = 0;
  curr.roster.forEach(p => {
    const nextClass = CLASS_NEXT[p.year];
    if (!nextClass || nextClass === 'GRADUATED') { graduated++; return; }
    const seasons = (parseInt(p.seasons) || 1) + 1;
    if (seasons > 5) { graduated++; return; }
    if (!next.roster.find(r => r.name === p.name && r.pos === p.pos)) {
      next.roster.push({...p, year: nextClass, seasons}); carried++;
    }
  });
  persist();
  if (confirm(`Roll to ${nextYear}?\n✅ ${carried} players carry over\n🎓 ${graduated} graduated`)) setYear(nextYear);
  else showToast(`🔄 ${carried} players staged for ${nextYear}`);
}

// ═══════════════════════════════════════════
//  TABS
// ═══════════════════════════════════════════
function switchTab(name, el) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.sidebar-item').forEach(s => s.classList.remove('active'));
  document.getElementById('tab-' + name).classList.add('active');
  if (el) el.classList.add('active');
}

// ═══════════════════════════════════════════
//  SCHEDULE
// ═══════════════════════════════════════════
function renderSchedule() {
  const d = getYD(currentYear);
  document.getElementById('schedule-body').innerHTML = '';
  (d.schedule || []).forEach(g => appendGameRow(g));
}
function appendGameRow(game) {
  const tbody = document.getElementById('schedule-body');
  const rc = game.result === 'W' ? 'chip-green' : game.result === 'L' ? 'chip-red' : 'chip-gray';
  const rk = game.opprank ? `<span class="rank-badge">${game.opprank.replace('#','')}</span>` : '';
  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td contenteditable="true" spellcheck="false">${game.week||''}</td>
    <td contenteditable="true" spellcheck="false">${game.date||''}</td>
    <td contenteditable="true" spellcheck="false" style="color:var(--text-secondary)">${game.location||'vs'}</td>
    <td contenteditable="true" spellcheck="false">${rk}${game.opponent||''}</td>
    <td contenteditable="true" spellcheck="false">${game.opprank||''}</td>
    <td><span class="chip ${rc}" contenteditable="true" spellcheck="false">${game.result||'TBD'}</span></td>
    <td contenteditable="true" spellcheck="false">${game.score||''}</td>
    <td contenteditable="true" spellcheck="false" style="color:var(--text-muted);font-size:12px">${game.notes||''}</td>
    <td><button class="btn btn-danger btn-sm" onclick="this.closest('tr').remove();saveScheduleDOM()">✕</button></td>`;
  tr.querySelectorAll('[contenteditable]').forEach(c => c.addEventListener('blur', saveScheduleDOM));
  tbody.appendChild(tr);
}
function addScheduleRow(g) {
  const d = getYD(currentYear);
  const ng = {week:(d.schedule.length+1), date:'', location:'vs', opponent:'', opprank:'', result:'TBD', score:'', notes:'', ...g};
  d.schedule.push(ng); appendGameRow(ng); persist();
}
function saveScheduleDOM() {
  const d = getYD(currentYear); d.schedule = [];
  document.querySelectorAll('#schedule-body tr').forEach(tr => {
    const c = tr.querySelectorAll('td[contenteditable]');
    const rs = tr.querySelector('td:nth-child(6) span');
    d.schedule.push({week:c[0].textContent,date:c[1].textContent,location:c[2].textContent,opponent:c[3].textContent.replace(/^\d+\s*/,''),opprank:c[4].textContent,result:rs?rs.textContent:'',score:c[5]?c[5].textContent:'',notes:c[6]?c[6].textContent:''});
  });
  let w=0,l=0; d.schedule.forEach(g=>{if(g.result==='W')w++;else if(g.result==='L')l++;});
  d.record=`${w}-${l}`; document.getElementById('sb-record').textContent=d.record; persist();
}
function submitGame() {
  const v = id => document.getElementById(id).value;
  addScheduleRow({week:v('g-week'),date:v('g-date'),location:v('g-location'),opponent:v('g-opponent'),opprank:v('g-opprank'),result:v('g-result'),score:v('g-score'),notes:v('g-notes')});
  closeModal('schedule-modal');
  ['g-week','g-date','g-opponent','g-opprank','g-score','g-notes'].forEach(id => document.getElementById(id).value='');
  switchTab('schedule',null); showToast('✅ Game added');
}

// ═══════════════════════════════════════════
//  ROSTER — sortable/filterable spreadsheet
// ═══════════════════════════════════════════
const ROSTER_COLS = [
  {key:'num',    label:'#',        width:'40px',  type:'num'},
  {key:'name',   label:'Name',     width:'140px', type:'str'},
  {key:'pos',    label:'POS',      width:'60px',  type:'str'},
  {key:'year',   label:'Year',     width:'80px',  type:'str'},
  {key:'seasons',label:'Ssn',      width:'45px',  type:'num'},
  {key:'ovr',    label:'OVR',      width:'50px',  type:'num'},
  {key:'spd',    label:'SPD',      width:'50px',  type:'num'},
  {key:'acc',    label:'ACC',      width:'50px',  type:'num'},
  {key:'agi',    label:'AGI',      width:'50px',  type:'num'},
  {key:'str',    label:'STR',      width:'50px',  type:'num'},
  {key:'awr',    label:'AWR',      width:'50px',  type:'num'},
  {key:'stars',  label:'★',        width:'60px',  type:'num'},
  {key:'dev',    label:'Dev',      width:'65px',  type:'str'},
  {key:'hometown',label:'Hometown',width:'110px', type:'str'},
  {key:'notes',  label:'Notes',    width:'120px', type:'str'},
];

function renderRoster() {
  const d = getYD(currentYear);
  const thead = document.getElementById('roster-head');
  const tbody = document.getElementById('roster-body');
  thead.innerHTML = ''; tbody.innerHTML = '';

  // Build header with sort arrows
  const tr = document.createElement('tr');
  ROSTER_COLS.forEach(col => {
    const th = document.createElement('th');
    th.style.width = col.width;
    th.style.cursor = 'pointer';
    const ss = sortState.roster;
    const arrow = ss.col === col.key ? (ss.dir === 1 ? ' ▲' : ' ▼') : '';
    th.innerHTML = col.label + `<span style="color:var(--accent);font-size:10px">${arrow}</span>`;
    th.onclick = () => { if (ss.col === col.key) ss.dir *= -1; else { ss.col = col.key; ss.dir = col.type === 'num' ? -1 : 1; } renderRoster(); };
    tr.appendChild(th);
  });
  const thDel = document.createElement('th'); thDel.style.width = '36px'; tr.appendChild(thDel);
  thead.appendChild(tr);

  // Filter
  const fs = filterState.roster;
  const search = (fs.search || '').toLowerCase();
  let rows = (d.roster || []).filter(p => {
    if (fs.pos !== 'ALL') {
      const grp = POS_GROUPS[fs.pos];
      if (grp) { if (!grp.includes(p.pos)) return false; }
      else if (p.pos !== fs.pos) return false;
    }
    if (search && !p.name?.toLowerCase().includes(search) && !p.hometown?.toLowerCase().includes(search)) return false;
    return true;
  });

  // Sort
  const ss = sortState.roster;
  rows.sort((a, b) => {
    let av = a[ss.col], bv = b[ss.col];
    const isNum = ROSTER_COLS.find(c=>c.key===ss.col)?.type === 'num';
    if (isNum) { av = parseFloat((av+'').replace(/[^0-9.]/g,''))||0; bv = parseFloat((bv+'').replace(/[^0-9.]/g,''))||0; }
    else { av = (av||'').toLowerCase(); bv = (bv||'').toLowerCase(); }
    return av < bv ? -ss.dir : av > bv ? ss.dir : 0;
  });

  rows.forEach(p => {
    const realIdx = (d.roster || []).indexOf(p);
    const tr = document.createElement('tr');
    const ovr = parseInt(p.ovr)||0;
    const ovrColor = ovr>=90?'var(--accent)':ovr>=80?'var(--green)':ovr>=70?'var(--text-primary)':'var(--text-secondary)';
    const devColors = {Elite:'var(--accent)',Star:'var(--green)',Impact:'var(--blue)'};
    const devColor = devColors[p.dev]||'var(--text-muted)';
    const stars = '★'.repeat(parseInt(p.stars)||0);
    const seasons = parseInt(p.seasons)||1;
    const ssnColor = seasons>=5?'var(--red)':seasons>=4?'var(--accent)':'var(--text-muted)';
    tr.innerHTML = `
      <td contenteditable="true" spellcheck="false">${p.num||''}</td>
      <td contenteditable="true" spellcheck="false" style="font-weight:600">${p.name||''}</td>
      <td><span class="chip chip-blue" style="font-size:11px">${p.pos||''}</span></td>
      <td><span class="chip chip-yellow" style="font-size:11px">${p.year||''}</span></td>
      <td style="text-align:center;color:${ssnColor};font-size:12px;font-weight:600">${seasons}/5</td>
      <td style="text-align:center"><span style="font-family:var(--font-display);font-size:15px;font-weight:700;color:${ovrColor}">${p.ovr||'--'}</span></td>
      <td style="text-align:center;color:var(--text-secondary)">${p.spd||''}</td>
      <td style="text-align:center;color:var(--text-secondary)">${p.acc||''}</td>
      <td style="text-align:center;color:var(--text-secondary)">${p.agi||''}</td>
      <td style="text-align:center;color:var(--text-secondary)">${p.str||''}</td>
      <td style="text-align:center;color:var(--text-secondary)">${p.awr||''}</td>
      <td style="color:var(--accent);font-size:12px">${stars}</td>
      <td style="color:${devColor};font-size:11px;font-weight:600">${p.dev||''}</td>
      <td style="color:var(--text-muted);font-size:12px">${p.hometown||''}</td>
      <td contenteditable="true" spellcheck="false" style="color:var(--text-muted);font-size:12px">${p.notes||''}</td>
      <td><button class="btn btn-danger btn-sm" onclick="deleteRosterRow(${realIdx})">✕</button></td>`;
    tr.querySelectorAll('[contenteditable]').forEach(c => c.addEventListener('blur', saveRosterDOM));
    tbody.appendChild(tr);
  });

  if (!rows.length) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td colspan="${ROSTER_COLS.length+1}" style="text-align:center;padding:40px;color:var(--text-muted)">No players match your filters. Add players or adjust filters.</td>`;
    tbody.appendChild(tr);
  }

  document.getElementById('roster-count').textContent = `${rows.length} players`;
}

function deleteRosterRow(idx) { getYD(currentYear).roster.splice(idx,1); persist(); renderRoster(); }

function saveRosterDOM() {
  const d = getYD(currentYear); d.roster = [];
  document.querySelectorAll('#roster-body tr').forEach(tr => {
    const c = tr.querySelectorAll('td[contenteditable]');
    if (!c.length) return;
    d.roster.push({
      num:c[0].textContent, name:c[1].textContent,
      pos:tr.querySelector('.chip-blue')?.textContent||'',
      year:tr.querySelector('.chip-yellow')?.textContent||'',
      seasons:parseInt(tr.querySelectorAll('td')[4]?.textContent)||1,
      ovr:tr.querySelectorAll('td')[5]?.textContent||'',
      spd:tr.querySelectorAll('td')[6]?.textContent||'',
      acc:tr.querySelectorAll('td')[7]?.textContent||'',
      agi:tr.querySelectorAll('td')[8]?.textContent||'',
      str:tr.querySelectorAll('td')[9]?.textContent||'',
      awr:tr.querySelectorAll('td')[10]?.textContent||'',
      stars:(tr.querySelectorAll('td')[11]?.textContent?.match(/★/g)||[]).length,
      dev:tr.querySelectorAll('td')[12]?.textContent||'',
      hometown:tr.querySelectorAll('td')[13]?.textContent||'',
      notes:c[2]?.textContent||''
    });
  }); persist();
}

function filterRoster(pos, btn) {
  if (btn) { document.querySelectorAll('#roster-filters .filter-btn').forEach(b=>b.classList.remove('active')); btn.classList.add('active'); }
  filterState.roster.pos = pos || 'ALL';
  renderRoster();
}

function submitPlayer() {
  const v = id => document.getElementById(id).value;
  const p = {num:v('p-num'),name:v('p-name'),pos:v('p-pos'),year:v('p-year'),seasons:1,ovr:v('p-ovr'),spd:v('p-spd'),acc:v('p-acc'),agi:v('p-agi'),str:v('p-str'),awr:v('p-awr'),stars:v('p-stars'),dev:v('p-dev'),hometown:v('p-hometown'),notes:v('p-notes')};
  if (!p.name) { showToast('❌ Name required'); return; }
  getYD(currentYear).roster.push(p); persist(); renderRoster();
  closeModal('player-modal');
  ['p-num','p-name','p-ovr','p-spd','p-acc','p-agi','p-str','p-awr','p-hometown','p-notes'].forEach(id=>document.getElementById(id).value='');
  switchTab('roster',null); showToast('✅ Player added');
}

// ═══════════════════════════════════════════
//  RECRUITING — SPREADSHEET TABLE
// ═══════════════════════════════════════════
const REC_COLS = [
  {key:'type',     label:'Type',     width:'65px',  type:'str'},
  {key:'natRank',  label:'Nat #',    width:'60px',  type:'num'},
  {key:'posRank',  label:'Pos #',    width:'60px',  type:'num'},
  {key:'stateRank',label:'St #',     width:'55px',  type:'num'},
  {key:'name',     label:'Name',     width:'150px', type:'str'},
  {key:'pos',      label:'POS',      width:'60px',  type:'str'},
  {key:'stars',    label:'★',        width:'70px',  type:'num'},
  {key:'rating',   label:'Rating',   width:'65px',  type:'num'},
  {key:'state',    label:'State',    width:'55px',  type:'str'},
  {key:'school',   label:'School / Prior School', width:'160px', type:'str'},
  {key:'fromSchool',label:'New School',width:'130px',type:'str'},
  {key:'class',    label:'Class',    width:'70px',  type:'str'},
  {key:'ovr',      label:'OVR',      width:'50px',  type:'num'},
  {key:'gem',      label:'Gem/Bust', width:'80px',  type:'str'},
  {key:'status',   label:'Status',   width:'90px',  type:'str'},
  {key:'notes',    label:'Notes',    width:'130px', type:'str'},
];

function getAllRecruits() {
  const d = getYD(currentYear);
  const hs = (d.recruits||[]).map(r=>({...r, type:'HS', school:r.school||'', fromSchool:r.fromSchool||''}));
  const portal = (d.portalRecruits||[]).map(r=>({...r, type:'Portal', school:r.fromSchool||r.school||''}));
  return [...hs, ...portal];
}

function renderRecruitsTable() {
  const thead = document.getElementById('rec-head');
  const tbody = document.getElementById('rec-body');
  thead.innerHTML = ''; tbody.innerHTML = '';

  // Header
  const tr = document.createElement('tr');
  REC_COLS.forEach(col => {
    const th = document.createElement('th');
    th.style.width = col.width; th.style.cursor = 'pointer';
    const ss = sortState.recruits;
    const arrow = ss.col === col.key ? (ss.dir===1?' ▲':' ▼') : '';
    th.innerHTML = col.label + `<span style="color:var(--accent);font-size:10px">${arrow}</span>`;
    th.onclick = () => { if(ss.col===col.key) ss.dir*=-1; else {ss.col=col.key; ss.dir=col.type==='num'?1:1;} renderRecruitsTable(); };
    tr.appendChild(th);
  });
  const thDel = document.createElement('th'); thDel.style.width='36px'; tr.appendChild(thDel);
  thead.appendChild(tr);

  // Filter + sort
  const fs = filterState.recruits;
  const search = (fs.search||'').toLowerCase();
  let all = getAllRecruits().filter(r => {
    if (fs.type !== 'ALL' && r.type !== fs.type) return false;
    if (fs.status !== 'ALL' && r.status !== fs.status) return false;
    if (fs.pos !== 'ALL') {
      const grp = POS_GROUPS[fs.pos];
      if (grp) { if (!grp.includes(r.pos)) return false; }
      else if (r.pos !== fs.pos) return false;
    }
    if (search && !r.name?.toLowerCase().includes(search) && !r.school?.toLowerCase().includes(search) && !r.fromSchool?.toLowerCase().includes(search)) return false;
    return true;
  });

  const ss = sortState.recruits;
  all.sort((a,b) => {
    let av=a[ss.col], bv=b[ss.col];
    const isNum = REC_COLS.find(c=>c.key===ss.col)?.type==='num';
    if(isNum){av=parseFloat((av+'').replace(/[^0-9.]/g,''))||9999;bv=parseFloat((bv+'').replace(/[^0-9.]/g,''))||9999;}
    else {av=(av||'').toLowerCase();bv=(bv||'').toLowerCase();}
    return av<bv?-ss.dir:av>bv?ss.dir:0;
  });

  all.forEach(r => {
    const d = getYD(currentYear);
    const isPortal = r.type === 'Portal';
    const srcList = isPortal ? d.portalRecruits : d.recruits;
    const srcIdx = srcList.findIndex(x => x.name===r.name && x.pos===r.pos);
    const statusChip = r.status==='committed'?'chip-green':r.status==='lost'?'chip-red':'chip-yellow';
    const stars = '★'.repeat(parseInt(r.stars)||0);
    const trow = document.createElement('tr');
    trow.innerHTML = `
      <td>${isPortal?'<span class="portal-badge">⚡ PORTAL</span>':'<span class="chip chip-blue" style="font-size:10px">HS</span>'}</td>
      <td style="text-align:center;font-family:var(--font-display);font-weight:700;color:var(--accent)">${r.natRank?'#'+r.natRank:''}</td>
      <td style="text-align:center;font-weight:600">${r.posRank?'#'+r.posRank:''}</td>
      <td style="text-align:center;color:var(--text-muted)">${r.stateRank?'#'+r.stateRank:''}</td>
      <td style="font-weight:600">${r.name||''}</td>
      <td><span class="chip chip-blue" style="font-size:10px">${r.pos||''}</span></td>
      <td style="color:var(--accent);letter-spacing:-1px">${stars}</td>
      <td style="text-align:center;font-family:var(--font-display)">${r.rating||''}</td>
      <td style="color:var(--text-muted)">${r.state||''}</td>
      <td style="font-size:12px;color:var(--text-secondary)">${r.school||''}</td>
      <td style="font-size:12px;color:var(--purple)">${r.fromSchool||''}</td>
      <td style="font-size:12px"><span class="chip chip-gray" style="font-size:10px">${r.class||r.year||''}</span></td>
      <td style="text-align:center;font-family:var(--font-display);font-weight:700">${r.ovr||''}</td>
      <td style="font-size:12px;color:var(--text-muted)">${r.gem||''}</td>
      <td><span class="chip ${statusChip}" style="font-size:10px">${(r.status||'target').toUpperCase()}</span></td>
      <td contenteditable="true" spellcheck="false" style="font-size:12px;color:var(--text-muted)">${r.notes||''}</td>
      <td><button class="btn btn-danger btn-sm" onclick="deleteRecruit('${r.type}',${srcIdx})">✕</button></td>`;
    // Status toggle on click
    trow.querySelector('.chip.'+statusChip).ondblclick = function() {
      const opts = ['target','committed','lost'];
      const cur = opts.indexOf(r.status||'target');
      const next = opts[(cur+1)%3];
      if(srcList[srcIdx]) srcList[srcIdx].status = next;
      persist(); renderRecruitsTable();
    };
    tbody.appendChild(trow);
  });

  if (!all.length) {
    const tr2 = document.createElement('tr');
    tr2.innerHTML = `<td colspan="${REC_COLS.length+1}" style="text-align:center;padding:40px;color:var(--text-muted)">No recruits yet. Use the buttons above to add.</td>`;
    tbody.appendChild(tr2);
  }

  document.getElementById('rec-count').textContent = `${all.length} players`;
}

function filterRec(by, val, btn, group) {
  if (btn && group) {
    document.querySelectorAll(`#${group} .filter-btn`).forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
  }
  filterState.recruits[by] = val;
  renderRecruitsTable();
}

function deleteRecruit(type, idx) {
  const d = getYD(currentYear);
  const list = type === 'Portal' ? d.portalRecruits : d.recruits;
  if (idx >= 0) list.splice(idx,1);
  persist(); renderRecruitsTable();
}

// ═══════════════════════════════════════════
//  BULK ADD RECRUITS
// ═══════════════════════════════════════════
function addBulkRow(data) {
  const d = data || {};
  const tbody = document.getElementById('bulk-body');
  const tr = document.createElement('tr');
  const mkI = (val, w) => `<input value="${(val||'').toString().replace(/"/g,'&quot;')}" ${w?'style="width:'+w+'px"':''}>`;
  const mkS = (opts, sel) => `<select>${opts.map(o=>`<option ${o===sel?'selected':''}>${o}</option>`).join('')}</select>`;
  tr.innerHTML = `
    <td>${mkS(['HS','Portal'], d.type==='Portal'?'Portal':'HS')}</td>
    <td>${mkI(d.natRank,45)}</td>
    <td>${mkI(d.posRank,45)}</td>
    <td>${mkI(d.stateRank,45)}</td>
    <td>${mkI(d.name)}</td>
    <td>${mkI(d.pos,55)}</td>
    <td>${mkI(d.stars,35)}</td>
    <td>${mkI(d.rating,50)}</td>
    <td>${mkI(d.state,38)}</td>
    <td>${mkI(d.school)}</td>
    <td>${mkI(d.fromSchool)}</td>
    <td>${mkI(d.class||d.year,60)}</td>
    <td>${mkI(d.ovr,45)}</td>
    <td>${mkI(d.gem,60)}</td>
    <td>${mkS(['target','committed','lost'], d.status||'target')}</td>
    <td>${mkI(d.notes)}</td>
    <td><button class="btn btn-danger btn-sm" onclick="this.closest('tr').remove()">✕</button></td>`;
  tbody.appendChild(tr);
}

function submitBulk() {
  const d = getYD(currentYear); let added = 0;
  document.querySelectorAll('#bulk-body tr').forEach(tr => {
    const inputs = tr.querySelectorAll('input');
    const sels = tr.querySelectorAll('select');
    const name = inputs[3]?.value?.trim(); if (!name) return;
    const type = sels[0]?.value;
    const rec = {name, natRank:inputs[0]?.value, posRank:inputs[1]?.value, stateRank:inputs[2]?.value, pos:inputs[4]?.value, stars:inputs[5]?.value, rating:inputs[6]?.value, state:inputs[7]?.value, school:inputs[8]?.value, fromSchool:inputs[9]?.value, class:inputs[10]?.value, year:inputs[10]?.value, ovr:inputs[11]?.value, gem:inputs[12]?.value, status:sels[1]?.value||'target', notes:inputs[13]?.value, isPortal:type==='Portal'};
    if (type==='Portal') { d.portalRecruits=d.portalRecruits||[]; d.portalRecruits.push(rec); }
    else { d.recruits=d.recruits||[]; d.recruits.push(rec); }
    added++;
  });
  persist(); renderRecruitsTable();
  closeModal('bulk-modal'); document.getElementById('bulk-body').innerHTML='';
  showToast(`✅ ${added} recruits added`); switchTab('recruiting',null);
}

function submitPortal() {
  const v = id => document.getElementById(id).value;
  const r = {name:v('pt-name'),pos:v('pt-pos'),stars:v('pt-stars'),ovr:v('pt-ovr'),rating:v('pt-rating'),status:v('pt-status'),fromSchool:v('pt-from'),toSchool:v('pt-to'),school:v('pt-from'),class:v('pt-class'),year:v('pt-class'),height:v('pt-height'),weight:v('pt-weight'),state:v('pt-state'),notes:v('pt-notes'),isPortal:true};
  if(!r.name){showToast('❌ Name required');return;}
  const d=getYD(currentYear); d.portalRecruits=d.portalRecruits||[]; d.portalRecruits.push(r); persist();
  renderRecruitsTable(); closeModal('portal-modal');
  ['pt-name','pt-ovr','pt-rating','pt-from','pt-to','pt-height','pt-weight','pt-state','pt-notes'].forEach(id=>document.getElementById(id).value='');
  switchTab('recruiting',null); showToast('✅ Transfer added');
}

// ═══════════════════════════════════════════
//  SCREENSHOT PARSE (AI) — handles both roster and recruit screens
// ═══════════════════════════════════════════
function handleScreenshotUpload(e) {
  const file = e.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = async ev => {
    const base64 = ev.target.result.split(',')[1];
    const wrap = document.getElementById('ss-preview-wrap');
    document.getElementById('ss-img').src = ev.target.result;
    wrap.style.display = 'block';
    const mode = document.getElementById('ss-mode').value;
    document.getElementById('ss-parse-body').innerHTML = '<tr><td colspan="20" style="text-align:center;padding:20px;color:var(--text-muted)">🔍 Analyzing screenshot with AI...</td></tr>';
    document.getElementById('ss-import-btn').style.display = 'none';

    const prompts = {
      roster: 'This is a roster screen from EA Sports College Football. Extract all visible players. Return ONLY a JSON array (no markdown, no explanation). Each object must have: name(string, last initial + last name or full name), pos(string), year(string, e.g. SR, JR, FR, SO, SR(RS), FR(RS)), ovr(number), spd(number), acc(number), agi(number), cod(number), str(number), awr(number), stars(number 1-5 from star icons), dev(string: Normal/Impact/Star/Elite), hometown(string), height(string), weight(string), archetype(string). Use empty string or 0 for missing fields.',
      recruit: 'This is a recruiting screen from EA Sports College Football. Extract all visible recruits. Return ONLY a JSON array (no markdown). Each object: name(string), pos(string), stars(number), natRank(string), posRank(string), stateRank(string), school(string, high school), state(string 2-letter), rating(string), ovr(string), class(string e.g. FR, HS, TR-FR), status(string: committed/target/lost), fromSchool(string, for transfers), notes(string, include archetype), isPortal(boolean). Empty string for missing fields.',
    };

    try {
      const resp = await fetch('https://api.anthropic.com/v1/messages', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({model:'claude-sonnet-4-6',max_tokens:2000,messages:[{role:'user',content:[{type:'image',source:{type:'base64',media_type:file.type,data:base64}},{type:'text',text:prompts[mode]}]}]})
      });
      const data = await resp.json();
      let text = (data.content||[]).map(c=>c.text||'').join('').replace(/```json|```/g,'').trim();
      const parsed = JSON.parse(text);
      const arr = Array.isArray(parsed) ? parsed : [parsed];

      const tbody = document.getElementById('ss-parse-body'); tbody.innerHTML='';
      if (mode === 'roster') {
        arr.forEach(p => {
          const tr = document.createElement('tr');
          const mkI = (val,w) => `<input value="${(val||'').toString().replace(/"/g,'&quot;')}" ${w?'style="width:'+w+'px"':''}>`;
          const posOpts = ['QB','RB','HB','WR','TE','OT','LT','RT','OG','LG','RG','C','OL','DE','DT','DL','LEDG','REDG','LB','MLB','MIKE','WILL','SAM','OLB','CB','S','FS','SS','K','P','LS','ATH'].map(o=>`<option ${o===p.pos?'selected':''}>${o}</option>`).join('');
          const yearOpts = ['FR','SO','JR','SR','GR','FR (RS)','SO (RS)','JR (RS)','SR (RS)'].map(o=>`<option ${o===p.year?'selected':''}>${o}</option>`).join('');
          const devOpts = ['Normal','Impact','Star','Elite'].map(o=>`<option ${o===p.dev?'selected':''}>${o}</option>`).join('');
          tr.innerHTML = `
            <td>${mkI(p.num,35)}</td>
            <td>${mkI(p.name)}</td>
            <td><select style="background:var(--bg-panel);border:1px solid var(--border);color:var(--text-primary);font-size:11px;padding:2px">${posOpts}</select></td>
            <td><select style="background:var(--bg-panel);border:1px solid var(--border);color:var(--text-primary);font-size:11px;padding:2px">${yearOpts}</select></td>
            <td>${mkI(p.ovr,40)}</td>
            <td>${mkI(p.spd,40)}</td>
            <td>${mkI(p.acc,40)}</td>
            <td>${mkI(p.agi,40)}</td>
            <td>${mkI(p.str,40)}</td>
            <td>${mkI(p.awr,40)}</td>
            <td>${mkI(p.stars,35)}</td>
            <td><select style="background:var(--bg-panel);border:1px solid var(--border);color:var(--text-primary);font-size:11px;padding:2px">${devOpts}</select></td>
            <td>${mkI(p.hometown||p.archetype)}</td>
            <td><button class="btn btn-danger btn-sm" onclick="this.closest('tr').remove()">✕</button></td>`;
          tr.querySelectorAll('input').forEach(el=>el.style.cssText='background:transparent;border:none;color:var(--text-primary);font-size:12px;width:100%;outline:none;font-family:inherit');
          tbody.appendChild(tr);
        });
      } else {
        arr.forEach(r => {
          const tr = document.createElement('tr');
          const mkI = (val,w) => `<input value="${(val||'').toString().replace(/"/g,'&quot;')}" ${w?'style="width:'+w+'px"':''}>`;
          const mkS = (opts,sel) => `<select style="background:var(--bg-panel);border:1px solid var(--border);color:var(--text-primary);font-size:11px;padding:2px">${opts.map(o=>`<option ${o===sel?'selected':''}>${o}</option>`).join('')}</select>`;
          tr.innerHTML = `
            <td>${mkS(['HS','Portal'],r.isPortal?'Portal':'HS')}</td>
            <td>${mkI(r.natRank,45)}</td><td>${mkI(r.posRank,45)}</td><td>${mkI(r.stateRank,45)}</td>
            <td>${mkI(r.name)}</td><td>${mkI(r.pos,55)}</td><td>${mkI(r.stars,35)}</td>
            <td>${mkI(r.rating,50)}</td><td>${mkI(r.state,38)}</td><td>${mkI(r.school)}</td>
            <td>${mkI(r.fromSchool)}</td><td>${mkI(r.class,60)}</td><td>${mkI(r.ovr,45)}</td>
            <td>${mkI(r.gem,60)}</td>
            <td>${mkS(['target','committed','lost'],r.status||'committed')}</td>
            <td>${mkI(r.notes)}</td>
            <td><button class="btn btn-danger btn-sm" onclick="this.closest('tr').remove()">✕</button></td>`;
          tr.querySelectorAll('input').forEach(el=>el.style.cssText='background:transparent;border:none;color:var(--text-primary);font-size:12px;width:100%;outline:none;font-family:inherit');
          tbody.appendChild(tr);
        });
      }
      document.getElementById('ss-import-btn').style.display='inline-block';
      document.getElementById('ss-mode-display').textContent = mode === 'roster' ? 'ROSTER' : 'RECRUITING';
      showToast(`🔍 Found ${arr.length} players — review and import!`);
    } catch(err) {
      document.getElementById('ss-parse-body').innerHTML = `<tr><td colspan="20" style="text-align:center;padding:20px;color:var(--red)">Parse failed. Try again or add manually. (${err.message})</td></tr>`;
      showToast('⚠️ Parse failed');
    }
  };
  reader.readAsDataURL(file); e.target.value='';
}

function importScreenshotRows() {
  const d = getYD(currentYear);
  const mode = document.getElementById('ss-mode-display').textContent;
  let added = 0;
  document.querySelectorAll('#ss-parse-body tr').forEach(tr => {
    const inputs = tr.querySelectorAll('input');
    const sels = tr.querySelectorAll('select');
    if (mode === 'ROSTER') {
      const name = inputs[1]?.value?.trim(); if (!name) return;
      d.roster.push({num:inputs[0]?.value,name,pos:sels[0]?.value,year:sels[1]?.value,seasons:1,ovr:inputs[2]?.value,spd:inputs[3]?.value,acc:inputs[4]?.value,agi:inputs[5]?.value,str:inputs[6]?.value,awr:inputs[7]?.value,stars:inputs[8]?.value,dev:sels[2]?.value,hometown:inputs[9]?.value,notes:''});
    } else {
      const name = inputs[4]?.value?.trim(); if (!name) return;
      const type = sels[0]?.value;
      const rec = {name,natRank:inputs[0]?.value,posRank:inputs[1]?.value,stateRank:inputs[2]?.value,pos:inputs[5]?.value,stars:inputs[6]?.value,rating:inputs[7]?.value,state:inputs[8]?.value,school:inputs[9]?.value,fromSchool:inputs[10]?.value,class:inputs[11]?.value,year:inputs[11]?.value,ovr:inputs[12]?.value,gem:inputs[13]?.value,status:sels[1]?.value||'committed',notes:inputs[14]?.value,isPortal:type==='Portal'};
      if(type==='Portal'){d.portalRecruits=d.portalRecruits||[];d.portalRecruits.push(rec);}
      else{d.recruits=d.recruits||[];d.recruits.push(rec);}
    }
    added++;
  });
  persist(); renderRoster(); renderRecruitsTable();
  closeModal('screenshot-modal');
  document.getElementById('ss-preview-wrap').style.display='none';
  document.getElementById('ss-parse-body').innerHTML='';
  showToast(`✅ ${added} players imported!`);
  switchTab(mode==='ROSTER'?'roster':'recruiting',null);
}

// ═══════════════════════════════════════════
//  AWARDS / HIGHLIGHTS
// ═══════════════════════════════════════════
function submitAward() {
  const d = getYD(currentYear);
  const icon=document.getElementById('a-icon').value||'🏆';
  const text=document.getElementById('a-text').value;
  const year=document.getElementById('a-year').value||currentYear;
  if(!text){showToast('❌ Description required');return;}
  d.awards=d.awards||[];d.awards.push({icon,text,year});persist();
  const list=document.getElementById('highlights-list');
  const item=document.createElement('div');item.className='award-item';
  item.innerHTML=`<span class="award-icon">${icon}</span><span class="award-text" contenteditable="true" spellcheck="false">${text}</span><span class="award-year" contenteditable="true" spellcheck="false">${year}</span>`;
  list.appendChild(item);
  closeModal('award-modal');['a-icon','a-text','a-year'].forEach(id=>document.getElementById(id).value='');
  showToast('✅ Highlight added');
}

// ═══════════════════════════════════════════
//  STATS
// ═══════════════════════════════════════════
function renderStats() {
  const d = getYD(currentYear);
  const grid = document.getElementById('stats-grid'); grid.innerHTML='';
  (d.stats||defaultStats()).forEach((cat,ci)=>{
    const box=document.createElement('div');box.className='stats-category';
    box.innerHTML=`<div class="stats-cat-header" contenteditable="true" spellcheck="false">${cat.cat}</div>`+
      cat.rows.map(row=>`<div class="stat-row"><span class="stat-row-label" contenteditable="true" spellcheck="false">${row.label}</span><span><span class="stat-row-val" contenteditable="true" spellcheck="false">${row.val}</span><span class="stat-row-rank" contenteditable="true" spellcheck="false">${row.rank}</span></span></div>`).join('');
    const ab=document.createElement('button');ab.className='add-row-btn';ab.textContent='+ Add Stat';
    ab.onclick=()=>{const d2=getYD(currentYear);d2.stats[ci].rows.push({label:'New Stat',val:'0',rank:''});persist();renderStats();};
    box.appendChild(ab);
    box.querySelectorAll('[contenteditable]').forEach(el=>el.addEventListener('blur',saveStatsDOM));
    grid.appendChild(box);
  });
}
function addStatCategory(){const d=getYD(currentYear);d.stats.push({cat:'New Category',rows:[{label:'Stat',val:'0',rank:''}]});persist();renderStats();}
function saveStatsDOM(){
  const d=getYD(currentYear);d.stats=[];
  document.querySelectorAll('.stats-category').forEach(box=>{
    const rows=[];box.querySelectorAll('.stat-row').forEach(row=>rows.push({label:row.querySelector('.stat-row-label').textContent,val:row.querySelector('.stat-row-val').textContent,rank:row.querySelector('.stat-row-rank').textContent}));
    d.stats.push({cat:box.querySelector('.stats-cat-header').textContent,rows});
  });persist();
}

// ═══════════════════════════════════════════
//  PHOTOS
// ═══════════════════════════════════════════
function renderPhotos(){
  const d=getYD(currentYear);const grid=document.getElementById('photo-grid');grid.innerHTML='';
  (d.photos||[]).forEach((p,i)=>{
    const wrap=document.createElement('div');wrap.className='photo-wrap';
    wrap.innerHTML=`<div class="photo-slot" style="cursor:default"><img src="${p.url}"><div class="photo-overlay"><button class="btn btn-danger btn-sm" onclick="deletePhoto(${i})">🗑</button></div></div><span class="photo-caption" contenteditable="true" spellcheck="false" onblur="savePhotoCaption(${i},this.textContent)">${p.caption||''}</span>`;
    grid.appendChild(wrap);
  });
  const add=document.createElement('div');add.className='photo-slot';add.onclick=triggerPhotoUpload;
  add.innerHTML='<div style="font-size:28px">📸</div><div style="font-size:11px;color:var(--text-muted);margin-top:6px">Upload Screenshot</div>';
  grid.appendChild(add);
}
function triggerPhotoUpload(){document.getElementById('photo-upload-input').click();}
function handlePhotoUpload(e){
  const d=getYD(currentYear);let loaded=0;
  Array.from(e.target.files).forEach(f=>{
    const r=new FileReader();r.onload=ev=>{d.photos=d.photos||[];d.photos.push({url:ev.target.result,caption:f.name.replace(/\.[^.]+$/,'')});if(++loaded===e.target.files.length){persist();renderPhotos();showToast(`✅ ${loaded} photo(s) added`);}};r.readAsDataURL(f);
  });e.target.value='';
}
function deletePhoto(i){getYD(currentYear).photos.splice(i,1);persist();renderPhotos();}
function savePhotoCaption(i,cap){const d=getYD(currentYear);if(d.photos[i])d.photos[i].caption=cap;persist();}

// ═══════════════════════════════════════════
//  HISTORY
// ═══════════════════════════════════════════
function renderHistory(){
  const tbody=document.getElementById('history-body');tbody.innerHTML='';
  for(let y=MIN_YEAR;y<=MAX_YEAR;y++){
    const d=dynastyData[y];const isCurr=y===currentYear;
    const tr=document.createElement('tr');tr.className='history-row'+(isCurr?' cur-year':'');
    tr.innerHTML=`<td style="font-size:15px">${y}${isCurr?' ◀':''}</td><td contenteditable="true" spellcheck="false">${d?d.record:''}</td><td contenteditable="true" spellcheck="false">${d?d.confRecord:''}</td><td contenteditable="true" spellcheck="false">${d?d.rank:''}</td><td contenteditable="true" spellcheck="false"></td><td contenteditable="true" spellcheck="false"></td><td contenteditable="true" spellcheck="false">${d?d.recruitRank:''}</td><td contenteditable="true" spellcheck="false">${d?d.ovr:''}</td><td contenteditable="true" spellcheck="false"></td>`;
    tr.onclick=e=>{if(e.target.tagName!=='TD')setYear(y);};
    tbody.appendChild(tr);
  }
}

// ═══════════════════════════════════════════
//  LOGO
// ═══════════════════════════════════════════
function triggerLogoUpload(){document.getElementById('logo-upload').click();}
function handleLogoUpload(e){
  const f=e.target.files[0];if(!f)return;
  const r=new FileReader();r.onload=ev=>{
    const slot=document.querySelector('.team-logo-slot');
    slot.innerHTML=`<input type="file" id="logo-upload" accept="image/*" style="display:none" onchange="handleLogoUpload(event)"><img src="${ev.target.result}" style="width:100%;height:100%;object-fit:cover">`;
    dynastyData._logoUrl=ev.target.result;persist();
  };r.readAsDataURL(f);e.target.value='';
}

// ═══════════════════════════════════════════
//  MODALS
// ═══════════════════════════════════════════
function buildModals(){
  const posOpts=['QB','RB','HB','WR','TE','OT','LT','RT','OG','LG','RG','C','OL','DE','DT','DL','LEDG','REDG','LB','MLB','MIKE','WILL','SAM','OLB','CB','S','FS','SS','K','P','LS','ATH'].map(p=>`<option>${p}</option>`).join('');
  const classOpts=['FR','SO','JR','SR','GR','FR (RS)','SO (RS)','JR (RS)','SR (RS)','TR (FR)','TR (SO)','TR (JR)','TR (SR)','HS'].map(c=>`<option>${c}</option>`).join('');
  const trOpts=['TR (FR)','TR (SO)','TR (JR)','TR (SR)'].map(c=>`<option>${c}</option>`).join('');
  document.getElementById('modals-container').innerHTML=`

  <div class="modal-overlay" id="schedule-modal"><div class="modal">
    <div class="modal-title">Add Game <button class="modal-close" onclick="closeModal('schedule-modal')">×</button></div>
    <div class="form-grid-3"><div class="form-row"><label class="form-label">Week #</label><input class="form-input" id="g-week" type="number" placeholder="1"></div><div class="form-row"><label class="form-label">Date</label><input class="form-input" id="g-date" placeholder="Aug 30"></div><div class="form-row"><label class="form-label">H/A</label><select class="form-select" id="g-location"><option value="vs">Home (vs)</option><option value="@">Away (@)</option><option value="N">Neutral (N)</option></select></div></div>
    <div class="form-grid-2"><div class="form-row"><label class="form-label">Opponent</label><input class="form-input" id="g-opponent" placeholder="Team Name"></div><div class="form-row"><label class="form-label">Opp Rank</label><input class="form-input" id="g-opprank" placeholder="#3"></div></div>
    <div class="form-grid-2"><div class="form-row"><label class="form-label">Result</label><select class="form-select" id="g-result"><option value="TBD">TBD</option><option value="W">Win</option><option value="L">Loss</option></select></div><div class="form-row"><label class="form-label">Score</label><input class="form-input" id="g-score" placeholder="35-21"></div></div>
    <div class="form-row"><label class="form-label">Notes</label><input class="form-input" id="g-notes" placeholder="OT, rivalry, bowl game, etc."></div>
    <div class="modal-actions"><button class="btn btn-ghost" onclick="closeModal('schedule-modal')">Cancel</button><button class="btn btn-primary" onclick="submitGame()">Add Game</button></div>
  </div></div>

  <div class="modal-overlay" id="player-modal"><div class="modal">
    <div class="modal-title">Add Player <button class="modal-close" onclick="closeModal('player-modal')">×</button></div>
    <div class="form-grid-3"><div class="form-row"><label class="form-label">Jersey #</label><input class="form-input" id="p-num" type="number" placeholder="1"></div><div class="form-row"><label class="form-label">Position</label><select class="form-select" id="p-pos">${posOpts}</select></div><div class="form-row"><label class="form-label">Class</label><select class="form-select" id="p-year">${classOpts}</select></div></div>
    <div class="form-grid-2"><div class="form-row"><label class="form-label">Full Name</label><input class="form-input" id="p-name" placeholder="First Last"></div><div class="form-row"><label class="form-label">Stars</label><select class="form-select" id="p-stars"><option value="0">Unrated</option><option value="2">2★</option><option value="3">3★</option><option value="4">4★</option><option value="5">5★</option></select></div></div>
    <div class="form-grid-3" style="grid-template-columns:repeat(5,1fr)"><div class="form-row"><label class="form-label">OVR</label><input class="form-input" id="p-ovr" type="number" placeholder="78"></div><div class="form-row"><label class="form-label">SPD</label><input class="form-input" id="p-spd" type="number" placeholder="85"></div><div class="form-row"><label class="form-label">ACC</label><input class="form-input" id="p-acc" type="number" placeholder="82"></div><div class="form-row"><label class="form-label">AGI</label><input class="form-input" id="p-agi" type="number" placeholder="80"></div><div class="form-row"><label class="form-label">STR</label><input class="form-input" id="p-str" type="number" placeholder="65"></div></div>
    <div class="form-grid-2"><div class="form-row"><label class="form-label">AWR</label><input class="form-input" id="p-awr" type="number" placeholder="75"></div><div class="form-row"><label class="form-label">Dev Trait</label><select class="form-select" id="p-dev"><option value="">Normal</option><option value="Impact">Impact</option><option value="Star">Star</option><option value="Elite">Elite</option></select></div></div>
    <div class="form-grid-2"><div class="form-row"><label class="form-label">Hometown</label><input class="form-input" id="p-hometown" placeholder="City, ST"></div><div class="form-row"><label class="form-label">Notes (archetype, etc.)</label><input class="form-input" id="p-notes" placeholder="Pocket Passer"></div></div>
    <div class="modal-actions"><button class="btn btn-ghost" onclick="closeModal('player-modal')">Cancel</button><button class="btn btn-primary" onclick="submitPlayer()">Add Player</button></div>
  </div></div>

  <div class="modal-overlay" id="bulk-modal"><div class="modal modal-wide">
    <div class="modal-title">Bulk Add Recruits <button class="modal-close" onclick="closeModal('bulk-modal')">×</button></div>
    <p style="font-size:12px;color:var(--text-secondary);margin-bottom:12px">Each row = one recruit. Type=HS or Portal. Double-click any status cell to cycle through target/committed/lost.</p>
    <div style="overflow-x:auto"><table class="bulk-table"><thead><tr><th>Type</th><th>Nat#</th><th>Pos#</th><th>St#</th><th>Name</th><th>POS</th><th>★</th><th>Rating</th><th>ST</th><th>School</th><th>From School</th><th>Class</th><th>OVR</th><th>Gem/Bust</th><th>Status</th><th>Notes</th><th></th></tr></thead><tbody id="bulk-body"></tbody></table></div>
    <button class="add-row-btn" style="margin-top:8px;border-radius:6px;border:1px dashed var(--border)" onclick="addBulkRow()">+ Add Row</button>
    <div class="modal-actions"><button class="btn btn-ghost" onclick="closeModal('bulk-modal')">Cancel</button><button class="btn btn-primary" onclick="submitBulk()">Import All</button></div>
  </div></div>

  <div class="modal-overlay" id="portal-modal"><div class="modal">
    <div class="modal-title">Add Transfer Portal Player <button class="modal-close" onclick="closeModal('portal-modal')">×</button></div>
    <div class="form-grid-2"><div class="form-row"><label class="form-label">Player Name</label><input class="form-input" id="pt-name" placeholder="First Last"></div><div class="form-row"><label class="form-label">Position</label><select class="form-select" id="pt-pos">${posOpts}</select></div></div>
    <div class="form-grid-3"><div class="form-row"><label class="form-label">Stars</label><select class="form-select" id="pt-stars"><option value="2">2★</option><option value="3">3★</option><option value="4">4★</option><option value="5">5★</option></select></div><div class="form-row"><label class="form-label">OVR</label><input class="form-input" id="pt-ovr" type="number" placeholder="82"></div><div class="form-row"><label class="form-label">Rating</label><input class="form-input" id="pt-rating" placeholder="92.4"></div></div>
    <div class="form-grid-2"><div class="form-row"><label class="form-label">⬅️ Prior School</label><input class="form-input" id="pt-from" placeholder="e.g. Ohio State"></div><div class="form-row"><label class="form-label">➡️ Signing With</label><input class="form-input" id="pt-to" placeholder="e.g. USC"></div></div>
    <div class="form-grid-3"><div class="form-row"><label class="form-label">Status</label><select class="form-select" id="pt-status"><option value="target">Targeting</option><option value="committed">Signed</option><option value="lost">Missed</option></select></div><div class="form-row"><label class="form-label">Transfer Class</label><select class="form-select" id="pt-class">${trOpts}</select></div><div class="form-row"><label class="form-label">State</label><input class="form-input" id="pt-state" placeholder="CA"></div></div>
    <div class="form-grid-2"><div class="form-row"><label class="form-label">Height</label><input class="form-input" id="pt-height" placeholder="6'2&quot;"></div><div class="form-row"><label class="form-label">Weight</label><input class="form-input" id="pt-weight" type="number" placeholder="215"></div></div>
    <div class="form-row"><label class="form-label">Notes</label><input class="form-input" id="pt-notes" placeholder="Archetype, reason for transfer, etc."></div>
    <div class="modal-actions"><button class="btn btn-ghost" onclick="closeModal('portal-modal')">Cancel</button><button class="btn btn-primary" onclick="submitPortal()">Add Transfer</button></div>
  </div></div>

  <div class="modal-overlay" id="screenshot-modal"><div class="modal modal-wide">
    <div class="modal-title">Parse Game Screenshot <button class="modal-close" onclick="closeModal('screenshot-modal')">×</button></div>
    <p style="font-size:12px;color:var(--text-secondary);margin-bottom:12px">Select what type of screen you're uploading, then upload the image. AI will read the data and pre-fill rows for you to review.</p>
    <div class="form-row" style="margin-bottom:16px">
      <label class="form-label">Screenshot Type</label>
      <select class="form-select" id="ss-mode" style="max-width:300px">
        <option value="roster">Roster / Training Screen</option>
        <option value="recruit">Recruiting / Signing Day Screen</option>
      </select>
    </div>
    <div class="screenshot-drop" id="ss-drop" onclick="document.getElementById('ss-file').click()">
      <div style="font-size:32px">📷</div>
      <div style="font-size:13px;color:var(--text-secondary);margin-top:8px">Click to upload — or drag & drop</div>
    </div>
    <input type="file" id="ss-file" accept="image/*" style="display:none" onchange="handleScreenshotUpload(event)">
    <div id="ss-preview-wrap" style="display:none">
      <img id="ss-img" style="width:100%;border-radius:8px;margin-bottom:12px;border:1px solid var(--border);max-height:300px;object-fit:contain">
      <p style="font-size:12px;color:var(--text-secondary);margin-bottom:8px">Review rows below — edit any field, delete bad rows, then import:</p>
      <span id="ss-mode-display" style="display:none"></span>
      <div style="overflow-x:auto"><table class="bulk-table"><thead id="ss-parse-head"><tr><th>#</th><th>Name</th><th>POS</th><th>Year</th><th>OVR</th><th>SPD</th><th>ACC</th><th>AGI</th><th>STR</th><th>AWR</th><th>★</th><th>Dev</th><th>Hometown/Notes</th><th></th></tr></thead><tbody id="ss-parse-body"></tbody></table></div>
    </div>
    <div class="modal-actions"><button class="btn btn-ghost" onclick="closeModal('screenshot-modal')">Cancel</button><button class="btn btn-primary" id="ss-import-btn" style="display:none" onclick="importScreenshotRows()">Import All</button></div>
  </div></div>

  <div class="modal-overlay" id="award-modal"><div class="modal">
    <div class="modal-title">Add Highlight / Award <button class="modal-close" onclick="closeModal('award-modal')">×</button></div>
    <div class="form-grid-2"><div class="form-row"><label class="form-label">Icon</label><input class="form-input" id="a-icon" placeholder="🏆" maxlength="4"></div><div class="form-row"><label class="form-label">Year</label><input class="form-input" id="a-year" placeholder="2027"></div></div>
    <div class="form-row"><label class="form-label">Description</label><input class="form-input" id="a-text" placeholder="CFP National Championship, Heisman, etc."></div>
    <div class="modal-actions"><button class="btn btn-ghost" onclick="closeModal('award-modal')">Cancel</button><button class="btn btn-primary" onclick="submitAward()">Add</button></div>
  </div></div>`;

  // Screenshot mode change updates table headers
  document.getElementById('ss-mode').onchange = function() {
    const head = document.getElementById('ss-parse-head');
    if (this.value === 'roster') {
      head.innerHTML = '<tr><th>#</th><th>Name</th><th>POS</th><th>Year</th><th>OVR</th><th>SPD</th><th>ACC</th><th>AGI</th><th>STR</th><th>AWR</th><th>★</th><th>Dev</th><th>Hometown/Notes</th><th></th></tr>';
    } else {
      head.innerHTML = '<tr><th>Type</th><th>Nat#</th><th>Pos#</th><th>St#</th><th>Name</th><th>POS</th><th>★</th><th>Rating</th><th>ST</th><th>School</th><th>From</th><th>Class</th><th>OVR</th><th>Gem</th><th>Status</th><th>Notes</th><th></th></tr>';
    }
    document.getElementById('ss-parse-body').innerHTML = '';
    document.getElementById('ss-preview-wrap').style.display = 'none';
    document.getElementById('ss-import-btn').style.display = 'none';
  };

  // Drop zone
  const drop = document.getElementById('ss-drop');
  drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('drag-over');});
  drop.addEventListener('dragleave',()=>drop.classList.remove('drag-over'));
  drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('drag-over');const f=e.dataTransfer.files[0];if(f){const dt=new DataTransfer();dt.items.add(f);document.getElementById('ss-file').files=dt.files;handleScreenshotUpload({target:{files:[f],value:''}});}});

  document.querySelectorAll('.modal-overlay').forEach(o=>o.addEventListener('click',e=>{if(e.target===o)o.classList.remove('open');}));
}

function openModal(id){
  document.getElementById(id).classList.add('open');
  if(id==='bulk-modal'&&document.getElementById('bulk-body').children.length===0){addBulkRow();addBulkRow();addBulkRow();}
}
function closeModal(id){document.getElementById(id).classList.remove('open');}

// ═══════════════════════════════════════════
//  TOAST
// ═══════════════════════════════════════════
function showToast(msg){const t=document.getElementById('toast');t.textContent=msg;t.classList.add('show');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('show'),3000);}

// ═══════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════
(function init(){
  try{const s=localStorage.getItem('cfb27-dynasty');if(s)dynastyData=JSON.parse(s);}catch(e){}

  if(dynastyData._logoUrl){
    const slot=document.querySelector('.team-logo-slot');
    if(slot)slot.innerHTML=`<input type="file" id="logo-upload" accept="image/*" style="display:none" onchange="handleLogoUpload(event)"><img src="${dynastyData._logoUrl}" style="width:100%;height:100%;object-fit:cover">`;
  }

  // Pre-populate 2027 from screenshot if fresh
  const d27=getYD(2027);
  if(!d27._initialized){
    d27._initialized=true;
    d27.teamName='USC TROJANS';d27.teamConference='BIG TEN · 4TH PLACE';
    d27.record='11-3';d27.rank='12';d27.confRecord='7-1';d27.ovr='99';
    const recruits=[
      {name:'G. Page',pos:'QB',stars:4,natRank:'4',posRank:'1',stateRank:'1',state:'FL',status:'committed',class:'TR (FR)',notes:'Pocket Passer · 6\'4" 198lbs · Seffner FL',isPortal:true,fromSchool:''},
      {name:'B. Johnson',pos:'DT',stars:4,natRank:'9',posRank:'1',stateRank:'2',state:'TX',status:'committed',class:'TR (JR)',notes:'6\'3" 304lbs',isPortal:true,fromSchool:''},
      {name:'R. Warmack',pos:'LG',stars:4,natRank:'19',posRank:'3',stateRank:'2',state:'SC',status:'committed',class:'TR (SO)',notes:'6\'1" 319lbs',isPortal:true,fromSchool:''},
      {name:'N. Busby',pos:'HB',stars:4,natRank:'55',posRank:'8',stateRank:'4',state:'GA',status:'committed',class:'TR (JR)',notes:'6\'0" 207lbs',isPortal:true,fromSchool:''},
      {name:'T. Cotter',pos:'WR',stars:4,natRank:'68',posRank:'18',stateRank:'5',state:'CA',status:'committed',class:'TR (JR)',notes:'6\'3" 170lbs',isPortal:true,fromSchool:''},
      {name:'J. Gandy',pos:'HB',stars:4,natRank:'88',posRank:'13',stateRank:'5',state:'FL',status:'committed',class:'TR (JR)',notes:'5\'11" 209lbs',isPortal:true,fromSchool:''},
      {name:'D. Purvis',pos:'CB',stars:5,natRank:'14',posRank:'3',stateRank:'3',state:'CA',status:'committed',class:'HS',notes:'5\'11" 191lbs'},
      {name:'L. Briscoe',pos:'WR',stars:5,natRank:'28',posRank:'7',stateRank:'1',state:'UT',status:'committed',class:'HS',notes:'6\'5" 205lbs'},
      {name:'M. Coutee',pos:'DT',stars:4,natRank:'64',posRank:'4',stateRank:'6',state:'TX',status:'committed',class:'HS',notes:'6\'2" 281lbs'},
      {name:'C. Coffee',pos:'LEDG',stars:4,natRank:'77',posRank:'7',stateRank:'2',state:'NV',status:'committed',class:'HS',notes:'6\'3" 244lbs'},
    ];
    recruits.forEach(r=>{if(r.isPortal){d27.portalRecruits.push(r);}else{d27.recruits.push(r);}});
    persist();
  }

  buildModals();
  document.getElementById('year-display').textContent=currentYear;
  loadYear(currentYear);

  // Auto-save hooks
  ['sb-record','sb-rank','sb-conf','sb-ovr','sb-streak','sb-recruit','team-name','team-conference',
   'ov-ppg','ov-yardspg','ov-defppg','ov-ppg-rank','ov-yardspg-rank','ov-defppg-rank','season-notes','recruiting-notes'
  ].forEach(id=>{const el=document.getElementById(id);if(el)el.addEventListener('blur',()=>saveCurrentYear());});

  document.addEventListener('click',e=>{if(!e.target.closest('.year-picker-wrap'))document.getElementById('year-dropdown').classList.add('hidden');});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.modal-overlay.open').forEach(m=>m.classList.remove('open'));});
  document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='s'){e.preventDefault();saveData();}});
})();
