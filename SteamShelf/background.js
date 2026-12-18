'use strict';
const inv=u=>/^https:\/\/steamcommunity\.com\/(?:my|(?:profiles|id)\/[^/?#]+)\/inventory\/?(?:[?#]|$)/i.test(u||'');
const sale=u=>/^https:\/\/steamcommunity\.com\/market\/multisell\/?(?:[?#]|$)/.test(u||'');
chrome.action.onClicked.addListener(async tab=>{
  if(!inv(tab.url)&&!sale(tab.url)){
    await chrome.tabs.create({url:'https://steamcommunity.com/my/inventory/'});
    return;
  }
  try{await chrome.tabs.sendMessage(tab.id,{qs:'show'});}
  catch{await chrome.action.setBadgeText({tabId:tab.id,text:'刷新'});}
});
// Only these per-app counts survive a tab close. Serialize updates from
// concurrent tabs. Never persist an account, batch, wallet or item name.
let writes=Promise.resolve();
function stats(msg){
  if(!/^\d{1,12}$/.test(msg.app))return null;
  const key='qs028.batch.'+msg.app;
  const op=writes.then(async()=>{
    const data=(await chrome.storage.local.get(key))[key]||{};
    const {state,kinds,count}=msg;
    if(!state)return data;
    if(!Number.isSafeInteger(kinds)||kinds<1||kinds>500||!Number.isSafeInteger(count)||count<kinds)return null;
    if(state==='types'){
      data.rejected=Math.min(data.rejected||Infinity,kinds);
      // A changed server limit invalidates the older safe-size estimate.
      if(data.safe>=kinds)delete data.safe;
    }else if(state==='ready'||state==='accepted'){
      if(kinds>=(data.rejected||Infinity))delete data.rejected;
      data.safe=Math.max(data.safe||0,kinds);
      data.loaded=Math.max(data.loaded||0,kinds);
      data.pieces=Math.max(data.pieces||0,count);
      if(state==='accepted'){
        data.accepted=Math.max(data.accepted||0,kinds);
        data.acceptedPieces=Math.max(data.acceptedPieces||0,count);
      }
    }else return null;
    await chrome.storage.local.set({[key]:data});
    return data;
  });
  writes=op.catch(()=>{});
  return op;
}
// A tab can lose its opener before the first message, e.g. when moved.
// Only map tabs we create. The inventory checks both child ID and draft
// token on every read. No batch data is stored in extension storage.
const pairKey=id=>'qs0212.saleTab.'+id;
async function parentOf(tab){
  try{
    const key=pairKey(tab.id),id=(await chrome.storage.session.get(key))[key];
    if(Number.isInteger(id))return id;
  }catch{}
  return tab.openerTabId;
}
chrome.tabs.onRemoved.addListener(id=>{
  chrome.storage.session.remove(pairKey(id)).catch(()=>{});
});
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  const tab=sender.tab;
  if(sender.id!==chrome.runtime.id||!tab||sender.frameId!==0)return;
  // Chromium can omit sender.url on child navigations. Only fall back to
  // browser-owned tab metadata for top-level same-origin content scripts.
  const source=sender.url||(sender.origin==='https://steamcommunity.com'?tab.url:'');
  async function run(){
    if(inv(source)&&msg.qs==='stats')return stats(msg);
    if(inv(source)&&msg.qs==='open'&&sale(msg.url)){
      const url=new URL(msg.url);
      if(!/^\/market\/multisell$/.test(url.pathname)||url.hash||url.href.length>32000)return null;
      url.hash="qs022="+crypto.randomUUID();
      const target=await chrome.tabs.create({openerTabId:tab.id,windowId:tab.windowId,url:url.href});
      try{await chrome.storage.session.set({[pairKey(target.id)]:tab.id});}catch{}
      return {id:target.id,hash:url.hash};
    }
    if(sale(source)&&['get','queue'].includes(msg.qs)){
      const ownerId=await parentOf(tab);
      if(!Number.isInteger(ownerId)||ownerId===tab.id)return null;
      const hash=new URL(source).hash;
      if(!/^#qs022=[a-f0-9-]{36}$/.test(hash))return null;
      return chrome.tabs.sendMessage(ownerId,{
        qs:msg.qs==='get'?'draft':'queue',id:tab.id,hash,
        action:msg.action,state:msg.state,confirmed:msg.confirmed,automatic:msg.automatic
      },{frameId:0});
    }
    if(inv(source)&&msg.qs==='live'&&Array.isArray(msg.ids)){
      const ids=msg.ids.filter(id=>Number.isInteger(id)&&id>=0);
      const current=await Promise.all(ids.map(id=>chrome.tabs.get(id).then(t=>t.id,()=>null)));
      return current.filter(id=>id!==null);
    }
    if(inv(source)&&msg.qs==='return'&&Number.isInteger(msg.id)){
      const target=await chrome.tabs.get(msg.id);
      if(await parentOf(target)===tab.id){await chrome.tabs.update(msg.id,{active:true});return true;}
    }
    return null;
  }
  run().then(reply,()=>reply(null));return true;
});
