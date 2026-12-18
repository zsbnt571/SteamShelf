(()=>{
'use strict';
// Self-contained, executed once in the originating tab. Never loads pages,
// clicks controls, modifies Steam objects or sends any network request.
function readInventoryPage() {
  if (location.origin !== 'https://steamcommunity.com' ||
      !/^\/(?:my|(?:id|profiles)\/[^/]+)\/inventory\/?$/i.test(location.pathname)) {
    return { error: 'page' };
  }
  const inv = window.g_ActiveInventory;
  if (!inv) return { error: 'loading' };
  if (window.g_bViewingOwnProfile == null) return { error: 'loading' };
  if (![true, 1, '1'].includes(window.g_bViewingOwnProfile)) return { error: 'owner' };
  const sources = Object.values(inv.m_rgChildInventories || {}).filter(Boolean);
  if (!sources.length) sources.push(inv);
  const rows = [];
  let partial = false, total = 0;
  const yes = value => value === 1 || value === '1' || value === true;
  const plain = value => typeof value === 'string' ? value.slice(0, 512) : '';
  for (const src of sources) {
    const assets = src.m_rgAssets || src.rgInventory || {};
    const entries = Object.entries(assets);
    const expected = Number(src.m_cItems) || 0;
    total += Math.max(expected, entries.length);
    if (expected > entries.length || (src.m_bFullyLoaded === false && (expected || entries.length))) partial = true;
    for (const [key, a] of entries) {
      if (!a || typeof a !== 'object') continue;
      const dkey = String(a.classid) + (a.instanceid && a.instanceid !== '0' ? '_' + a.instanceid : '');
      const d = a.description || src.m_rgDescriptions?.[dkey] || a;
      const tags = Array.isArray(d.tags) ? d.tags : [];
      const tag = k => tags.find(t => t && t.category === k);
      const code = k => plain(tag(k)?.internal_name);
      rows.push({
        app: String(a.appid || src.m_appid || src.appid || ''),
        ctx: String(a.contextid || src.m_contextid || src.contextid || ''),
        id: String(a.assetid || a.id || key),
        n: String(a.amount ?? 1),
        name: plain(d.name), hash: plain(d.market_hash_name),
        type: plain(d.type), game: plain(tag('Game')?.localized_tag_name) || plain(tag('Game')?.name),
        category: code('item_class') || code('Type'), border: code('cardborder'),
        typeName:plain(tag('Type')?.localized_tag_name)||plain(tag('Type')?.name),
        marketable: yes(d.marketable) && !yes(a.consumed_item) && !yes(d.sealed) &&
          !yes(a.sealed) && !a.is_currency && !a.currencyid,
        commodity: yes(d.commodity),
        icon: plain(d.icon_url)
      });
    }
  }
  if (!rows.length && (partial || !inv.m_bFullyLoaded)) return { error: 'loading' };
  // Compare owners only in memory, to avoid mixing games across accounts.
  return { rows, total, partial, currency: String(window.g_rgWalletInfo?.wallet_currency || ''),
    context: String(inv.m_contextid ?? inv.contextid ?? '0'),
    increment: Number(window.g_rgWalletInfo?.wallet_currency_increment || 0),
    app: String(inv.m_appid || inv.appid || rows[0]?.app || ''),
    owner: String(inv.m_steamid || sources[0]?.m_steamid || window.g_steamID || window.UserYou?.strSteamId || '') };
}



if(location.origin!=='https://steamcommunity.com'||!/^\/(?:my|(?:id|profiles)\/[^/]+)\/inventory\/?$/.test(location.pathname))return;
// Only Steam inventory data used by the picker crosses the world boundary.
let loading=false;
function publish(message='',completed=''){
  try {
    window.dispatchEvent(new CustomEvent('qs020:snapshot',{detail:JSON.stringify({...readInventoryPage(),loading,message,completed})}));
  }catch{}
}
window.addEventListener('qs020:read',()=>publish());
window.addEventListener('qs020:all',async e=>{
  const token=typeof e.detail==='string'?e.detail:'';
  if(loading||!navigator.userActivation.isActive){
    if(token)publish('未能启动完整库存加载，请再选一次。',token);
    return;
  }
  const inv=window.g_ActiveInventory;
  if(!inv || readInventoryPage().error || typeof inv.LoadCompleteInventory!=='function'){
    publish('当前页面不支持一次加载，请在库存翻页后重读。',token);return;
  }
  loading=true;publish();
  let error='',timer;
  try{
    await Promise.race([Promise.resolve(inv.LoadCompleteInventory()),new Promise((_,fail)=>timer=setTimeout(fail,30000))]);
  }catch{error='Steam 未能加载完整库存。可继续处理已加载部分，稍后再试。';}
  finally{clearTimeout(timer);loading=false;publish(error,token);}
});
})();
