'use strict';
// Shared by the inventory and multisell page in the page's own JS world.
// Steam's inverse is an estimate. Its forward price is authoritative.
// A missing price stays inexact (net:0). Report its predecessor separately
// so only an explicit undercut rule can use it, never a manual price.
const qs023ExactFee = (gross,wallet,api=window)=>{
  const isMoney=n=>Number.isSafeInteger(n)&&n>0&&n<=999999999;
  if(!isMoney(gross)||!wallet||typeof api.GetTotalWithFees!=='function')return null;
  const step=Number(wallet.wallet_currency_increment??1);
  const floor=Number(wallet.wallet_market_minimum??1);
  const publisher=Number(wallet.wallet_publisher_fee_percent_default??0.10);
  const steam=Number(wallet.wallet_fee_percent??0.05);
  if(!isMoney(step)||!isMoney(floor)||![publisher,steam].every(v=>Number.isFinite(v)&&v>=0&&v<=1))return null;
  const total=net=>api.GetTotalWithFees(net,publisher,steam,wallet);
  const aligned=n=>isMoney(n)&&n>=floor&&(n===floor||n%step===0);
  let estimate;
  try{estimate=api.GetItemPriceFromTotal?.(gross,wallet);}catch{}
  if(aligned(estimate)&&total(estimate)===gross)return {net:estimate,fromNet:false};
  // A minimum fee on only one side can put the actual solution far from the
  // initial estimate. Search the monotone forward calculation in wallet steps.
  const base=total(floor);
  if(!isMoney(base))return null;
  if(base===gross)return {net:floor,fromNet:true};
  if(base>gross)return {net:0};
  let lo=Math.floor(floor/step)+1,hi=Math.floor(gross/step);
  let lower={value:base,net:floor};
  while(lo<=hi){
    const mid=lo+Math.floor((hi-lo)/2),net=mid*step;
    const paid=total(net);
    if(!Number.isSafeInteger(paid)||paid<net)return null;
    if(paid===gross)return {net,fromNet:true};
    if(paid<gross){lower={value:paid,net};lo=mid+1;}
    else hi=mid-1;
  }
  return {net:0,lower};
};

// Both page types expose only the results of the same local fee calculation.
if(typeof window!=='undefined')window.addEventListener('qs026:fee',ev=>{
  try{
    const result=qs023ExactFee(ev.detail,window.g_rgWalletInfo);
    if(result)window.dispatchEvent(new CustomEvent('qs026:result',{detail:JSON.stringify(result)}));
  }catch{}
});
