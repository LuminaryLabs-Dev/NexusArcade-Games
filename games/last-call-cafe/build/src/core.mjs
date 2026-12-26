export const SAVE_KEY = 'nexus-last-call-cafe-v1';
export const RUSH_SECONDS = 300;
export const MENU = {
  espresso: { title: 'Espresso', steps: ['grind', 'brew'], value: 80, patience: 36 },
  latte: { title: 'Oat latte', steps: ['grind', 'steam', 'pour'], value: 125, patience: 48 },
  croissant: { title: 'Warm croissant', steps: ['warm', 'plate'], value: 95, patience: 42 },
  garden: { title: 'Garden toast', steps: ['chop', 'toast', 'plate'], value: 140, patience: 54 },
};
export const ACTIONS = ['grind', 'brew', 'steam', 'pour', 'warm', 'chop', 'toast', 'plate', 'serve'];
export const SCHEDULE = [0, 15, 28, 42, 55, 68, 80, 93, 105, 117, 130, 142, 154, 166, 178, 190, 202, 214, 226, 245, 248, 262, 274, 286];
const ORDERS = ['espresso', 'latte', 'croissant', 'garden'];

export function freshSave() { return { version: 1, bestScore: 0, bestServed: 0, upgrades: [] }; }
export function parseSave(raw) {
  try {
    const value = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!value || value.version !== 1 || !Number.isFinite(value.bestScore) || value.bestScore < 0 || !Number.isFinite(value.bestServed) || value.bestServed < 0 || !Array.isArray(value.upgrades)) return freshSave();
    return { version: 1, bestScore: Math.floor(value.bestScore), bestServed: Math.floor(value.bestServed), upgrades: value.upgrades.filter((x) => typeof x === 'string').slice(0, 3) };
  } catch { return freshSave(); }
}
export function newRush(upgrades = []) {
  return { time: 0, score: 0, served: 0, missed: 0, hearts: 3, combo: 0, bestCombo: 0, queue: [], nextGuest: 0, guestSerial: 1, selected: null, progress: 0, upgrades: [...new Set(upgrades)].slice(0, 3), paused: false, upgradeDue: false, lastUpgradeAt: 0, state: 'ready', rail: null, railServed: 0, lastRoute: null, notice: 'First order is up. Read the ticket, then build it step by step.', events: [] };
}
export function startRush(s) { if (!s || s.state !== 'ready') return false; s.state = 'playing'; s.notice = 'First order is up. Read the ticket, then build it step by step.'; return true; }
export function activeGuest(s) { return s.queue[0] ?? null; }
export function recipe(s) { const guest = activeGuest(s); return guest ? MENU[guest.order] : null; }
export function nextStep(s) { const r = recipe(s); return r?.steps[s.progress] ?? null; }
export function spawnGuest(s, order = ORDERS[(s.guestSerial - 1) % ORDERS.length]) {
  const recipe = MENU[order];
  if (!recipe || s.queue.length >= 4) { s.missed++; s.hearts = Math.max(0, s.hearts - 1); s.combo = 0; s.lastRoute = null; s.events.push({ type: 'miss', reason: recipe ? 'The line is full' : 'Unknown order' }); if (!s.hearts) s.state = 'over'; return null; }
  const guest = { id: s.guestSerial++, order, patience: recipe.patience + (s.upgrades.includes('calm-counter') ? 10 : 0), maxPatience: recipe.patience + (s.upgrades.includes('calm-counter') ? 10 : 0), enteredAt: s.time };
  s.queue.push(guest); s.events.push({ type: 'arrive', id: guest.id, order }); return guest;
}
export function chooseUpgrade(s, id) {
  const choices = upgradeChoices(s);
  if (s.state !== 'playing' || !s.upgradeDue || !choices.includes(id) || s.upgrades.includes(id)) return false;
  s.upgrades.push(id); s.upgradeDue = false; s.lastUpgradeAt = s.time; s.paused = false;
  for (const guest of s.queue) if (id === 'calm-counter') { guest.maxPatience += 10; guest.patience += 10; }
  s.notice = ({ 'calm-counter': 'Calm Counter: every customer can wait a little longer.', 'sharp-tools': 'Sharp Tools: wrong turns no longer cost patience.', 'generous-tips': 'Generous Tips: quick service pays more.', 'welcome-back': 'Welcome Back: immediate service helps the next guest.', 'padded-stop': 'Padded Stop: wider bell target.', 'regulars': 'Regulars: changing delivery routes pays extra.' })[id];
  s.events.push({ type: 'upgrade', id }); return true;
}
export function act(s, action) {
  s.events = [];
  if (s.state !== 'playing' || s.paused || s.upgradeDue || !ACTIONS.includes(action)) return s;
  const guest = activeGuest(s), r = recipe(s);
  if (!guest || !r) { s.notice = 'No ticket at the counter yet.'; return s; }
  const expected = nextStep(s);
  if (s.rail?.moving && action !== 'serve') return s;
  if (action === expected) {
    s.progress++; s.notice = `${action[0].toUpperCase()}${action.slice(1)} done · ${s.progress}/${r.steps.length}`; s.events.push({ type: 'prep', action });
    return s;
  }
  if (s.rail?.moving && action !== 'serve') return s;
  if (action === 'serve') {
    if (s.rail?.moving) return railAction(s);
    if (s.progress < r.steps.length) { s.notice = `Still needs ${r.steps.slice(s.progress).join(' → ')}.`; s.events.push({ type: 'early-serve' }); return s; }
    return deliver(s);
  }
  s.notice = `Not yet. The ticket needs ${expected}.`; s.events.push({ type: 'wrong', expected });
  if (!s.upgrades.includes('sharp-tools')) guest.patience = Math.max(0, guest.patience - 4);
  expireHead(s); return s;
}
export const UPGRADE_INFO={
 'calm-counter':['Calm Counter','Guests wait longer and patience drains more slowly.'],
 'sharp-tools':['Sharp Tools','Wrong stations no longer cost patience.'],
 'generous-tips':['Generous Tips','Quick orders pay larger tips.'],
 'welcome-back':['Welcome Back','Direct service restores 3s to the next guest.'],
 'padded-stop':['Padded Stop','A wider target makes bell stops easier.'],
 'regulars':['Regulars','Switch service routes in a streak for 12 coins.'],
};
export function upgradeChoices(s){return [['calm-counter','welcome-back'],['sharp-tools','padded-stop'],['generous-tips','regulars']].map(pair=>pair.find(x=>!s.upgrades.includes(x))??null);}
export function rushPressure(time){return time<245?1:time<267?1.27:1.42;}
export function railTarget(s){return Boolean(s.rail?.moving && s.rail.x >= (s.upgrades.includes('padded-stop')?.7:.8) && s.rail.x <= (s.upgrades.includes('padded-stop')?1.100001:1.000001));}
function deliver(s, premium=0) {
  const guest=activeGuest(s), r=recipe(s);
  if (!guest || guest.patience <= 0 || s.state !== 'playing' || s.time >= RUSH_SECONDS) return s;
  const tip=Math.round((s.upgrades.includes('generous-tips')?55:35)*Math.min(1,guest.patience/guest.maxPatience));
  const route=premium?'rail':'direct';const switched=s.combo&&s.lastRoute&&s.lastRoute!==route&&s.upgrades.includes('regulars')?12:0;
  const payout=r.value+tip+Math.min(s.combo,8)*8+premium+switched;
  s.score+=payout; s.served++; s.combo++; s.bestCombo=Math.max(s.bestCombo,s.combo);
  if(premium)s.railServed++;
  s.lastRoute=route; s.queue.shift(); s.progress=0;s.rail=null;
  const next=activeGuest(s);if(!premium&&next?.patience>0&&s.upgrades.includes('welcome-back'))next.patience=Math.min(next.maxPatience,next.patience+3);
  s.notice=`Order served · ${payout} coins${premium?' · bell premium +'+premium:''}${s.combo>1?' · streak '+s.combo:''}`;
  s.events.push({type:'serve',id:guest.id,score:payout,premium});expireHead(s);return s;
}
function expireHead(s){
  while(s.state==='playing' && s.queue[0]?.patience<=0){
    const guest=s.queue.shift();s.missed++;s.hearts=Math.max(0,s.hearts-1);s.combo=0;s.lastRoute=null;s.progress=0;s.rail=null;
    s.notice=`${MENU[guest.order].title} waited too long. The next ticket is ready.`;s.events.push({type:'miss',id:guest.id,reason:'patience'});
    if(!s.hearts)s.state='over';
  }
}
export function railAction(s) {
  const guest=activeGuest(s),r=recipe(s);
  if(!guest||s.state!=='playing'||s.paused||s.upgradeDue||s.progress<r.steps.length)return s;
  if(s.rail?.moving){
    const x=s.rail.x;
    if(railTarget(s))return deliver(s,s.time>=240?50:30);
    s.rail.moving=false;s.notice='Missed the bell. Tray returned; Serve now still works.';return s;
  }
  if(s.rail?.id===guest.id)return s;
  const rate=(s.upgrades.includes('calm-counter')?.78:1)*(rushPressure(s.time));
  if(guest.patience/rate<4.1||RUSH_SECONDS-s.time<4.1){s.notice='Not enough time for the bell. Serve now.';return s;}
  s.rail={id:guest.id,x:0,moving:true};s.notice='Ring the bell inside the brass zone.';return s;
}
export function discardPrep(s) {
 if(s.state!=='playing'||s.paused||s.upgradeDue||s.rail?.moving||!s.progress)return false;
 s.progress=0;s.rail=null;s.notice='Prep cleared.';s.events=[{type:'discard'}];return true;
}
export function skipUpgrade(s) {
 if(!s.upgradeDue)return false;
 s.lastUpgradeAt=s.time; s.upgradeDue=false;s.paused=false; return true;
}
export function tick(s, delta) {
  s.events = [];
  if (s.state !== 'playing' || s.paused) return s;
  const dt = Math.max(0, Math.min(Number.isFinite(delta) ? delta : 0, .1));
  if (dt === 0) return s;
  const previous = s.time; s.time = Math.min(RUSH_SECONDS, s.time + dt);
  while (s.nextGuest < SCHEDULE.length && SCHEDULE[s.nextGuest] <= s.time) {
    if(s.state!=='playing')break;
    spawnGuest(s); s.nextGuest++;
  }
  const patienceRate = (s.upgrades.includes('calm-counter') ? .78 : 1)*(rushPressure(s.time));
  for (const guest of s.queue) guest.patience = Math.max(0, guest.patience - dt * patienceRate);
  expireHead(s);
  if(s.rail?.moving){s.rail.x+=dt*.2;if(s.rail.x>=1.2){s.rail.moving=false;s.notice='Bell missed. Your tray is back at the counter.';s.events.push({type:'rail-return'});}}
  const milestone = Math.floor(s.time / 60);
  if (s.state === 'playing' && s.time < RUSH_SECONDS && milestone > 0 && milestone <= 3 && milestone > Math.floor(s.lastUpgradeAt / 60) && s.upgrades.length < Math.min(3, milestone)) {
    s.upgradeDue = true; s.paused = true; s.notice = 'Rush lull! Choose one counter upgrade.'; s.events.push({ type: 'upgrade-due' });
  }
  if (s.time >= RUSH_SECONDS && s.state === 'playing') { s.state = 'won'; s.paused = false; s.notice = 'Closing time.'; s.events.push({ type: 'close', elapsed: s.time - previous }); }
  return s;
}
export function finishSave(save, run) {
  if (!['won', 'over'].includes(run.state)) throw new Error('The rush is still running');
  const current = parseSave(save);
  return { version: 1, bestScore: Math.max(current.bestScore, Math.floor(run.score)), bestServed: Math.max(current.bestServed, run.served), upgrades: run.upgrades.slice(0, 3) };
}
