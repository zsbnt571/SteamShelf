'use strict';
const Core = (() => {
  const games = { 753: 'Steam 社区', 730: 'CS2', 570: 'Dota 2', 440: 'TF2', 252490: 'Rust', 578080: 'PUBG' };
  const currency = {1:'USD',2:'GBP',3:'EUR',4:'CHF',5:'RUB',6:'PLN',7:'BRL',8:'JPY',9:'NOK',10:'IDR',
    11:'MYR',12:'PHP',13:'SGD',14:'THB',15:'VND',16:'KRW',18:'UAH',19:'MXN',20:'CAD',21:'AUD',22:'NZD',
    23:'CNY',24:'INR',25:'CLP',26:'PEN',27:'COP',28:'ZAR',29:'HKD',30:'TWD',31:'SAR',32:'AED',35:'ILS',
    37:'KZT',38:'KWD',39:'QAR',40:'CRC',41:'UYU'};
  const signs = {1:'$ US$ $USD',2:'£',3:'€',4:'CHF',5:'руб. руб ₽',6:'zł',7:'R$',8:'¥ ￥',9:'kr',
    10:'Rp',11:'RM',12:'P ₱',13:'S$',14:'฿',15:'₫',16:'₩',18:'₴ грн. грн',19:'Mex$ MX$',20:'CDN$ CA$ C$',
    21:'A$ AU$',22:'NZ$',23:'¥ ￥ CN¥ RMB',24:'₹',25:'CLP$',26:'S/. S/',27:'COL$ COP$',28:'R',29:'HK$',
    30:'NT$',31:'SR',32:'AED',35:'₪',37:'₸',38:'KD',39:'QR',40:'₡',41:'$U'};
  const comma = id => [3,5,6,7,9,15,18,25,27,37,40,41].includes(Number(id));
  // Offline defaults. On a live inventory use the wallet's own market increment.
  function increment(id) {
    return ({15:50000,16:1000,40:500})[id] || ([8,10,18,24,25,27,30,37,41].includes(Number(id)) ? 100 : 1);
  }
  const game = app => games[app] || 'App ' + app;
  const digit = v => typeof v === 'string' && /^[1-9]\d{0,19}$/.test(v);
  const validMoney = n => Number.isSafeInteger(n) && n > 0 && n <= 999999999;
  // Always use integral hundredths. Reject ambiguous group separators and extra decimals.
  function cents(raw) {
    const m = /^(\d{1,7})(?:[,.](\d{1,2}))?$/.exec(String(raw).trim());
    if (!m) return null;
    return Number(m[1]) * 100 + Number((m[2] || '').padEnd(2, '0'));
  }
  function marketCents(raw, cur) {
    if (typeof raw !== 'string' || !signs[cur]) return null;
    const value = raw.trim().replace(/[\u00a0\u202f]/g, ' ').replace(/([.,])--(?=\D|$)/,'$100');
    const m = /^([^0-9]*)(\d[\d., ]*\d|\d)([^0-9]*)$/u.exec(value);
    if (!m) return null;
    const sign = (m[1]+m[3]).replace(/\s/g,'').toLowerCase();
    if (!(signs[cur]+' '+currency[cur]).toLowerCase().split(' ').includes(sign)) return null;
    const price = m[2];
    if (/^\d{1,7}([.,]\d{1,2})?$/.test(price)) return cents(price);
    const groups = /^(\d{1,3}([., ])\d{3}(?:\2\d{3})*)(?:([.,])(\d{2}))?$/.exec(price);
    if (!groups || groups[2] === groups[3]) return null;
    if (!groups[4]) {
      if (groups[2] === (comma(cur) ? ',' : '.')) return null;
      return cents(groups[1].split(groups[2]).join(''));
    }
    return cents(groups[1].split(groups[2]).join('') + '.' + groups[4]);
  }
  function display(n, cur) {
    if (!Number.isSafeInteger(n) || n < 0) return '—';
    if (n % 100 === 0 && increment(cur) >= 100) return String(n/100);
    return Math.floor(n / 100) + (comma(cur) ? ',' : '.') +
      String(n % 100).padStart(2, '0');
  }
  function price(row, settings) {
    const { mode, amount, floor } = settings;
    if (floor === null) return {error:'检查底价'};
    let n;
    if (row.override !== '') {
      n = cents(row.override);
    } else if (mode === 'fixed') {
      n = amount;
    } else {
      if (!validMoney(row.low)) return {error:row.quoteError || '待查价'};
      if (mode === 'cut' && (!validMoney(amount) || amount % (settings.step || 1))) return {error:'检查减价'};
      n = row.low - (mode === 'cut' ? amount : 0);
    }
    if (!validMoney(n)) return {error:'价格无效'};
    if (n % (settings.step || 1)) return {error:'不符合步长'};
    if (n < floor) return {error:'低于底价'};
    return {value:n};
  }
  function feeFor(value) {
    let result;
    const cb=e=>{try{result=JSON.parse(e.detail);}catch{}};
    window.addEventListener('qs026:result',cb);
    window.dispatchEvent(new CustomEvent('qs026:fee',{detail:value}));
    window.removeEventListener('qs026:result',cb);
    return result;
  }
  function resolvePrice(row,settings,lookup=feeFor) {
    const p=price(row,settings);
    if(!p.value)return p;
    const fee=lookup(p.value);
    // A page without a fee API can only preview the original requested
    // amount. The sell form always requires an exact forward verification.
    if(!fee)return p;
    if(validMoney(fee.net)&&fee.net<=p.value)return {...p,net:fee.net};
    if(fee.net!==0)return {error:'费率无法核对'};
    if(settings.mode!=='cut'||row.override!=='')return {error:'无此档位',target:p.value};
    const lower=fee.lower;
    if(!lower)return {error:'没有更低价'};
    if(!validMoney(lower.value)||lower.value>=p.value||lower.value%(settings.step||1)||
       !validMoney(lower.net)||lower.net>lower.value)return {error:'费率无法核对'};
    if(lower.value<settings.floor)return {error:'低于底价'};
    return {value:lower.value,net:lower.net,adjustedFrom:p.value};
  }
  function classify(a) {
    if (a.app === '753') {
      if (a.category === 'item_class_2') return a.border === 'cardborder_1' || /\(Foil(?: Trading Card)?\)$/i.test(a.hash) ? '闪卡' : '卡牌';
      return ({item_class_3:'背景',item_class_4:'表情',item_class_5:'补充包',item_class_7:'宝石'})[a.category] || '社区物品';
    }
    if (a.app === '730') {
      if (/^Sticker \|/.test(a.hash)) return '贴纸';
      if (/Capsule/i.test(a.hash)) return '胶囊';
      if (/Case$|Package$|Container$|Terminal$/.test(a.hash)) return '箱子';
      if (/^Graffiti|^Sealed Graffiti/.test(a.hash)) return '涂鸦';
      if (!a.commodity) return '独立饰品';
    }
    return a.typeName || '其他';
  }
  function collect(rows) {
    const byKey = new Map(), seen = new Set();
    let skipped = 0;
    for (const a of rows) {
      if (!a || !digit(a.app) || !digit(a.ctx) || !digit(a.id) || !digit(a.n) || Number(a.n) > 1000000 ||
          !a.marketable || typeof a.hash !== 'string' || !a.hash.trim() ||
          /[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(a.hash) || a.hash.length > 450 ||
          a.hash === '.' || a.hash === '..' || (a.hash.isWellFormed && !a.hash.isWellFormed())) { skipped++; continue; }
      const aid = [a.app,a.ctx,a.id].join(':');
      if (seen.has(aid)) continue;
      seen.add(aid);
      const type = classify(a);
      const bulk = a.commodity === true && !(a.app === '730' && (a.hash.includes('★') ||
        /\((Factory New|Minimal Wear|Field-Tested|Well-Worn|Battle-Scarred)\)$/.test(a.hash)));
      const key = JSON.stringify([a.app,a.ctx,a.hash,bulk ? '' : a.id]);
      const prev = byKey.get(key);
      if (prev) { prev.count += Number(a.n);prev.parts.push([a.id,Number(a.n)]);continue; }
      byKey.set(key,{ key, bulk, type, app:a.app, ctx:a.ctx, id:a.id, hash:a.hash,
        title:a.name || a.hash, origin:a.game || game(a.app), icon:a.icon || '',
        count:Number(a.n),parts:[[a.id,Number(a.n)]],low:null, override:'', quoteError:'', selected:false, qty:1, time:0 });
    }
    return {items:[...byKey.values()], skipped};
  }
  // Keep each quantity paired with its row, including on the first request.
  // Only market hash names and counts travel in the URL, never prices.
  const base='https://steamcommunity.com/market/multisell';
  const encoded=name=>encodeURIComponent(name).replace(/%20/g,'+').replace(/'/g,'%27');
  function multisell(batch) {
    const first=batch[0];
    const prefix=base+'?appid='+first.app+'&contextid='+first.ctx;
    const pairs=batch.map((a,i)=>{
      if(!a.bulk||a.app!==first.app||a.ctx!==first.ctx||!Number.isInteger(a.qty)||
        a.qty<1||a.qty>a.count)throw Error('数量或分组无效');
      return {name:encoded(a.hash),qty:a.qty,i};
    });
    if(pairs.reduce((sum,x)=>sum+x.qty,0)>pieceCap)throw Error('本批超过 '+pieceCap+' 件');
    return prefix+pairs.map(({name,qty,i})=>'&items%5B'+i+'%5D='+name+'&qty%5B'+i+'%5D='+qty).join('');
  }
  // This is a user preference, not a measured Steam limit.
  const pieceCap=50;
  function portion(row,skip,qty){
    if(!skip&&qty===row.qty)return row;
    const part={...row,qty};
    if(!row.picked)return part;
    part.picked=new Map();
    let left=qty;
    for(const [id,n] of row.picked){
      if(skip>=n){skip-=n;continue;}
      const take=Math.min(left,n-skip);
      part.picked.set(id,take);
      skip=0;left-=take;
      if(!left)break;
    }
    if(left)throw Error('所选数量与库存明细不符');
    return part;
  }
  // A split stack can contribute to several batches. Keep individual asset
  // quantities so that undo, tab changes and retries conserve the selection.
  function subtract(picked,used){
    const rest=new Map(picked);
    for(const [id,n] of used){
      const left=rest.get(id)-n;
      if(!Number.isSafeInteger(left)||left<0||!Number.isSafeInteger(n)||n<1)throw Error('本批数量与勾选不符');
      if(left)rest.set(id,left);else rest.delete(id);
    }
    return rest;
  }
  // At most 50 rows, so each index needs at most two digits. Count both
  // encoded keys conservatively when budgeting the URL for very long names.
  const pairOverhead='&items%5B49%5D=&qty%5B49%5D='.length;
  function layout(rows,limit,kindLimit,groups){
    const cap=Number.isSafeInteger(limit)&&limit>0?Math.min(pieceCap,limit):pieceCap;
    const types=Number.isSafeInteger(kindLimit)&&kindLimit>0?kindLimit:pieceCap;
    const contexts=new Map(),first=[];
    let count=0;
    for(const row of rows){
      if(!row.bulk||!row.selected)continue;
      if(!Number.isSafeInteger(row.qty)||row.qty<1)throw Error('数量无效');
      const key=row.app+':'+row.ctx;
      const size=encoded(row.hash).length+String(row.qty).length+pairOverhead;
      let group=contexts.get(key),offset=0;
      while(offset<row.qty){
        if(!group||group.pieces===cap||group.kinds>=types||group.size+size>30000){
          // The toolbar only needs the first sheet and an accurate count.
          // Skip whole future sheets from large stacks without allocating them.
          if(!groups&&count){
            const full=Math.floor((row.qty-offset)/cap);
            count+=full;offset+=full*cap;
            if(offset===row.qty){contexts.delete(key);break;}
          }
          const out=!count?first:groups?[]:null;
          count++;
          if(groups)groups.push(out);
          group={out,pieces:0,kinds:0,size:base.length+key.length+25};
          contexts.set(key,group);
        }
        const qty=Math.min(row.qty-offset,cap-group.pieces);
        if(group.out)group.out.push(portion(row,offset,qty));
        offset+=qty;group.pieces+=qty;group.kinds++;group.size+=size;
      }
    }
    return {first,count};
  }
  function batches(rows,limit,kindLimit){
    const groups=[];
    layout(rows,limit,kindLimit,groups);
    return groups;
  }
  function schedule(rows,limit,kindLimit){return layout(rows,limit,kindLimit,null);}
  return {game,currency,cents,marketCents,display,price,resolvePrice,feeFor,collect,multisell,batches,schedule,portion,subtract,pieceCap,validMoney,increment};
})();
if (typeof module !== 'undefined') module.exports = Core;
