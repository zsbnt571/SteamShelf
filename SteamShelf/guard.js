'use strict';
// Only a draft opened by the inventory gets a guard. Never click or submit.
const SaleGate=(()=>{
  if(!/^\/market\/multisell\/?$/.test(location.pathname))return;
  let active=/^#qs02[02]=[a-f0-9-]{36}$/i.test(location.hash);
  let verify=null,report=null,submitted=false,edits=0;
  const attemptKey='qs026:attempt:'+location.hash;
  if(active)try{submitted=sessionStorage.getItem(attemptKey)==='1';}catch{}
  window.addEventListener('input',e=>{
    if(active&&e.isTrusted&&e.target.matches?.('input[id^="sell_"]'))edits++;
  },true);
  const button='#market_multisell_createlistings';
  function paint(locked){
    if(!active)return;
    document.documentElement?.classList.toggle('qs022-locked',!!locked);
  }
  function check(e){
    if(!active)return;
    const create=e.target?.closest?.(button);
    if(e.type==='submit'){
      if(!e.target.querySelector(button+',input[id^="sell_"][id$="_price_paid"]'))return;
    }else if(!create)return;
    let reason='未能核对本批价格，请从库存重新打开。';
    try{
      if(submitted)reason='本页已尝试提交，请先查在售记录和市场历史。';
      else if(verify)reason=verify();
    }catch{}
    if(!reason&&e.isTrusted&&e.type==='click'){
      const terms=document.getElementById('market_multi_accept_ssa');
      if(terms&&!terms.checked)return; // Steam displays its own terms notice.
      submitted=true;
      try{sessionStorage.setItem(attemptKey,'1');}catch{}
      queueMicrotask(()=>{paint(true);report?.('已点击提交。请核对 Steam 返回结果和市场历史，勿重复提交。');});
      return;
    }
    e.preventDefault();e.stopImmediatePropagation();paint(true);
    if(report)report(reason||'请手动点击 Steam 的创建按钮。',true);
  }
  window.addEventListener('click',check,true);
  window.addEventListener('submit',check,true);
  paint(true);
  return {get active(){return active;},get submitted(){return submitted;},get edits(){return edits;},paint,
    bind(checkFn,notify){active=true;verify=checkFn;report=notify;paint(true);}};
})();
