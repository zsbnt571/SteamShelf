(()=>{
'use strict';
if(!SaleGate?.active||location.origin!=='https://steamcommunity.com')return;
const here=!!ClientDraft.sale();
const ask=async()=>{
  if(here)return ClientDraft.sale();
  try{return await chrome.runtime.sendMessage({qs:'get'});}catch{return null;}
};
const node=(tag,text='')=>{const el=document.createElement(tag);if(text)el.textContent=text;if(tag==='button')el.type='button';return el;};
const put=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
const host=node('div');host.id='qs020-sale';
const root=host.attachShadow({mode:'open'});
root.adoptedStyleSheets=[qsSheet(':host{all:initial;display:block;position:static;clear:both;max-width:950px;margin:10px auto;color-scheme:dark}section{display:flex;align-items:center;flex-wrap:wrap;gap:6px 14px;background:#203445;color:#d9e9f6;padding:9px 13px;border-radius:4px;font:14px/1.5 "Segoe UI","Microsoft YaHei",sans-serif;font-variant-numeric:tabular-nums}strong{font-weight:600;white-space:nowrap}span{color:#bcd1df;flex:1 1 260px;overflow-wrap:anywhere}section[data-tone=good] span{color:#b0e087}section[data-tone=warn] span{color:#ffcf84}button{border:0;background:#315b78;color:#daf1ff;cursor:pointer;padding:6px 11px;border-radius:3px;font:inherit}button:hover{background:#38739d}button:disabled{cursor:default;opacity:.55}button[hidden]{display:none}aside,.bottom{display:flex;flex-wrap:wrap;align-items:center;gap:5px 10px;font:13px/1.5 "Segoe UI","Microsoft YaHei",sans-serif;color:#b6d1e4;background:#162636;padding:8px 13px;border-top:1px solid #345166}#total{flex:1 1 330px;color:#e1eff6}#stage{width:100%}#stage:empty,aside:empty{display:none}#split{background:#236994;color:#fff}#split:hover,.bottom button:hover{background:#3585b9}aside[hidden],:host([hidden]){display:none}aside button{padding:4px 8px}details{font:13px/1.65 "Segoe UI","Microsoft YaHei",sans-serif;background:#162636;color:#b6d1e4;padding:5px 13px;font-variant-numeric:tabular-nums}summary{cursor:pointer;color:#92cfef}details div{padding-left:14px}#changes{max-height:155px;overflow:auto;overflow-wrap:anywhere}#changes summary{color:#ffd085}#changes[hidden]{display:none}')];
const sec=node('section'),title=node('strong','SteamShelf'),note=node('span','正在读取本批价格…'),retry=node('button','恢复目标价');
note.setAttribute('role','status');retry.hidden=true;
sec.append(title,note,retry);root.append(sec);
// Always occupy our own space above the form. Never float over Steam fields.
const anchor=document.querySelector('.market_multisell, #market_mutlisell_maincontent, #market_multisell_maincontent, .market_multi_table, #market_multisell_loading')||
  document.querySelector('#mainContents, .market_page_fullwidth');
if(anchor)(anchor.closest('table')||anchor).before(host);else document.body.prepend(host);
const changes=node('details');changes.id='changes';changes.hidden=true;root.append(changes);
const limit=node('div');limit.id='qs022-limit';limit.hidden=true;
const reasonText=node('span'),jumpReview=node('button','查看变价 ↑');
jumpReview.hidden=true;
jumpReview.onclick=e=>{if(e.isTrusted){changes.open=true;host.scrollIntoView({block:'start'});}};
limit.append(reasonText,jumpReview);
const create=document.getElementById('market_multisell_createlistings');
if(create)(create.closest('table')||create).before(limit);
// Session identity, amounts and reservations live only in the opener.
// The sale tab reports what the native page actually returned, never posts orders.
let publish=()=>{},onAttempt=()=>{},incomplete=false;
function queueControls(plan,count){
  // There is no automatic next batch. This page may only retry its own
  // unsubmitted selection, and returns the rest to the inventory on a split.
  const row=node('aside'),info=node('div'),split=node('button','拆小重试');
  row.id='sequence';row.hidden=true;info.id='total';split.id='split';
  row.append(info,split);root.append(row);
  let state='',working=false,progress=null,watching=false,started=0,turn=0,shrinking=false;
  const send=async(action,fields={})=>{
    try{return await chrome.runtime.sendMessage({qs:'queue',action,...fields});}catch{return null;}
  };
  function draw(p){
    progress=p;
    row.hidden=!!p&&!['failed','types','partial','accepted'].includes(state);
    split.hidden=!p?.ok||!['failed','types'].includes(state)||count<2||
      (state==='types'&&plan.items.length<2)||SaleGate.submitted||!!SaleGate.edits;
    if(!p){put(info,'库存页已断开，请先核对市场记录。');return;}
    if(state==='accepted'){
      put(info,p.left?'库存还勾选了 '+p.left+' 件，回库存核对后再操作。':'本批已受理。要继续出售，请回库存再选一次。');return;
    }
    if(state==='partial'){put(info,'请先核对在售记录和手机确认，SteamShelf 不会自动补交。');return;}
    if(!p.ok){put(info,'清单有变化，请回库存核对。');return;}
    if(state==='types'){
      if(!split.hidden&&(plan.reductions||0)<5&&Date.now()<plan.until){
        put(info,'本页自动缩至 '+Math.floor(plan.items.length/2)+' 款，其余勾选留在库存。');
        if(!shrinking&&!document.hidden){
          shrinking=true;
          setTimeout(()=>{if(!document.hidden)reduce(true);else shrinking=false;},650);
        }
      }else put(info,'已暂停拆分，请回库存核对。');
    }else if(state==='failed'){
      const first=Math.ceil(count/2);
      put(info,split.hidden?'本批尚未提交。':'本批尚未提交。拆小后先核对 '+first+' 件，另 '+(count-first)+' 件留在库存。');
    }
  }
  async function update(action='progress',fields={}){
    const id=++turn;
    const p=await send(action,fields);
    if(id===turn&&!working)draw(p);
  }
  publish=(value,confirmed=0)=>{
    if(state===value||working)return;
    state=value;update('state',{state,confirmed});
  };
  async function reduce(automatic=false){
    if(working||retry.disabled||!progress?.ok||SaleGate.submitted||SaleGate.edits)return;
    if(automatic&&(document.hidden||!SaleRecovery.tooMany()||state!=='types'||Date.now()>=plan.until))return;
    if(!(SaleRecovery.canSplit()||incomplete)||!['failed','types'].includes(state))return;
    working=split.disabled=retry.disabled=true;
    const result=await send('split',{automatic});
    if(result?.url){
      const url=new URL(result.url);
      if(url.origin===location.origin&&url.pathname==='/market/multisell'&&/^#qs022=[a-f0-9-]{36}$/.test(url.hash)){
        location.replace(url.href);return;
      }
    }
    working=split.disabled=retry.disabled=false;
    put(info,result?.error||'拆分失败，请回库存核对。');
  }
  split.onclick=e=>{if(e.isTrusted)reduce();};
  // Steam first displays its result, then adjusts every quantity after the
  // user dismisses it. Require both positive signals before changing pages.
  function checkResult(){
    if(!watching||working||Date.now()-started>600000)return;
    let data;
    const listen=e=>{try{data=JSON.parse(e.detail);}catch{}};
    window.addEventListener('qs027:outcome',listen,{once:true});
    window.dispatchEvent(new CustomEvent('qs027:result',{detail:JSON.stringify(plan)}));
    window.removeEventListener('qs027:outcome',listen);
    if(data?.failed>0){
      watching=false;publish('partial');
      status('Steam 有 '+data.failed+' 件返回失败，已暂停。请核对本批结果。','warn');return;
    }
    if(data?.failed===0&&data.cleared===true&&Number.isInteger(data.confirmed)&&data.confirmed>=0&&data.confirmed<=count){
      watching=false;
      publish('accepted',data.confirmed);
      status('Steam 已受理 '+count+' 件'+(data.confirmed?'，其中 '+data.confirmed+' 件需要确认':'')+'。','info');return;
    }
    setTimeout(checkResult,document.hidden?1500:500);
  }
  onAttempt=current=>{
    plan=current;
    if(watching||state==='partial'||state==='accepted')return;
    publish('attempted');watching=true;started=Date.now();setTimeout(checkResult,350);
  };
  window.addEventListener('focus',()=>{if(!working)update();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!working)update();});
  if(SaleGate.submitted)publish('attempted');
  else publish('loading');
}
function status(message,tone='info',action='',network=false){
  const locked=tone!=='good';
  if(!network&&!SaleGate.submitted)publish(tone==='good'?'ready':tone==='warn'?'attention':'loading');
  SaleGate.paint(locked);
  if(sec.dataset.tone!==tone)sec.dataset.tone=tone;
  put(note,message);
  const hideAction=!action||SaleGate.submitted;
  if(retry.hidden!==hideAction)retry.hidden=hideAction;
  if(action)put(retry,action);
  if(limit.hidden===locked)limit.hidden=!locked;
  put(reasonText,locked?'SteamShelf · '+message:'');
  const hasChanges=action==='按新价填表'&&!SaleGate.submitted;
  if(changes.hidden===hasChanges)changes.hidden=!hasChanges;
  if(jumpReview.hidden===hasChanges)jumpReview.hidden=!hasChanges;
}
function same(plan,other){return !!other&&JSON.stringify(plan)===JSON.stringify(other);}
function sourceMatches(plan){
  const params=new URLSearchParams(location.search);
  if(params.getAll('appid').length!==1||params.getAll('contextid').length!==1)return false;
  const items=[...params.keys()].filter(k=>k.startsWith('items['));
  const qty=[...params.keys()].filter(k=>k.startsWith('qty['));
  if(params.get('appid')!==plan.app||params.get('contextid')!==plan.ctx||
     items.length!==plan.items.length||qty.length!==plan.items.length)return false;
  if(params.has('items[]')){
    const names=params.getAll('items[]'),amounts=params.getAll('qty[]');
    return names.length===items.length&&amounts.length===items.length&&
      plan.items.every((x,i)=>names[i]===x.hash&&amounts[i]===String(x.qty));
  }
  return plan.items.every((x,i)=>params.get('items['+i+']')===x.hash&&params.get('qty['+i+']')===String(x.qty));
}
async function start(){
  if(SaleGate.submitted)status('本页已尝试提交。请核对 Steam 市场记录和手机确认，勿重复上架。','warn');
  let plan;
  for(const ms of [0,180,420,900,1600]){
    if(ms)await new Promise(r=>setTimeout(r,ms));
    plan=await ask();if(plan)break;
  }
  if(SaleGate.submitted&&(!plan||!sourceMatches(plan)))return;
  if(!plan||!sourceMatches(plan)){
    status(plan?'此页与所选批次不同，请从库存重新打开。':'本批清单未连接，请保留库存标签页并从库存重新打开。','warn');
    return;
  }
  const count=plan.items.reduce((n,x)=>n+x.qty,0);
  if(!Number.isSafeInteger(count)||count<1||count>Core.pieceCap){
    status('本批数量无效或超过 '+Core.pieceCap+' 件，请从库存重新分批。','warn');return;
  }
  // The original draft remains pinned to its inventory tab. Only local copies
  // of automatic quotes can be refreshed, using the original rules.
  const original=plan;
  const valid=async()=>sourceMatches(original)&&same(original,await ask());
  put(title,'SteamShelf 0.2.16　'+plan.items.length+' 款 / '+count+' 件　'+plan.code);
  if(create&&plan.items.length>20){
    const jump=node('button','查看合计 ↓');
    jump.onclick=e=>{if(e.isTrusted)create.scrollIntoView({block:'center'});};
    sec.append(jump);
  }
  if(!here)queueControls(plan,count);
  if(SaleGate.submitted)return;
  if(here){
    const again=node('button','本批未提交，放回清单'),back=node('button','返回库存');
    back.onclick=e=>{if(e.isTrusted)ClientDraft.back(false);};
    again.onclick=e=>{if(e.isTrusted&&!SaleGate.submitted)ClientDraft.back(true);};
    sec.append(again,back);
  }
  function showLog(entries){
    if(!entries.length)return;
    const details=node('details');
    details.id='load-log';
    details.append(node('summary','加载记录'));
    if(Number.isSafeInteger(plan.quietElapsed)&&plan.quietElapsed>=0)
      details.append(node('div','查价结束 → 请求打开出售页 · '+(plan.quietElapsed/1000).toFixed(1)+' 秒'));
    for(const entry of entries)details.append(node('div',entry));
    root.append(details);
  }
  const pageError=()=>SaleRecovery.handleError(plan,valid,(message,tone,action,reason)=>{
    status(message,tone,action,true);
    publish(reason==='types'?'types':SaleRecovery.canSplit()?'failed':'limited');
    if(here&&reason==='types')ClientDraft.reduce();
  },retry,showLog);
  if(pageError())return;
  let recovering=false;
  if(create)showLog(SaleRecovery.record('form'));
  let filled=false,busy=false,revoked=false,failure='';
  let renewed=false,renewError='',blocked=0,offer=null,notice='',blockedClick=false;
  const getField=(id,key)=>document.getElementById('sell_'+id+'_'+key);
  function inspect(){
    if(SaleGate.submitted)return {error:'已尝试提交，请核对市场记录和手机确认。'};
    if(revoked||!sourceMatches(plan))return {error:'本批清单已撤回或变更，请从库存重新打开。'};
    if(Date.now()>=plan.expires)return {error:'本批报价已过期，等待重新核对。'};
    let state;
    const listen=e=>{try{state=JSON.parse(e.detail);}catch{}};
    window.addEventListener('qs024:checked',listen,{once:true});
    window.dispatchEvent(new CustomEvent('qs024:check',{detail:JSON.stringify(plan)}));
    window.removeEventListener('qs024:checked',listen);
    if(!state)return {error:'等待 Steam 计价脚本加载。',waiting:true};
    if(state.error)return state;
    if(state.rows?.length!==plan.items.length||!state.rows.every((r,i)=>r.hash===plan.items[i].hash&&/^\d+$/.test(r.id)&&
      Number.isSafeInteger(r.net)&&r.net>0&&(plan.items[i].net==null||plan.items[i].net===r.net)&&getField(r.id,'price_paid')&&getField(r.id,'price_recv')))
      return {error:'物品或到手金额与清单不符，请回库存核对。'};
    return state;
  }
  function hints(state){
    if(state.error){
      for(const el of document.querySelectorAll('.qs022-price-hint'))el.remove();
      return;
    }
    for(const [i,r] of state.rows.entries()){
      const item=plan.items[i],input=getField(r.id,'price_paid');
      let hint=input.nextElementSibling;
      if(!hint?.classList.contains('qs022-price-hint')){
        hint=node('span');hint.className='qs022-price-hint';input.after(hint);
      }
      const before=original.items[i];
      put(hint,(before.cents!==item.cents?'原价 '+before.text+' → ':item.lowText?'最低 '+item.lowText+' → ':'')+
        item.text+(r.matched?'\u00a0✓':' · 未匹配'));
      const tip=item.adjustedFrom?'原目标 '+Core.display(item.adjustedFrom,plan.cur)+' 无法挂出，已自动向下选价。':'';
      if(hint.title!==tip)hint.title=tip;
      hint.classList.toggle('qs022-ok',r.matched);
    }
  }
  function verify(){
    if(busy)return '正在核对价格，请稍候。';
    const state=inspect();
    if(state.error)return state.error;
    if(!filled)return failure||'尚未完成自动填价，请核对目标价。';
    const bad=state.rows.find(r=>!r.matched);
    if(!state.ok||bad)return (bad?.hash||'本批')+' 的价格已变，请检查目标价。';
    return '';
  }
  function report(text){
    if(SaleGate.submitted)onAttempt(plan);
    if(!SaleGate.submitted&&(incomplete||Date.now()>=plan.expires)){
      if(Date.now()>=plan.expires)blockedClick=true;
      refresh();return;
    }
    status(text,'warn',!SaleGate.submitted&&filled?'恢复目标价':'');
  }
  SaleGate.bind(verify,report);
  // Write once, after the whole batch is identified. A later edit can only
  // be replaced by an explicit restore. Steam handles fee and total updates.
  function write(rows){
    const saved=rows.map(r=>{
      const paid=getField(r.id,'price_paid'),net=getField(r.id,'price_recv');
      return {r,paid,net,oldPaid:paid.value,oldNet:net.value};
    });
    let name='';
    try{
      for(const {r,paid,net} of saved){
        name=r.hash;
        if(r.matched)continue;
        const field=r.fromNet?net:paid;
        field.value=r.fromNet?r.netText:r.paidText;
        field.dispatchEvent(new KeyboardEvent('keyup',{bubbles:true}));
      }
      const after=inspect(),bad=after.rows?.find(r=>!r.matched);
      if(after.error||!after.ok||bad){
        if(bad)name=bad.hash;
        throw Error();
      }
      filled=true;failure='';
    }catch{
      for(const f of saved){f.paid.value=f.oldPaid;f.net.value=f.oldNet;}
      saved[0]?.paid.dispatchEvent(new Event('qs024:rollback',{bubbles:true}));
      failure=name+' 的金额未通过复核，已恢复整批原值。';
    }
  }
  async function apply(manual=false){
    if(busy||revoked||SaleGate.submitted)return;
    const edits=SaleGate.edits;
    if(!manual&&(filled||edits||failure))return;
    busy=true;retry.disabled=true;
    try{
      if(!await valid()){revoked=true;return;}
      if(SaleGate.edits!==edits||SaleGate.submitted)return;
      const state=inspect();
      if(state.error)return;
      write(state.rows);
    }finally{
      busy=false;retry.disabled=false;refresh(false);
    }
  }
  async function renew(){
    if(busy||revoked||SaleGate.submitted||Date.now()<blocked)return;
    busy=true;renewed=true;renewError='';offer=null;
    const edits=SaleGate.edits;
    try{
      if(!await valid()){revoked=true;return;}
      const fresh=await SaleRecovery.renew(plan,(n,total)=>status('报价过期，尚未提交。正在重查最低卖单 '+n+' / '+total+'…'));
      if(!await valid()){revoked=true;return;}
      if(SaleGate.submitted)return;
      const changed=fresh.items.filter((item,i)=>item.cents!==plan.items[i].cents);
      if(changed.length&&(filled||SaleGate.edits||edits!==SaleGate.edits||document.getElementById('market_multi_accept_ssa')?.checked)){
        // Never replace a price already being reviewed without a batch-level
        // acknowledgement. Submission stays locked under the expired plan.
        offer={fresh,changed};
        const sum=p=>Core.display(p.items.reduce((s,x)=>s+x.cents*x.qty,0),p.cur);
        const label='买方合计 '+sum(plan)+' → '+sum(fresh)+' '+plan.code;
        const rows=changed.map(x=>{
          const old=plan.items.find(y=>y.hash===x.hash);
          return node('div',x.hash+' × '+x.qty+'　原价 '+old.text+' → 新价 '+x.text+'　最低卖单 '+x.lowText);
        });
        changes.replaceChildren(node('summary',label),...rows);
        changes.open=changed.length<=3;
      }else{
        notice=changed.length?'已更新 '+changed.length+' 款价格。':'本批报价已更新。';
        plan=fresh;
      }
    }catch(e){
      renewError=e.message||'重新查价失败。';
      if(e.blocked)blocked=e.blocked;
    }finally{
      busy=false;refresh();
    }
  }
  function expired(){
    if(Date.now()>=plan.until){status('清单已超过 10 分钟，请回库存重新打开。','warn');return;}
    if(Date.now()<blocked){status('Steam 暂时限制查价，已暂停。请稍后重试。','warn');return;}
    if(offer&&Date.now()>=offer.fresh.expires)offer=null;
    if(offer){
      retry.title='按原定价规则更新本批，覆盖表单输入。不会提交挂单。';
      status('尚未提交。'+offer.changed.length+' 款变价，'+(SaleGate.edits?'填表会覆盖手动修改。':'请核对后再填表。'),'warn','按新价填表');
      return;
    }
    if(!renewed&&!SaleGate.edits&&!document.hidden){renew();return;}
    status(renewError||'本批报价已过期，原值已保留。','warn','只重查本批');
  }
  function refresh(automatic=true){
    if(recovering||busy||SaleGate.submitted||!host.isConnected)return;
    if(revoked){status('清单已撤回或变更，请回库存核对。','warn');return;}
    if(Date.now()>=plan.expires){expired();return;}
    const state=inspect();
    hints(state);
    incomplete=!!state.incomplete&&!filled&&!SaleGate.edits;
    if(state.error){
      status(state.error,state.waiting?'info':'warn','',incomplete);
      if(incomplete)publish('failed');
      return;
    }
    if(filled&&state.ok&&state.rows.every(r=>r.matched)){
      const seconds=Math.ceil((plan.expires-Date.now())/1000);
      const soon=seconds>0&&seconds<=30&&plan.items.some(x=>x.quoted);
      status(notice+'已填好并核对 '+count+' 件。'+(blockedClick?'上次点击未提交，请复核后再创建。':'请检查金额后自行上架。')+
        (soon?' 报价还剩 '+seconds+' 秒。':''),'good');
      if(soon){
        put(reasonText,'报价还剩 '+seconds+' 秒，到期后需重新核价。');
        limit.hidden=false;
      }
    }else if(failure)status(failure,'warn','重试填价');
    else if(filled||SaleGate.edits)status('价格有变，已保留你的修改。请核对买方支付和到手金额。','warn','恢复目标价');
    else if(automatic){status('正在填入并核对价格…');apply();}
  }
  retry.onclick=e=>{
    if(!e.isTrusted||busy||revoked||SaleGate.submitted)return;
    if(Date.now()>=plan.expires){
      if(!offer||Date.now()>=offer.fresh.expires){renew();return;}
      // The visible changes and totals are the review. No modal or submission.
      if(changes.hidden||Date.now()>=plan.until)return;
      plan=offer.fresh;offer=null;retry.title='';filled=false;failure='';notice='已采用新报价。';
    }
    apply(true);
  };
  function monitor(){
    if(SaleGate.submitted||!host.isConnected)return;
    if(!document.hidden){
      // Some Steam error messages are inserted after document_idle.
      if(!busy&&!filled&&!SaleGate.edits&&!create&&pageError()){recovering=true;return;}
      refresh();
    }
    if(!revoked&&Date.now()<plan.until)setTimeout(monitor,filled||failure||document.hidden||renewed?1200:350);
  }
  document.addEventListener('input',e=>{if(e.target.matches?.('input[id^="sell_"]'))refresh();},true);
  window.addEventListener('focus',async()=>{
    if(SaleGate.submitted||busy)return;
    if(!await valid())revoked=true;
    refresh();
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
  globalThis.chrome?.runtime?.onMessage?.addListener((m,_,send)=>{
    if(m.qs==='show'){host.scrollIntoView({block:'nearest'});send(true);}
  });
  monitor();
}
start().catch(()=>status('无法读取本批清单，请从库存重新打开。','warn'));
})();
