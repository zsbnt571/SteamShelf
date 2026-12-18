'use strict';
// Read the same item's sell-side order book as the Steam listing page.
// Do not treat priceoverview, a chart, a buy order, or a converted price as a sell offer.
const SteamBook=(()=>{
  function parse(html,row,cur){
    if(typeof html!=='string')return {error:'无市场页面'};
    const bad={error:'未识别卖单'};
    const pos=html.indexOf('amtMinSellOrder');
    if(pos<0)return bad;
    const start=html.lastIndexOf('{',pos);
    if(start<0)return bad;
    let s=html.slice(start,start+1200000);
    // Only deserialize the public order-book object and its identifying key.
    const escaped=s.startsWith('{\\"');
    if(escaped){
      const end=s.indexOf('\\"queryHash\\"');
      if(end<0)return bad;
      try{s=JSON.parse('"'+s.slice(0,end)+'"');}catch{return bad;}
    }
    try{
      const key=JSON.parse(s.match(/"queryKey"\s*:\s*(\[\s*"market"\s*,\s*"orderbook"\s*,\s*"?\d+"?\s*,\s*"(?:\\.|[^"\\])*"\s*\])/)[1]);
      const book=JSON.parse(s.slice(0,s.indexOf('}')+1));
      if(String(key[2])!==row.app || (key[3]!==row.hash && !(row.app==='730'&&/^G[A-F0-9]{6,}$/i.test(key[3]) && html.includes(JSON.stringify(row.hash).slice(1,-1)))))return {error:'品名不符'};
      if(String(book.eCurrency)!==String(cur))return {error:'币种不符'};
      const n=Number(book.amtMinSellOrder);
      if(!n||!book.cSellOrders)return {error:'暂无卖单'};
      const levels=book.rgCompactSellOrders;
      if(!Core.validMoney(n)||!Array.isArray(levels)||Number(levels[0])!==n||!(Number(levels[1])>0))return bad;
      const basic=/\<table\b[^>]*>[\s\S]{0,1800}?<tbody[^>]*>\s*<tr[^>]*>\s*<td[^>]*>([\s\S]{1,300}?)<\/td>/i.exec(html);
      if(basic){
        const first=basic[1].replace(/<[^>]+>/g,'').replace(/&nbsp;|&#160;/gi,' ').trim();
        const tablePrice=Core.marketCents(first,cur);
        if(tablePrice!==null && tablePrice!==n)return {error:'卖单价格有变'};
      }
      return {low:n,quantity:Number(levels[1])};
    }catch{return bad;}
  }
  const url=row=>'https://steamcommunity.com/market/listings/'+row.app+'/'+encodeURIComponent(row.hash);
  async function lookup(row,cur,signal){
    try{
      const r=await fetch(url(row),{mode:'same-origin',credentials:'same-origin',referrerPolicy:'no-referrer',cache:'no-store',signal});
      if(!r.ok){
        const retry=r.headers.get('Retry-After')||'';
        const wait=/^\d+$/.test(retry)?Number(retry)*1000:Math.max(0,(Date.parse(retry)||0)-Date.now());
        return {error:r.status===429?'请求受限':'HTTP '+r.status,status:r.status,wait};
      }
      if(!r.url.startsWith('https://steamcommunity.com/market/listings/'+row.app+'/'))return {error:'登录或页面异常',status:403};
      return parse(await r.text(),row,cur);
    }catch{return {error:signal.aborted?'查价超时':'网络异常',status:0};}
  }
  return {parse,url,lookup};
})();
if(typeof module!=='undefined')module.exports=SteamBook;
