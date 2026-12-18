'use strict';
// Recovery is limited to the original Steam page and read-only sell quotes.
// Never retry a submission, a populated form or a page with a manual edit.
const SaleRecovery=(()=>{
  function emptyError(){
    if(document.querySelector('#market_multisell_createlistings,input[id^="sell_"]'))return '';
    const code=performance.getEntriesByType('navigation')[0]?.responseStatus;
    if(code===429||code===403||code===401)return 'limited';
    if(code===414||code===413)return 'size';
    const text=document.body.innerText.replace(/\s+/g,' ');
    if(/too many requests|请求过于频繁|请求过多|слишком много запросов/i.test(text))return 'limited';
    const compact=text.replace(/\s+/g,'');
    if(/(?:指定的|指定了)?物品(?:种类|種類|类型|類型)(?:数|數)?(?:过多|過多|太多)/.test(compact)||
       /too many (?:different |distinct |unique )?(?:item types|types of items|kinds of items|different items|distinct items|unique items)|слишком много (?:разных |различных )?(?:типов |видов )предметов/i.test(text))return 'types';
    if(code>=500&&code<600)return 'network';
    if(/与Steam服务器(?:进行)?(?:通[信讯]|连接)时出现(?:问题|错误)/i.test(text.replace(/\s+/g,'')))return 'network';
    if(/与\s*Steam\s*服务器(?:进行)?(?:通[信讯]|连接)时出现(?:问题|错误)|(?:problem|error)\s+communicating with (?:the )?Steam servers|при (?:обмене данными|связи) с серверами Steam|與\s*Steam\s*伺服器(?:通訊|連線)時發生/i.test(text))return 'network';
    return '';
  }
  // Per-tab diagnostics. Store only numeric codes and durations for the last
  // four navigations, never a URL, item name, price or account identifier.
  const traceKey='qs0211:trace:'+location.hash;
  const sources=['首次打开','自动重试','手动重试','刷新'];
  const outcomes=['network','types','size','limited','form'];
  const labels=['通信失败','种类过多','请求过长','访问受限','已返回表单'];
  let recorded=false;
  function markRetry(manual){
    try{sessionStorage.setItem(traceKey+':next',manual?'2':'1');}catch{}
  }
  function record(result){
    if(recorded||!outcomes.includes(result))return [];
    recorded=true;
    const nav=performance.getEntriesByType('navigation')[0];
    let history=[],from=0;
    try{
      const saved=JSON.parse(sessionStorage.getItem(traceKey)||'[]');
      if(Array.isArray(saved))history=saved.slice(-3).filter(x=>Array.isArray(x)&&x.length===4&&
        x.every(Number.isSafeInteger)&&sources[x[0]]&&labels[x[1]]);
      const next=Number(sessionStorage.getItem(traceKey+':next'));
      sessionStorage.removeItem(traceKey+':next');
      if(next===1||next===2)from=next;
      else if(history.length)from=3;
    }catch{}
    history.push([from,outcomes.indexOf(result),nav?.responseStatus||0,Math.round(nav?.responseEnd||0)]);
    try{sessionStorage.setItem(traceKey,JSON.stringify(history));}catch{}
    return history.map(([origin,code,http,ms])=>[sources[origin],labels[code],http?'HTTP '+http:'',ms?ms+' ms':''].filter(Boolean).join(' · '));
  }
  function handleError(plan,valid,status,retry,log){
    const error=emptyError();
    if(!error)return false;
    log?.(record(error));
    if(error==='types'){
      status('Steam 提示物品种类过多，本页 '+plan.items.length+' 款尚未提交。','warn','','types');return true;
    }
    if(error==='size'){
      status('Steam 无法加载这么长的清单，未提交任何物品。','warn');return true;
    }
    if(error==='limited'){
      status('Steam 暂时限制访问，已停止重试。请稍后再刷新。','warn');
      return true;
    }
    // The timer and the button share the same, bounded GET path. Keep the
    // original URL and validate the inventory draft again before navigating.
    const key='qs026:load:'+location.hash;
    const delays=[2000,5000];
    let tries=delays.length;
    try{
      const saved=Number(sessionStorage.getItem(key)||0);
      if(Number.isInteger(saved)&&saved>=0)tries=Math.min(delays.length,saved);
    }catch{}
    const deadline=Date.now()+(delays[tries]||0);
    let timer,running=false;
    const allowed=()=>!SaleGate.submitted&&!SaleGate.edits&&Date.now()<plan.until&&emptyError()==='network';
    function stop(){
      clearTimeout(timer);
      document.removeEventListener('visibilitychange',tick);
    }
    async function load(manual){
      if(running||retry.disabled||!allowed())return;
      running=true;stop();retry.disabled=true;
      const current=await valid().catch(()=>false);
      if(!current||!allowed()){
        status('清单或页面已变化，已停止重试。请回库存核对。','warn');return;
      }
      // Clicking early consumes the pending retry instead of starting a new
      // countdown cycle. A manual retry is still possible after both attempts.
      try{sessionStorage.setItem(key,String(Math.min(delays.length,tries+1)));}
      catch{
        if(!manual){
          running=false;retry.disabled=false;
          status('无法保存重试次数，已暂停自动重试。','warn','重试本批');return;
        }
      }
      markRetry(manual);
      location.reload();
    }
    retry.onclick=e=>{if(e.isTrusted)load(true);};
    function tick(){
      clearTimeout(timer);
      if(running)return;
      if(!allowed()){stop();status('本批已停止重试，请回库存核对。','warn');return;}
      if(tries>=delays.length){
        stop();status('Steam 通信仍失败，已保留本批并停止自动重试。','warn','重试本批');return;
      }
      const remaining=deadline-Date.now();
      if(remaining<=0&&!retry.disabled){load(false);return;}
      const seconds=Math.max(1,Math.ceil(remaining/1000));
      status('Steam 通信失败，保留本批。'+seconds+' 秒后重试（'+(tries+1)+' / '+delays.length+'）。','warn','立即重试');
      timer=setTimeout(tick,remaining<=0?250:Math.min(remaining,1000));
    }
    document.addEventListener('visibilitychange',tick);
    window.addEventListener('pagehide',stop,{once:true});
    tick();
    return true;
  }
  async function renew(plan,progress){
    const rows=plan.items.filter(x=>x.quoted);
    if(!rows.length||!plan.rules||Date.now()>=plan.until)throw Error('本批清单已过期，请回库存重新打开。');
    const updates=new Map(),live=new Set(),pending=new Set();
    let failure=null,next=0,started=0;
    async function read(item){
      const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),10000);
      live.add(ctl);
      try{
        const result=await SteamBook.lookup({app:plan.app,hash:item.hash},plan.cur,ctl.signal);
        if(!result.low){
          const e=Error(item.hash+' · '+(result.error||'读取卖单失败'));
          if(result.status===429||result.status===403)e.blocked=Date.now()+Math.max(120000,result.wait||0);
          throw e;
        }
        const p=Core.resolvePrice({low:result.low,override:''},plan.rules);
        if(!p.value||!p.net)throw Error(item.hash+' · '+(p.error||'无法核对到手金额'));
        updates.set(item.hash,{...item,cents:p.value,net:p.net,adjustedFrom:p.adjustedFrom||0,
          text:Core.display(p.value,plan.cur),lowText:Core.display(result.low,plan.cur),quoted:Date.now()});
        progress(updates.size,rows.length);
      }catch(e){
        failure??=e;
        for(const c of live)c.abort();
      }finally{clearTimeout(timer);live.delete(ctl);}
    }
    // Same start spacing as the inventory. A slow response does not force
    // all later prices to expire. An incomplete refresh never replaces prices.
    progress(0,rows.length);
    while(!failure&&next<rows.length){
      if(SaleGate.submitted||Date.now()>=plan.until){
        failure=Error('已停止重新查价。');for(const c of live)c.abort();break;
      }
      if(pending.size>=3){await Promise.race(pending);continue;}
      const delay=400-(Date.now()-started);
      if(delay>0){await new Promise(r=>setTimeout(r,delay));continue;}
      started=Date.now();
      const task=read(rows[next++]).finally(()=>pending.delete(task));
      pending.add(task);
    }
    await Promise.all(pending);
    if(failure)throw failure;
    const items=plan.items.map(x=>updates.get(x.hash)||x);
    const expires=Math.min(plan.until,...items.filter(x=>x.quoted).map(x=>x.quoted+120000));
    if(Date.now()>=expires)throw Error('本批报价未能及时更新。');
    return {...plan,items,expires};
  }
  const canSplit=()=>['network','size','types'].includes(emptyError());
  return {handleError,renew,canSplit,record,tooMany:()=>emptyError()==='types'};
})();
