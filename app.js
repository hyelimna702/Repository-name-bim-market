
const API = '/.netlify/functions/api';

const state = {
  campId: localStorage.getItem('bimCamp') || '116',
  products: [],
  categories: [],
  slots: [],
  cart: {},
  collapsed: {},
  pending: null,
  installPrompt: null
};

const $ = id => document.getElementById(id);

document.addEventListener('DOMContentLoaded', () => {
  $('camp').value = state.campId;
  bindEvents();
  loadData();
  registerPwa();
});

function bindEvents(){
  $('camp').addEventListener('change', changeCamp);
  $('reloadBtn').addEventListener('click', loadData);
  $('clearBtn').addEventListener('click', clearCart);
  $('serviceBtn').addEventListener('click', processService);
  $('checkoutBtn').addEventListener('click', startCheckout);
  $('customerCancel').addEventListener('click', closeCustomerModal);
  $('customerConfirm').addEventListener('click', confirmCustomer);
  $('installBtn').addEventListener('click', installPwa);
}

async function apiGet(params){
  const url = new URL(API, location.origin);
  Object.entries(params).forEach(([key,value]) => url.searchParams.set(key, value));
  const response = await fetch(url, {cache:'no-store'});
  const json = await response.json();
  if(!response.ok || !json.ok) throw new Error(json.error || '서버 요청 실패');
  return json.data;
}

async function apiPost(payload){
  const response = await fetch(API, {
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify(payload)
  });
  const json = await response.json();
  if(!response.ok || !json.ok) throw new Error(json.error || '서버 요청 실패');
  return json.data;
}

async function loadData(){
  try{
    showStatus('상품과 재고를 불러오는 중입니다.','loading');
    const data = await apiGet({action:'initial', campId:state.campId});
    state.products = data.products || [];
    state.categories = data.categories || [];
    state.slots = data.slots || [];

    try{
      state.collapsed = JSON.parse(localStorage.getItem(`collapsed_${state.campId}`) || '{}');
    }catch{state.collapsed = {}}

    $('slot').innerHTML =
      '<option value="">판매 시간대 선택</option>' +
      state.slots.map(item => `<option value="${item.id}">${item.label}</option>`).join('');

    $('slot').value = localStorage.getItem(`slot_${state.campId}`) || '';
    $('slot').onchange = () => localStorage.setItem(`slot_${state.campId}`, $('slot').value);

    render();
    updateSummary();
    $('status').className = 'status';
  }catch(error){
    handleError(error);
  }
}

function changeCamp(){
  const next = $('camp').value;
  if(!next) return;

  if(Object.keys(state.cart).length && !confirm('장바구니가 초기화됩니다. 차수를 변경할까요?')){
    $('camp').value = state.campId;
    return;
  }

  state.campId = next;
  state.cart = {};
  localStorage.setItem('bimCamp',next);
  loadData();
}

function render(){
  $('list').innerHTML = state.categories.map(category => {
    const products = state.products
      .filter(product => product.category === category)
      .sort((a,b) => {
        const aOut = a.trackStock && a.remaining <= 0 ? 1 : 0;
        const bOut = b.trackStock && b.remaining <= 0 ? 1 : 0;
        return aOut - bOut || a.row - b.row;
      });

    if(!products.length) return '';

    return `
      <section class="category ${state.collapsed[category] ? 'collapsed' : ''}">
        <button class="category-header" onclick="toggleCategory('${escapeJs(category)}')">
          <span>${escapeHtml(category)} · ${products.length}종</span>
          <span class="arrow">⌄</span>
        </button>
        <div class="category-body">${products.map(productHtml).join('')}</div>
      </section>
    `;
  }).join('');
}

function productHtml(product){
  const quantity = Number(state.cart[product.row] || 0);
  const soldOut = product.trackStock && Number(product.remaining) <= 0;
  const stockText = product.trackStock
    ? (soldOut ? '품절' : `재고 ${product.remaining}개`)
    : '<span class="unlimited">∞ 무제한</span>';
  const pickupText = product.isPickupItem ? '<span class="pickup-badge">픽업 상품</span>' : '';

  return `
    <article class="product ${quantity ? 'selected' : ''} ${soldOut ? 'soldout' : ''}">
      <div>
        <div class="name">${escapeHtml(product.name)}</div>
        <div class="meta"><span>${won(product.price)}</span><span>${stockText}</span>${pickupText}</div>
      </div>
      <div class="qty">
        <button onclick="changeQty(${product.row},-1)" ${quantity<=0?'disabled':''}>−</button>
        <div class="count">${quantity}</div>
        <button class="plus" onclick="changeQty(${product.row},1)"
          ${(soldOut || (product.trackStock && quantity>=product.remaining))?'disabled':''}>+</button>
      </div>
    </article>
  `;
}

function toggleCategory(category){
  state.collapsed[category] = !state.collapsed[category];
  localStorage.setItem(`collapsed_${state.campId}`, JSON.stringify(state.collapsed));
  render();
}

function changeQty(row,delta){
  const product = state.products.find(item => item.row === row);
  const next = Number(state.cart[row] || 0) + delta;
  if(!product || next < 0) return;
  if(product.trackStock && next > product.remaining) return;
  if(next) state.cart[row] = next;
  else delete state.cart[row];
  render();
  updateSummary();
}

function clearCart(){
  state.cart = {};
  render();
  updateSummary();
}

function getItems(){
  return state.products
    .filter(product => state.cart[product.row])
    .map(product => ({row:product.row,quantity:Number(state.cart[product.row])}));
}

function getTotal(){
  return state.products.reduce((sum,product) =>
    sum + Number(state.cart[product.row] || 0) * Number(product.price || 0), 0);
}

function updateSummary(){
  let totalQty=0,totalAmount=0;
  const lines=[];

  state.products.forEach(product => {
    const quantity = Number(state.cart[product.row] || 0);
    if(!quantity) return;
    totalQty += quantity;
    totalAmount += quantity * product.price;
    lines.push(`<div class="cart-line"><span>${escapeHtml(product.name)} × ${quantity}</span><span>${won(quantity*product.price)}</span></div>`);
  });

  $('totalQty').textContent = `총 ${totalQty}개`;
  $('totalAmount').textContent = won(totalAmount);
  $('cart').innerHTML = lines.join('');
  $('cart').classList.toggle('show',Boolean(lines.length));
  $('clearBtn').disabled = !totalQty;
  $('serviceBtn').disabled = !totalQty;
  $('checkoutBtn').disabled = !totalQty;
}

function startCheckout(){
  const slotId = $('slot').value;
  if(!slotId) return showStatus('먼저 판매 시간대를 선택해주세요.','error');

  const pickupIncluded = state.products.some(product =>
    product.isPickupItem && Number(state.cart[product.row] || 0) > 0);

  state.pending = {slotId,items:getItems()};

  if(pickupIncluded){
    $('customerName').value = '';
    $('customerChurch').value = '';
    $('customerModal').classList.add('show');
    setTimeout(() => $('customerName').focus(),100);
    return;
  }

  completeCheckout(null);
}

function closeCustomerModal(){
  $('customerModal').classList.remove('show');
  state.pending = null;
}

function confirmCustomer(){
  const name = $('customerName').value.trim();
  const church = $('customerChurch').value.trim();
  if(!name) return alert('주문자 이름을 입력해주세요.');
  if(!church) return alert('교회명을 입력해주세요.');
  $('customerModal').classList.remove('show');
  completeCheckout({name,church});
}

async function completeCheckout(customer){
  if(!state.pending) return;
  const total = getTotal();
  const campLabel = $('camp').selectedOptions[0].text;

  if(!confirm(`${campLabel}\n${won(total)} 카드 결제가 승인되었나요?`)){
    state.pending = null;
    return;
  }

  try{
    showStatus('결제를 기록하는 중입니다.','loading');
    const result = await apiPost({
      action:'checkout',
      order:{
        campId:state.campId,
        slotId:state.pending.slotId,
        items:state.pending.items,
        customer
      }
    });
    state.pending = null;
    handleSuccess(result);
  }catch(error){
    state.pending = null;
    handleError(error);
  }
}

async function processService(){
  const totalQuantity = Object.values(state.cart).reduce((sum,value)=>sum+Number(value||0),0);
  if(!confirm(`선택한 상품 총 ${totalQuantity}개를 서비스로 처리할까요?\n\n판매금액에는 포함되지 않습니다.`)) return;

  try{
    showStatus('서비스 수량을 기록하는 중입니다.','loading');
    const result = await apiPost({
      action:'service',
      order:{campId:state.campId,items:getItems()}
    });
    handleSuccess(result);
  }catch(error){
    handleError(error);
  }
}

function handleSuccess(result){
  result.refreshed.forEach(update => {
    const product = state.products.find(item => item.row === update.row);
    if(product){
      product.trackStock = update.trackStock;
      if(update.trackStock) product.remaining = update.remaining;
    }
  });

  state.cart = {};
  render();
  updateSummary();
  $('status').className='status';
  playChime();
  if(navigator.vibrate) navigator.vibrate([40,40,80]);
  showSuccess(result);
  window.scrollTo({top:0,behavior:'smooth'});
}

function showSuccess(result){
  const isService = result.mode === 'SERVICE';
  $('successIcon').textContent = isService ? '★' : '✓';
  $('successTitle').textContent = isService ? '서비스 처리 완료' : '결제 완료';
  $('successAmount').textContent = isService ? `총 ${result.totalQuantity}개` : won(result.totalAmount);
  $('successDetail').textContent = isService
    ? `${result.campLabel} · 판매금액 미포함`
    : `${result.campLabel} · ${result.slotLabel} · 총 ${result.totalQuantity}개`;

  if(result.orderNumber){
    $('orderNumber').textContent = result.orderNumber;
    $('orderNumberBox').classList.add('show');
  }else{
    $('orderNumber').textContent = '';
    $('orderNumberBox').classList.remove('show');
  }

  $('successOverlay').classList.add('show');
  setTimeout(() => $('successOverlay').classList.remove('show'), result.orderNumber ? 4300 : 1500);
}

function playChime(){
  try{
    const Context = window.AudioContext || window.webkitAudioContext;
    const context = new Context();
    const now = context.currentTime;
    [784,1175].forEach((frequency,index) => {
      const oscillator=context.createOscillator();
      const gain=context.createGain();
      oscillator.frequency.value=frequency;
      gain.gain.setValueAtTime(.001,now+index*.13);
      gain.gain.exponentialRampToValueAtTime(.25,now+index*.13+.02);
      gain.gain.exponentialRampToValueAtTime(.001,now+index*.13+.38);
      oscillator.connect(gain); gain.connect(context.destination);
      oscillator.start(now+index*.13); oscillator.stop(now+index*.13+.4);
    });
    setTimeout(()=>context.close(),900);
  }catch{}
}

function showStatus(message,type){
  $('status').textContent=message;
  $('status').className=`status show ${type}`;
}

function handleError(error){
  showStatus(`오류: ${error.message || error}`,'error');
}

function registerPwa(){
  if('serviceWorker' in navigator){
    navigator.serviceWorker.register('/sw.js').catch(console.error);
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    state.installPrompt = event;
    $('installBanner').classList.add('show');
  });
}

async function installPwa(){
  if(!state.installPrompt) return;
  state.installPrompt.prompt();
  await state.installPrompt.userChoice;
  state.installPrompt = null;
  $('installBanner').classList.remove('show');
}

function won(value){return `₩${new Intl.NumberFormat('ko-KR').format(Number(value||0))}`}
function escapeHtml(value){return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#039;")}
function escapeJs(value){return String(value).replaceAll('\\','\\\\').replaceAll("'","\\'")}
