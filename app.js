// ═══════════════════════════════════════════
//  STATE
// ═══════════════════════════════════════════
const MIN_YEAR = 2027, MAX_YEAR = 2050;
let currentYear = 2027;
let dynastyData = {};
let recFilters = { hs: { status: 'ALL', pos: 'ALL' }, portal: { status: 'ALL' } };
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
    { cat:'Offense', rows:[
      {label:'Points/Game',val:'0.0',rank:''},{label:'Total Yards/Game',val:'0',rank:''},
      {label:'Pass Yards/Game',val:'0.0',rank:''},{label:'Rush Yards/Game',val:'0.0',rank:''},
      {label:'3rd Down %',val:'0.0%',rank:''},{label:'Red Zone %',val:'0.0%',rank:''}
    ]},
    { cat:'Defense', rows:[
      {label:'Points Allowed/Game',val:'0.0',rank:''},{label:'Yards Allowed/Game',val:'0',rank:''},
      {label:'Sacks',val:'0',rank:''},{label:'Turnovers Forced',val:'0',rank:''},
      {label:'Opp 3rd Down %',val:'0.0%',rank:''}
    ]},
    { cat:'Special Teams', rows:[
      {label:'FG %',val:'0.0%',rank:''},{label:'Punt Average',val:'0.0',rank:''},
      {label:'KO Return Avg',val:'0.0',rank:''}
    ]}
  ];
}

const CLASS_NEXT = {
  'HS':'FR','TR (FR)':'SO','TR (SO)':'JR','TR (JR)':'SR','TR (SR)':'GR',
  'FR':'SO','SO':'JR','JR':'SR','SR':'GR','GR':'GRADUATED'
};
const POS_GROUPS = {
  OL:['OT','OG','LG','RG','C','OL'], DL:['DE','DT','DL','LEDG','REDG'],
  DB:['CB','S','FS','SS'], RB:['RB','HB'], ATH:['ATH','K','P','LS']
};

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
  saveCurrentYear();
  currentYear = y;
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
  d.record = g('sb-record'); d.rank = g('sb-rank'); d.confRecord = g('sb-conf');
  d.ovr = g('sb-ovr'); d.streak = g('sb-streak'); d.recruitRank = g('sb-recruit');
  d.teamName = g('team-name'); d.teamConference = g('team-conference');
  d.seasonNotes = gi('season-notes').innerHTML;
  d.recruitingNotes = gi('recruiting-notes').innerHTML;
  d.ppg = g('ov-ppg'); d.yardspg = g('ov-yardspg'); d.defppg = g('ov-defppg');
  d.ppgRank = g('ov-ppg-rank'); d.yardspgRank = g('ov-yardspg-rank'); d.defppgRank = g('ov-defppg-rank');
  persist();
}

function g(id) { const el = document.getElementById(id); return el ? el.textContent : ''; }
function gi(id) { return document.getElementById(id); }

function loadYear(y) {
  const d = getYD(y);
  const set = (id, val) => { const el = gi(id); if (el) el.textContent = val || ''; };
  set('sb-record', d.record || '0-0'); set('sb-rank', d.rank || '--');
  set('sb-conf', d.confRecord || '0-0'); set('sb-ovr', d.ovr || '--');
  set('sb-streak', d.streak || '--'); set('sb-recruit', d.recruitRank || '--');
  if (d.teamName) set('team-name', d.teamName);
  if (d.teamConference) set('team-conference', d.teamConference);
  gi('season-notes').innerHTML = d.seasonNotes || '';
  gi('recruiting-notes').innerHTML = d.recruitingNotes || '';
  set('ov-ppg', d.ppg || '0.0'); set('ov-yardspg', d.yardspg || '0.0'); set('ov-defppg', d.defppg || '0.0');
  set('ov-ppg-rank', d.ppgRank || 'National Rank: --');
  set('ov-yardspg-rank', d.yardspgRank || 'National Rank: --');
  set('ov-defppg-rank', d.defppgRank || 'National Rank: --');
  renderSchedule(); renderRoster(null); renderRecruits('hs'); renderRecruits('portal');
  renderBoard(); renderSchoolView(); renderStats(); renderPhotos(); renderHistory();
}

function persist() { try { localStorage.setItem('cfb27-dynasty', JSON.stringify(dynastyData)); } catch(e) {} }
function saveData() { saveCurrentYear(); showToast('💾 Saved!'); }
function exportData() {
  saveCurrentYear();
  const b = new Blob([JSON.stringify(dynastyData, null, 2)], { type:'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(b);
  a.download = 'cfb27-dynasty.json'; a.click();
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
  const curr = getYD(currentYear);
  const next = getYD(nextYear);
  let carried = 0, graduated = 0;
  curr.roster.forEach(p => {
    const nextClass = CLASS_NEXT[p.year];
    if (!nextClass || nextClass === 'GRADUATED') { graduated++; return; }
    const seasons = (parseInt(p.seasons) || 1) + 1;
    if (seasons > 5) { graduated++; return; }
    const exists = next.roster.find(r => r.name === p.name && r.pos === p.pos);
    if (!exists) { next.roster.push({ ...p, year: nextClass, seasons }); carried++; }
  });
  persist();
  if (confirm(`Roll to ${nextYear}?\n✅ ${carried} players carry over\n🎓 ${graduated} graduated/exhausted eligibility`)) {
    setYear(nextYear);
  } else {
    showToast(`🔄 ${carried} players staged for ${nextYear}`);
  }
}

// ═══════════════════════════════════════════
//  TABS
// ═══════════════════════════════════════════
function switchTab(name, el) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.sidebar-item').forEach(s => s.classList.remove('active'));
  gi('tab-' + name).classList.add('active');
  if (el) el.classList.add('active');
}

function switchRecTab(name, el) {
  document.querySelectorAll('.rec-hub-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.rec-hub-tab').forEach(t => t.classList.remove('active'));
  gi('rechub-' + name).classList.add('active');
  el.classList.add('active');
  if (name === 'schools') renderSchoolView();
  if (name === 'board') renderBoard();
}

// ═══════════════════════════════════════════
//  SCHEDULE
// ═══════════════════════════════════════════
function renderSchedule() {
  const d = getYD(currentYear);
  gi('schedule-body').innerHTML = '';
  (d.schedule || []).forEach((g, i) => appendGameRow(g, i));
}

function appendGameRow(game) {
  const tbody = gi('schedule-body');
  const rc = game.result === 'W' ? 'chip-green' : game.result === 'L' ? 'chip-red' : 'chip-gray';
  const rk = game.opprank ? `<span class="rank-badge">${game.opprank.replace('#','')}</span>` : '';
  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td contenteditable="true" spellcheck="false">${game.week || ''}</td>
    <td contenteditable="true" spellcheck="false">${game.date || ''}</td>
    <td contenteditable="true" spellcheck="false" style="color:var(--text-secondary)">${game.location || 'vs'}</td>
    <td contenteditable="true" spellcheck="false">${rk}${game.opponent || ''}</td>
    <td contenteditable="true" spellcheck="false">${game.opprank || ''}</td>
    <td><span class="chip ${rc}" contenteditable="true" spellcheck="false">${game.result || 'TBD'}</span></td>
    <td contenteditable="true" spellcheck="false">${game.score || ''}</td>
    <td contenteditable="true" spellcheck="false" style="color:var(--text-muted);font-size:12px">${game.notes || ''}</td>
    <td><button class="btn btn-danger btn-sm" onclick="this.closest('tr').remove();saveScheduleDOM()">✕</button></td>`;
  tr.querySelectorAll('[contenteditable]').forEach(c => c.addEventListener('blur', saveScheduleDOM));
  tbody.appendChild(tr);
}

function addScheduleRow(g) {
  const d = getYD(currentYear);
  const ng = { week: (d.schedule.length + 1), date:'', location:'vs', opponent:'', opprank:'', result:'TBD', score:'', notes:'', ...g };
  d.schedule.push(ng); appendGameRow(ng); persist();
}

function saveScheduleDOM() {
  const d = getYD(currentYear); d.schedule = [];
  document.querySelectorAll('#schedule-body tr').forEach(tr => {
    const c = tr.querySelectorAll('td[contenteditable]');
    const resultSpan = tr.querySelector('td:nth-child(6) span');
    d.schedule.push({
      week: c[0].textContent, date: c[1].textContent, location: c[2].textContent,
      opponent: c[3].textContent.replace(/^\d+\s*/, ''), opprank: c[4].textContent,
      result: resultSpan ? resultSpan.textContent : '', score: c[5] ? c[5].textContent : '',
      notes: c[6] ? c[6].textContent : ''
    });
  });
  let w = 0, l = 0;
  d.schedule.forEach(g => { if (g.result === 'W') w++; else if (g.result === 'L') l++; });
  d.record = `${w}-${l}`; gi('sb-record').textContent = d.record; persist();
}

function submitGame() {
  addScheduleRow({
    week: gi('g-week').value, date: gi('g-date').value, location: gi('g-location').value,
    opponent: gi('g-opponent').value, opprank: gi('g-opprank').value,
    result: gi('g-result').value, score: gi('g-score').value, notes: gi('g-notes').value
  });
  closeModal('schedule-modal');
  ['g-week','g-date','g-opponent','g-opprank','g-score','g-notes'].forEach(id => gi(id).value = '');
  switchTab('schedule', null); showToast('✅ Game added');
}

// ═══════════════════════════════════════════
//  ROSTER
// ═══════════════════════════════════════════
function renderRoster(posFilter) {
  const d = getYD(currentYear);
  gi('roster-body').innerHTML = '';
  const search = (gi('roster-search').value || '').toLowerCase();
  const activePosFilter = posFilter !== null ? posFilter : (window._rosterPos || 'ALL');
  if (posFilter !== null) window._rosterPos = posFilter;
  (d.roster || []).filter(p => {
    if (activePosFilter && activePosFilter !== 'ALL') {
      const grp = POS_GROUPS[activePosFilter];
      if (grp) { if (!grp.includes(p.pos)) return false; }
      else if (p.pos !== activePosFilter) return false;
    }
    if (search && !p.name?.toLowerCase().includes(search) && !p.hometown?.toLowerCase().includes(search)) return false;
    return true;
  }).forEach(p => appendRosterRow(p));
}

function appendRosterRow(p) {
  const tbody = gi('roster-body');
  const ovr = parseInt(p.ovr) || 0;
  const ovrCls = ovr >= 90 ? 'elite' : ovr >= 80 ? 'good' : '';
  const stars = '★'.repeat(parseInt(p.stars) || 0);
  const seasons = p.seasons || 1;
  const seasonsCls = seasons >= 5 ? 'chip-red' : seasons >= 4 ? 'chip-yellow' : 'chip-gray';
  const devColors = { Elite: 'var(--accent)', Star: 'var(--green)', Impact: 'var(--blue)' };
  const devColor = devColors[p.dev] || 'var(--text-muted)';
  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td contenteditable="true" spellcheck="false">${p.num || ''}</td>
    <td contenteditable="true" spellcheck="false" style="font-weight:600">${p.name || ''}</td>
    <td><span class="chip chip-blue">${p.pos || ''}</span></td>
    <td><span class="chip chip-yellow">${p.year || ''}</span></td>
    <td style="text-align:center"><span class="chip ${seasonsCls}">${seasons}/5</span></td>
    <td><span class="overall-badge ${ovrCls}" contenteditable="true" spellcheck="false">${p.ovr || '--'}</span></td>
    <td style="color:var(--accent)">${stars}</td>
    <td contenteditable="true" spellcheck="false" style="color:var(--text-secondary)">${p.height || ''}</td>
    <td contenteditable="true" spellcheck="false" style="color:var(--text-secondary)">${p.weight || ''}</td>
    <td contenteditable="true" spellcheck="false" style="color:var(--text-muted);font-size:12px">${p.hometown || ''}</td>
    <td style="color:${devColor};font-size:12px;font-weight:600">${p.dev || ''}</td>
    <td contenteditable="true" spellcheck="false" style="color:var(--text-muted);font-size:12px">${p.notes || ''}</td>
    <td><button class="btn btn-danger btn-sm" onclick="deleteRosterRow(this)">✕</button></td>`;
  tr.querySelectorAll('[contenteditable]').forEach(c => c.addEventListener('blur', saveRosterDOM));
  tbody.appendChild(tr);
}

function deleteRosterRow(btn) {
  const tr = btn.closest('tr');
  const idx = Array.from(tr.parentNode.children).indexOf(tr);
  getYD(currentYear).roster.splice(idx, 1);
  tr.remove(); persist();
}

function saveRosterDOM() {
  const d = getYD(currentYear); d.roster = [];
  document.querySelectorAll('#roster-body tr').forEach(tr => {
    const c = tr.querySelectorAll('td[contenteditable]');
    d.roster.push({
      num: c[0].textContent, name: c[1].textContent,
      pos: tr.querySelector('.chip-blue')?.textContent || '',
      year: tr.querySelector('.chip-yellow')?.textContent || '',
      seasons: parseInt(tr.querySelector('[class*="chip-"]')?.textContent) || 1,
      ovr: tr.querySelector('.overall-badge')?.textContent || '',
      stars: (c[5]?.textContent?.match(/★/g) || []).length,
      height: c[2]?.textContent || '', weight: c[3]?.textContent || '',
      hometown: c[4]?.textContent || '',
      dev: tr.querySelectorAll('td')[10]?.textContent || '',
      notes: c[5]?.textContent || ''
    });
  }); persist();
}

function filterRoster(pos, btn) {
  if (btn) { document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active')); btn.classList.add('active'); }
  renderRoster(pos);
}

function submitPlayer() {
  const d = getYD(currentYear);
  const p = {
    num: gi('p-num').value, name: gi('p-name').value, pos: gi('p-pos').value,
    year: gi('p-year').value, seasons: 1, ovr: gi('p-ovr').value,
    stars: gi('p-stars').value, height: gi('p-height').value,
    weight: gi('p-weight').value, hometown: gi('p-hometown').value,
    dev: gi('p-dev').value, notes: gi('p-notes').value
  };
  if (!p.name) { showToast('❌ Name required'); return; }
  d.roster.push(p); appendRosterRow(p); persist();
  closeModal('player-modal');
  ['p-num','p-name','p-ovr','p-height','p-weight','p-hometown','p-notes'].forEach(id => gi(id).value = '');
  switchTab('roster', null); showToast('✅ Player added');
}

// ═══════════════════════════════════════════
//  RECRUITING
// ═══════════════════════════════════════════
function starsHtml(n) {
  const s = parseInt(n) || 0;
  return '★'.repeat(s) + '<span style="color:var(--text-muted)">☆</span>'.repeat(Math.max(0, 5 - s));
}

function makeRecCard(r, idx, type) {
  const statusClass = r.status || 'target';
  const statusLabels = { committed:'✓ COMMITTED', target:'👀 TARGET', lost:'✗ LOST' };
  const statusCls = { committed:'status-committed', target:'status-target', lost:'status-lost' };
  const isPortal = type === 'portal' || r.isPortal;
  const card = document.createElement('div');
  card.className = `recruit-card ${statusClass}${isPortal ? ' portal' : ''}`;
  const schoolLine = isPortal
    ? (r.fromSchool ? `⬅️ <strong>${r.fromSchool}</strong>${r.toSchool ? ' → <strong>' + r.toSchool + '</strong>' : ''}` : '')
    : (r.school ? `📍 ${r.school}${r.state ? ' · ' + r.state : ''}` : '');
  card.innerHTML = `
    <div class="recruit-photo" onclick="triggerRecPhoto(this)" data-type="${type}" data-idx="${idx}">
      <input type="file" accept="image/*" style="display:none" onchange="handleRecPhoto(event,'${type}',${idx})">
      ${r.photoUrl ? `<img src="${r.photoUrl}">` : '🏈'}
    </div>
    <div class="recruit-info">
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
        <span class="recruit-name" contenteditable="true" spellcheck="false">${r.name || ''}</span>
        ${isPortal ? '<span class="portal-badge">⚡ PORTAL</span>' : ''}
      </div>
      <div class="recruit-stars">${starsHtml(r.stars)}</div>
      <div class="recruit-tags">
        <span class="chip chip-blue">${r.pos || ''}</span>
        ${r.rating ? `<span class="chip chip-gray">${r.rating}</span>` : ''}
      </div>
      <div class="recruit-rank-row">
        ${r.natRank ? `<div class="recruit-rank-item"><div class="recruit-rank-val">#${r.natRank}</div><div class="recruit-rank-lbl">National</div></div>` : ''}
        ${r.posRank ? `<div class="recruit-rank-item"><div class="recruit-rank-val">#${r.posRank}</div><div class="recruit-rank-lbl">Position</div></div>` : ''}
        ${r.stateRank ? `<div class="recruit-rank-item"><div class="recruit-rank-val">#${r.stateRank}</div><div class="recruit-rank-lbl">State</div></div>` : ''}
      </div>
      ${schoolLine ? `<div class="recruit-school-line">${schoolLine}</div>` : ''}
      ${r.notes ? `<div class="recruit-notes">${r.notes}</div>` : ''}
      <div class="recruit-footer">
        <span class="recruit-status ${statusCls[r.status] || 'status-target'}">${statusLabels[r.status] || '👀 TARGET'}</span>
        <div class="recruit-actions">
          <select class="status-select" onchange="updateRecStatus('${type}',${idx},this.value)">
            <option value="target" ${r.status==='target'||!r.status?'selected':''}>TARGET</option>
            <option value="committed" ${r.status==='committed'?'selected':''}>COMMITTED</option>
            <option value="lost" ${r.status==='lost'?'selected':''}>LOST</option>
          </select>
          <button class="btn btn-danger btn-sm" onclick="deleteRecruit('${type}',${idx})">✕</button>
        </div>
      </div>
    </div>`;
  return card;
}

function renderRecruits(type) {
  const d = getYD(currentYear);
  const list = type === 'portal' ? (d.portalRecruits || []) : (d.recruits || []);
  const gridId = type === 'portal' ? 'portal-recruit-grid' : 'hs-recruit-grid';
  const grid = gi(gridId); if (!grid) return;
  grid.innerHTML = '';
  const flt = recFilters[type] || { status:'ALL', pos:'ALL' };
  const search = (gi(type === 'portal' ? 'portal-search' : 'hs-search')?.value || '').toLowerCase();
  list.filter(r => {
    if (flt.status !== 'ALL' && r.status !== flt.status) return false;
    if (flt.pos && flt.pos !== 'ALL') {
      const grp = POS_GROUPS[flt.pos];
      if (grp) { if (!grp.includes(r.pos)) return false; }
      else if (r.pos !== flt.pos) return false;
    }
    if (search && !r.name?.toLowerCase().includes(search) && !r.school?.toLowerCase().includes(search) && !r.fromSchool?.toLowerCase().includes(search)) return false;
    return true;
  }).forEach((r, i) => grid.appendChild(makeRecCard(r, list.indexOf(r), type)));
  if (!grid.children.length) {
    grid.innerHTML = '<div style="padding:40px;text-align:center;color:var(--text-muted)">No recruits match your filters.</div>';
  }
}

function filterRec(by, val, type, btn) {
  const bar = btn.closest('.filter-bar');
  const sameGroup = bar.querySelectorAll(`.filter-btn[onclick*="filterRec('${by}'"]`);
  sameGroup.forEach(b => b.classList.remove('active')); btn.classList.add('active');
  if (!recFilters[type]) recFilters[type] = { status:'ALL', pos:'ALL' };
  recFilters[type][by] = val;
  renderRecruits(type);
}

function updateRecStatus(type, idx, status) {
  const d = getYD(currentYear);
  const list = type === 'portal' ? d.portalRecruits : d.recruits;
  if (list[idx]) list[idx].status = status;
  persist(); renderRecruits(type); renderBoard();
}

function deleteRecruit(type, idx) {
  const d = getYD(currentYear);
  const list = type === 'portal' ? d.portalRecruits : d.recruits;
  list.splice(idx, 1); persist();
  renderRecruits(type); renderBoard(); renderSchoolView();
}

function triggerRecPhoto(el) { el.querySelector('input[type=file]').click(); }
function handleRecPhoto(e, type, idx) {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = ev => {
    const d = getYD(currentYear);
    const list = type === 'portal' ? d.portalRecruits : d.recruits;
    if (list[idx]) { list[idx].photoUrl = ev.target.result; persist(); renderRecruits(type); }
  };
  r.readAsDataURL(f);
}

// ═══════════════════════════════════════════
//  FULL BOARD TABLE
// ═══════════════════════════════════════════
function renderBoard() {
  const d = getYD(currentYear);
  const tbody = gi('board-body'); tbody.innerHTML = '';
  const all = [
    ...(d.recruits || []).map(r => ({...r, _type:'hs'})),
    ...(d.portalRecruits || []).map(r => ({...r, _type:'portal'}))
  ];
  all.forEach(r => {
    const tr = document.createElement('tr');
    const sc = r.status === 'committed' ? 'chip-green' : r.status === 'lost' ? 'chip-red' : 'chip-yellow';
    const school = r._type === 'portal' ? (r.fromSchool || '') : (r.school || '');
    const srcIdx = r._type === 'portal' ? (d.portalRecruits || []).indexOf(r) : (d.recruits || []).indexOf(r);
    tr.innerHTML = `
      <td>${r._type === 'portal' ? '<span class="portal-badge">⚡ PORTAL</span>' : '<span class="chip chip-blue">HS</span>'}</td>
      <td style="font-weight:600">${r.name || ''}</td>
      <td><span class="chip chip-blue">${r.pos || ''}</span></td>
      <td style="color:var(--accent)">${'★'.repeat(parseInt(r.stars)||0)}</td>
      <td>${r.natRank ? `<span class="rank-badge">#${r.natRank}</span>` : ''}</td>
      <td style="font-weight:700">${r.posRank ? '#'+r.posRank : ''}</td>
      <td style="color:var(--text-muted)">${r.stateRank ? '#'+r.stateRank : ''}</td>
      <td style="font-size:12px;color:var(--text-secondary)">${school}</td>
      <td style="font-size:12px;color:var(--text-muted)">${r.state || ''}</td>
      <td><span class="chip ${sc}">${(r.status || 'target').toUpperCase()}</span></td>
      <td style="font-family:var(--font-display)">${r.rating || ''}</td>
      <td><button class="btn btn-danger btn-sm" onclick="deleteRecruit('${r._type}',${srcIdx})">✕</button></td>`;
    tbody.appendChild(tr);
  });
  if (!all.length) tbody.innerHTML = '<tr><td colspan="12" style="padding:40px;text-align:center;color:var(--text-muted)">No recruits yet. Add your first recruit above.</td></tr>';
}

// ═══════════════════════════════════════════
//  BY SCHOOL
// ═══════════════════════════════════════════
function renderSchoolView() {
  const d = getYD(currentYear);
  const all = [
    ...(d.recruits || []).map(r => ({...r, _type:'hs'})),
    ...(d.portalRecruits || []).map(r => ({...r, _type:'portal', school: r.fromSchool || r.school}))
  ];
  const schoolMap = {};
  all.forEach(r => { const s = r.school || 'Unknown'; (schoolMap[s] = schoolMap[s] || []).push(r); });
  gi('school-count-all').textContent = all.length;
  const listEl = gi('school-list-items'); listEl.innerHTML = '';
  Object.keys(schoolMap).sort().forEach(s => {
    const item = document.createElement('div');
    item.className = 'school-list-item' + (activeSchool === s ? ' active' : '');
    item.innerHTML = `${s}<span class="school-count">${schoolMap[s].length}</span>`;
    item.onclick = () => filterBySchool(s, item);
    listEl.appendChild(item);
  });
  const filtered = activeSchool === 'ALL' ? all : (schoolMap[activeSchool] || []);
  const grid = gi('school-recruit-grid'); grid.innerHTML = '';
  filtered.forEach((r, i) => grid.appendChild(makeRecCard(r, i, r._type || 'hs')));
  if (!filtered.length) grid.innerHTML = '<div style="padding:40px;text-align:center;color:var(--text-muted)">No recruits from this school.</div>';
}

function filterBySchool(school, el) {
  activeSchool = school;
  document.querySelectorAll('.school-list-item').forEach(i => i.classList.remove('active'));
  el.classList.add('active'); renderSchoolView();
}

// ═══════════════════════════════════════════
//  BULK ADD
// ═══════════════════════════════════════════
function addBulkRow(data) {
  const d = data || {};
  const tbody = gi('bulk-body');
  const tr = document.createElement('tr');
  const mkInput = (val, ph, w) => `<input value="${val||''}" placeholder="${ph||''}" style="${w?'width:'+w+'px':''}">`;
  const mkSel = (opts, selected) => `<select>${opts.map(o => `<option ${o===selected?'selected':''}>${o}</option>`).join('')}</select>`;
  tr.innerHTML = `
    <td>${mkSel(['HS','Portal'], d._type==='portal'?'Portal':'HS')}</td>
    <td>${mkInput(d.name,'Full Name')}</td>
    <td>${mkInput(d.pos,'QB',50)}</td>
    <td>${mkInput(d.stars,'4',35)}</td>
    <td>${mkInput(d.natRank,'#',45)}</td>
    <td>${mkInput(d.posRank,'#',45)}</td>
    <td>${mkInput(d.stateRank,'#',45)}</td>
    <td>${mkInput(d.school||d.fromSchool,'HS / Prior School')}</td>
    <td>${mkInput(d.state,'ST',35)}</td>
    <td>${mkInput(d.rating,'98',45)}</td>
    <td>${mkSel(['target','committed','lost'], d.status||'target')}</td>
    <td>${mkInput(d.fromSchool,'Portal: prior school')}</td>
    <td>${mkInput(d.notes,'Notes')}</td>
    <td><button class="btn btn-danger btn-sm" onclick="this.closest('tr').remove()">✕</button></td>`;
  tbody.appendChild(tr);
}

function submitBulk() {
  const d = getYD(currentYear);
  let added = 0;
  document.querySelectorAll('#bulk-body tr').forEach(tr => {
    const inputs = tr.querySelectorAll('input');
    const sels = tr.querySelectorAll('select');
    const name = inputs[0]?.value?.trim(); if (!name) return;
    const type = sels[0]?.value?.toLowerCase();
    const rec = {
      name, pos: inputs[1]?.value, stars: inputs[2]?.value,
      natRank: inputs[3]?.value, posRank: inputs[4]?.value, stateRank: inputs[5]?.value,
      school: inputs[6]?.value, state: inputs[7]?.value, rating: inputs[8]?.value,
      status: sels[1]?.value || 'target', fromSchool: inputs[9]?.value,
      notes: inputs[10]?.value, isPortal: type === 'portal'
    };
    if (type === 'portal') { d.portalRecruits = d.portalRecruits || []; d.portalRecruits.push(rec); }
    else { d.recruits = d.recruits || []; d.recruits.push(rec); }
    added++;
  });
  persist(); renderRecruits('hs'); renderRecruits('portal'); renderBoard(); renderSchoolView();
  closeModal('bulk-modal'); gi('bulk-body').innerHTML = '';
  showToast(`✅ ${added} recruits added`); switchTab('recruiting', null);
}

// ═══════════════════════════════════════════
//  PORTAL
// ═══════════════════════════════════════════
function submitPortal() {
  const d = getYD(currentYear);
  const r = {
    name: gi('pt-name').value, pos: gi('pt-pos').value, stars: gi('pt-stars').value,
    ovr: gi('pt-ovr').value, status: gi('pt-status').value,
    fromSchool: gi('pt-from').value, toSchool: gi('pt-to').value,
    year: gi('pt-class').value, height: gi('pt-height').value,
    weight: gi('pt-weight').value, state: gi('pt-state').value,
    notes: gi('pt-notes').value, isPortal: true
  };
  if (!r.name) { showToast('❌ Name required'); return; }
  d.portalRecruits = d.portalRecruits || []; d.portalRecruits.push(r); persist();
  renderRecruits('portal'); renderBoard(); renderSchoolView();
  closeModal('portal-modal');
  ['pt-name','pt-ovr','pt-from','pt-to','pt-height','pt-weight','pt-state','pt-notes'].forEach(id => gi(id).value = '');
  switchTab('recruiting', null); showToast('✅ Transfer added');
}

// ═══════════════════════════════════════════
//  SCREENSHOT PARSE (AI)
// ═══════════════════════════════════════════
function handleScreenshotUpload(e) {
  const file = e.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = async ev => {
    const base64 = ev.target.result.split(',')[1];
    const wrap = gi('ss-preview-wrap');
    gi('ss-img').src = ev.target.result;
    wrap.style.display = 'block';
    gi('ss-parse-body').innerHTML = '<tr><td colspan="14" style="text-align:center;padding:20px;color:var(--text-muted)">🔍 Analyzing screenshot with AI...</td></tr>';
    gi('ss-import-btn').style.display = 'none';
    try {
      const resp = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6', max_tokens: 1500,
          messages: [{ role:'user', content:[
            { type:'image', source:{ type:'base64', media_type: file.type, data: base64 }},
            { type:'text', text:'This is a screenshot from EA Sports CFB video game. Extract all visible player/recruit data. Return ONLY a valid JSON array (no markdown fences, no explanation). Each object: name(string), pos(string), stars(number 1-5), natRank(string), posRank(string), stateRank(string), school(string, high school name or prior college), state(2-letter), rating(string numeric rating), status(string: committed/target/lost), fromSchool(string, portal players only), notes(string, include class like TR-FR, HS, archetype, height, weight), isPortal(boolean true if transfer). Empty string for unknown fields.'}
          ]}]
        })
      });
      const data = await resp.json();
      let text = (data.content || []).map(c => c.text || '').join('');
      text = text.replace(/```json|```/g,'').trim();
      const parsed = JSON.parse(text);
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      const tbody = gi('ss-parse-body'); tbody.innerHTML = '';
      arr.forEach(r => {
        const tr = document.createElement('tr');
        const mkI = (val, w) => `<input value="${(val||'').toString().replace(/"/g,'&quot;')}" ${w?'style="width:'+w+'px"':''}>`;
        const mkS = (opts, sel) => `<select>${opts.map(o=>`<option ${o===sel?'selected':''}>${o}</option>`).join('')}</select>`;
        tr.innerHTML = `
          <td>${mkS(['HS','Portal'], r.isPortal?'Portal':'HS')}</td>
          <td>${mkI(r.name)}</td>
          <td>${mkI(r.pos,55)}</td>
          <td>${mkI(r.stars,35)}</td>
          <td>${mkI(r.natRank,45)}</td>
          <td>${mkI(r.posRank,45)}</td>
          <td>${mkI(r.stateRank,45)}</td>
          <td>${mkI(r.school)}</td>
          <td>${mkI(r.state,35)}</td>
          <td>${mkI(r.rating,45)}</td>
          <td>${mkS(['target','committed','lost'], r.status||'committed')}</td>
          <td>${mkI(r.fromSchool)}</td>
          <td>${mkI(r.notes)}</td>
          <td><button class="btn btn-danger btn-sm" onclick="this.closest('tr').remove()">✕</button></td>`;
        tr.querySelectorAll('input,select').forEach(el => el.style.cssText = 'background:transparent;border:none;color:var(--text-primary);font-size:12px;width:100%;outline:none;font-family:inherit');
        tbody.appendChild(tr);
      });
      gi('ss-import-btn').style.display = 'inline-block';
      showToast(`🔍 Found ${arr.length} players — review and import!`);
    } catch(err) {
      gi('ss-parse-body').innerHTML = `<tr><td colspan="14" style="text-align:center;padding:20px;color:var(--red)">Could not parse image. Edit rows manually or add via Bulk Add. (${err.message})</td></tr>`;
      showToast('⚠️ Auto-parse failed — edit manually');
    }
  };
  reader.readAsDataURL(file); e.target.value = '';
}

function importScreenshotRows() {
  const d = getYD(currentYear); let added = 0;
  document.querySelectorAll('#ss-parse-body tr').forEach(tr => {
    const inputs = tr.querySelectorAll('input');
    const sels = tr.querySelectorAll('select');
    const name = inputs[0]?.value?.trim(); if (!name) return;
    const type = sels[0]?.value?.toLowerCase();
    const rec = {
      name, pos: inputs[1]?.value, stars: inputs[2]?.value,
      natRank: inputs[3]?.value, posRank: inputs[4]?.value, stateRank: inputs[5]?.value,
      school: inputs[6]?.value, state: inputs[7]?.value, rating: inputs[8]?.value,
      status: sels[1]?.value || 'committed', fromSchool: inputs[9]?.value,
      notes: inputs[10]?.value, isPortal: type === 'portal'
    };
    if (type === 'portal') { d.portalRecruits = d.portalRecruits || []; d.portalRecruits.push(rec); }
    else { d.recruits = d.recruits || []; d.recruits.push(rec); }
    added++;
  });
  persist(); renderRecruits('hs'); renderRecruits('portal'); renderBoard(); renderSchoolView();
  closeModal('screenshot-modal');
  gi('ss-preview-wrap').style.display = 'none';
  gi('ss-parse-body').innerHTML = '';
  showToast(`✅ ${added} players imported!`);
  switchTab('recruiting', null);
}

// ═══════════════════════════════════════════
//  AWARDS
// ═══════════════════════════════════════════
function submitAward() {
  const d = getYD(currentYear);
  const icon = gi('a-icon').value || '🏆';
  const text = gi('a-text').value;
  const year = gi('a-year').value || currentYear;
  if (!text) { showToast('❌ Description required'); return; }
  d.awards = d.awards || []; d.awards.push({ icon, text, year }); persist();
  const list = gi('highlights-list');
  const item = document.createElement('div'); item.className = 'award-item';
  item.innerHTML = `<span class="award-icon">${icon}</span><span class="award-text" contenteditable="true" spellcheck="false">${text}</span><span class="award-year" contenteditable="true" spellcheck="false">${year}</span>`;
  list.appendChild(item);
  closeModal('award-modal');
  ['a-icon','a-text','a-year'].forEach(id => gi(id).value = '');
  showToast('✅ Highlight added');
}

// ═══════════════════════════════════════════
//  STATS
// ═══════════════════════════════════════════
function renderStats() {
  const d = getYD(currentYear);
  const grid = gi('stats-grid'); grid.innerHTML = '';
  (d.stats || defaultStats()).forEach((cat, ci) => {
    const box = document.createElement('div'); box.className = 'stats-category';
    box.innerHTML = `<div class="stats-cat-header" contenteditable="true" spellcheck="false">${cat.cat}</div>` +
      cat.rows.map(row => `<div class="stat-row"><span class="stat-row-label" contenteditable="true" spellcheck="false">${row.label}</span><span><span class="stat-row-val" contenteditable="true" spellcheck="false">${row.val}</span><span class="stat-row-rank" contenteditable="true" spellcheck="false">${row.rank}</span></span></div>`).join('');
    const ab = document.createElement('button'); ab.className = 'add-row-btn'; ab.textContent = '+ Add Stat';
    ab.onclick = () => { const d2 = getYD(currentYear); d2.stats[ci].rows.push({label:'New Stat',val:'0',rank:''}); persist(); renderStats(); };
    box.appendChild(ab);
    box.querySelectorAll('[contenteditable]').forEach(el => el.addEventListener('blur', saveStatsDOM));
    grid.appendChild(box);
  });
}

function addStatCategory() {
  const d = getYD(currentYear);
  d.stats.push({ cat:'New Category', rows:[{label:'Stat',val:'0',rank:''}] }); persist(); renderStats();
}

function saveStatsDOM() {
  const d = getYD(currentYear); d.stats = [];
  document.querySelectorAll('.stats-category').forEach(box => {
    const rows = [];
    box.querySelectorAll('.stat-row').forEach(row => rows.push({ label: row.querySelector('.stat-row-label').textContent, val: row.querySelector('.stat-row-val').textContent, rank: row.querySelector('.stat-row-rank').textContent }));
    d.stats.push({ cat: box.querySelector('.stats-cat-header').textContent, rows });
  }); persist();
}

// ═══════════════════════════════════════════
//  PHOTOS
// ═══════════════════════════════════════════
function renderPhotos() {
  const d = getYD(currentYear);
  const grid = gi('photo-grid'); grid.innerHTML = '';
  (d.photos || []).forEach((p, i) => {
    const wrap = document.createElement('div'); wrap.className = 'photo-wrap';
    wrap.innerHTML = `<div class="photo-slot" style="cursor:default"><img src="${p.url}"><div class="photo-overlay"><button class="btn btn-danger btn-sm" onclick="deletePhoto(${i})">🗑 Delete</button></div></div><span class="photo-caption" contenteditable="true" spellcheck="false" onblur="savePhotoCaption(${i},this.textContent)">${p.caption || ''}</span>`;
    grid.appendChild(wrap);
  });
  const add = document.createElement('div'); add.className = 'photo-slot'; add.onclick = triggerPhotoUpload;
  add.innerHTML = '<div style="font-size:28px">📸</div><div style="font-size:11px;color:var(--text-muted);margin-top:6px">Upload Screenshot</div>';
  grid.appendChild(add);
}

function triggerPhotoUpload() { gi('photo-upload-input').click(); }
function handlePhotoUpload(e) {
  const d = getYD(currentYear); let loaded = 0;
  Array.from(e.target.files).forEach(f => {
    const r = new FileReader();
    r.onload = ev => {
      d.photos = d.photos || []; d.photos.push({ url: ev.target.result, caption: f.name.replace(/\.[^.]+$/, '') });
      if (++loaded === e.target.files.length) { persist(); renderPhotos(); showToast(`✅ ${loaded} photo(s) added`); }
    }; r.readAsDataURL(f);
  }); e.target.value = '';
}
function deletePhoto(i) { getYD(currentYear).photos.splice(i, 1); persist(); renderPhotos(); }
function savePhotoCaption(i, cap) { const d = getYD(currentYear); if (d.photos[i]) d.photos[i].caption = cap; persist(); }

// ═══════════════════════════════════════════
//  HISTORY
// ═══════════════════════════════════════════
function renderHistory() {
  const tbody = gi('history-body'); tbody.innerHTML = '';
  for (let y = MIN_YEAR; y <= MAX_YEAR; y++) {
    const d = dynastyData[y]; const isCurr = y === currentYear;
    const tr = document.createElement('tr'); tr.className = 'history-row' + (isCurr ? ' cur-year' : '');
    tr.innerHTML = `
      <td style="font-size:15px">${y}${isCurr ? ' ◀' : ''}</td>
      <td contenteditable="true" spellcheck="false">${d ? d.record : ''}</td>
      <td contenteditable="true" spellcheck="false">${d ? d.confRecord : ''}</td>
      <td contenteditable="true" spellcheck="false">${d ? d.rank : ''}</td>
      <td contenteditable="true" spellcheck="false"></td>
      <td contenteditable="true" spellcheck="false"></td>
      <td contenteditable="true" spellcheck="false">${d ? d.recruitRank : ''}</td>
      <td contenteditable="true" spellcheck="false">${d ? d.ovr : ''}</td>
      <td contenteditable="true" spellcheck="false"></td>`;
    tr.onclick = e => { if (e.target.tagName !== 'TD') setYear(y); };
    tbody.appendChild(tr);
  }
}

// ═══════════════════════════════════════════
//  LOGO
// ═══════════════════════════════════════════
function triggerLogoUpload() { gi('logo-upload').click(); }
function handleLogoUpload(e) {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = ev => {
    const slot = document.querySelector('.team-logo-slot');
    slot.innerHTML = `<input type="file" id="logo-upload" accept="image/*" style="display:none" onchange="handleLogoUpload(event)"><img src="${ev.target.result}" style="width:100%;height:100%;object-fit:cover">`;
    dynastyData._logoUrl = ev.target.result; persist();
  }; r.readAsDataURL(f); e.target.value = '';
}

// ═══════════════════════════════════════════
//  MODALS — inject HTML
// ═══════════════════════════════════════════
function buildModals() {
  const posOpts = ['QB','RB','HB','WR','TE','OT','OG','LG','RG','C','OL','DE','DT','DL','LEDG','REDG','LB','MLB','OLB','CB','S','FS','SS','K','P','LS','ATH'].map(p=>`<option>${p}</option>`).join('');
  const classOpts = ['FR','SO','JR','SR','GR','TR (FR)','TR (SO)','TR (JR)','TR (SR)','HS'].map(c=>`<option>${c}</option>`).join('');
  const trClassOpts = ['TR (FR)','TR (SO)','TR (JR)','TR (SR)'].map(c=>`<option>${c}</option>`).join('');
  document.getElementById('modals-container').innerHTML = `

  <!-- SCHEDULE -->
  <div class="modal-overlay" id="schedule-modal">
  <div class="modal"><div class="modal-title">Add Game <button class="modal-close" onclick="closeModal('schedule-modal')">×</button></div>
  <div class="form-grid-3">
    <div class="form-row"><label class="form-label">Week #</label><input class="form-input" id="g-week" type="number" placeholder="1"></div>
    <div class="form-row"><label class="form-label">Date</label><input class="form-input" id="g-date" placeholder="Aug 30"></div>
    <div class="form-row"><label class="form-label">H/A</label><select class="form-select" id="g-location"><option value="vs">Home (vs)</option><option value="@">Away (@)</option><option value="N">Neutral (N)</option></select></div>
  </div>
  <div class="form-grid-2">
    <div class="form-row"><label class="form-label">Opponent</label><input class="form-input" id="g-opponent" placeholder="Team Name"></div>
    <div class="form-row"><label class="form-label">Opp Rank</label><input class="form-input" id="g-opprank" placeholder="#3"></div>
  </div>
  <div class="form-grid-2">
    <div class="form-row"><label class="form-label">Result</label><select class="form-select" id="g-result"><option value="TBD">TBD</option><option value="W">Win</option><option value="L">Loss</option></select></div>
    <div class="form-row"><label class="form-label">Score</label><input class="form-input" id="g-score" placeholder="35-21"></div>
  </div>
  <div class="form-row"><label class="form-label">Notes</label><input class="form-input" id="g-notes" placeholder="OT, key injury, etc."></div>
  <div class="modal-actions"><button class="btn btn-ghost" onclick="closeModal('schedule-modal')">Cancel</button><button class="btn btn-primary" onclick="submitGame()">Add Game</button></div>
  </div></div>

  <!-- PLAYER -->
  <div class="modal-overlay" id="player-modal">
  <div class="modal"><div class="modal-title">Add Player <button class="modal-close" onclick="closeModal('player-modal')">×</button></div>
  <div class="form-grid-3">
    <div class="form-row"><label class="form-label">Jersey #</label><input class="form-input" id="p-num" type="number" placeholder="1"></div>
    <div class="form-row"><label class="form-label">Position</label><select class="form-select" id="p-pos">${posOpts}</select></div>
    <div class="form-row"><label class="form-label">Class</label><select class="form-select" id="p-year">${classOpts}</select></div>
  </div>
  <div class="form-grid-2">
    <div class="form-row"><label class="form-label">Full Name</label><input class="form-input" id="p-name" placeholder="First Last"></div>
    <div class="form-row"><label class="form-label">Overall Rating</label><input class="form-input" id="p-ovr" type="number" min="0" max="99" placeholder="78"></div>
  </div>
  <div class="form-grid-3">
    <div class="form-row"><label class="form-label">Stars</label><select class="form-select" id="p-stars"><option value="0">Unrated</option><option value="2">2★</option><option value="3">3★</option><option value="4">4★</option><option value="5">5★</option></select></div>
    <div class="form-row"><label class="form-label">Height</label><input class="form-input" id="p-height" placeholder="6'2&quot;"></div>
    <div class="form-row"><label class="form-label">Weight (lbs)</label><input class="form-input" id="p-weight" type="number" placeholder="215"></div>
  </div>
  <div class="form-grid-2">
    <div class="form-row"><label class="form-label">Hometown</label><input class="form-input" id="p-hometown" placeholder="City, ST"></div>
    <div class="form-row"><label class="form-label">Dev Trait</label><select class="form-select" id="p-dev"><option value="">Normal</option><option value="Impact">Impact</option><option value="Star">Star</option><option value="Elite">Elite</option></select></div>
  </div>
  <div class="form-row"><label class="form-label">Notes (archetype, injury, etc.)</label><input class="form-input" id="p-notes" placeholder="Pocket Passer, torn ACL, etc."></div>
  <div class="modal-actions"><button class="btn btn-ghost" onclick="closeModal('player-modal')">Cancel</button><button class="btn btn-primary" onclick="submitPlayer()">Add Player</button></div>
  </div></div>

  <!-- BULK RECRUITS -->
  <div class="modal-overlay" id="bulk-modal">
  <div class="modal modal-wide"><div class="modal-title">Bulk Add Recruits <button class="modal-close" onclick="closeModal('bulk-modal')">×</button></div>
  <p style="font-size:12px;color:var(--text-secondary);margin-bottom:12px">Each row = one recruit. Fill in what you know. Type: HS or Portal. Use the Prior School column for transfer portal players.</p>
  <div style="overflow-x:auto">
    <table class="bulk-table"><thead><tr><th>Type</th><th>Name</th><th>Pos</th><th>★</th><th>Nat#</th><th>Pos#</th><th>St#</th><th>HS / School</th><th>ST</th><th>Rating</th><th>Status</th><th>Prior School (portal)</th><th>Notes</th><th></th></tr></thead>
    <tbody id="bulk-body"></tbody></table>
  </div>
  <button class="add-row-btn" style="margin-top:8px;border-radius:6px;border:1px dashed var(--border)" onclick="addBulkRow()">+ Add Row</button>
  <div class="modal-actions"><button class="btn btn-ghost" onclick="closeModal('bulk-modal')">Cancel</button><button class="btn btn-primary" onclick="submitBulk()">Import All Recruits</button></div>
  </div></div>

  <!-- PORTAL -->
  <div class="modal-overlay" id="portal-modal">
  <div class="modal"><div class="modal-title">Add Transfer Portal Player <button class="modal-close" onclick="closeModal('portal-modal')">×</button></div>
  <div class="form-grid-2">
    <div class="form-row"><label class="form-label">Player Name</label><input class="form-input" id="pt-name" placeholder="First Last"></div>
    <div class="form-row"><label class="form-label">Position</label><select class="form-select" id="pt-pos">${posOpts}</select></div>
  </div>
  <div class="form-grid-3">
    <div class="form-row"><label class="form-label">Stars</label><select class="form-select" id="pt-stars"><option value="2">2★</option><option value="3">3★</option><option value="4">4★</option><option value="5">5★</option></select></div>
    <div class="form-row"><label class="form-label">OVR Rating</label><input class="form-input" id="pt-ovr" type="number" placeholder="82"></div>
    <div class="form-row"><label class="form-label">Status</label><select class="form-select" id="pt-status"><option value="target">Targeting</option><option value="committed">Signed</option><option value="lost">Missed</option></select></div>
  </div>
  <div class="form-grid-2">
    <div class="form-row"><label class="form-label">⬅️ Prior School (came from)</label><input class="form-input" id="pt-from" placeholder="e.g. Ohio State"></div>
    <div class="form-row"><label class="form-label">➡️ New School (going to)</label><input class="form-input" id="pt-to" placeholder="Your team name"></div>
  </div>
  <div class="form-grid-3">
    <div class="form-row"><label class="form-label">Transfer Class</label><select class="form-select" id="pt-class">${trClassOpts}</select></div>
    <div class="form-row"><label class="form-label">Height</label><input class="form-input" id="pt-height" placeholder="6'2&quot;"></div>
    <div class="form-row"><label class="form-label">Weight</label><input class="form-input" id="pt-weight" type="number" placeholder="215"></div>
  </div>
  <div class="form-row"><label class="form-label">Hometown / State</label><input class="form-input" id="pt-state" placeholder="City, ST"></div>
  <div class="form-row"><label class="form-label">Notes</label><input class="form-input" id="pt-notes" placeholder="Archetype, reason for transfer, etc."></div>
  <div class="modal-actions"><button class="btn btn-ghost" onclick="closeModal('portal-modal')">Cancel</button><button class="btn btn-primary" onclick="submitPortal()">Add Transfer</button></div>
  </div></div>

  <!-- SCREENSHOT PARSE -->
  <div class="modal-overlay" id="screenshot-modal">
  <div class="modal modal-wide"><div class="modal-title">Parse Game Screenshot <button class="modal-close" onclick="closeModal('screenshot-modal')">×</button></div>
  <p style="font-size:12px;color:var(--text-secondary);margin-bottom:12px">Upload a screenshot from CFB 27. AI will read the image and pre-fill player data. Review each row, then click Import.</p>
  <div class="screenshot-drop" id="ss-drop" onclick="gi('ss-file').click()">
    <div style="font-size:32px">📷</div>
    <div style="font-size:13px;color:var(--text-secondary);margin-top:8px">Click to upload — or drag & drop a screenshot</div>
  </div>
  <input type="file" id="ss-file" accept="image/*" style="display:none" onchange="handleScreenshotUpload(event)">
  <div id="ss-preview-wrap" style="display:none">
    <img id="ss-img" style="width:100%;border-radius:8px;margin-bottom:12px;border:1px solid var(--border)">
    <p style="font-size:12px;color:var(--text-secondary);margin-bottom:8px">Review rows — edit any field, remove bad rows, then import:</p>
    <div style="overflow-x:auto">
      <table class="bulk-table"><thead><tr><th>Type</th><th>Name</th><th>Pos</th><th>★</th><th>Nat#</th><th>Pos#</th><th>St#</th><th>School</th><th>ST</th><th>Rating</th><th>Status</th><th>Prior School</th><th>Notes</th><th></th></tr></thead>
      <tbody id="ss-parse-body"></tbody></table>
    </div>
  </div>
  <div class="modal-actions"><button class="btn btn-ghost" onclick="closeModal('screenshot-modal')">Cancel</button><button class="btn btn-primary" id="ss-import-btn" style="display:none" onclick="importScreenshotRows()">Import All</button></div>
  </div></div>

  <!-- AWARD -->
  <div class="modal-overlay" id="award-modal">
  <div class="modal"><div class="modal-title">Add Highlight / Award <button class="modal-close" onclick="closeModal('award-modal')">×</button></div>
  <div class="form-grid-2">
    <div class="form-row"><label class="form-label">Icon (Emoji)</label><input class="form-input" id="a-icon" placeholder="🏆" maxlength="4"></div>
    <div class="form-row"><label class="form-label">Year</label><input class="form-input" id="a-year" placeholder="2027"></div>
  </div>
  <div class="form-row"><label class="form-label">Description</label><input class="form-input" id="a-text" placeholder="CFP National Championship, Heisman Winner, etc."></div>
  <div class="modal-actions"><button class="btn btn-ghost" onclick="closeModal('award-modal')">Cancel</button><button class="btn btn-primary" onclick="submitAward()">Add</button></div>
  </div></div>`;

  // Screenshot drag/drop
  const drop = gi('ss-drop');
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('drag-over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('drag-over'));
  drop.addEventListener('drop', e => {
    e.preventDefault(); drop.classList.remove('drag-over');
    const f = e.dataTransfer.files[0];
    if (f) { const dt = new DataTransfer(); dt.items.add(f); gi('ss-file').files = dt.files; handleScreenshotUpload({ target: { files: [f], value:'' } }); }
  });

  // Close on overlay click
  document.querySelectorAll('.modal-overlay').forEach(o => o.addEventListener('click', e => { if (e.target === o) o.classList.remove('open'); }));
}

function openModal(id) {
  document.getElementById(id).classList.add('open');
  if (id === 'bulk-modal' && gi('bulk-body').children.length === 0) { addBulkRow(); addBulkRow(); addBulkRow(); }
}
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

// ═══════════════════════════════════════════
//  TOAST
// ═══════════════════════════════════════════
function showToast(msg) {
  const t = gi('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(t._timer); t._timer = setTimeout(() => t.classList.remove('show'), 3000);
}

// ═══════════════════════════════════════════
//  AUTO-SAVE HOOKS
// ═══════════════════════════════════════════
function attachAutoSave() {
  ['sb-record','sb-rank','sb-conf','sb-ovr','sb-streak','sb-recruit',
   'team-name','team-conference','ov-ppg','ov-yardspg','ov-defppg',
   'ov-ppg-rank','ov-yardspg-rank','ov-defppg-rank','season-notes','recruiting-notes'
  ].forEach(id => { const el = gi(id); if (el) el.addEventListener('blur', () => saveCurrentYear()); });
}

// ═══════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════
(function init() {
  // Load saved data
  try { const s = localStorage.getItem('cfb27-dynasty'); if (s) dynastyData = JSON.parse(s); } catch(e) {}

  // Restore logo
  if (dynastyData._logoUrl) {
    const slot = document.querySelector('.team-logo-slot');
    if (slot) slot.innerHTML = `<input type="file" id="logo-upload" accept="image/*" style="display:none" onchange="handleLogoUpload(event)"><img src="${dynastyData._logoUrl}" style="width:100%;height:100%;object-fit:cover">`;
  }

  // Pre-populate 2027 from screenshot if fresh
  const d2027 = getYD(2027);
  if (!d2027._initialized) {
    d2027._initialized = true;
    d2027.teamName = 'USC TROJANS'; d2027.teamConference = 'BIG TEN · 4TH PLACE';
    d2027.record = '11-3'; d2027.rank = '12'; d2027.confRecord = '7-1'; d2027.ovr = '99';
    const fromScreenshot = [
      {name:'G. Page',pos:'QB',stars:4,natRank:'4',posRank:'1',stateRank:'1',state:'FL',status:'committed',notes:'Pocket Passer · TR (FR) · 6\'4" 198lbs · Seffner FL',isPortal:true,fromSchool:''},
      {name:'B. Johnson',pos:'DT',stars:4,natRank:'9',posRank:'1',stateRank:'2',state:'TX',status:'committed',notes:'TR (JR) · 6\'3" 304lbs',isPortal:true,fromSchool:''},
      {name:'D. Purvis',pos:'CB',stars:5,natRank:'14',posRank:'3',stateRank:'3',state:'CA',status:'committed',notes:'HS · 5\'11" 191lbs'},
      {name:'R. Warmack',pos:'LG',stars:4,natRank:'19',posRank:'3',stateRank:'2',state:'SC',status:'committed',notes:'TR (SO) · 6\'1" 319lbs',isPortal:true,fromSchool:''},
      {name:'L. Briscoe',pos:'WR',stars:5,natRank:'28',posRank:'7',stateRank:'1',state:'UT',status:'committed',notes:'HS · 6\'5" 205lbs'},
      {name:'N. Busby',pos:'HB',stars:4,natRank:'55',posRank:'8',stateRank:'4',state:'GA',status:'committed',notes:'TR (JR) · 6\'0" 207lbs',isPortal:true,fromSchool:''},
      {name:'M. Coutee',pos:'DT',stars:4,natRank:'64',posRank:'4',stateRank:'6',state:'TX',status:'committed',notes:'HS · 6\'2" 281lbs'},
      {name:'T. Cotter',pos:'WR',stars:4,natRank:'68',posRank:'18',stateRank:'5',state:'CA',status:'committed',notes:'TR (JR) · 6\'3" 170lbs',isPortal:true,fromSchool:''},
      {name:'C. Coffee',pos:'LEDG',stars:4,natRank:'77',posRank:'7',stateRank:'2',state:'NV',status:'committed',notes:'HS · 6\'3" 244lbs'},
      {name:'J. Gandy',pos:'HB',stars:4,natRank:'88',posRank:'13',stateRank:'5',state:'FL',status:'committed',notes:'TR (JR) · 5\'11" 209lbs',isPortal:true,fromSchool:''},
    ];
    fromScreenshot.forEach(r => {
      if (r.isPortal) { d2027.portalRecruits.push(r); }
      else { d2027.recruits.push(r); }
    });
    persist();
  }

  buildModals();
  attachAutoSave();
  document.getElementById('year-display').textContent = currentYear;
  loadYear(currentYear);

  // Close year dropdown on outside click
  document.addEventListener('click', e => { if (!e.target.closest('.year-picker-wrap')) gi('year-dropdown').classList.add('hidden'); });
  // ESC closes modals
  document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open')); });
  // Keyboard shortcut: Ctrl+S
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); saveData(); } });
})();
