(()=>{
'use strict';
if(location.origin!=='https://steamcommunity.com'||!/^\/(?:my|(?:id|profiles)\/[^/]+)\/inventory\/?$/.test(location.pathname))return;
const el=(tag,text='',cls='')=>{const n=document.createElement(tag);if(tag==='button')n.type='button';if(text!=='')n.textContent=text;if(cls)n.className=cls;return n;};
const host=el('div');host.id='qs020-inventory';const root=host.attachShadow({mode:'open'}), $=id=>root.getElementById(id);
const style=qsSheet(`
:host{all:initial;display:block;grid-column:1/-1;width:100%;margin:0 0 12px;color-scheme:dark;container-type:inline-size}
*{box-sizing:border-box}[hidden]{display:none!important}
section{font:14px/1.45 "Segoe UI","Microsoft YaHei",sans-serif;color:#d6e2eb;background:#202b35;border:1px solid #34424e;border-radius:4px;overflow:hidden;font-variant-numeric:tabular-nums}
.row,header,.side,label,footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
header{padding:9px 12px;gap:9px;background:#263542}
.logo{display:inline-flex;align-items:center;gap:5px;color:#edf5fa;font:700 15px/1.2 Arial,sans-serif;letter-spacing:-.3px;margin-right:2px}
svg{display:block;flex-shrink:0;fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round;stroke-width:1.65}
.logo svg{color:#74caff}button,select,input{font:inherit;color:#dfebf6;border-radius:3px;line-height:1.4;cursor:pointer;background:#384958;border:1px solid transparent;height:31px;padding:0 10px}
button:hover:not(:disabled),select:hover{background:#486077;color:white}
button:disabled{opacity:.53;cursor:default}article button.quote:disabled{opacity:1;color:#c2ddf1}
button.main{background:#22658b;color:#e7f6ff;border-color:#36789b;font-weight:550}
button.main:hover:not(:disabled){background:#2b7ba8}
#typeTools{display:inline-flex;align-items:center;max-width:100%}
#pick{border-radius:3px 0 0 3px;max-width:146px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#typeTools label{position:relative}
#kind{max-width:135px;min-width:0;font-weight:550;border-color:#36789b;background:#22658b;color:#eff8ff}
#typeTools.split label{width:27px;height:31px;color:#e7f6ff;background:#22658b;border-left:1px solid #558bad;border-radius:0 3px 3px 0}
#typeTools.split label:hover{background:#2b7ba8}
#typeTools.split label:focus-within{outline:2px solid #83ceff}
#typeTools.split label:after{content:"";position:absolute;left:9px;top:10px;width:6px;height:6px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg);pointer-events:none}
#typeTools.split #kind{position:absolute;inset:0;width:100%;opacity:0}
#kind option{background:#233442;color:#e7f6ff;font-weight:400}
#typeTools:has(:disabled) label{opacity:.67}
@container(min-width:760px) and (max-width:950px){header{gap:5px;padding-inline:8px}header button{padding-inline:6px}}
button.next{background:linear-gradient(110deg,#a0ce55,#87b840);color:#132600;font-weight:650;min-width:114px}
button.next:hover:not(:disabled){background:#afdf68;color:#112600}
button.soft{padding:0 5px;background:none;color:#a8ceeb}
button.soft:hover:not(:disabled){color:#e6f3ff;background:#ffffff0c}
button.icon{padding:0;display:grid;place-items:center;width:30px;color:#b4c9d8;background:none}
button.icon[aria-expanded=true]{background:#3d566b;color:white}
button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid #83ceff;outline-offset:1px}
input{background:#101d28;border:1px solid #44617a;cursor:text;width:72px;padding:0 7px;color:#fff}
input[type=checkbox]{width:16px;height:16px;cursor:pointer;accent-color:#349ccd}
select{padding:0 6px}label{gap:5px}
#rulebox{margin-left:auto;gap:0;background:#14212c;border:1px solid #456072;border-radius:3px;flex-wrap:nowrap}
#rulebox select{height:29px;background:#233442;color:#e0eaf2;font-size:13px;padding-left:8px;border-radius:2px 0 0 2px}
#amount{border:0;font-size:14px;width:55px;height:29px;color:#fff;text-align:center;padding:0 3px;background:transparent}
#cur{color:#b7cada;font-size:12px;padding:0 8px 0 4px}
#actions{padding:6px 12px;min-height:36px;justify-content:space-between;gap:5px 12px;font-size:13px}
#actions button{height:24px}
#tally{color:#e8f2f9;font-weight:550}#money{color:#acd6f1}#ready,#titleCount,#stats,small{color:#adc0d0;font-size:13px}
#ready:empty,#money:empty,#notes:empty{display:none}
#notes{color:#b2c7d7;font-size:13px;overflow-wrap:anywhere}#notes.warn{color:#ffd195}
#actions .side{gap:7px 13px}#actions .status{gap:7px;margin-left:auto}
#bar{appearance:none;width:90px;height:4px;border:0;border-radius:3px;overflow:hidden;display:block}
#bar::-webkit-progress-bar{background:#3d4d5b}#bar::-webkit-progress-value{background:#69caff}
#options{border-top:1px solid #3e4d59;padding:10px 12px;gap:8px 16px;font-size:13px}
#records{flex-basis:100%;font-size:12px;color:#acceea;line-height:1.65}
#copies{color:#9bb6cc;font-size:13px}#copies:empty{display:none}
#guide{color:#c1d1dd;font-size:13px;padding:4px 12px 12px;line-height:1.65}
#history{padding:7px 12px;border-top:1px solid #374954;gap:5px;font-size:13px}
#history>div{width:100%;display:flex;gap:5px 14px;flex-wrap:wrap}#progress{color:#acd6f1;font-weight:550}#history .issue{color:#ffd18d}#history button{height:26px;font-size:12px}
#listnav{justify-content:space-between;gap:6px}
article{display:grid;grid-template-columns:minmax(100px,1fr) 65px 93px 105px 32px;gap:9px;padding:7px 6px;border-bottom:1px solid #2c465b;line-height:1.4}
article a{font-size:14px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:#ddecf7;text-decoration:none}article a:hover{color:#6ecbff;text-decoration:underline}
article input{width:100%;height:28px}article button{height:28px;padding:0 3px;color:#bce3ff;font-size:13px}
article .manual{border-color:#d19d4a;color:#ffc479}article .error{border-color:#aa7b40}article .error::placeholder{color:#f4c782;opacity:1}
article .resolve{grid-column:1/-1;display:flex;align-items:center;gap:10px;flex-wrap:wrap;color:#f7cb85;font-size:13px}
article .resolve button{color:#faddaa;padding:0 8px;background:#453922;border-color:#8f7349}article .resolve button:hover:not(:disabled){background:#5d4729}
#details{margin-top:12px;padding:10px;background:#0f2335;border-radius:4px}#rows{max-height:260px;overflow:auto;scrollbar-color:#405c70 #122438}
#headers{font-size:12px;color:#9abacf;padding-right:18px}#find{width:170px}
#details{margin:0 10px 10px;border:1px solid #35485a}#fold svg{transition:transform .15s}section.folded #fold svg{transform:rotate(180deg)}
section.folded header>:not(.logo):not(#fold){display:none}section.folded header{padding-block:2px}section.folded #fold{margin-left:auto}
@container(max-width:760px){header{gap:6px;padding:8px}button{padding:0 7px;font-size:13px}#actions{padding:6px 8px}#actions .side{gap:4px 7px}#bar{width:65px}}
@container(max-width:650px){#rulebox{order:2;margin-left:0}#next{order:3;margin-left:auto}#opts{margin-left:auto}header{font-size:13px}.logo{font-size:14px;margin:0}#find{width:128px}#details{padding:6px;margin:0 4px 5px}#actions .status{margin-left:0}}
@container(max-width:490px){header{gap:4px}.logo svg{display:none}#opts,#fold{width:23px}#titleCount{display:none}#actions .side{gap:3px 5px}#cur{padding-right:4px}#amount{width:43px}#rulebox select{max-width:101px}button.next{min-width:100px;font-size:12px;padding:0 5px}}
@container(max-width:390px){article{grid-template-columns:minmax(45px,1fr) 37px 58px 62px 22px!important}article input,article button{font-size:12px;padding:1px}#headers{font-size:11px}#rulebox{margin-top:0}#titleCount{display:none}}
@container(max-width:700px){section{padding:9px;font-size:13px}button{padding:0 6px}#actions{gap:7px}footer{gap:8px}article{grid-template-columns:minmax(68px,1fr) 52px 72px 85px 25px;gap:4px}#titleCount{font-size:12px}#version{display:none}}
`);
const shell=el('section');
// All interpolated game and market data are subsequently written as text.
shell.innerHTML=`<header>
 <span class="logo" title="SteamShelf 0.2.16 · 批量出售"><svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/></svg>SteamShelf</span>
 <div id="typeTools"><button id="pick" class="main" hidden>选 50 张卡牌</button><label><select id="kind" aria-label="按类型选取" title="只选本次要卖的数量，替换当前勾选"></select></label></div>
 <button id="visible" title="从本页补选，达到本次件数即停止">选本页</button><button id="all" title="从已加载的物品中补选，达到本次件数即停止">选已加载</button><button class="soft" id="clear" hidden>清空</button>
 <div class="row" id="rulebox">
   <select id="mode" aria-label="定价规则"><option value="cut">最低卖单 −</option><option value="match">跟随最低卖单</option><option value="fixed">固定单价</option></select>
   <input id="amount" value="0.01" aria-label="减价金额或固定单价" inputmode="decimal"><span id="cur"></span>
 </div>
 <button class="next" id="next" hidden></button>
 <button class="icon" id="opts" aria-label="更多设置" title="更多设置" aria-expanded="false"><svg width="18" height="18" viewBox="0 0 24 24"><path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/></svg></button>
 <button id="fold" class="icon" aria-label="收起" title="收起"><svg width="15" height="15" viewBox="0 0 20 20"><path d="m4 13 6-6 6 6"/></svg></button>
</header>
<div id="body">
 <div class="row" id="actions">
  <div class="side"><span id="tally">已选 0 件</span><span id="copies"></span><span id="ready"></span><span id="money"></span><button class="soft" id="detailsBtn">明细 ▾</button></div>
  <div class="side status"><span id="notes" role="status"></span><progress id="bar" hidden></progress><button class="soft" id="go" hidden>暂停查价</button></div>
 </div>
 <div id="options" class="row" hidden><span id="titleCount">正在识别库存…</span>
  <label><input type="checkbox" id="keep">每款留一件</label><label>挂牌底价<input id="floor" placeholder="可选" inputmode="decimal"></label>
  <label>每次选取<select id="batchSize" aria-label="每次选取"><option value="50">50 件</option><option value="25">25 件</option><option value="12">12 件</option></select></label>
  <button id="full" hidden>加载完整库存</button><button id="refresh">重读库存</button><button class="soft" id="help">使用说明</button><span id="records"></span>
 </div>
 <div id="guide" hidden>点「选 50 张卡牌」选取本次要卖的普通卡。重复卡逐张计数，最多 50 张，余下的不勾选、不查价。点右侧箭头可换类型。按类型选取会替换当前勾选，不受 Steam 搜索框限制。<br>「选本页」和「选已加载」可补足空位。「清空」可取消类型限制。选择后同款合并查价。若减价后无法挂出，自动向下找最近可用价，以 ↘ 标记，低于底价则跳过。手动价和固定价保持不变。<br>点「去核对」，查价结束满 1 秒打开出售页。保留库存页，在 Steam 核对并自行提交。等本批受理后回库存再点一次选取按钮。SteamShelf 不会提交订单，也不会自动打开下一批。第三方工具可能存在帐号风险。</div>
 <div id="history" class="row" hidden></div>
 <div id="details" hidden><div class="row" id="listnav"><div class="row"><select id="scope" aria-label="清单范围"><option value="picked">已选物品</option><option value="ready">可核对</option><option value="miss">待处理</option><option value="all">所有可批量</option><option value="single">逐件核对</option></select><input id="find" type="search" placeholder="名称或游戏"><span id="stats"></span></div><button class="soft" id="hide">仅看待处理</button></div>
 <article id="headers"><span>物品名称</span><span>数量</span><span>最低卖单</span><span>买家支付</span><span></span></article><div id="rows"></div></div>
</div>`;
root.adoptedStyleSheets=[style];root.append(shell);
for(const b of shell.querySelectorAll('button'))b.type='button';
const all=new Map(), sessions=new Map(), marks=new Map(), fees=new Map(), pending=new Map();
let active='',owner='',cur='',step=1,partial=false,loaded=0,total=0,busy=false,loading=false,unavailable=true,folded=false,foreign=false;
let pause=false,scheduled=0;
let context='',typeRequest=null,typeScope='';
let version=0,editing=false,request=null,blocked=0,last=0,cut='0.01',fixed='',job='',jobWarn=false,noticed='',serial=0;
const quoteTTL=120000;
// The quiet period starts after the last order-book response, not when
// requests start, the user clicks Review, or the sale tab begins loading.
const quietMs=1000;
let quoteEnded=null,reviewWait=null;
const quietLeft=()=>quoteEnded===null?0:Math.max(0,quoteEnded+quietMs-performance.now());
const chosen=()=>[...all.values()].filter(x=>x.selected && x.bulk && !x.sent);
const number=list=>list.reduce((n,x)=>n+x.qty,0);
const fmt=n=>Core.display(n,cur),currency=()=>Core.currency[cur]||'未知币种';
// x.parts describes the latest Steam snapshot. x.free excludes units already
// opened in any batch, even across focus refreshes and repeated stack IDs.
function holds(except){
  const map=new Map();
  for(const [token,s] of sessions){
    if(token===except)continue;
    for(const d of s.g){
      let byId=map.get(d.key);
      if(!byId)map.set(d.key,byId=new Map());
      for(const [id,n] of d.picked){
        const prev=byId.get(id);
        byId.set(id,{base:Math.min(prev?.base??Infinity,d.base.get(id)),used:(prev?.used||0)+n});
      }
    }
  }
  return map;
}
function available(x,held){
  const free=new Map();
  let count=0;
  for(const [id,n] of x.parts){
    const h=held?.get(id);
    // A refreshed stack may already reflect a sale. Never subtract twice.
    const left=h?Math.max(0,Math.min(n,h.base-h.used)):n;
    if(left){free.set(id,left);count+=left;}
  }
  return {free,available:count,sent:!count};
}
const maximum=x=>Math.max(0,x.available-($('keep').checked?1:0));
const rules=()=>({mode:$('mode').value,amount:Core.cents($('amount').value),step,floor:$('floor').value.trim()?Core.cents($('floor').value):0});
const automatic=x=>!x.override && $('mode').value!=='fixed';
function price(x,allowExpired=false){
  if(x.asking&&automatic(x))return {error:'查价中'};
  if(!allowExpired&&automatic(x)&&x.low&&Date.now()-x.time>=quoteTTL)return {error:'价格已过期'};
  return Core.resolvePrice(x,rules(),cachedFee);
}
function cachedFee(value){
  if(!fees.has(value))fees.set(value,Core.feeFor(value));
  return fees.get(value);
}
const adjustment=p=>p.adjustedFrom?'原目标 '+fmt(p.adjustedFrom)+' 无法挂出，已自动降至 '+fmt(p.value)+'。':'';
function msg(text,warn=false){job=text;jobWarn=warn;summary();}
// One user-selected window of units. Open forms still occupy their slots
// until Steam accepts them or the unsubmitted form is returned to inventory.
function unprocessed(){
  let n=0;
  for(const s of sessions.values())if(s.state!=='accepted')n+=s.count;
  return n;
}
function deferred(){
  let n=0;
  for(const d of pending.values())for(const [,q] of d.selected)n+=q;
  return n;
}
function slotsLeft(){
  return Math.max(0,batchLimit()-unprocessed()-deferred()-number(chosen()));
}
function qty(x,q){
  if(x.sent&&q>0)return;
  if(q>0)pending.delete(x.key);
  if(q>x.qty)q=Math.min(q,x.qty+slotsLeft());
  x.qty=Math.max(0,Math.min(maximum(x),q));
  x.selected=x.qty>0;x.picked=new Map();
  let remain=x.qty;
  for(const [id,n] of x.free){if(remain<=0)break;const v=Math.min(remain,n);x.picked.set(id,v);remain-=v;}
}
function choose(x,id,yes){
  if(x.sent||!x.bulk||!x.free.has(id))return;
  pending.delete(x.key);
  if(!yes)x.picked.delete(id);
  else{
    const n=Math.min(x.free.get(id)||0,maximum(x)-x.qty,slotsLeft());
    if(n>0)x.picked.set(id,n);
  }
  x.qty=[...x.picked.values()].reduce((a,b)=>a+b,0);x.selected=x.qty>0;
}
function applicable(x){return x.app===active && x.bulk && !x.sent && (!typeScope || typeScope===x.type);}
const checkStyles=qsSheet(`
 :host{all:initial;position:absolute;inset:0;z-index:10;display:block;pointer-events:none}
 button{box-sizing:border-box;position:absolute;left:4px;top:4px;pointer-events:auto;background:#0d1a29e6;color:white;font:700 15px Arial;border:1.5px solid #ACC8DB;cursor:pointer;width:20px;height:20px;padding:0;box-shadow:0 1px 5px #0009;border-radius:4px;line-height:18px}
 button[aria-checked=true]{background:#1077ae;border-color:#a4dfff}button:hover{border-color:white;background:#098cd2}button:disabled{cursor:default;opacity:.6}
 span{position:absolute;bottom:3px;right:3px;padding:2px 5px;background:#09263af2;color:#b4ebff;border:1px solid #4287aa;border-radius:4px;font:600 12px/16px "Segoe UI","Microsoft YaHei",sans-serif}span:empty{display:none}span.wait{background:#182635db;color:#c2d2de;border-color:#3f5669;font-size:11px}
 span.adjusted{color:#b1eddc;border-color:#539c90;pointer-events:auto;cursor:help}
 span.adjusted:before{content:"↘ ";font-size:11px}
 span.warn{color:#ffde9f;border-color:#b5833c;background:#372916f5;font-size:11px;max-width:calc(100% - 18px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;pointer-events:auto;cursor:pointer}
`);
function makeMark(tile){
  const tag=el('span');tag.className='qs020-mark';
  if(getComputedStyle(tile).position==='static')tile.classList.add('qs021-anchor');
  const box=tag.attachShadow({mode:'open'}), b=el('button'),label=el('span');
  b.setAttribute('role','checkbox');label.setAttribute('aria-hidden','true');
  box.adoptedStyleSheets=[checkStyles];box.append(b,label);tile.append(tag);
  const mark={tile,b,tag,label};
  label.onclick=e=>{
    if(!e.isTrusted||!label.classList.contains('warn'))return;
    e.preventDefault();e.stopPropagation();
    showList('miss');
    $('find').value=mark.x.title;drawList();
    $('details').scrollIntoView({block:'nearest'});
  };
  for(const ev of ['pointerdown','mousedown','dblclick'])tag.addEventListener(ev,e=>e.stopPropagation());
  b.onclick=e=>{
    e.stopPropagation();e.preventDefault();
    if(!e.isTrusted||b.disabled||unavailable)return;
    const {x,id}=mark;
    choose(x,id,!x.picked.has(id));changes();
  };
  return mark;
}
function syncTiles(){
  const byId=new Map();
  for(const x of all.values())if(x.app===active&&x.bulk)for(const [id] of x.parts)byId.set([x.app,x.ctx,id].join('_'),[x,id]);
  const visible=new Set(),space=slotsLeft();
  for(const tile of document.querySelectorAll('#inventories .item[id],.inventory_page .item[id]')){
    if(!tile.getClientRects().length||tile.closest('[hidden]')||!byId.has(tile.id)||folded)continue;
    const [x,id]=byId.get(tile.id);
    visible.add(tile);
    let m=marks.get(tile);
    if(!m||!m.tag.isConnected){m=makeMark(tile);marks.set(tile,m);}
    Object.assign(m,{x,id});
    const tick=x.picked.has(id),held=!x.free.has(id);
    m.b.textContent=held?'↗':tick?'✓':'';
    m.b.disabled=loading||unavailable||held||(!tick&&(!space||maximum(x)<=x.qty));
    m.b.setAttribute('aria-checked',String(tick));
    m.b.title=m.b.ariaLabel=(held?'已打开 ':tick?'取消选择 ':!space?'本次已选满 · ':'选择 ')+x.title;
    tile.classList.toggle('qs021-picked',!!tick&&!held);
    stamp(m);
  }
  for(const [tile,m] of marks)if(!visible.has(tile)){
    tile.classList.remove('qs021-picked','qs021-anchor');m.tag.remove();marks.delete(tile);
  }
}
function stamp(m){
  const x=m.x;
  if(!x||x.sent||!x.picked.has(m.id)){m.label.textContent='';return;}
  const p=price(x);
  const reading=x.asking||p.error==='待查价';
  const state=x.asking?'查价中':p.error==='待查价'?(pause?'已暂停':busy||scheduled?'排队中':'待查价'):p.error==='价格已过期'?'已过期':p.error==='无此档位'?'需选价':p.error||'待处理';
  m.label.className=p.adjustedFrom?'adjusted':p.value?'':reading?'wait':'warn';
  m.label.textContent=p.value?fmt(p.value):state;
  m.label.title=p.value?adjustment(p)+'买家支付 '+fmt(p.value)+' '+currency()+(p.net?'，预计到手 '+fmt(p.net):''):reading?state:(p.error||state)+' · 点此查看明细';
  m.b.title=m.b.ariaLabel+' · '+m.label.title;
}
const measured=new Map(),clientKinds=new Map();
const batchLimit=()=>Math.min(Core.pieceCap,Number($('batchSize').value)||Core.pieceCap);
function setBatchLimit(n){
  if(!Number.isSafeInteger(n)||n<1||n>Core.pieceCap)return;
  const list=$('batchSize');
  if(![...list.options].some(o=>o.value===String(n)))list.add(new Option(n+' 件',n));
  list.value=String(n);
}
function kindLimit(app=active){
  const d=measured.get(app)||{};
  const cap=clientKinds.get(app)||Core.pieceCap;
  if(!d.rejected||d.rejected>cap)return cap;
  return Math.max(1,Math.min(d.rejected-1,Math.max(d.safe||0,Math.floor(d.rejected/2))));
}
function planFor(rows,snapshot){
  const cap=snapshot?.limit||batchLimit();
  const kinds=Math.min(snapshot?.kindLimit||Core.pieceCap,kindLimit(rows[0]?.app));
  return Core.schedule(rows,cap,kinds);
}
function renderStats(){
  const d=measured.get(active)||{};
  const words=['本机记录 · '+Core.game(active),'每次最多选 '+batchLimit()+' 件'+(kindLimit()<batchLimit()?' / '+kindLimit()+' 款':'')];
  if(d.loaded)words.push('填价最多 '+d.loaded+' 款','件数最多 '+d.pieces+' 件');
  if(d.accepted)words.push('整批受理最多 '+d.accepted+' 款','受理件数最多 '+d.acceptedPieces+' 件');
  if(d.rejected)words.push('因种类过多被拒最少 '+d.rejected+' 款');
  if(d.safe&&d.rejected===d.safe+1)words.push('本机测得边界 '+d.safe+' 款');
  if(!d.loaded&&!d.rejected)words.push('尚无记录');
  $('records').textContent=words.join('　');
}
async function stats(app,state,kinds,count){
  if(!globalThis.chrome?.runtime?.sendMessage||!app)return;
  try{
    const data=await chrome.runtime.sendMessage({qs:'stats',app,state,kinds,count});
    if(!data)return;
    measured.set(app,data);
    if(active===app)summary();
  }catch{}
}
$('batchSize').onchange=()=>{
  let left=batchLimit()-unprocessed()-deferred();
  for(const x of chosen()){
    if(x.qty>left){
      const n=Math.max(0,left);
      x.picked=n?Core.portion(x,0,n).picked:new Map();
      x.qty=n;x.selected=n>0;
    }
    left-=x.qty;
  }
  typeMenu();changes();
};
function readyRows(){return chosen().filter(x=>!!price(x,true).value);}
function summary(){
  const selected=chosen(),prices=new Map(selected.map(x=>[x,price(x)]));
  const ready=selected.filter(x=>prices.get(x).value);
  const queued=selected.filter(x=>prices.get(x).value||prices.get(x).error==='价格已过期'&&price(x,true).value);
  const cap=batchLimit(),sheets=planFor(queued);
  const group=sheets.first,n=number(selected),openCount=unprocessed(),space=slotsLeft();
  renderStats();
  $('copies').textContent=n>selected.length?'含 '+(n-selected.length)+' 件重复':'';
  $('copies').title='同款合并为一行，重复份数仍计入总件数。';
  $('batchSize').disabled=editing||loading||!!openCount||!!pending.size;
  const gross=ready.reduce((sum,x)=>sum+x.qty*prices.get(x).value,0);
  const kinds=[...all.values()].filter(applicable);
  const cost=rules();
  const need=selected.filter(needsPrice);
  $('titleCount').textContent=unavailable?'正在等待库存':Core.game(active)+' · 已加载 '+loaded+(total?' / '+total:'');
  $('cur').textContent=currency();
  $('full').hidden=!partial&&!loading;$('full').disabled=loading||unavailable||busy;
  $('full').textContent=loading?'正在加载…':'加载完整库存';
  if($('progress'))$('progress').textContent=totals().note;
  $('tally').textContent='已选 '+selected.length+' 款 / '+n+' 件';
  const adjusted=ready.filter(x=>prices.get(x).adjustedFrom).length;
  $('ready').textContent=(ready.length&&selected.length>1?'已定价 '+number(ready)+' 件 ':'')+(adjusted?'↘ '+adjusted+' 款自动下调':'');
  $('ready').title='减价后无法精确挂出的单价，会自动下调至最近可用价格，不低于挂牌底价。';
  $('money').textContent=ready.length&&Number.isSafeInteger(gross)?'买家支付 '+fmt(gross)+' '+currency():'';
  $('money').title='已定价物品的买家支付合计，尚未扣费';
  for(const id of ['all','visible','keep','kind','pick','clear','refresh'])$(id).disabled=loading||unavailable&&id!=='refresh';
  $('kind').disabled||=editing||$('kind').options.length<2;
  $('pick').disabled||=editing||openCount>0||(!partial&&!kinds.some(x=>x.type===(typeScope||'卡牌')&&maximum(x)));
  $('kind').disabled||=openCount>0;
  $('visible').disabled||=!space||![...marks.values()].some(m=>applicable(m.x));
  $('all').disabled||=!space||!kinds.length;
  $('clear').hidden=!selected.length&&!pending.size&&!typeScope&&!typeRequest;
  if(typeRequest){$('clear').disabled=false;$('clear').textContent='取消';}
  else $('clear').textContent='清空';
  $('amount').hidden=cost.mode==='match';
  $('go').hidden=!busy&&!need.length;
  $('go').disabled=!busy&&(!cur||!selected.length||unavailable||loading||!selected.some(automatic));
  $('go').textContent=busy||scheduled?'暂停查价':pause?'继续查价':'重新查价';
  $('next').hidden=!group.length;
  $('next').disabled=unavailable||loading||editing;
  const preparing=!!(busy||scheduled);
  if(preparing||openCount)$('next').disabled=true;
  if(reviewWait&&!stillRequested(group))cancelReview();
  const whole=number(group)===n&&!pending.size;
  $('next').textContent=reviewWait?'取消等待':preparing?'查价中 · '+number(ready)+' / '+n:
    (whole?'去核对':sheets.count>1?'核对本页':'仅核对已定价')+' · '+number(group)+' 件';
  $('next').title=reviewWait?'取消打开，保留勾选和价格。':'本次 '+group.length+' 款 / '+number(group)+' 件，重复物品逐件计数。查价结束满 1 秒打开，上架由你确认。'+(group.some(x=>!price(x).value)?'过期报价将自动重查。':'');
  const missing=selected.filter(x=>!prices.get(x).value);
  const warning=!cur?'未识别钱包币种，请登录 Steam 社区后重读库存。':cost.floor===null?'请检查底价。':
    cost.mode!=='match'&&(!Core.validMoney(cost.amount)||cost.amount%step!==0)?(cost.mode==='fixed'?'请输入固定单价。':'减价金额需为 '+fmt(step)+' '+currency()+' 的正整数倍。'):'';
  const first=ready[0];
  let base='勾选物品即可自动查价，不会自动上架。';
  if(typeScope)base='当前范围为「'+typeScope+'」，点「清空」取消限制。';
  else if(active==='753')base='每次最多选 '+cap+' 张普通卡，重复也算。';
  if(!selected.length&&sessions.size)base='本批已受理。需要继续时，再点一次选取按钮。';
  if(selected.length){
    if(!first&&group.length)base='过期报价会在出售页按批重查。';
    else if(!first)base=scheduled?'正在准备查价，可继续勾选。':pause?'查价已暂停。可继续查价或在明细中手动定价。':'点「明细」查看未定价原因，或单独输入价格。';
    else if(missing.length)base='另有 '+missing.length+' 款待处理（'+number(missing)+' 件），请查看明细。';
    else if(sheets.count>1)base='本页核对 '+number(group)+' 件，余下 '+(n-number(group))+' 件留在库存等你核对。';
    else{
      const p=prices.get(first);
      base=(selected.length===1&&automatic(first)?'最低卖单 '+fmt(first.low)+' → 挂牌 '+fmt(p.value)+' '+currency()+'。':'')+(selected.length>1?'在同一张 Steam 表单核对，确认后一次提交。':'点「去核对」自动填价，上架由你确认。');
    }
  }
  if(openCount)base=[...sessions.values()].some(s=>s.state==='partial'||s.state==='attempted')?
    '请先核对 Steam 处理结果。结果不明时请检查在售记录和手机确认。':
    '先核对已打开的 '+openCount+' 件。未提交可点「放回清单」。';
  $('notes').textContent=(typeRequest?'正在补充库存，准备选取'+typeRequest.type+'（'+loaded+' / '+total+'）。':noticed||warning||job||base)+(pending.size?'　另有 '+pending.size+' 款待重新加载原游戏库存。':'');
  $('notes').className=noticed||warning||job&&jobWarn?'warn':'';
  if(reviewWait){
    $('notes').textContent=Math.ceil(quietLeft()/1000)+' 秒后打开出售页 · '+number(group)+' 件，需你确认上架。';
    $('notes').className='';
  }
  $('detailsBtn').textContent=$('details').hidden?'明细 ▾':'收起明细 ▴';
}
function showList(scope){
  $('details').hidden=false;$('scope').value=scope;$('find').value='';$('rows').scrollTop=0;draw();
}
function drawList(){
  if($('details').hidden||$('rows').contains(root.activeElement)&&root.activeElement?.tagName==='INPUT')return;
  const filter=$('scope').value,q=$('find').value.trim().toLowerCase();
  const rows=[...all.values()].filter(x=>{
    if(x.sent||!(x.title+' '+x.hash+' '+x.origin+' '+x.type).toLowerCase().includes(q))return false;
    if(filter==='single')return !x.bulk;
    if(!x.bulk)return false;
    if(filter==='all')return true;
    if(!x.selected)return false;
    if(filter==='ready')return !!price(x).value;
    if(filter==='miss')return !price(x).value;
    return true;
  });
  const frag=document.createDocumentFragment(),space=slotsLeft();
  for(const x of rows){
    const line=el('article'),p=price(x),a=el('a',x.title),qtyBox=el('input'),valueBox=el('input');
    {a.href=SteamBook.url(x);a.target='_blank';a.rel='noopener noreferrer';}
    a.title=x.origin+' · '+x.type+'\n'+x.hash;
    const allowed=Math.min(maximum(x),x.qty+space);
    qtyBox.type='number';qtyBox.min=0;qtyBox.max=allowed;qtyBox.value=x.qty;qtyBox.title='本次这款最多选 '+allowed+' 件';qtyBox.disabled=!x.bulk||busy||unavailable||!allowed;
    qtyBox.setAttribute('aria-label',x.title+' 出售数量');
    qtyBox.onchange=()=>{if(!/^\d+$/.test(qtyBox.value)||+qtyBox.value>allowed){qtyBox.value=x.qty;msg('数量范围为 0 到 '+allowed+'。',true);return;}qty(x,+qtyBox.value);changes();};
    const quote=el('button',x.asking?'查询中':x.low?fmt(x.low):x.quoteError||'查价');
    quote.title=x.low?'卖单首档 · '+new Date(x.time).toLocaleTimeString()+(x.depth?' · '+x.depth+' 件':'')+'。点击重新查价':'单独查询此款卖单首档';
    if(x.low)quote.className='quote';
    quote.onclick=e=>{if(e.isTrusted)query([x]);};quote.disabled=busy||!cur||unavailable;
    valueBox.value=x.override||(p.value?fmt(p.value):'');valueBox.placeholder=p.error||'单价';valueBox.inputMode='decimal';
    valueBox.title=adjustment(p)+(p.error?p.error+' · ':p.net?'预计到手 '+fmt(p.net)+' '+currency()+' · ':'')+'手动指定每件买家支付价，清空后恢复统一规则。';
    valueBox.setAttribute('aria-label',x.title+' 买家支付单价');
    valueBox.disabled=busy||unavailable;
    valueBox.className=x.override?'manual':p.error&&p.error!=='待查价'?'error':'';
    valueBox.onfocus=()=>valueBox.select();
    valueBox.oninput=()=>{x.override=valueBox.value.trim();for(const m of marks.values())if(m.x===x)stamp(m);valueBox.className=price(x).error?'error':x.override?'manual':'';job='';summary();};
    for(const input of [qtyBox,valueBox]){
      input.onkeydown=e=>{if(e.key==='Enter')input.blur();};
      input.onblur=()=>setTimeout(drawList,160);
    }
    const toggle=el('button',x.bulk?x.selected?'×':'+':'↗');
    toggle.title=x.bulk?(x.selected?'移出清单':'加入清单'):'在库存逐件核对，参考价不包含磨损和图案差价';
    toggle.disabled=busy||unavailable||x.bulk&&!allowed;
    toggle.onclick=()=>{if(!x.bulk){location.hash=x.app+'_'+x.ctx+'_'+x.id;return;}qty(x,x.selected?0:allowed);changes();};
    line.append(a,qtyBox,quote,valueBox,toggle);
    if(p.target&&x.selected){
      const msg=el('div','无法精确挂出 '+fmt(p.target)+' '+currency()+'。请换个单价，或使用最低卖单减价。','resolve');
      line.append(msg);
    }
    frag.append(line);
  }
  $('stats').textContent=rows.length+' 款'+(filter==='single'?' · 仅作参考，需逐件出售':'');
  if(!rows.length)frag.append(el('small','此范围暂无物品'));
  const y=$('rows').scrollTop;$('rows').replaceChildren(frag);$('rows').scrollTop=y;
}
function draw(){syncTiles();summary();drawList();}
function stop(){
  clearTimeout(scheduled);scheduled=0;
  version++;busy=false;request?.abort();request=null;
  for(const x of all.values())x.asking=false;
  $('bar').hidden=true;
}
function needsPrice(x){return automatic(x)&&(!x.low||Date.now()-x.time>=quoteTTL);}
function schedule(){
  clearTimeout(scheduled);scheduled=0;
  if(!cur||unavailable||loading||pause||busy||!chosen().some(needsPrice))return;
  if(blocked>Date.now()){pause=true;job='Steam 暂时限制请求，稍后可继续查价。';jobWarn=true;return;}
  scheduled=setTimeout(()=>{scheduled=0;begin();},220);
}
async function query(list,follow=false){
  if(busy||!list.length||unavailable||!cur)return;
  clearTimeout(scheduled);scheduled=0;
  if(blocked>Date.now()){pause=true;msg('Steam 暂时限制请求，约 '+Math.ceil((blocked-Date.now())/1000)+' 秒后重试。',true);return;}
  const token=++version,done=new Set(),pending=new Map(),batch=new AbortController();
  busy=true;request=batch;$('bar').hidden=false;jobWarn=false;
  let stopReason='',faults=0;
  const queue=()=> (follow?chosen().filter(needsPrice):list).filter(x=>!done.has(x)&&!pending.has(x)&&!x.sent&&all.get(x.key)===x);
  const live=()=>token===version&&!stopReason;
  const progress=()=>{
    const total=done.size+pending.size+queue().length;
    $('bar').max=Math.max(1,total);$('bar').value=done.size;
    job='正在查价 '+done.size+' / '+total;
    $('bar').setAttribute('aria-label',job);
    summary();
  };
  async function lookup(x){
    const ctl=new AbortController(),abort=()=>ctl.abort();
    batch.signal.addEventListener('abort',abort,{once:true});
    const started=Date.now(),timer=setTimeout(abort,12000);
    let r;
    try{r=await SteamBook.lookup(x,cur,ctl.signal);}catch{r={status:0,error:'读取失败'};}
    finally{quoteEnded=performance.now();clearTimeout(timer);batch.signal.removeEventListener('abort',abort);}
    if(!live())return;
    pending.delete(x);x.asking=false;
    // Do not retry a blocked request. On a slow connection ease the rate
    // for the remainder of this selection.
    if(Date.now()-started>3000||r.status===0){gap=800;slots=2;}
    if(r.status===429||r.status===403){
      blocked=Date.now()+Math.max(120000,r.wait||0);
      stopReason=r.status===429?'请求受限，已暂停。请稍后继续。':'无法访问市场，请检查登录状态后重试。';
    }
    if(!x.sent&&all.get(x.key)===x&&(!follow||x.selected&&automatic(x))){
      x.low=r.low||null;x.time=Date.now();x.depth=r.quantity||0;x.quoteError=r.error||'';
      done.add(x);
      faults=(!r.low&&!['暂无卖单','卖单价格有变'].includes(r.error))?faults+1:0;
      if(!stopReason&&(faults>=3||r.status>=500))stopReason='已暂停 · '+r.error+'。可在明细中手动改价。';
      for(const m of marks.values())if(m.x===x)stamp(m);
    }
    if(stopReason){batch.abort();return;}
    progress();drawList();
  }
  // A single scheduler spaces starts and limits simultaneous page reads.
  // The next item is chosen only when there is a free slot.
  let gap=400,slots=3;
  progress();drawList();
  while(live()){
    const x=queue()[0];
    if(!x&&!pending.size)break;
    const wait=last+gap-Date.now();
    if(x&&pending.size<slots&&wait<=0){
      last=Date.now();x.asking=true;
      pending.set(x,lookup(x));
      for(const m of marks.values())if(m.x===x)stamp(m);
      progress();
      continue;
    }
    let timer;
    const jobs=[...pending.values()];
    if(x&&pending.size<slots)jobs.push(new Promise(resolve=>{timer=setTimeout(resolve,Math.max(1,wait));}));
    await Promise.race(jobs);
    clearTimeout(timer);
  }
  if(token!==version)return;
  stop();
  if(stopReason)pause=true;
  job=stopReason;jobWarn=!!stopReason;
  if(!follow&&!pause&&chosen().some(x=>!done.has(x)&&needsPrice(x)))schedule();
  draw();
}
function begin(){
  pause=false;const missing=chosen().filter(needsPrice);
  if(missing.length)query(missing,true);else draw();
}
const states={types:'种类过多',loading:'加载中',ready:'待提交',failed:'通信失败',limited:'访问受限',attention:'待核对',attempted:'已点提交',partial:'部分或全部失败',accepted:'Steam 已受理'};
const attempted=s=>['attempted','partial','accepted'].includes(s.state);
const label=s=>s.closed&&!attempted(s)?'已关闭，待核对':states[s.state];
const fingerprint=()=>JSON.stringify([owner,cur,rules(),$('keep').checked,batchLimit(),chosen().map(x=>[x.key,x.qty,x.override,[...x.picked].sort(([a],[b])=>a<b?-1:a>b?1:0)])]);
function totals(){
  const pendingCount=deferred();
  const left=number(chosen())+pendingCount;
  let total=left,waiting=0,failed=0,attempts=0,accepted=0,confirmed=0;
  for(const s of sessions.values()){
    total+=s.count;
    if(s.state==='accepted'){accepted+=s.count;confirmed+=s.confirmed||0;}
    else if(attempted(s))attempts+=s.count;
    else if(s.closed||['types','failed','limited','attention'].includes(s.state))failed+=s.count;
    else waiting+=s.count;
  }
  const note=['共 '+total+' 件',left?'待核对 '+left:'',waiting?'核对中 '+waiting:'',
    failed?'需处理 '+failed:'',attempts?'已点提交待核实 '+attempts:'',
    accepted?'Steam 已受理 '+accepted+(confirmed?'（含需确认 '+confirmed+'）':''):''].filter(Boolean).join('  ·  ');
  return {total,left,note};
}
let expanded=false;
function history(){
  const box=$('history');
  box.replaceChildren();box.hidden=!sessions.size;
  if(!sessions.size)return;
  const top=el('div','','row'),stats=el('span',totals().note),list=el('div');
  stats.id='progress';top.append(stats);box.append(top,list);
  const rows=[...sessions.entries()].reverse();
  if(rows.length>1){
    const toggle=el('button',expanded?'收起批次 ▴':'全部 '+rows.length+' 批 ▾','soft');
    toggle.setAttribute('aria-expanded',String(expanded));
    toggle.onclick=()=>{expanded=!expanded;history();};
    top.append(toggle);
  }
  for(const [token,s] of rows){
    const problem=s.closed&&!attempted(s)||['types','failed','partial','limited','attention'].includes(s.state);
    if(!expanded&&rows[0][1]!==s&&!problem)continue;
    const row=el('div','','row');
    const text='第 '+s.index+' 批 · '+s.count+' 件 · '+label(s);
    const back=s.closed||s.replaced||s.id==null?el('span',text):el('button',text+' ↗');
    if(problem)back.className='issue';
    back.title=s.g.map(x=>x.title+' × '+x.qty).join('\n');
    back.onclick=async()=>{
      if(s.closed||s.replaced)return;
      const ok=await chrome.runtime.sendMessage({qs:'return',id:s.id}).catch(()=>false);
      if(!ok){
        await checkOpenTabs();
        msg(s.closed?'出售页已关闭，请先核对市场记录及手机待确认项。':'暂时无法切换到出售页，请查看已打开的 Steam 标签页。',true);
      }
    };
    row.append(back);
    if(!attempted(s)){
      const undo=el('button','放回清单','soft');
      undo.onclick=()=>{
        if(editing||attempted(s)||!sessions.has(token))return;
        if(!window.confirm('确认本批没有提交或上架？请先检查在售记录和手机待确认项，避免重复提交。'))return;
        const restored=restorePlan(s,token);
        if(!restored){msg('本批库存或留存数量已变化，请核对后再放回。',true);return;}
        release(restored,token);
        for(const other of sessions.values())if(other.index>s.index)other.index--;
        serial=sessions.size;
        history();typeMenu();changes();
      };
      row.append(undo);
    }
    list.append(row);
  }
}
// Validate all rows first. Returning a partial row must add its units to
// the still-selected tail without touching any other open or accepted batch.
function restorePlan(s,token){
  if(sessions.get(token)!==s||attempted(s)||unprocessed()+deferred()+number(chosen())>batchLimit())return;
  const others=holds(token),restored=[];
  for(const d of s.g){
    const x=all.get(d.key);
    if(!x?.bulk||pending.has(d.key))return;
    const room=available(x,others.get(x.key));
    const picked=new Map(d.picked);
    for(const [id,n] of x.picked)picked.set(id,(picked.get(id)||0)+n);
    if(x.qty+d.qty>maximum(room)||[...picked].some(([id,n])=>!(room.free.get(id)>=n)))return;
    restored.push({x,room,picked,qty:x.qty+d.qty});
  }
  return restored;
}
function release(restored,token){
  sessions.delete(token);
  for(const {x,room,picked,qty} of restored)Object.assign(x,room,{picked,qty,selected:true});
}
function reserve(g,target,snapshot,index){
  const current=holds();
  const rows=g.map(part=>{
    const x=all.get(part.key),base=new Map();
    for(const [id] of part.picked)base.set(id,current.get(x.key)?.get(id)?.base??x.free.get(id));
    return {key:x.key,title:x.title,qty:part.qty,picked:[...part.picked],base};
  });
  const rest=rows.map(d=>Core.subtract(all.get(d.key).picked,d.picked));
  const session={g:rows,index,id:target.id,snapshot,count:number(rows),state:'loading'};
  sessions.set(target.hash,session);
  const claimed=holds();
  rows.forEach((d,i)=>{
    const x=all.get(d.key);
    x.picked=rest[i];x.qty-=d.qty;x.selected=x.qty>0;
    Object.assign(x,available(x,claimed.get(d.key)));
  });
  session.tail=fingerprint();
  job=busy?job:'';history();typeMenu();draw();
  return session;
}
function buildPlan(g,continuous){
  const entries=g.map(x=>{const p=price(x,true);return {hash:x.hash,qty:x.qty,picked:[...x.picked],cents:p.value,net:p.net??null,text:fmt(p.value),adjustedFrom:p.adjustedFrom||0,lowText:automatic(x)?fmt(x.low):'',quoted:automatic(x)?x.time:0};});
  if(entries.some(x=>!Core.validMoney(x.cents)))return null;
  const until=Date.now()+600000;
  // A stale quote identifies which item needs a lookup. Never reset its time.
  return {owner,cur,code:currency(),app:g[0].app,ctx:g[0].ctx,items:entries,rules:rules(),continuous,until,
    expires:Math.min(until,...g.filter(automatic).map(x=>x.time+quoteTTL))};
}
function cancelReview(){
  if(reviewWait)clearTimeout(reviewWait.timer);
  reviewWait=null;
}
function reviewKey(group){
  return JSON.stringify([active,context,fingerprint(),Core.multisell(group),
    group.map(x=>[x.time,price(x,true).value])]);
}
function stillRequested(group){
  return reviewWait&&group.length&&!unavailable&&!loading&&!editing&&!folded&&
    !busy&&!scheduled&&!typeRequest&&!unprocessed()&&reviewWait.key===reviewKey(group);
}
function requestReview(){
  if(reviewWait){cancelReview();summary();return;}
  if(!quietLeft())return openGroup();
  const group=planFor(readyRows()).first;
  if(!group.length||busy||scheduled||loading||editing||unavailable||unprocessed())return;
  const wait=reviewWait={key:reviewKey(group)};
  function tick(){
    if(reviewWait!==wait)return;
    if(!stillRequested(planFor(readyRows()).first)){cancelReview();summary();return;}
    const left=quietLeft();
    if(left<=0){cancelReview();openGroup();return;}
    wait.timer=setTimeout(tick,Math.ceil(left)%1000||1000);
    summary();
  }
  tick();
}
window.addEventListener('pagehide',cancelReview);
async function openGroup(){
  if(unavailable||loading||editing||unprocessed()||busy||scheduled||quietLeft())return;
  const g=planFor(readyRows()).first;
  if(!g.length){msg('没有可用单价，请查看待处理清单并更新卖单。',true);showList('miss');return;}
  const snapshot=buildPlan(g,false);
  if(!snapshot)return;
  snapshot.limit=batchLimit();
  if(quoteEnded!==null)snapshot.quietElapsed=Math.floor(performance.now()-quoteEnded);
  snapshot.kindLimit=kindLimit(g[0].app);
  const url=Core.multisell(g),signature=fingerprint();
  editing=true;summary();
  try{
    if(ClientDraft.native){
      if(sessions.size||signature!==fingerprint()){
        msg('未能打开出售页，已保留勾选。请检查库存标签页。',true);return;
      }
      const settings={cut,fixed,limit:snapshot.limit,kindLimit:snapshot.kindLimit,mode:$('mode').value,floor:$('floor').value,keep:$('keep').checked};
      if(ClientDraft.open(url,snapshot,chosen(),g,settings,[...pending.values()])){stop();return;}
      showList('ready');msg('无法保留价格清单，已停止打开出售页。请刷新库存重新选择。',true);return;
    }
    // Use a single tab creation path regardless of how much user activation
    // remains after the countdown. Never claim a tab using its URL alone.
    let target;
    try{target=await chrome.runtime.sendMessage({qs:'open',url});}catch{}
    if(!target?.hash||!Number.isInteger(target.id)||target.id<0){
      msg('未连接出售页，已保留勾选。若刚更新过 SteamShelf，请刷新库存页。',true);return;
    }
    if(signature!==fingerprint()||g.some(x=>!all.get(x.key)?.selected||all.get(x.key).sent))return;
    reserve(g,target,snapshot,++serial);
  }finally{editing=false;summary();}
}
function split(s,token,automatic){
  if(editing||loading||unavailable||!['types','failed'].includes(s.state)||s.count<2||s.tail!==fingerprint())return;
  const types=s.state==='types';
  if((types&&s.g.length<2)||(automatic&&(!types||(s.snapshot.reductions||0)>=5)))return;
  const restored=restorePlan(s,token);
  if(!restored||Date.now()>=s.snapshot.until)return;
  // Only an explicit "too many types" response changes the kinds limit.
  // Manual recovery from a communication error halves the number of units.
  const limit=types?s.snapshot.limit:Math.ceil(s.count/2);
  const kinds=types?Math.floor(s.g.length/2):s.snapshot.kindLimit;
  const original=s.g.map(d=>({...all.get(d.key),selected:true,qty:d.qty,picked:new Map(d.picked)}));
  const g=Core.schedule(original,limit,kinds).first;
  const items=g.map((part,i)=>({...s.snapshot.items[i],qty:part.qty,picked:[...part.picked]}));
  const snapshot={...s.snapshot,continuous:false,limit,kindLimit:kinds,reductions:(s.snapshot.reductions||0)+1,
    reducedFrom:types?s.g.length:0,items};
  snapshot.expires=Math.min(snapshot.until,...items.filter(x=>x.quoted).map(x=>x.quoted+quoteTTL));
  const hash='#qs022='+crypto.randomUUID(),url=Core.multisell(g)+hash;
  release(restored,token);
  reserve(g,{id:s.id,hash},snapshot,s.index);
  return {ok:true,url};
}
async function batchMessage(m,s){
  if(m.action==='state'&&Object.hasOwn(states,m.state)){
    if(!attempted(s)||s.state==='attempted'&&['partial','accepted'].includes(m.state)){
      const changed=s.state!==m.state;
      s.state=m.state;s.closed=false;
      if(changed&&['ready','types','accepted'].includes(s.state))stats(s.snapshot.app,s.state,s.g.length,s.count);
      if(s.state==='accepted'&&Number.isInteger(m.confirmed)&&m.confirmed>0&&m.confirmed<=s.count)s.confirmed=m.confirmed;
      history();
      if(changed){typeMenu();draw();}
    }
  }
  if(m.action==='split')return split(s,m.hash,m.automatic)||{error:'清单有变化或已过期，请在库存核对本批。'};
  if(m.action==='next')return {error:'请回库存选取下一批。'};
  const ok=!s.closed&&!s.replaced&&s.tail===fingerprint();
  return {...totals(),index:s.index,batches:serial,next:0,waiting:false,ok,state:s.state};
}
async function checkOpenTabs(){
  if(!sessions.size||!globalThis.chrome?.runtime?.sendMessage)return;
  const current=[...sessions.values()].filter(s=>Number.isInteger(s.id)&&!s.replaced&&!s.closed);
  if(!current.length)return;
  try{
    const ids=await chrome.runtime.sendMessage({qs:'live',ids:current.map(s=>s.id)});
    if(!Array.isArray(ids))return;
    let changed=false;
    for(const s of current)if(!ids.includes(s.id)){s.closed=true;changed=true;}
    if(changed)history();
  }catch{}
}
function mount(){
  const grid=document.getElementById('inventories');
  const left=grid?.closest('.inventory_page_left')||document.querySelector('.inventory_page_left')||grid;
  const page=left?.closest('.view_inventory_page');
  const right=(page||document).querySelector('.inventory_page_right');
  // Steam floats the right detail column BEFORE the item grid. Never put a
  // full-width toolbar between those siblings, even if one arrived later.
  let anchor=left||right;
  if(left&&right){
    let common=left.parentElement;
    while(common&&!common.contains(right))common=common.parentElement;
    if(common){
      let a=left,b=right;
      while(a.parentElement!==common)a=a.parentElement;
      while(b.parentElement!==common)b=b.parentElement;
      anchor=a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_PRECEDING?b:a;
      const css=getComputedStyle(common);
      if(css.display.includes('flex')&&css.flexDirection.startsWith('row')&&common!==document.body)anchor=common;
    }
  }
  if(anchor&&anchor.previousElementSibling!==host)anchor.before(host);
  else if(!anchor&&!host.isConnected)(document.querySelector('#inventory_page,#mainContents')||document.body).prepend(host);
}
// The menu is an action, not a passive filter. Until the requested inventory
// has actually finished loading, keep all earlier checkmarks intact.
function typeMenu(){
  const types=new Map();
  if(active==='753'&&partial)for(const t of ['卡牌','闪卡','背景','表情','补充包','宝石'])types.set(t,0);
  for(const x of all.values()){
    if(x.app!==active||!x.bulk||x.sent)continue;
    types.set(x.type,(types.get(x.type)||0)+maximum(x));
  }
  const main=typeScope||(active==='753'&&(partial||types.has('卡牌'))?'卡牌':'');
  $('typeTools').classList.toggle('split',!!main);
  $('pick').hidden=!main;
  const cap=batchLimit(),take=partial?cap:Math.min(cap,types.get(main)||0);
  const unit=main==='卡牌'||main==='闪卡'?'张':'件';
  $('pick').textContent=take?'选 '+take+' '+unit+main:'已无'+main;
  $('pick').title='按库存顺序最多选 '+cap+' '+unit+main+(main==='卡牌'?'（不含闪卡）':'')+'，重复逐件计数。只查本次选中的物品。';
  const options=[new Option('按类型选取','')];
  for(const [name,n] of types){
    const label=name+(partial?'':' · 可选 '+n+' 件');
    const opt=new Option(label,name);opt.disabled=!partial&&!n;options.push(opt);
  }
  if(typeScope)options.push(new Option('取消类型限制','@reset'));
  if(partial&&active!=='753')options.push(new Option('加载更多类型…','@load'));
  $('kind').replaceChildren(...options);
  $('kind').value='';
}
function typeBatch(type){
  const rows=[];
  let available=0;
  for(const x of all.values()){
    if(x.app!==active||!x.bulk||x.sent||x.type!==type||!maximum(x))continue;
    const n=Math.min(maximum(x),batchLimit()-available);
    rows.push({x,n});
    available+=n;
    if(available===batchLimit())break;
  }
  return {rows,available};
}
function finishType(type){
  if(unprocessed())return;
  const {rows}=typeBatch(type);
  if(!rows.length){
    msg('没有可批量选择的'+type+'，原勾选未变。'+($('keep').checked?'已启用每款留一件。':''),true);
    draw();return;
  }
  for(const x of chosen())qty(x,0);
  pending.clear();
  typeScope=type;
  for(const {x,n} of rows)qty(x,n);
  $('find').value='';$('scope').value='picked';
  typeMenu();changes();
}
function pickType(type){
  if(!type||loading||editing||typeRequest||unavailable||unprocessed())return;
  noticed='';stop();
  if(!partial||typeBatch(type).available>=batchLimit()){finishType(type);return;}
  const req={type,owner,app:active,context,cur,token:crypto.randomUUID()};
  typeRequest=req;
  window.dispatchEvent(new CustomEvent('qs020:all',{detail:req.token}));
  if(typeRequest===req&&!loading){
    typeRequest=null;msg('未能读取其余库存，请刷新后重试。原勾选未变。',true);draw();
  }
}
function update(r){
  if(!r)return;
  if(r.error){
    cancelReview();
    typeRequest=null;
    unavailable=true;
    if(r.error==='owner'){
      foreign=true;
      stop();pause=false;all.clear();sessions.clear();serial=0;expanded=false;pending.clear();active='';owner='';folded=true;syncTiles();host.remove();return;
    }
    if(busy||scheduled)stop();
    noticed='Steam 正在加载库存，已有勾选会保留。稍后可点「重读」。';
    if(host.isConnected)draw();return;
  }
  if(!Array.isArray(r.rows)||!/^\d+$/.test(r.app))return;
  foreign=false;
  const changed=active!==r.app||context!==r.context, currencyChanged=cur!==r.currency;
  if(changed||owner!==r.owner||currencyChanged){typeRequest=null;typeScope='';}
  fees.clear();
  if(owner!==r.owner||currencyChanged){
    stop();pause=false;all.clear();serial=0;expanded=false;sessions.clear();pending.clear();history();job='';owner=r.owner;
    cur=Core.currency[r.currency]?r.currency:'';
    step=Number.isSafeInteger(r.increment)&&r.increment>0?r.increment:Core.increment(cur);
    cut=fmt(step);fixed='';$('amount').value=cut;$('mode').value='cut';$('floor').value='';
  }
  active=r.app;context=r.context;partial=r.partial;total=r.total;loaded=r.rows.length;loading=r.loading;unavailable=false;
  if(changed){job='';stats(active);}
  const ret=cur&&owner&&ClientDraft.resume(owner,cur);
  if(ret){
    const opt=ret.settings||{};
    if(Number.isSafeInteger(opt.kindLimit)&&opt.kindLimit>0&&opt.kindLimit<Core.pieceCap)
      clientKinds.set(ret.plan.app,opt.kindLimit);
    setBatchLimit(opt.limit);
    cut=String(opt.cut||fmt(step));fixed=String(opt.fixed||'');
    $('mode').value=['match','fixed','cut'].includes(opt.mode)?opt.mode:'cut';
    $('amount').value=opt.mode==='fixed'?fixed:cut;$('floor').value=String(opt.floor||'');$('keep').checked=opt.keep===true;
    let slots=batchLimit();
    for(const d of ret.remaining){
      if(!d||typeof d.key!=='string'||!Array.isArray(d.selected))continue;
      const n=d.selected.reduce((a,p)=>a+(Array.isArray(p)?p[1]:NaN),0);
      if(!Number.isSafeInteger(n)||n<=0||n>slots)continue;
      pending.set(d.key,d);slots-=n;
    }
    for(const d of ret.batch){const x=all.get(d.key);if(x)qty(x,0);}
    job='已返回库存。请先核对 Steam 处理结果，再选择下一批。';
  }
  const data=Core.collect(r.rows.filter(a=>a.app===active));
  const old=new Set([...all.values()].filter(x=>x.app===active).map(x=>x.key));
  const reservations=holds();
  function defer(x){
    pending.set(x.key,{key:x.key,selected:[...x.picked],low:x.low,time:x.time,override:x.override});
  }
  let removed=false;
  for(const x of data.items){
    const before=all.get(x.key);
    old.delete(x.key);
    if(!before){
      Object.assign(x,available(x,reservations.get(x.key)));qty(x,0);

      all.set(x.key,x);continue;
    }
    before.count=x.count;before.parts=x.parts;before.type=x.type;
    Object.assign(before,available(before,reservations.get(x.key)));
    const picked=new Map();
    let remaining=maximum(before);
    for(const [id,n] of before.free){
      const selected=Math.min(before.picked.get(id)||0,n,remaining);
      if(selected){picked.set(id,selected);remaining-=selected;}
    }
    if(before.qty!==maximum(before)-remaining&&before.selected){
      if(partial){defer(before);qty(before,0);continue;}
      removed=true;
    }
    before.picked=picked;before.qty=maximum(before)-remaining;before.selected=before.qty>0;
  }
  for(const k of old){
    const before=all.get(k);
    if(before.selected&&!before.sent){if(partial)defer(before);else removed=true;}
    all.delete(k);
  }
  if(removed){stop();job='库存数量已变动。已取消不存在的物品，请重新核对。';jobWarn=true;}
  for(const [k,d] of pending){
    const x=all.get(k);
    if(!x||!x.bulk||x.app!==active||x.sent){
      if(!partial&&k.startsWith('['+JSON.stringify(active)+',')){pending.delete(k);job='已跳过库存中不再可用的物品，请核对剩余数量。';jobWarn=true;}
      continue;
    }
    const ids=x.free;
    if(!d.selected.every(p=>Array.isArray(p)&&Number.isInteger(p[1])&&p[1]>0&&ids.get(p[0])>=p[1])){
      if(partial)continue;
      pending.delete(k);job='库存有变化，已跳过不匹配的物品。';jobWarn=true;continue;
    }
    const q=d.selected.reduce((n,a)=>n+a[1],0);
    if(q<=maximum(x)&&q>0&&q+number(chosen())+unprocessed()<=batchLimit()&&new Set(d.selected.map(a=>a[0])).size===d.selected.length){
      x.selected=true;x.qty=q;x.picked=new Map(d.selected);
      if(Core.validMoney(d.low)&&Number.isSafeInteger(d.time)&&d.time<=Date.now()){x.low=d.low;x.time=d.time;}
      x.override=typeof d.override==='string'?d.override:'';
    }
    pending.delete(k);
  }
  typeMenu();
  noticed=r.message || (loading?'正在通过 Steam 加载当前库存，请稍候。':'');
  if(!data.items.length&&!noticed)noticed='当前库存没有识别到可出售物品。可切换游戏或稍后重读。';
  if(!host.isConnected){folded=false;shell.classList.remove('folded');$('body').hidden=false;}mount();
  if(typeRequest&&r.completed===typeRequest.token){
    const req=typeRequest;typeRequest=null;
    if(!loading&&!partial&&!r.message&&req.owner===owner&&req.app===active&&req.context===context&&req.cur===cur){
      finishType(req.type);return;
    }
    noticed='仅读取 '+loaded+' / '+total+'，未选取'+req.type+'。请重试或点「加载完整库存」。';
  }
  if(ret&&chosen().length)showList('picked');
  if(changed&&data.items.length&&!data.items.some(x=>x.bulk))showList('single');
  draw();
}
function toggle(on){
  if(!on&&(busy||scheduled)){pause=true;stop();job='查价已暂停。';}
  folded=!on;$('body').hidden=folded;shell.classList.toggle('folded',folded);$('fold').ariaLabel=$('fold').title=folded?'展开':'收起';
  syncTiles();summary();
}
function read(){window.dispatchEvent(new CustomEvent('qs020:read'));}
function changes(){
  job='';jobWarn=false;
  if(!chosen().length||$('mode').value==='fixed'){stop();pause=false;}
  else if(busy&&!chosen().some(needsPrice))stop();
  schedule();draw();
}
$('visible').onclick=e=>{
  if(!e.isTrusted)return;
  for(const m of marks.values()){
    if(!slotsLeft())break;
    if(applicable(m.x)&&!m.x.picked.has(m.id))choose(m.x,m.id,true);
  }
  changes();
};
$('all').onclick=e=>{
  if(!e.isTrusted)return;
  let remaining=slotsLeft();
  for(const x of all.values()){
    if(!remaining)break;
    if(!applicable(x)||maximum(x)<=x.qty)continue;
    const n=Math.min(remaining,maximum(x)-x.qty);
    qty(x,x.qty+n);remaining-=n;
  }
  changes();
};
$('clear').onclick=()=>{
  if(typeRequest){typeRequest=null;noticed='已取消按类型选取。';draw();return;}
  for(const x of chosen())qty(x,0);
  typeScope='';pending.clear();noticed='';typeMenu();changes();
};
$('keep').onchange=()=>{for(const x of chosen())if(x.qty>maximum(x))qty(x,maximum(x));typeMenu();changes();};
$('mode').onchange=()=>{$('amount').value=$('mode').value==='fixed'?fixed:cut;changes();};
$('amount').oninput=()=>{if($('mode').value==='fixed')fixed=$('amount').value;else cut=$('amount').value;job='';draw();};
$('floor').oninput=()=>{job='';draw();};
$('pick').onclick=e=>{if(e.isTrusted)pickType(typeScope||'卡牌');};
$('kind').onchange=e=>{
  const value=$('kind').value;$('kind').value='';
  if(!e.isTrusted||!value)return;
  if(value==='@reset'){typeScope='';typeMenu();draw();return;}
  if(value==='@load'){window.dispatchEvent(new CustomEvent('qs020:all'));return;}
  pickType(value);
};
$('opts').onclick=()=>{
  if(folded)toggle(true);
  const show=$('options').hidden;
  $('options').hidden=!show;
  $('opts').setAttribute('aria-expanded',String(show));if(!show)$('guide').hidden=true;
};
$('detailsBtn').onclick=()=>{if($('details').hidden)showList(chosen().length?'picked':'all');else{$('details').hidden=true;summary();}};
$('hide').textContent='仅看待处理';
$('hide').onclick=()=>showList('miss');
$('scope').onchange=drawList;$('find').oninput=drawList;
$('go').onclick=e=>{
  if(!e.isTrusted)return;
  if(busy||scheduled){pause=true;stop();job='已暂停。已查价格保留，点「继续查价」可查询剩余款式。';jobWarn=false;draw();}
  else begin();
};$('next').onclick=e=>{if(e.isTrusted)requestReview();};
$('fold').onclick=()=>toggle(folded);$('help').onclick=()=>{$('guide').hidden=!$('guide').hidden;};
$('refresh').onclick=()=>{job='';read();};
$('full').onclick=e=>{if(e.isTrusted&&!busy&&!loading)window.dispatchEvent(new CustomEvent('qs020:all'));};
window.addEventListener('qs020:snapshot',e=>{try{update(JSON.parse(e.detail));}catch{noticed='物品数据读取异常，请重读库存。';unavailable=true;summary();}});
if(globalThis.chrome?.runtime?.onMessage)chrome.runtime.onMessage.addListener((m,_,send)=>{
  if(m.qs==='show'){
    read();toggle(true);host.scrollIntoView({block:'center'});send(true);
  }else if(m.qs==='draft'||m.qs==='queue'){
    const s=sessions.get(m.hash);
    if(!s||s.id!==m.id||s.replaced){send(null);return;}
    if(m.qs==='draft'){send(s.snapshot);return;}
    batchMessage(m,s).then(send,()=>send(null));return true;
  }
});
{
  let debounce=0,tries=0,lastState='';
  const watch=()=>{
    clearTimeout(debounce);
    debounce=setTimeout(()=>{
      const signature=location.hash.split('_').slice(0,2).join('_')+'|'+[...document.querySelectorAll('#inventories .item[id],.inventory_page .item[id]')].map(x=>x.id).join(',');
      if(signature!==lastState||unavailable||!host.isConnected){lastState=signature;read();}
      else{mount();syncTiles();}
    },220);
  };
  const observer=new MutationObserver(records=>{
    if(records.some(r=>r.type==='attributes'?r.target.matches('.inventory_page,.inventory_ctn,.itemHolder,.item[id]'):[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&n!==host&&!n.classList.contains('qs020-mark'))))watch();
  });
  observer.observe(document.querySelector('#inventories')?.closest('.view_inventory_page')||document.querySelector('#inventories')||document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['id','style','class']});
  window.addEventListener('hashchange',()=>{read();watch();});
  window.addEventListener('focus',()=>{read();checkOpenTabs();});
  window.addEventListener('pageshow',e=>{if(e.persisted)read();});
  let nextExpiry=0;
  setInterval(()=>{
    if(document.hidden||unavailable||busy)return;
    const now=Date.now();
    if(chosen().some(x=>automatic(x)&&x.low&&x.time+quoteTTL>nextExpiry&&x.time+quoteTTL<=now)){
      job='过期报价将在出售页按批重新查询。';jobWarn=false;draw();
    }
    nextExpiry=now;
  },2500);
  const init=setInterval(()=>{
    if(++tries>40||!unavailable||foreign){clearInterval(init);return;}
    read();
    if(tries>=6&&unavailable&&!foreign&&!host.isConnected&&document.querySelector('#inventories')){
      noticed='等待 Steam 加载自己的库存。请检查登录状态，物品显示后点「重读」。';
      mount();summary();
    }
  },500);
  read();
}
})();
