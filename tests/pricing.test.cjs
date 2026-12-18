'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Core = global.Core = require('../SteamShelf/core.js');
const Book = require('../SteamShelf/book.js');
const card = {app:'753', ctx:'6', hash:'100-Cloud & Star + 星', marketable:true, commodity:true, n:'1'};
const rule = {mode:'cut', amount:1, step:1, floor:0};

test('A matching sell offer is required, even if buy orders are present', () => {
  const data = {amtMaxBuyOrder:501, amtMinSellOrder:584, eCurrency:5, cSellOrders:12, rgCompactSellOrders:[584,1]};
  const html = () => JSON.stringify({data,queryKey:['market','orderbook',753,card.hash]});
  const quote = Book.parse(html(),card,5);
  assert.equal(quote.low,584);
  assert.equal(Core.price({...quote,override:''},rule).value,583);
  assert.ok(Book.parse(html(),card,23).error);
  assert.ok(Book.parse(html(),{...card,hash:'other'},5).error);
  data.rgCompactSellOrders[0] = 591;
  assert.ok(Book.parse(html(),card,5).error);
  data.cSellOrders = 0;
  assert.ok(Book.parse(html(),card,5).error);
});

test('Only the undercut rule can round down to a valid fee tier', () => {
  const row = {low:2530,override:''};
  const fee = amount => {
    assert.equal(amount,2529);
    return {net:0,lower:{value:2527,net:2199}};
  };
  assert.equal(Core.resolvePrice(row,rule,fee).value,2527);
  assert.ok(Core.resolvePrice(row,{...rule,floor:2528},fee).error);
  assert.ok(Core.resolvePrice({...row,override:'25.29'},rule,fee).error);
  assert.ok(Core.resolvePrice(row,{...rule,mode:'fixed',amount:2529},fee).error);
});

test('Money stays in Steam wallet units', () => {
  assert.equal(Core.marketCents('5,84 руб.',5),584);
  assert.equal(Core.marketCents('¥ 8.81',23),881);
  assert.equal(Core.marketCents('5,84 руб.',1),null);
  assert.equal(Core.display(583,5),'5,83');
  assert.equal(Core.display(1100,8),'11');
  assert.ok(Core.price({low:1100,override:''},{...rule,step:100}).error);
});

test('Merge copies, ignore duplicate asset IDs and exclude unmarketable items', () => {
  const {items,skipped} = Core.collect([{...card,id:'1'},{...card,id:'1'},{...card,id:'2',n:'2'},
    {...card,id:'3',marketable:false},{...card,id:'4',commodity:false}]);
  assert.equal(skipped,1);
  assert.equal(items.length,2);
  assert.equal(items[0].count,3);
  assert.equal(items[1].bulk,false);
});

test('The 50-piece limit includes copies and the URL preserves indexed pairs', () => {
  const a = {...card,bulk:true,selected:true,count:51,qty:49,parts:[['1',51]]};
  const b = {...a,hash:'100-Night',qty:1};
  const params = new URL(Core.multisell([a,b])).searchParams;
  assert.equal(params.get('items[0]'),a.hash);
  assert.equal(params.get('qty[0]'),'49');
  assert.equal(params.get('items[1]'),b.hash);
  assert.equal(params.get('qty[1]'),'1');
  assert.throws(()=>Core.multisell([{...a,qty:50},b]));
  assert.throws(()=>Core.multisell([a,{...b,ctx:'2'}]));
  assert.throws(()=>Core.multisell([{...a,bulk:false}]));
  const plan = Core.schedule([{...a,qty:51}],50,50);
  assert.equal(plan.first[0].qty,50);
  assert.equal(plan.count,2);
});
