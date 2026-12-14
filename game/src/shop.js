import { lures, rods } from './config.js';
import { drawFish } from './render.js';

export function openLedger() {
  return { coins: 0, earned: 0, record: [], rod: 0, lure: 0, rodOwned: new Set([0]),
    lureOwned: new Set([0]), capacity: 8 };
}

export function keepCatch(ledger, fish, location, light) {
  const fresh = !ledger.record.some(entry => entry.kind === fish.kind);
  const entry = { ...fish, location, light, fresh, sold: false };
  ledger.record.push(entry);
  return entry;
}

export const haul = ledger => ledger.record.filter(fish => !fish.sold);
export const haulValue = ledger => haul(ledger).reduce((sum, fish) => sum + fish.value, 0);

export function trade(ledger, command) {
  if (command === 'sell') {
    const price = haulValue(ledger);
    if (!price) return false;
    haul(ledger).forEach(fish => { fish.sold = true; });
    ledger.earned += price;
    ledger.coins += price;
    return `Sold haul for ${price} coins`;
  }
  if (command === 'creel' && ledger.capacity === 8 && ledger.coins >= 46) {
    ledger.capacity = 16;
    ledger.coins -= 46;
    return 'Upgraded to Wicker Creel';
  }
  const [slot, key] = command.split('-');
  if (slot !== 'rod' && slot !== 'lure') return false;
  const index = Number(key);
  const item = (slot === 'rod' ? rods : lures)[index];
  if (!item) return false;
  const owned = ledger[slot + 'Owned'];
  if (!owned.has(index)) {
    if (ledger.coins < item.cost) return false;
    ledger.coins -= item.cost;
    owned.add(index);
  }
  ledger[slot] = index;
  return `Equipped ${item.name}`;
}

function equipment(ledger, slot, gear) {
  return gear.map((item, index) => {
    const equipped = ledger[slot] === index;
    const owned = ledger[slot + 'Owned'].has(index);
    const label = equipped ? 'Equipped' : owned ? 'Equip' : item.cost + ' coins';
    return `<div class="receipt"><span>${item.name}</span>
      <button data-trade="${slot}-${index}" ${equipped || (!owned && ledger.coins < item.cost) ? 'disabled' : ''}>${label}</button></div>`;
  }).join('');
}

export function showPanel(panel, name, ledger, latest) {
  panel.hidden = !name;
  if (!name) return;
  const close = '<button class="close" data-action="close" aria-label="Close panel">×</button>';
  if (name === 'shop') {
    panel.innerHTML = `${close}<small>LAKESIDE EXCHANGE</small><h2>Boathouse</h2>
      <div class="sale"><strong>${haulValue(ledger)} coins in catch</strong>
      <button data-trade="sell" class="primary" ${haulValue(ledger) ? '' : 'disabled'}>Sell all</button></div>
      <small>${ledger.earned} COINS EARNED TODAY · ${ledger.coins} TO SPEND</small>
      <div class="gear-list"><div><h3>Rods</h3><small>REACH & LINE STRENGTH</small>${equipment(ledger,'rod',rods)}</div>
      <div><h3>Lures</h3><small>FLASH · SPIN · GLOW</small>${equipment(ledger,'lure',lures)}</div></div>
      <div class="receipt"><span><strong>Wicker Creel</strong><br>16 fish capacity</span>
      <button data-trade="creel" ${ledger.capacity > 8 || ledger.coins < 46 ? 'disabled' : ''}>${ledger.capacity > 8 ? 'Owned' : '46 coins'}</button></div>`;
    return;
  }
  const card = latest ? `<canvas class="portrait" width="324" height="78" aria-label="${latest.kind.name} portrait"></canvas>
    <div class="receipt"><div><strong>${latest.kind.name}</strong><br>${latest.size.toFixed(2)} kg · ${latest.length} cm</div>
    <div><strong>${latest.value} coins</strong><br>${latest.fresh ? 'New species! · ' : ''}${'★'.repeat(latest.kind.stars)}</div></div>` : '';
  const entries = [...ledger.record].reverse().map((fish, index) =>
    `<div class="receipt"><span>${ledger.record.length-index}. ${fish.kind.name}<br><small>${fish.location} · ${fish.light}</small></span>
    <span>${fish.value} coins${fish.sold ? ' · sold' : ''}</span></div>`).join('');
  panel.innerHTML = `${close}<small>${latest ? 'CATCH RECORDED' : 'TODAY AT GLASSWATER'}</small><h2>Catch Ledger</h2>
    ${card}<div class="sale"><strong>${ledger.record.length} landed</strong><span>${haulValue(ledger)} haul · ${ledger.earned} sold</span></div>
    ${entries || '<p>Your first catch will appear here.</p>'}`;
  if (latest) {
    const portrait = panel.querySelector('canvas').getContext('2d');
    portrait.strokeStyle = '#a5d0bb47';
    for(let i=0;i<4;i++) {
      portrait.beginPath();portrait.ellipse(162,42,60+i*29,14+i*5,0,0,Math.PI*2);portrait.stroke();
    }
    drawFish(portrait,latest,152,39,1.3,-.12);
  }
}
