document.title = document.title.replaceAll('901', '609');
document.querySelectorAll('body *').forEach((el) => { if (el.children.length === 0 && el.textContent.includes('901')) el.textContent = el.textContent.replaceAll('901', '609'); });
const modal = document.querySelector('#modal');
const modalContent = document.querySelector('#modal-content');
const toast = document.querySelector('#toast');

const templates = {
  login: `<p class="eyebrow">Khu vực thành viên</p><h2>Chào mừng trở lại.</h2><p>Đăng nhập để xem đề xuất, tiến độ dự án và báo cáo của 901 Foundation.</p><form id="login-form"><div class="form-row"><label>Email</label><input name="email" type="email" placeholder="ban@901.foundation" required></div><div class="form-row"><label>Mật khẩu</label><input name="password" type="password" placeholder="••••••••" required></div><button class="btn btn-primary" type="submit">Đăng nhập →</button></form>`,
  join: `<p class="eyebrow">Thành viên sáng lập · 60.000đ</p><h2>Gieo một hạt giống.</h2><p>Để nhận bản giới thiệu đầy đủ và tham gia danh sách chờ, hãy để lại email. Đây là prototype — chưa có thanh toán thật.</p><form id="join-form"><div class="form-row"><label>Họ và tên</label><input type="text" placeholder="Tên của bạn" required></div><div class="form-row"><label>Email</label><input type="email" placeholder="ban@example.com" required></div><div class="form-row"><label>Bạn muốn đóng góp điều gì?</label><textarea rows="3" placeholder="Kỹ năng, ý tưởng hoặc nguồn lực..."></textarea></div><button class="btn btn-primary" type="submit">Đăng ký quan tâm →</button></form>`
};

function openModal(kind){ modalContent.innerHTML=(templates[kind] || templates.join).replaceAll('901','609'); modal.classList.add('open'); modal.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden'; }
function closeModal(){ modal.classList.remove('open'); modal.setAttribute('aria-hidden','true'); document.body.style.overflow=''; }
function showToast(message){ if(!toast){ window.alert(message); return; } toast.textContent=message; toast.classList.add('show'); setTimeout(()=>toast.classList.remove('show'),3500); }

document.addEventListener('click', (event)=>{
  const action = event.target.closest('[data-action]')?.dataset.action;
  if(action==='login') window.location.href='auth.html?mode=login';
  if(action==='join') window.location.href='auth.html?mode=register';
  if(action==='close') closeModal();
});
document.addEventListener('submit',async (event)=>{
  if(event.target.id==='login-form'){event.preventDefault();const form=event.target;const button=form.querySelector('button');button.disabled=true;try{const response=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:form.email.value,password:form.password.value})});const data=await response.json();if(!response.ok)throw Error(data.error||'Đăng nhập thất bại.');window.location.href='dashboard.html';}catch(error){showToast(error.message);button.disabled=false;}}
  if(event.target.id==='join-form'){event.preventDefault();closeModal();showToast('Đã ghi nhận đăng ký quan tâm. Cảm ơn bạn đã gieo hạt giống đầu tiên!');}
});
document.addEventListener('keydown',(event)=>{if(event.key==='Escape') closeModal();});
