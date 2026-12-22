// Recipe quantities are fractions of the original recipe unit. The starter record
// defines its equivalent in grams, millilitres or pieces in the shared catalog.
export function plannerPrices({context, starters, ingredients, currentPrice, legacyPrice, priceStatus}) {
  const stores = new Map(context.winkels.map(store => [store.id, store]));
  const options = new Map();
  const cache = new Map();
  for (const base of starters) {
    const matches = context.producten.filter(p => p.eenheid === base.eenheid &&
      (p.id === base.id || (base.algemeenId && p.algemeenId === base.algemeenId) ||
       p.naam.trim().toLowerCase() === base.naam.trim().toLowerCase()));
    options.set(base.oud, {base, matches});
  }
  function purchase(name, fraction, storeId) {
    const key = JSON.stringify([name, fraction, storeId]);
    if (cache.has(key)) return cache.get(key);
    const {base, matches} = options.get(name);
    const required = fraction * base.pakGrootte;
    let best;
    for (const product of matches) {
      const price = currentPrice(context,product.id,storeId);
      if (!price) continue;
      const packs = Math.ceil(required / product.pakGrootte - 1e-9);
      const cents = packs * price.prijsCenten;
      const status=priceStatus(price.gecontroleerdOp,context.vandaag);
      if(!best||(status==="fresh"&&best.status!=="fresh")||((status==="fresh")===(best.status==="fresh")&&cents<best.cents)){
        best = {name,product,packs,cents,estimated:false,old:status==='stale',status,date:price.gecontroleerdOp,source:price.bron,
          offer:price.type==="aanbieding",fraction};
      }
    }
    if (!best) {
      const price = legacyPrice(name,stores.get(storeId));
      const product = matches.find(p => p.id === base.id) || matches.find(p => p.pakGrootte === base.pakGrootte) || matches[0];
      const ingredient = ingredients.get(name);
      const packs = product ? Math.ceil(required/product.pakGrootte-1e-9) :
        ingredient.los ? Math.ceil(fraction*10-1e-9)/10 : Math.ceil(fraction-1e-9);
      const units = product ? packs*product.pakGrootte/base.pakGrootte : packs;
      best = {name,product,packs,cents:Math.round(units*price.prijs*100),estimated:price.geschat || Boolean(product && product.id!==base.id),
        old:price.oud,status:price.geschat?'estimate':price.oud?'stale':'unknown',offer:false,fraction};
    }
    const purchasedFraction=best.product ? best.packs*best.product.pakGrootte/base.pakGrootte : best.packs;
    best.usedCents=Math.round(best.cents*fraction/purchasedFraction);
    cache.set(key,best);
    return best;
  }
  function list(recipes,settings,storeId) {
    const needs = new Map();
    for (const recipe of recipes) {
      for (const [name,,quantity] of recipe.ingr) {
        const fraction = quantity / ingredients.get(name).pak * settings.pers/2;
        needs.set(name,(needs.get(name)||0)+fraction);
      }
    }
    const items = [...needs].map(([name,fraction]) =>
      settings.huis.includes(name) ? {name,home:true,cents:0} : purchase(name,fraction,storeId));
    return {items,cents:items.reduce((sum,item)=>sum+item.cents,0),
      estimated:items.some(item=>item.estimated),old:items.some(item=>item.old),uncertain:items.some(item=>!item.home&&item.status!=='fresh')};
  }
  return {list};
}

export function addPlanToCart(rows,items) {
  const result=rows.map(row=>({...row}));
  for (const item of items) {
    if (!item.product || item.home || item.status!=='fresh') continue;
    const existing=result.find(row=>row.productId===item.product.id && row.modus==="exact");
    // Project 02 permits one active row per product. Preserve comparable mode if present.
    const target=existing || result.find(row=>row.productId===item.product.id);
    const count=(target?.aantal||0)+item.packs;
    if (!Number.isInteger(count) || count>99) return null;
    if (target) target.aantal=count;
    else result.push({productId:item.product.id,aantal:count,modus:"exact"});
  }
  return result;
}

// Try repeating an affordable full day when the varied draft could not fill the week.
export function repeatPlan(options,days,budget,list,minimum){
 let best=null;
 const entries=Object.entries(options);
 function go(i,day){
  if(i<entries.length){const [m,rs]=entries[i];for(const r of rs)if(!day.some(x=>x.r.naam===r.naam))go(i+1,[...day,{m,r}]);return}
  let lo=minimum+1,hi=days;
  while(lo<=hi){
   const n=(lo+hi)>>1,plan=Array.from({length:n},()=>day);
   const prices=list(plan.flat().map(x=>x.r));
   if(prices.cents>budget){hi=n-1;continue}
   if(!best||n>best.dagen.length||(n===best.dagen.length&&prices.cents<best.lijst.cents))best={dagen:plan,lijst:prices,repeat:true};
   lo=n+1;
  }
 }
 if(entries.length&&minimum<days)go(0,[]);
 return best;
}

// Narrow deterministic frontier. A complete day is saved only after every chosen meal fits.
// Weekly repeats affect preference, but same-day repeats are not allowed at all.
export function variedPlan(options,days,budget,list,width=18){
 const slots=Object.entries(options);
 const empty=list([]);
 let best={dagen:[],lijst:empty,herhalingen:0};
 if(!slots.length||slots.some(([,recipes])=>!recipes.length))return best;
 let frontier=[{dagen:[],day:[],recipes:[],used:new Set(),herhalingen:0,lijst:empty}];
 const order=(a,b)=>a.herhalingen-b.herhalingen||a.lijst.cents-b.lijst.cents;
 for(let d=0;d<days;d++){
  for(const [m,choices] of slots){
   const next=[],unique=new Set();
   for(const s of frontier){
    for(const r of choices){
     if(s.day.some(x=>x.r.naam===r.naam))continue;
     const recipes=[...s.recipes,r],day=[...s.day,{m,r}];
     // A multiset of weekly recipes determines shopping costs; the ongoing day determines eligibility.
     const signature=JSON.stringify([recipes.map(x=>x.naam).sort(),day.map(x=>x.r.naam).sort()]);
     if(unique.has(signature))continue;
     unique.add(signature);
     const lijst=list(recipes);
     if(lijst.cents>budget)continue;
     const used=new Set(s.used);used.add(r.naam);
     next.push({dagen:s.dagen,day,recipes,lijst,used,herhalingen:s.herhalingen+Number(s.used.has(r.naam))});
    }
   }
   if(!next.length)return best;
   frontier=next.sort(order).slice(0,width);
  }
  frontier=frontier.map(s=>({...s,dagen:[...s.dagen,s.day],day:[]}));
  const top=frontier[0];
  best={dagen:top.dagen,lijst:top.lijst,herhalingen:top.herhalingen};
 }
 return best;
}

// A feasible menu is not shortened to gain variety. Replace repeated dishes when a
// previously unused dish for that meal still fits the total grocery budget.
export function improveVariety(plan,options,budget,list){
 if(!plan.herhalingen)return plan;
 const dagen=plan.dagen.map(day=>day.slice());
 const used=new Map();
 for(const x of dagen.flat())used.set(x.r.naam,(used.get(x.r.naam)||0)+1);
 let lijst=plan.lijst,herhalingen=plan.herhalingen;
 for(const day of dagen)for(let i=0;i<day.length;i++){
  const previous=day[i];
  if(used.get(previous.r.naam)<2)continue;
  let best=null;
  for(const r of options[previous.m]){
   if(used.has(r.naam))continue;
   day[i]={m:previous.m,r};
   const candidate=list(dagen.flat().map(x=>x.r));
   if(candidate.cents<=budget&&(!best||candidate.cents<best.lijst.cents))best={r,lijst:candidate};
  }
  day[i]=best?{m:previous.m,r:best.r}:previous;
  if(best){used.set(previous.r.naam,used.get(previous.r.naam)-1);used.set(best.r.naam,1);lijst=best.lijst;herhalingen--;}
 }
 return {...plan,dagen,lijst,herhalingen};
}
