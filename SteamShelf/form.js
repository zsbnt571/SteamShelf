(()=>{
'use strict';
// The page bridge is read-only. It uses Steam's own currency and fee functions.
// A page library may override Object.values and enumerate inherited array methods.
function indexed(source){
  if(!source||typeof source!=='object')return null;
  const own=Object.getOwnPropertyNames(source).filter(k=>/^(0|[1-9]\d*)$/.test(k));
  if(source.length!=null&&Number(source.length)!==own.length)return null;
  const list=[];
  for(let i=0;i<own.length;i++){
    if(own[i]!==String(i))return null;
    list.push(source[i]);
  }
  return list;
}
// Steam resolves commodities by name in the live inventory for this exact
// app/context. A row's preview asset may use a different display context.
// Accept such a row only with a second, independent inventory match.
function confirmInventory(w,plan,item,owned){
  try{
    const inv=w.UserYou?.getInventory?.(Number(plan.app),plan.ctx);
    if(!inv?.m_rgAssets||!Array.isArray(item.picked)||!item.picked.length)return false;
    if(inv.m_appid!=null&&String(inv.m_appid)!==plan.app||
       inv.m_contextid!=null&&String(inv.m_contextid)!==plan.ctx||
       inv.m_steamid!=null&&String(inv.m_steamid)!==plan.owner)return false;
    const matches=new Map();
    let amount=0;
    for(const id of Object.keys(inv.m_rgAssets)){
      const a=inv.m_rgAssets[id];
      if(!a||a.appid!=null&&String(a.appid)!==plan.app||a.contextid!=null&&String(a.contextid)!==plan.ctx)continue;
      const key=String(a.classid)+(a.instanceid&&String(a.instanceid)!=='0'?'_'+a.instanceid:'');
      const d=inv.m_rgDescriptions?.[key]||a.description;
      if(!d||![true,1,'1'].includes(d.marketable))continue;
      const hash=typeof w.GetMarketHashName==='function'?w.GetMarketHashName(d):d.market_hash_name;
      if(hash!==item.hash||d.market_hash_name&&d.market_hash_name!==hash)continue;
      const n=Number(a.amount),asset=String(a.assetid??a.id??id);
      if(!Number.isSafeInteger(n)||n<1||matches.has(asset))return false;
      amount+=n;matches.set(asset,n);
    }
    if(amount!==owned)return false;
    let checked=0;
    for(const [id,n] of item.picked){
      if(!Number.isSafeInteger(n)||n<1||!(matches.get(String(id))>=n))return false;
      matches.delete(String(id));checked+=n;
    }
    return checked===item.qty;
  }catch{return false;}
}
function inspect(plan){
  const stop=error=>({error});
  const wait=error=>({error,waiting:true});
  if(!Array.isArray(plan?.items)||plan.items.length<1||plan.items.length>500||
     !Number.isSafeInteger(plan.expires)||new Set(plan.items.map(x=>x.hash)).size!==plan.items.length)
    return stop('本批清单无效，请从库存重新打开。');
  if(Date.now()>=plan.expires)return stop('报价已过期，请回库存重新查价。');
  const w=window, wallet=w.g_rgWalletInfo;
  const owner=String(w.g_steamID||w.UserYou?.strSteamId||w.UserYou?.GetSteamId?.()||'');
  if(!owner||!wallet)return wait('等待 Steam 加载登录信息和钱包。');
  if(!plan.owner||plan.owner!==owner)return stop('库存和出售页的帐号不同，请核对登录帐号。');
  if(String(wallet.wallet_currency)!==plan.cur)return stop('钱包币种与库存不同，请返回库存重新查价。');
  const allowed=typeof g_bMarketAllowed==='undefined'?null:g_bMarketAllowed;
  if(allowed==null)return wait('等待 Steam 返回市场可用状态。');
  if(![true,1,'1'].includes(allowed))return stop('Steam 当前未允许市场操作，请查看市场页的限制提示。');
  if(typeof g_bSellInProgress!=='undefined'&&g_bSellInProgress)return stop('Steam 正在处理挂单，请勿重复提交。');
  const app=typeof g_unAppId==='undefined'?'':String(g_unAppId);
  const ctx=typeof g_ulContextId==='undefined'?'':String(g_ulContextId);
  if(!app||!ctx)return wait('等待 Steam 加载游戏和库存分区。');
  if(app!==plan.app||ctx!==plan.ctx)return stop('出售页的游戏或库存分区与本批不同，请回库存核对。');
  const names=indexed(typeof g_rgMarketHashNames==='undefined'?null:g_rgMarketHashNames);
  const ids=indexed(typeof g_rgItemNameIds==='undefined'?null:g_rgItemNameIds)?.map(String);
  if(!names||!ids||!ids.length)return wait('等待 Steam 的物品名称和编号列表。');
  if(names.length!==plan.items.length||ids.length!==names.length)
    return {error:'清单 '+plan.items.length+' 款，Steam 返回 '+names.length+' 款、'+ids.length+' 个编号。未填价，已拦截提交。',
      incomplete:names.length<plan.items.length&&names.length===ids.length&&names.every(n=>plan.items.some(x=>x.hash===n))};
  if(new Set(names).size!==names.length||new Set(ids).size!==ids.length||ids.some(s=>!/^\d+$/.test(s)))
    return stop('出售页有重复或无效的物品编号，请重新打开本批。');
  const missing=['GetTotalWithFees','GetPriceValueAsInt','v_currencyformat','GetCurrencyCode'].find(k=>typeof w[k]!=='function');
  if(missing)return wait('等待 Steam 加载计价函数 '+missing+'。');
  const code=w.GetCurrencyCode(wallet.wallet_currency);
  if(code!==plan.code)return stop('钱包币种代码和清单不同，请回库存重查。');
  const inputs=document.querySelectorAll('input[id^="sell_"][id$="_price_paid"]');
  if(inputs.length<ids.length)return wait('已加载 '+inputs.length+' / '+ids.length+' 行，正在等待其余价格栏。');
  if(inputs.length>ids.length)return stop('出售页有清单外的价格栏，请重新打开本批。');
  const rows=[];
  for(const item of plan.items){
    const i=names.indexOf(item.hash);
    if(i<0)return stop('出售页缺少 '+item.hash+'，请核对物品。');
    const id=ids[i],el=suffix=>document.getElementById('sell_'+id+'_'+suffix);
    const paid=el('price_paid'),net=el('price_recv'),qty=el('qty'),ownedBox=el('qty_owned');
    if(![paid,net,qty].every(x=>x instanceof HTMLInputElement)||!ownedBox)
      return wait('等待 '+item.hash+' 的数量和价格栏。');
    const rowOf=field=>field.closest('tr[data-nameid]')||field.closest('tr');
    const tr=rowOf(paid);
    let previewConflict='';
    if(tr){
      if([net,qty,ownedBox].some(x=>rowOf(x)!==tr))
        return stop(item.hash+' 的单价、到手价或数量分属不同行。SteamShelf 已暂停。');
      const data=tr.dataset;
      const nameId=data.nameid?.trim(),rowApp=data.appid?.trim(),rowCtx=data.contextid?.trim();
      if(nameId&&nameId!==id)return stop(item.hash+' 行编号 '+nameId+' 与价格栏编号 '+id+' 不同。SteamShelf 已暂停。');
      if(rowApp&&rowApp!==app||rowCtx&&rowCtx!==ctx)
        previewConflict='表格游戏/分区 '+(rowApp||app)+'/'+(rowCtx||ctx)+'，出售库存 '+app+'/'+ctx;
      const sample=w.g_rgAssets?.[rowApp||app]?.[rowCtx||ctx]?.[data.assetid];
      const hash=sample?.description?.market_hash_name||sample?.market_hash_name;
      if(hash&&hash!==item.hash)return stop(item.hash+' 的预览物品与市场名称不符。SteamShelf 已暂停。');
    }
    const text=ownedBox.textContent.trim();
    if(!/^\d+$/.test(text))return wait('正在读取持有数量（'+rows.length+' / '+ids.length+'）。');
    const owned=Number(text);
    if(!Number.isSafeInteger(item.qty)||item.qty<1||!Number.isSafeInteger(item.cents)||item.cents<1)
      return stop(item.hash+' 的清单数量或价格无效。');
    if(owned===0||qty.value.trim()==='0')return stop(item.hash+' 数量为 0，请先检查库存和已有挂单。');
    if(owned<item.qty)return stop(item.hash+' 持有 '+owned+' 件，本批需要 '+item.qty+' 件。');
    if(previewConflict&&!confirmInventory(w,plan,item,owned))
      return stop(item.hash+'：'+previewConflict+'。无法核实所选 '+item.qty+' 件，SteamShelf 已暂停。');
    if(qty.value.trim()!==String(item.qty))return stop(item.hash+' 数量应为 '+item.qty+' 件，请核对数量。');
    if([paid,net,qty].some(x=>x.disabled||x.readOnly))return wait(item.hash+' 的输入栏暂时不可编辑。');
    if(item.adjustedFrom&&(
        plan.rules?.mode!=='cut'||!item.quoted||item.cents<plan.rules.floor||
        qs023ExactFee(item.adjustedFrom,wallet,w)?.lower?.value!==item.cents))
      return stop(item.hash+' 的可用价格已变化，请重新查价。');
    const found=qs023ExactFee(item.cents,wallet,w);
    if(!found?.net)return stop(item.hash+' 无法精确挂出 '+item.text+'，请回库存重新定价。');
    if(item.net!=null&&item.net!==found.net)return stop(item.hash+' 的到手金额已变化，请回库存核价。');
    const netText=w.v_currencyformat(found.net,code),paidText=w.v_currencyformat(item.cents,code);
    if(w.GetPriceValueAsInt(netText)!==found.net||w.GetPriceValueAsInt(paidText)!==item.cents)
      return stop(item.hash+' 的钱包金额格式无法核对。');
    rows.push({id,hash:item.hash,net:found.net,fromNet:found.fromNet,paidText,netText,
      matched:w.GetPriceValueAsInt(paid.value)===item.cents&&w.GetPriceValueAsInt(net.value)===found.net});
  }
  return {rows,ok:rows.every(x=>x.matched)};
}
if(location.origin!=='https://steamcommunity.com'||!/^\/market\/multisell\/?$/.test(location.pathname))return;
// Only inspect the result of a user's Steam submission. A closed dialog
// zeroes the native quantities after processing *all* successful orders.
function result(plan){
  if(typeof g_bSellInProgress==='undefined'||g_bSellInProgress||
     typeof g_rgOrders==='undefined'||typeof g_rgItemNameIds==='undefined')return;
  const orders=indexed(g_rgOrders),ids=indexed(g_rgItemNameIds);
  const names=indexed(typeof g_rgMarketHashNames==='undefined'?null:g_rgMarketHashNames);
  if(!names||names.length!==plan.items.length)return;
  if(!orders||!ids||ids.length!==plan.items.length||orders.length!==ids.length)return;
  const remaining=new Map(plan.items.map(x=>[x.hash,x.qty]));
  let confirmed=0,failed=0,cleared=true;
  for(let i=0;i<orders.length;i++){
    const group=indexed(orders[i]);
    if(!group?.length)return;
    const qty=document.getElementById('sell_'+ids[i]+'_qty');
    if(!qty||qty.value.trim()!=='0')cleared=false;
    for(const o of group){
      if(!o||o.m_bOrderAjaxComplete!==true||String(o.m_llNameId)!==String(ids[i])||
         String(o.m_unAppId)!==plan.app||String(o.m_ulContextId)!==plan.ctx||
         !remaining.has(o.m_strMarketHashName)||!Number.isSafeInteger(o.m_nQuantity)||o.m_nQuantity<1)return;
      if(names[i]!==o.m_strMarketHashName)return;
      const item=plan.items.find(x=>x.hash===o.m_strMarketHashName);
      if(item.net!=null&&o.m_nPriceTotal!=null&&Number(o.m_nPriceTotal)!==item.net)return;
      const left=remaining.get(o.m_strMarketHashName)-o.m_nQuantity;
      if(left<0)return;
      remaining.set(o.m_strMarketHashName,left);
      if(o.m_bOrderSuccess!==true)failed+=o.m_nQuantity;
      else if(o.m_bRequiresConfirmation||o.m_bRequiresEmailConf||o.m_bRequiresMobileConf)confirmed+=o.m_nQuantity;
    }
  }
  for(const n of remaining.values())if(n!==0)return;
  return {confirmed,failed,cleared};
}
window.addEventListener('qs027:result',e=>{
  try{
    const data=result(JSON.parse(e.detail));
    if(data)window.dispatchEvent(new CustomEvent('qs027:outcome',{detail:JSON.stringify(data)}));
  }catch{}
});
window.addEventListener('qs024:rollback',()=>{try{window.UpdateOrderTotal?.();}catch{}});
window.addEventListener('qs024:check',event=>{
  let state;
  try{state=inspect(JSON.parse(event.detail));}
  catch{state={error:'读取 Steam 出售表单失败，请刷新此页。'};}
  window.dispatchEvent(new CustomEvent('qs024:checked',{detail:JSON.stringify(state)}));
});
})();
