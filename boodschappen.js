import {validCode, barcodeFromPhoto} from "./barcode.js";
const dayFormat = new Intl.DateTimeFormat("sv-SE", {timeZone:"America/Kralendijk",year:"numeric",month:"2-digit",day:"2-digit"});
export const dagOpBonaire = () => dayFormat.format(new Date());

const bronnen = {
  "Van den Tweel":["Weekknallers","https://www.vdtbonaire.com/weekknaller"],
  "Warehouse":["Warehouse Bonaire","https://bonaire.com/nl/supermarkten/warehouse-bonaire/"],
  "Bondigro":["BonDiGro","https://www.bondigro.com/"]
};
const labels = {
  title:["Producten vergelijken","Compare products","Kompará produkto"],
  intro:["Bekijk prijzen per supermarkt. Zet producten op je lijst om ook het totaal te vergelijken.","Compare store prices. Add products to your list to compare totals.","Kompará preis di supermerkado. Agregá produkto na bo lista pa kompará e total."],
  products:["Producten","Products","Produktonan"], offers:["Aanbiedingen","Offers","Oferta"], stores:["Winkels & folders","Stores & flyers","Tiendanan i foyeto"],
  search:["Zoek een product","Find a product","Buska un produkto"], filter:["Filters","Filters","Filtronan"], group:["Categorie","Category","Kategoria"],
  all:["Alles","All","Tur"],store:["Supermarkt","Supermarket","Supermerkado"], reset:["Wis filters","Clear filters","Kita filtronan"],
  empty:["Geen producten gevonden.","No products found.","No a haña produkto."],
  noOffers:["Geen bevestigde aanbiedingen voor deze selectie.","No confirmed offers for this selection.","No tin oferta konfirmá pa e selekshon aki."],
  cart:["Mijn lijst","My list","Mi lista"],emptyCart:["Je lijst is leeg.","Your list is empty.","Bo lista ta bashí."],
  estimate:["Richtprijs","Estimate","Estimashon"],from:["Vanaf","From","For di"],add:["Zet op mijn lijst","Add to my list","Pone riba mi lista"],less:["Minder","Remove one step","Ménos"],
  details:["Vergelijk prijzen","Compare prices","Kompará preis"],compare:["Vergelijk mijn lijst","Compare my list","Kompará mi lista"],
  submit:["Prijs doorgeven","Submit a price","Manda un preis"],source:["Bekijk bron","View source","Wak fuente"],
  until:["t/m","through","te ku"],none:["Nog geen winkelprijs","No store price yet","Ainda no tin preis di tienda"],
  history:["Prijshistorie","Price history","Historia di preis"],noHistory:["Nog geen eerdere metingen.","No earlier prices yet.","Ainda no tin preis anterior."],
  old:["Verouderd","Older price","Preis bieu"], close:["Sluiten","Close","Sera"],storeSearch:["Zoek een winkel","Find a store","Buska un tienda"],
  storeProducts:["Bekijk producten van deze winkel","See products at this store","Wak produktonan di e tienda aki"],
  flyer:["Open de weekfolder","Open weekly flyer","Habri foyeto semanal"],site:["Winkelinformatie","Store information","Informashon di tienda"],
  scan:["Barcode scannen","Scan barcode","Skan barkó"], code:["Barcode (EAN/UPC)","Barcode (EAN/UPC)","Barkó (EAN/UPC)"],
  photo:["Scan een barcodefoto","Scan a barcode photo","Skan un potrèt di barkó"],lookup:["Zoek barcode","Look up barcode","Buska barkó"],
  invalid:["Controleer de cijfers van de barcode.","Check the barcode digits.","Kontrolá e sifranan di e barkó."],
  unknown:["Nieuwe barcode. Kies het bijbehorende catalogusproduct voor dit apparaat.","New barcode. Choose its catalog product for this device.","Barkó nobo. Skohe su produkto pa e aparato aki."],
  link:["Koppel product","Link product","Konekta produkto"],manual:["Typ de cijfers onder de barcode.","Type the digits below the barcode.","Skirbi e sifranan bou di e barkó."],
  unread:["Geen leesbare barcode. Typ de cijfers hieronder.","Could not read the barcode. Enter the digits below.","No por lesa e barkó. Skirbi e sifranan abou."],
  receipt:["Kassabon gebruiken","Use a receipt","Usa un resibu"], receiptInfo:["Kies een bonfoto en neem de prijs per aangegeven eenheid over. De foto blijft op dit apparaat.","Choose a receipt photo and enter the price per listed unit. The photo stays on this device.","Skohe un potrèt di resibu i yena e preis pa unidat. E potrèt ta keda riba e aparato aki."],
  observed:["Datum op de bon","Receipt date","Fecha di resibu"],
  badPhoto:["Kies een leesbare afbeelding.","Choose a readable image.","Skohe un potrèt ku por lesa."],
  area:["Geselecteerde producten","Selected products","Produktonan selektá"], count:["resultaten","results","resultado"],
  shopping:["Bekijk alle producten","View all products","Wak tur produkto"], favorite:["Favorieten","Favorites","Favoritonan"]
};

export function startCatalogus({bouwCtx,mand,voegToe,mandGewijzigd,openDetail,filterProducten,geldigeAanbieding,fmtC,fmtPak,prodNaam,eenheidsprijs,fmtEenh,esc,lees,bewaar,t,TEST,lang,go,showCart,toonProductFoto,prijsDatumHtml,prijsStatus,prijsLabel,catNaam}) {
  const el = id => document.getElementById(id);
  const langIndex = () => ({nl:0,en:1,pap:2}[lang()] ?? 0);
  const L = key => labels[key][langIndex()];
  const name = p => esc(prodNaam(p));
  const key = s => (TEST?"test-":"")+s;
  const opts = items => items.map(([v,label]) => `<option value="${esc(v)}">${esc(label)}</option>`).join("");
  const getJSON = (key,fallback) => {try { return JSON.parse(lees(key)) ?? fallback; } catch { return fallback; }};
  const favData = getJSON(key("bp-favorieten"),[]);
  const fav = new Set(Array.isArray(favData) ? favData : []);
  const codes = new Map(Object.entries(getJSON(key("bp-barcodes"),{}) || {}));

  const state = {tab:"products",group:"",store:"",fav:false};
  const modal = el("shop-dialog"), detail = el("shop-detail");
  let receiptURL = "";
  function showScanner(html) {
    detail.innerHTML=html;
    if(!modal.open) modal.showModal();
  }
  function drawFilters() {
    const ctx=bouwCtx();
    const groups=[...new Set(ctx.producten.map(p=>p.categorie))].sort();
    el("filter-body").innerHTML=`<label>${L("store")}<select id="filter-store">${opts([["",L("all")],...ctx.winkels.map(w=>[w.id,w.naam])])}</select></label>
      <div ${state.tab==="stores"?"hidden":""}><label>${L("group")}<select id="filter-group">${opts([["",L("all")],...groups.map(g=>[g,catNaam(g)])])}</select></label>
      <label class="shop-check"><input type="checkbox" id="filter-fav">${L("favorite")}</label></div>
      <button id="filter-reset">${L("reset")}</button>`;
    el("filter-store").value=state.store; el("filter-group").value=state.group; el("filter-fav").checked=state.fav;
    for(const key of ["store","group","fav"]) el("filter-"+key).onchange=e=>{state[key]=key==="fav"?e.target.checked:e.target.value;render();};
    el("filter-reset").onclick=()=>{Object.assign(state,{group:"",store:"",fav:false});el("shop-search").value="";drawFilters();render();};
  }
  function tab(next) {
    state.tab=next; el("shop-search").value=""; drawFilters();render();
  }
  function productCard(p,info) {
    const price=info?.prijs;
    const favorite=fav.has(p.id);
    return `<article class="shop-card" data-product="${esc(p.id)}"><div class="shop-cardtop">${toonProductFoto?toonProductFoto(p):`<span class="shop-icon" aria-hidden="true">${esc(p.emoji)}</span>`}<button data-op="fav" aria-label="${L("favorite")} · ${name(p)}" aria-pressed="${favorite}">${favorite?"★":"☆"}</button></div>
      <h3>${name(p)}</h3><small>${esc(fmtPak(p.eenheid,p.pakGrootte))}</small>
      ${price?`<p class="shop-price"><b>${fmtC(price.prijsCenten)}</b></p><small>${esc(info.winkel.naam)} · ${fmtEenh(eenheidsprijs(p,price.prijsCenten))}</small>
      ${price.type==="aanbieding"?`<small>${L("offers")} · ${L("until")} ${esc(price.geldigTot)}</small>`:""}${prijsDatumHtml(price)}${prijsStatus(price.gecontroleerdOp)!=="fresh"?`<small class="oudtekst">${prijsLabel("indication")}</small>`:""}`:`<small>${L("none")}</small>`}
      <button class="shop-link" data-op="detail">${L("details")}</button><button class="shop-add" data-op="add">+ ${L("add")}</button></article>`;
  }
  function drawCart(){
    const ctx=bouwCtx();
    el("cart-toggle").textContent=L("cart")+" ("+mand.regels.reduce((a,r)=>a+r.aantal,0)+")";
    el("cart-body").innerHTML=mand.regels.length?`<ul class="shop-lines">${mand.regels.map(r=>{
      const p=ctx.producten.find(x=>x.id===r.productId);
      return `<li data-product="${esc(r.productId)}"><strong>${p?name(p):t("v2_onbekend")}</strong><div class="shop-step"><button data-op="less" aria-label="${L("less")}">−</button><b>${r.aantal}</b><button data-op="add" aria-label="${L("add")}" ${p?"":"disabled"}>+</button></div></li>`;}).join("")}</ul><button class="shop-add" id="shop-compare">${L("compare")}</button>`:`<p>${L("emptyCart")}</p>`;
    if(el("shop-compare"))el("shop-compare").onclick=showCart;
  }
  function render() {
    const query=el("shop-search").value.trim().toLocaleLowerCase();
    const isStores=state.tab==="stores";
    el("shop-search-label").textContent=L(isStores?"storeSearch":"search");
    for (const b of el("shop-tabs").children) b.setAttribute("aria-pressed",String(b.dataset.tab===state.tab));
    let html,count;
    const ctx=bouwCtx();
    if(isStores){
      const stores=ctx.winkels.filter(w=>(!state.store||state.store===w.id)&&w.naam.toLowerCase().includes(query));
      count=stores.length;
      html=stores.map(w=>{
        const src=Object.entries(bronnen).find(([n])=>n.toLowerCase()===w.naam.toLowerCase())?.[1];
        return `<article class="shop-card"><h3>${esc(w.naam)}</h3>${src?`<a href="${src[1]}" target="_blank" rel="noopener">${w.id==="van-den-tweel"?L("flyer"):L("site")} ↗</a>`:""}<button data-store="${esc(w.id)}">${L("storeProducts")}</button></article>`;
      }).join("");
    }else{
      const items=filterProducten(ctx,{q:query,categorie:state.group,winkelId:state.store,metPrijs:!!state.store,sort:"naam"}).filter(x=>!state.fav||fav.has(x.p.id));
      const cards=[];
      for(const {p,info} of items){
        if(state.tab!=="offers"){cards.push(productCard(p,info));continue;}
        for(const w of ctx.winkels){
          if(state.store&&w.id!==state.store)continue;
          const actions=ctx.aanbiedingen.filter(a=>a.productId===p.id&&a.winkelId===w.id&&geldigeAanbieding(a,ctx.vandaag)).sort((a,b)=>Number(prijsStatus(b.gecontroleerdOp,ctx.vandaag)==="fresh")-Number(prijsStatus(a.gecontroleerdOp,ctx.vandaag)==="fresh")||a.prijsCenten-b.prijsCenten);
          if(actions.length)cards.push(productCard(p,{winkel:w,prijs:{...actions[0],type:"aanbieding"}}));
        }
      }
      count=cards.length;html=cards.join("");
    }
    el("shop-count").textContent=count+" "+L("count");
    el("shop-results").innerHTML=html||`<div class="shop-empty"><p>${L(state.tab==="offers"?"noOffers":"empty")}</p>${state.tab==="offers"?`<button data-flyers>${L("stores")}</button> ${(!state.store||state.store==="van-den-tweel")?`<a href="${bronnen["Van den Tweel"][1]}" target="_blank" rel="noopener">Weekknallers ↗</a>`:""}`:""}</div>`;
    if(!ctx.producten.length && state.tab==="products"){
      el("shop-results").innerHTML=`<div class="shop-empty"><p>${t("v2_leeg_cat")}</p><button id="old-prices">${t("p_titel")}</button> <a href="?test=1#boodschappen">${["Probeer met testgegevens","Try with sample data","Purba ku dato di prueba"][langIndex()]}</a></div>`;
      el("old-prices").onclick=()=>go("prijzen");
    }
    drawCart();

  }
  function clickItem(e) {
    const b=e.target.closest("button"); if(!b)return;
    if(b.hasAttribute("data-flyers"))return tab("stores");
    if(b.dataset.store){state.store=b.dataset.store; state.group="";state.fav=false;return tab("products");}
    const id=b.closest("[data-product]")?.dataset.product;
    if(!id)return;
    switch(b.dataset.op){
      case "detail":return openDetail(id);
      case "add":voegToe(id);break;
      case "less":{
        const i=mand.regels.findIndex(r=>r.productId===id);if(i<0)return;
        if(--mand.regels[i].aantal<1)mand.regels.splice(i,1);
        mandGewijzigd();break;
      }
      case "fav":if(fav.has(id))fav.delete(id);else fav.add(id);
        bewaar(key("bp-favorieten"),JSON.stringify([...fav]));render();break;
    }
    const selector=`[data-product="${CSS.escape(id)}"] [data-op="${b.dataset.op}"]`;
    const region=e.currentTarget; (region.querySelector(selector)||el(region.id==="cart-body"?"cart-toggle":"filter-toggle")).focus({preventScroll:true});
  }
  function clearReceipt(){
    if(receiptURL)URL.revokeObjectURL(receiptURL);
    receiptURL=""; if(el("receipt-date"))el("receipt-date").value=""; const img=el("receipt-img");if(img){img.hidden=true;img.removeAttribute("src");el("receipt-input").value="";}
  }
  function receipt() {
    clearReceipt();
    el("receipt-box").innerHTML=`<details><summary>${L("receipt")}</summary><p>${L("receiptInfo")}</p><label>${L("receipt")}<input id="receipt-input" type="file" accept="image/*"></label><img hidden id="receipt-img" alt="${L("receipt")}"><label>${L("observed")}<input type="date" id="receipt-date" max="${dagOpBonaire()}"></label><p role="status" id="receipt-msg"></p></details>`;
    el("receipt-input").onchange=e=>{
      const file=e.target.files[0];if(receiptURL)URL.revokeObjectURL(receiptURL);
      const img=el("receipt-img");img.hidden=true;receiptURL="";el("receipt-msg").textContent="";
      if(!file)return;
      img.onerror=()=>{clearReceipt();el("receipt-msg").textContent=L("badPhoto");};
      receiptURL=URL.createObjectURL(file);img.src=receiptURL;img.hidden=false;
    };
  }
  function scanner() {
    showScanner(`<h2 id="detail-title">${L("scan")}</h2><p>${L("manual")}</p><label id="scan-photo-label" hidden>${L("photo")}<input id="scan-photo" type="file" accept="image/*" capture="environment"></label>
      <form id="code-form"><label>${L("code")}<input id="code-num" inputmode="numeric" required></label><button>${L("lookup")}</button></form><p id="scan-status" role="status"></p><div id="code-match"></div>`);
    const lookup=()=>{
      let code=el("code-num").value.trim();el("code-match").replaceChildren();
      
      if(!validCode(code)){el("scan-status").textContent=L("invalid");return;}
      code=code.replace(/^0+(?=\d{12}$)/,"");
      const products=bouwCtx().producten;
      const product=products.find(p=>p.barcode && p.barcode.replace(/^0+(?=\d{12}$)/,"")===code)||products.find(p=>p.id===codes.get(code));
      if(product){modal.close();return openDetail(product.id);}
      el("scan-status").textContent=L("unknown");
      el("code-match").innerHTML=`<label>${L("products")}<select id="code-product"><option value="">—</option>${opts(products.map(p=>[p.id,prodNaam(p)]))}</select></label><button id="code-save">${L("link")}</button>`;
      el("code-save").onclick=()=>{const p=products.find(p=>p.id===el("code-product").value);if(!p)return;
        codes.set(code,p.id);bewaar(key("bp-barcodes"),JSON.stringify(Object.fromEntries(codes)));modal.close();openDetail(p.id);};
    };
    el("code-num").oninput=()=>{el("code-match").replaceChildren();el("scan-status").textContent="";};
    el("code-form").onsubmit=e=>{e.preventDefault();lookup();};
    const photo=el("scan-photo");
    if("createImageBitmap" in window) {
      el("scan-photo-label").hidden=false;
      photo.onchange=async()=>{
        const file=photo.files[0];if(!file)return;

        try{
          const found=await barcodeFromPhoto(file);
          if(!photo.isConnected||!modal.open)return;
          if(!found)throw Error();
          el("code-num").value=found;lookup();
        }catch{if(photo.isConnected)el("scan-status").textContent=L("unread");}

      };
    }
  }
  const desktop=matchMedia("(min-width: 980px)");
  function panels() {
    for (const [button,body] of [["filter-toggle","filter-body"],["cart-toggle","cart-body"]]) {
      const b=el(button);
      const sync=()=>{const open=desktop.matches||b.dataset.open==="true";el(body).hidden=!open;b.setAttribute("aria-expanded",String(open));};
      b.onclick=()=>{b.dataset.open=String(b.dataset.open!=="true");sync();};sync();
    }
  }
  function layoutSearch(){
    const field=el("shop-search-field"),input=el("shop-search");
    const target=el(desktop.matches?"shop-search-desktop":"shop-search-mobile");
    if(field.parentElement===target)return;
    const hadFocus=document.activeElement===input;
    target.append(field);
    if(hadFocus)input.focus({preventScroll:true});
  }
  desktop.addEventListener("change",()=>{layoutSearch();panels()});
  layoutSearch();
  function language() {
    el("shop-title").textContent=L("title");el("shop-intro").textContent=L("intro");
    el("shop-scan").textContent=L("scan");el("filter-toggle").textContent=L("filter");
    modal.querySelector(".shop-close").setAttribute("aria-label",L("close"));
    el("shop-tabs").innerHTML=["products","offers","stores"].map(key=>`<button data-tab="${key}">${L(key)}</button>`).join("")+`<button id="shop-report">${L("submit")}</button>`;
    el("shop-report").onclick=()=>{
      const products=bouwCtx().producten;
      if(!products.length){go("prijzen");return;}
      showScanner(`<h2 id="detail-title">${L("submit")}</h2><label>${L("products")}<select id="report-product">${opts(products.map(p=>[p.id,prodNaam(p)+" · "+fmtPak(p.eenheid,p.pakGrootte)]))}</select></label><button id="report-next">${L("submit")}</button>`);
      el("report-next").onclick=()=>{const id=el("report-product").value;modal.close();openDetail(id);document.getElementById("pd-prijs")?.focus();};
    };
    el("shop-test").hidden=!TEST;drawFilters();panels();render();
  }
  modal.querySelector(".shop-close").onclick=()=>modal.close();

  el("shop-scan").onclick=scanner;
  el("shop-tabs").onclick=e=>{if(e.target.dataset.tab)tab(e.target.dataset.tab);};
  el("shop-results").onclick=clickItem;el("cart-body").onclick=clickItem;el("shop-search").oninput=render;
  let renderedDay=dagOpBonaire();
  function refreshDay(){
    const day=dagOpBonaire();
    if(day!==renderedDay){renderedDay=day;render();}
  }
  window.addEventListener("focus",refreshDay);
  setInterval(refreshDay,60000);
  return {render,language,receipt,clearReceipt};
}
