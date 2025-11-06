// script.js - client-side product manager (localStorage)
const STORAGE_KEY = 'orbion_products_v1';

let editId = null;

// utilities
function qs(id){ return document.getElementById(id); }
function getProducts(){ try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch(e){ return []; } }
function saveProducts(arr){ localStorage.setItem(STORAGE_KEY, JSON.stringify(arr)); }

function render(){
  const container = qs('products');
  const products = getProducts();
  const q = qs('search').value.trim().toLowerCase();
  container.innerHTML = '';
  (products.filter(p=> !q || p.title.toLowerCase().includes(q) || (p.description||'').toLowerCase().includes(q))).forEach(p=>{
    const div = document.createElement('div');
    div.className = 'product';
    div.innerHTML = `
      ${p.images && p.images.length ? '<img src="'+p.images[0]+'" alt="img">' : '<div style="height:160px;background:#f2f2f2;border-radius:6px;display:flex;align-items:center;justify-content:center;color:#999">No Image</div>'}
      <div class="p-title">${escapeHtml(p.title)}</div>
      <div class="p-price">৳ ${p.price || 0}</div>
      <div class="p-desc">${escapeHtml(p.description||'')}</div>
      <div class="p-actions">
        <button onclick="onEdit('${p.id}')">Edit</button>
        <button onclick="onDelete('${p.id}')">Delete</button>
      </div>
    `;
    container.appendChild(div);
  });
  qs('year').textContent = new Date().getFullYear();
}

function escapeHtml(s){ return String(s||'').replace(/[&<>"']/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[m];}); }

// create id
function uid(){ return 'p_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,6); }

// handle image files -> dataURL
function filesToDataURLs(files){
  return Promise.all(Array.from(files).map(f=> new Promise((res,rej)=>{
    const reader = new FileReader();
    reader.onload = ()=> res(reader.result);
    reader.onerror = ()=> rej('err');
    reader.readAsDataURL(f);
  })));
}

// form actions
qs('btnAdd').addEventListener('click', async ()=>{
  const title = qs('p_title').value.trim();
  if(!title){ alert('Please provide a title'); return; }
  const price = parseFloat(qs('p_price').value) || 0;
  const desc = qs('p_desc').value.trim();
  const cat = qs('p_cat').value.trim();
  const files = qs('p_images').files;
  const imgs = files.length ? await filesToDataURLs(files) : [];
  const products = getProducts();
  products.unshift({ id: uid(), title, description: desc, price, category: cat, images: imgs });
  saveProducts(products);
  clearForm(); render();
});

qs('btnClear').addEventListener('click', ()=>{ clearForm(); });

function clearForm(){
  editId = null;
  qs('p_title').value=''; qs('p_desc').value=''; qs('p_price').value=''; qs('p_cat').value=''; qs('p_images').value='';
  qs('btnAdd').style.display='inline-block'; qs('btnUpdate').style.display='none';
}

async function onEdit(id){
  const products = getProducts();
  const p = products.find(x=>x.id===id); if(!p) return;
  editId = id;
  qs('p_title').value = p.title; qs('p_desc').value = p.description || ''; qs('p_price').value = p.price || ''; qs('p_cat').value = p.category || '';
  qs('btnAdd').style.display='none'; qs('btnUpdate').style.display='inline-block';
  window.scrollTo({top:0,behavior:'smooth'});
}

qs('btnUpdate').addEventListener('click', async ()=>{
  if(!editId) return;
  const products = getProducts();
  const idx = products.findIndex(p=>p.id===editId); if(idx===-1) return;
  const title = qs('p_title').value.trim(); if(!title){ alert('Title required'); return; }
  const price = parseFloat(qs('p_price').value) || 0; const desc = qs('p_desc').value.trim(); const cat = qs('p_cat').value.trim();
  const files = qs('p_images').files;
  const newImgs = files.length ? await filesToDataURLs(files) : [];
  // keep old images and append new ones
  products[idx].title = title; products[idx].price = price; products[idx].description = desc; products[idx].category = cat;
  products[idx].images = (products[idx].images || []).concat(newImgs);
  saveProducts(products); clearForm(); render();
});

function onDelete(id){
  if(!confirm('Delete this product?')) return;
  let products = getProducts();
  products = products.filter(p=>p.id!==id);
  saveProducts(products); render();
}

// import/export
qs('btnExport').addEventListener('click', ()=>{
  const data = localStorage.getItem(STORAGE_KEY) || '[]';
  const blob = new Blob([data], {type:'application/json'});
  const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'orbion-products.json'; a.click(); URL.revokeObjectURL(url);
});

qs('btnImport').addEventListener('click', ()=>{
  const inp = document.createElement('input'); inp.type='file'; inp.accept='application/json'; inp.onchange = ()=>{
    const f = inp.files[0]; const r = new FileReader(); r.onload = ()=>{
      try{ const parsed = JSON.parse(r.result); if(Array.isArray(parsed)){ localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed)); render(); alert('Imported'); } else alert('Invalid JSON: expected array'); }catch(e){ alert('Invalid JSON'); }
    }; r.readAsText(f);
  }; inp.click();
});

qs('btnReset').addEventListener('click', ()=>{
  if(confirm('Reset all products and local data?')){ localStorage.removeItem(STORAGE_KEY); render(); alert('Reset done'); }
});

qs('search').addEventListener('input', ()=> render());

// initial render
render();