const DB_NAME="zmhMiniMartPOS", DB_VERSION=2;
let db, products=[], cart=[];
const $=id=>document.getElementById(id);
const money=n=>new Intl.NumberFormat("en-US").format(Math.round(Number(n)||0))+" Ks";
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,DB_VERSION);req.onupgradeneeded=()=>{const d=req.result;d.createObjectStore("products",{keyPath:"id"});d.createObjectStore("sales",{keyPath:"id"});if(!d.objectStoreNames.contains("cashbook"))d.createObjectStore("cashbook",{keyPath:"id"});};req.onsuccess=()=>{db=req.result;resolve()};req.onerror=()=>reject(req.error)})}
function all(store){return new Promise((resolve,reject)=>{const r=db.transaction(store).objectStore(store).getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
function put(store,obj){return new Promise((resolve,reject)=>{const tx=db.transaction(store,"readwrite");tx.objectStore(store).put(obj);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}
function remove(store,id){return new Promise((resolve,reject)=>{const tx=db.transaction(store,"readwrite");tx.objectStore(store).delete(id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),1900)}
function todayKey(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")}
async function refresh(){products=await all("products");renderProducts();renderInventory();await renderReports();if($("cashIncome"))await renderCashbook()}
function renderProducts(){const q=$("productSearch").value.trim().toLowerCase();const bq=$("barcodeSearch").value.trim();const list=products.filter(p=>(p.name.toLowerCase().includes(q))&&(!bq||(p.barcode||"").includes(bq)));$("productGrid").innerHTML=list.map(p=>`<button class="product-card" data-add="${p.id}"><strong>${esc(p.name)}</strong><span class="price">${money(p.price)}</span><small>လက်ကျန် ${p.stock}</small></button>`).join("")||'<p class="muted">ပစ္စည်းမရှိသေးပါ။ ပစ္စည်းစာမျက်နှာမှ ထည့်ပါ။</p>'}
function renderInventory(){$("inventoryList").innerHTML=products.map(p=>`<div class="inventory-item"><div><strong>${esc(p.name)}</strong><small>ဝယ် ${money(p.cost)} · ရောင်း ${money(p.price)} · လက်ကျန် ${p.stock}${p.barcode?" · Barcode "+esc(p.barcode):""}</small></div><div class="actions"><button data-edit="${p.id}">ပြင်</button><button data-delete="${p.id}">ဖျက်</button></div></div>`).join("")||'<p class="muted">ကုန်ပစ္စည်း မထည့်ရသေးပါ။</p>'}
function renderCart(){$("cartItems").innerHTML=cart.length?cart.map(c=>`<div class="cart-line"><span>${esc(c.name)}<br><small>${money(c.price)} × ${c.qty}</small></span><div class="qty"><button data-minus="${c.id}">−</button><b>${c.qty}</b><button data-plus="${c.id}">+</button></div><b>${money(c.price*c.qty)}</b></div>`).join(""):'<p class="muted">ပစ္စည်းမရွေးရသေးပါ။</p>';$("cartTotal").textContent=money(cart.reduce((s,c)=>s+c.price*c.qty,0))}
async function renderReports(){
 const sales=await all("sales"),today=sales.filter(s=>s.date===todayKey());
 const total=today.reduce((a,s)=>a+s.total,0),profit=today.reduce((a,s)=>a+s.profit,0);
 $("todaySales").textContent=$("reportSales").textContent=money(total);
 $("todayProfit").textContent=$("reportProfit").textContent=money(profit);
 $("reportCount").textContent=today.length+" ကြိမ်";$("productCount").textContent=products.length+" မျိုး";
 $("salesHistory").innerHTML=today.slice().reverse().map(s=>`<div class="history-item"><span>${new Date(s.time).toLocaleTimeString()} · ${esc(s.paymentMethod||"Cash")} · ${s.items.length} မျိုး</span><b>${money(s.total)}</b></div>`).join("")||'<p class="muted">ယနေ့အရောင်း မရှိသေးပါ။</p>';
 const debts=sales.filter(s=>(Number(s.due)||0)>0);
 const debtTotal=debts.reduce((sum,s)=>sum+Number(s.due||0),0);
 $("debtTotal").textContent=money(debtTotal);
 $("debtCustomers").textContent=new Set(debts.map(s=>s.customerName||"အမည်မသိ")).size+" ဦး";
 $("debtList").innerHTML=debts.slice().sort((a,b)=>b.time-a.time).map(s=>`<div class="debt-card">
   <div class="debt-top"><div><strong>${esc(s.customerName||"အမည်မသိ")}</strong><small>${esc(s.customerPhone||"ဖုန်းမရှိ")} · ${new Date(s.time).toLocaleDateString()}</small></div><b class="due">${money(s.due)}</b></div>
   <div class="debt-meta">ဘောင်ချာ ${money(s.total)} · ပေးပြီး ${money(s.paid||0)}</div>
   <button class="secondary repay-btn" data-repay="${s.id}">အကြွေးပြန်ဆပ်ငွေ လက်ခံမယ်</button>
 </div>`).join("")||'<p class="muted">အကြွေးကျန်စာရင်း မရှိပါ။</p>';
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function showPage(name){document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===name));document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.page===name))}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
$("productSearch").addEventListener("input",renderProducts);
$("productGrid").addEventListener("click",e=>{const b=e.target.closest("[data-add]");if(!b)return;const p=products.find(x=>x.id===b.dataset.add);if(!p||p.stock<1)return toast("လက်ကျန်မလုံလောက်ပါ");const c=cart.find(x=>x.id===p.id);if(c){if(c.qty>=p.stock)return toast("လက်ကျန်မလုံလောက်ပါ");c.qty++}else cart.push({...p,qty:1});renderCart()});
$("cartItems").addEventListener("click",e=>{const plus=e.target.closest("[data-plus]"),minus=e.target.closest("[data-minus]");if(!plus&&!minus)return;const id=(plus||minus).dataset.plus||(plus||minus).dataset.minus,c=cart.find(x=>x.id===id),p=products.find(x=>x.id===id);if(plus){if(c.qty>=p.stock)return toast("လက်ကျန်မလုံလောက်ပါ");c.qty++}else if(--c.qty<=0)cart=cart.filter(x=>x.id!==id);renderCart()});
$("clearCart").onclick=()=>{cart=[];renderCart()};
$("addProductBtn").onclick=()=>openProduct();
$("cancelProduct").onclick=()=>$("productDialog").close();
function openProduct(p=null){$("productForm").reset();$("editId").value=p?.id||"";$("dialogTitle").textContent=p?"ပစ္စည်းပြင်ရန်":"ပစ္စည်းအသစ်ထည့်ရန်";$("pName").value=p?.name||"";$("pBarcode").value=p?.barcode||"";$("pCost").value=p?.cost??"";$("pPrice").value=p?.price??"";$("pStock").value=p?.stock??"";$("productDialog").showModal()}
$("productForm").onsubmit=async e=>{e.preventDefault();const id=$("editId").value||crypto.randomUUID();await put("products",{id,name:$("pName").value.trim(),barcode:$("pBarcode").value.trim(),cost:Number($("pCost").value),price:Number($("pPrice").value),stock:Number($("pStock").value)});$("productDialog").close();await refresh();toast("သိမ်းပြီးပါပြီ")};
$("inventoryList").addEventListener("click",async e=>{const ed=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");if(ed)openProduct(products.find(p=>p.id===ed.dataset.edit));if(del&&confirm("ဒီပစ္စည်းကို ဖျက်မှာ သေချာပါသလား။")){await remove("products",del.dataset.delete);await refresh();toast("ဖျက်ပြီးပါပြီ")}});
$("checkoutBtn").onclick=async()=>{
 if(!cart.length)return toast("ပစ္စည်းအရင်ရွေးပါ");
 const total=cart.reduce((s,c)=>s+c.price*c.qty,0),profit=cart.reduce((s,c)=>s+(c.price-c.cost)*c.qty,0);
 const method=$("paymentMethod").value,customerName=$("customerName").value.trim(),customerPhone=$("customerPhone").value.trim();
 let paidRaw=$("paidAmount").value.trim();
 let paid=paidRaw===""?total:Number(paidRaw);
 if(method==="Credit"&&!customerName)return toast("အကြွေးအတွက် ဖောက်သည်အမည်ထည့်ပါ");
 if(!Number.isFinite(paid)||paid<0||paid>total)return toast("ပေးငွေကို မှန်ကန်စွာထည့်ပါ");
 if(method!=="Credit"&&paid!==total)return toast("အကြွေးကျန်မထားပါက စုစုပေါင်းအပြည့်ပေးပါ");
 const due=total-paid;
 if(!confirm(`စုစုပေါင်း ${money(total)}\\nငွေပေးချေမှု ${method}\\nပေးပြီး ${money(paid)}\\nကျန်ငွေ ${money(due)}\\nအတည်ပြုမလား။`))return;
 for(const c of cart){const p=products.find(x=>x.id===c.id);if(!p||p.stock<c.qty)return toast("လက်ကျန်မလုံလောက်ပါ")}
 for(const c of cart){const p=products.find(x=>x.id===c.id);p.stock-=c.qty;await put("products",p)}
 await put("sales",{id:crypto.randomUUID(),date:todayKey(),time:Date.now(),items:cart.map(c=>({id:c.id,name:c.name,price:c.price,cost:c.cost,qty:c.qty})),total,profit,paymentMethod:method,customerName,customerPhone,paid,due,payments:paid>0?[{amount:paid,time:Date.now(),method}]:[]});
 cart=[];renderCart();$("customerName").value="";$("customerPhone").value="";$("paidAmount").value="";$("paymentMethod").value="Cash";
 await refresh();toast(due>0?"အကြွေးစာရင်းသိမ်းပြီးပါပြီ":"အရောင်းသိမ်းပြီးပါပြီ");
};
$("paymentChoices").addEventListener("click",e=>{
 const choice=e.target.closest("[data-method]");if(!choice)return;
 $("paymentMethod").value=choice.dataset.method;
 document.querySelectorAll(".payment-choice").forEach(b=>b.classList.toggle("selected",b===choice));
 $("paymentMethod").dispatchEvent(new Event("change"));
});
$("paymentMethod").addEventListener("change",()=>{
 const isCredit=$("paymentMethod").value==="Credit";
 $("customerName").placeholder=isCredit?"အကြွေးယူသူအမည် (မဖြစ်မနေ)":"ဖောက်သည်အမည်";
 if(!isCredit)$("paidAmount").placeholder="အပြည့်ပေးပါက အလိုအလျောက်";
});
$("debtList").addEventListener("click",e=>{
 const b=e.target.closest("[data-repay]");if(!b)return;
 all("sales").then(sales=>{const sale=sales.find(s=>s.id===b.dataset.repay);if(!sale)return;
 $("repaySaleId").value=sale.id;$("repayInfo").textContent=`${sale.customerName} · ကျန်ငွေ ${money(sale.due)}`;
 $("repayAmount").max=sale.due;$("repayAmount").value=sale.due;$("repayDialog").showModal()});
});
$("cancelRepay").onclick=()=>$("repayDialog").close();
$("repayForm").onsubmit=async e=>{
 e.preventDefault();const id=$("repaySaleId").value,amount=Number($("repayAmount").value);
 const sales=await all("sales"),sale=sales.find(s=>s.id===id);if(!sale)return;
 if(!Number.isFinite(amount)||amount<=0||amount>sale.due)return toast("ပြန်ဆပ်ငွေ မမှန်ကန်ပါ");
 sale.paid=(Number(sale.paid)||0)+amount;sale.due=Math.max(0,Number(sale.total)-sale.paid);
 sale.payments=sale.payments||[];sale.payments.push({amount,time:Date.now(),method:"Debt repayment"});
 await put("sales",sale);$("repayDialog").close();await renderReports();toast("အကြွေးပြန်ဆပ်ငွေ သိမ်းပြီးပါပြီ");
};

// Barcode lookup: manual entry works with USB/Bluetooth barcode scanners too.
function findBarcode(code){
 const p=products.find(x=>(x.barcode||"").trim()===String(code).trim());
 if(!p)return toast("ဒီ Barcode နဲ့ ပစ္စည်းမတွေ့ပါ");
 if(p.stock<1)return toast("လက်ကျန်မလုံလောက်ပါ");
 const c=cart.find(x=>x.id===p.id);
 if(c){if(c.qty>=p.stock)return toast("လက်ကျန်မလုံလောက်ပါ");c.qty++}else cart.push({...p,qty:1});
 $("barcodeSearch").value="";renderProducts();renderCart();toast(p.name+" ထည့်ပြီးပါပြီ");
}
$("barcodeSearch").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();findBarcode($("barcodeSearch").value)}});
$("scanBtn").onclick=async()=>{
 if(!("BarcodeDetector"in window)){toast("ဒီ Browser မှာ Camera Barcode Scan မရပါ။ Barcode နံပါတ်ကို ရိုက်ထည့်ပါ");$("barcodeSearch").focus();return}
 try{
  const detector=new BarcodeDetector({formats:["ean_13","ean_8","upc_a","upc_e","code_128","code_39","qr_code"]});
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}},audio:false});
  $("scannerBox").hidden=false;$("scannerVideo").srcObject=stream;await $("scannerVideo").play();
  $("scanMessage").textContent="Barcode ကို ကင်မရာရှေ့မှာထားပါ။";
  window.__zmhScanner={stream,detector,active:true};
  const scanLoop=async()=>{
   const state=window.__zmhScanner;if(!state||!state.active)return;
   try{const codes=await detector.detect($("scannerVideo"));if(codes.length){stopScanner();findBarcode(codes[0].rawValue);return}}catch(err){}
   requestAnimationFrame(scanLoop);
  };scanLoop();
 }catch(err){toast("Camera အသုံးပြုခွင့်ပေးပါ။ HTTPS လိုအပ်နိုင်သည်။")}
};
function stopScanner(){const s=window.__zmhScanner;if(s){s.active=false;s.stream.getTracks().forEach(t=>t.stop());window.__zmhScanner=null}$("scannerVideo").srcObject=null;$("scannerBox").hidden=true}
$("stopScanBtn").onclick=stopScanner;

// Print the most recent completed sale as a compact receipt.
function printReceipt(sale){
 const w=window.open("","_blank","width=420,height=650");
 if(!w)return toast("Print စာမျက်နှာဖွင့်ရန် Popup ခွင့်ပြုပါ");
 const rows=sale.items.map(i=>`<tr><td>${esc(i.name)} × ${i.qty}</td><td>${money(i.price*i.qty)}</td></tr>`).join("");
 w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>ZMH Mini Mart Receipt</title><style>
 body{font:14px Arial,sans-serif;color:#111;padding:18px;max-width:320px;margin:auto}
 h2,p{text-align:center;margin:5px 0}table{width:100%;border-collapse:collapse;margin:18px 0}
 td{padding:7px 0;border-bottom:1px dashed #aaa}td:last-child{text-align:right}
 .total{font-weight:bold;font-size:18px}.small{font-size:12px;color:#444}
 </style></head><body><h2>ZMH MINI MART</h2><p class="small">အရောင်းဘောင်ချာ</p>
 <p class="small">${new Date(sale.time).toLocaleString()}</p><p class="small">Payment: ${esc(sale.paymentMethod||"Cash")}</p>
 <hr><table>${rows}</table><p class="total">စုစုပေါင်း: ${money(sale.total)}</p>
 <p>ပေးပြီး: ${money(sale.paid||sale.total)}</p><p>ကျန်ငွေ: ${money(sale.due||0)}</p>
 <hr><p>ကျေးဇူးတင်ပါသည်</p><script>window.onload=()=>window.print();<\/script></body></html>`);
 w.document.close();
}
const originalCheckout= $("checkoutBtn").onclick;
$("checkoutBtn").onclick=async()=>{
 const before=(await all("sales")).length;
 await originalCheckout();
 const after=await all("sales");
 if(after.length>before){const newest=after.sort((a,b)=>b.time-a.time)[0];if(confirm("ဘောင်ချာ Print ထုတ်မလား။"))printReceipt(newest)}
};

// Cashbook income/expense ledger
async function renderCashbook(){
 const entries=await all("cashbook"),today=entries.filter(x=>x.date===todayKey());
 const income=today.filter(x=>x.type==="income").reduce((a,x)=>a+x.amount,0);
 const expense=today.filter(x=>x.type==="expense").reduce((a,x)=>a+x.amount,0);
 $("cashIncome").textContent=money(income);$("cashExpense").textContent=money(expense);$("cashBalance").textContent=money(income-expense);
 $("cashbookList").innerHTML=today.slice().sort((a,b)=>b.time-a.time).map(x=>`<div class="history-item"><span>${x.type==="income"?"ဝင်ငွေ":"ထွက်ငွေ"} · ${esc(x.note)}<br><small>${new Date(x.time).toLocaleTimeString()}</small></span><b>${x.type==="income"?"+":"−"} ${money(x.amount)}</b></div>`).join("")||'<p class="muted">ယနေ့ ဝင်/ထွက်စာရင်း မရှိသေးပါ။</p>';
}
$("addIncomeBtn").onclick=()=>openCashDialog("income");
$("addExpenseBtn").onclick=()=>openCashDialog("expense");
function openCashDialog(type){$("cashForm").reset();$("cashType").value=type;$("cashDialogTitle").textContent=type==="income"?"ဝင်ငွေထည့်ရန်":"ထွက်ငွေထည့်ရန်";$("cashDialog").showModal()}
$("cancelCash").onclick=()=>$("cashDialog").close();
$("cashForm").onsubmit=async e=>{e.preventDefault();const amount=Number($("cashAmount").value);if(!Number.isFinite(amount)||amount<=0)return toast("ငွေပမာဏ မှန်ကန်စွာထည့်ပါ");await put("cashbook",{id:crypto.randomUUID(),type:$("cashType").value,note:$("cashNote").value.trim(),amount,date:todayKey(),time:Date.now()});$("cashDialog").close();await renderCashbook();toast("စာရင်းသိမ်းပြီးပါပြီ")};
$("backupBtn").onclick=async()=>{const data={version:2,products:await all("products"),sales:await all("sales"),cashbook:await all("cashbook")};const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="zmh-mini-mart-backup-"+todayKey()+".json";a.click();URL.revokeObjectURL(a.href)};
$("restoreInput").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const data=JSON.parse(await f.text());if(!Array.isArray(data.products)||!Array.isArray(data.sales))throw Error();if(!confirm("လက်ရှိစာရင်းထဲသို့ Backup ဒေတာများ ထည့်သွင်းမလား။"))return;for(const p of data.products)await put("products",p);for(const s of data.sales)await put("sales",s);for(const c of (data.cashbook||[]))await put("cashbook",c);await refresh();toast("Backup ပြန်သွင်းပြီးပါပြီ")}catch{alert("Backup ဖိုင် မမှန်ကန်ပါ။")}e.target.value=""};
$("onlineStatus").textContent=navigator.onLine?"Online":"Offline Ready";
window.addEventListener("online",()=>$("onlineStatus").textContent="Online");
window.addEventListener("offline",()=>$("onlineStatus").textContent="Offline Ready");
(async()=>{try{await openDB();await refresh();renderCart();if("serviceWorker"in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});}catch(e){alert("ဒေတာသိမ်းဆည်းမှု စတင်မရပါ။ Browser ကို ပြန်ဖွင့်ကြည့်ပါ။")}})();
