'use strict';
// A Steam browser view may not implement extension tab IDs. In that case,
// keep the draft in this tab while navigating between two Steam pages.
const ClientDraft=(()=>{
  const key='qs020:handoff', base='https://steamcommunity.com';
  const native=/Valve Steam|SteamClient|Steam Client|steamwebhelper/i.test(navigator.userAgent)||!globalThis.chrome?.runtime?.sendMessage;
  const write=value=>sessionStorage.setItem(key,JSON.stringify(value));
  function clear(){try{sessionStorage.removeItem(key);}catch{}}
  function get(){
    try{
      const d=JSON.parse(sessionStorage.getItem(key));
      if(!d)return null;
      if(!Number.isSafeInteger(d.until)||Date.now()>d.until||d.until>Date.now()+600000||
        !/^https:\/\/steamcommunity\.com\/(?:my|(?:profiles|id)\/[^/?#]+)\/inventory\/?(?:[?#]|$)/.test(d.back)||
        new URL(d.back).origin!==base||!Array.isArray(d.remaining)||!Array.isArray(d.batch)||
        !/^[a-f0-9-]{36}$/.test(d.id)||!d.plan?.items?.length||d.plan.items.length>500)throw Error();
      return d;
    }catch{clear();return null;}
  }
  // Returning an unopened part of a split row may find its tail already
  // queued. Merge by asset so neither side replaces the other on resume.
  function putBack(d,rows){
    const merged=new Map();
    for(const row of [...rows,...d.remaining]){
      const prior=merged.get(row.key);
      if(!prior){merged.set(row.key,row);continue;}
      const picked=new Map(prior.selected);
      for(const [id,n] of row.selected)picked.set(id,(picked.get(id)||0)+n);
      prior.selected=[...picked];
    }
    d.remaining=[...merged.values()];
  }
  function open(url,plan,selected,batch,settings,pending=[]){
    if(location.origin!==base||new URL(url).origin!==base||new URL(url).pathname!=='/market/multisell')return false;
    const id=crypto.randomUUID();
    const compact=x=>({key:x.key,selected:[...x.picked],low:x.low,time:x.time,override:x.override});
    const used=new Map(batch.map(x=>[x.key,x.picked]));
    const remaining=selected.map(x=>compact({...x,picked:Core.subtract(x.picked,used.get(x.key)||[])}))
      .filter(x=>x.selected.length).concat(pending);
    const d={id,back:location.href,until:Date.now()+600000,plan,url,settings,
      batch:batch.map(compact),remaining};
    try{write(d);location.assign(url+'#qs020='+id);return true;}catch{clear();return false;}
  }
  function sale(){
    const d=get();
    if(!d||d.returned||location.href.split('#')[0]!==d.url||location.hash!=='#qs020='+d.id)return null;
    return d.plan;
  }
  function reduce(){
    const d=get();
    if(!d||!sale()||SaleGate.submitted||SaleGate.edits||d.batch.length<2||
       d.batch.length!==d.plan.items.length||(d.plan.reductions||0)>=5||!SaleRecovery.tooMany())return;
    const size=Math.floor(d.batch.length/2);
    const items=d.plan.items.slice(0,size);
    putBack(d,d.batch.splice(size));
    d.plan={...d.plan,items,kindLimit:size,reductions:(d.plan.reductions||0)+1};
    d.settings={...d.settings,kindLimit:size};
    d.url=Core.multisell(items.map(x=>({...x,app:d.plan.app,ctx:d.plan.ctx,bulk:true,count:x.qty})));
    d.id=crypto.randomUUID();
    try{write(d);location.replace(d.url+'#qs020='+d.id);}catch{}
  }
  function back(undo){
    const d=get();
    if(!d||!sale())return false;
    if(undo&&!window.confirm('确认本批尚未提交或上架？已提交的物品请勿重复选择。'))return false;
    if(undo)putBack(d,d.batch);
    d.batch=[];d.returned=true;write(d);location.assign(d.back);return true;
  }
  function resume(owner,cur){
    const d=get();
    if(!d)return null;
    if(d.plan.owner!==owner||d.plan.cur!==cur||!owner||!cur){clear();return null;}
    clear();
    return d;
  }
  return {native,open,sale,reduce,back,resume,clear};
})();
