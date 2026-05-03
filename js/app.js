const STORAGE_KEY = 'offcampus-budget:v1'

function $(id){return document.getElementById(id)}

let state = {total:0,categories:[],expenses:[]}

function load(){
  const raw = localStorage.getItem(STORAGE_KEY)
  if(raw) state = JSON.parse(raw)
  render()
}

function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) }

function addCategory(name,pct){
  if(!name) return
  state.categories.push({id:Date.now()+Math.random(),name, pct: Number(pct)||0, allocated:0, spent:0})
  save(); render()
}

function removeCategory(id){ state.categories = state.categories.filter(c=>c.id!==id); save(); render() }

function addExpense(amount,catId,desc){
  const e = {id:Date.now()+Math.random(),amount:Number(amount)||0,catId,desc,date:new Date().toISOString()}
  state.expenses.push(e)
  save(); render()
}

function clearAll(){ state={total:0,categories:[],expenses:[]}; save(); render() }

function distribute(){
  const total = Number($('totalFunds').value)||0
  state.total = total
  // allocate by percentage
  state.categories.forEach(c=>{
    c.allocated = Math.round((total * (Number(c.pct)||0)/100)*100)/100
    // compute spent against expenses
    const spent = state.expenses.filter(e=>e.catId==c.id).reduce((s,e)=>s+e.amount,0)
    c.spent = Math.round(spent*100)/100
  })
  save(); render()
}

function renderCategories(){
  const wrap = $('categories'); wrap.innerHTML=''
  const sel = $('expenseCat');
  // rebuild select
  sel.innerHTML = '<option value="__uncategorized">Uncategorized</option>'
  state.categories.forEach(c=>{
    const div = document.createElement('div'); div.className='cat'
    const used = Number(c.spent||0)
    const alloc = Number(c.allocated||0)
    const pct = alloc>0? Math.min(100, Math.round((used/alloc)*100)) : 0
    div.innerHTML = `
      <div class="cat-row">
        <div>
          <strong>${c.name}</strong>
          <div class="smallMuted">${c.pct}% • Allocated: $${alloc.toFixed(2)} • Spent: $${used.toFixed(2)}</div>
        </div>
        <div>
          <button class="secondary" onclick="(function(id){return function(){window.__appRemoveCategory && window.__appRemoveCategory(id)}})(${c.id})()">Remove</button>
        </div>
      </div>
      <div class="progress" aria-hidden="true"><div class="progress-bar" style="width:${pct}%"></div></div>
    `
    wrap.appendChild(div)
    const opt = document.createElement('option'); opt.value = c.id; opt.textContent = c.name; sel.appendChild(opt)
  })
  // expose a safe remove helper used by inline handler above
  window.__appRemoveCategory = function(id){ removeCategory(id) }
}

function renderExpenses(){
  const ul = $('expenseList'); ul.innerHTML=''
  state.expenses.slice().reverse().forEach(e=>{
    const li = document.createElement('li')
    const cat = state.categories.find(c=>c.id==e.catId)
    li.innerHTML = `<div>${e.desc||'Expense'} <span class="smallMuted">${cat?cat.name:'Uncategorized'}</span></div><div>$${e.amount.toFixed(2)}</div>`
    ul.appendChild(li)
  })
}

function renderSummary(){
  const s = $('summary');
  const totalSpent = state.expenses.reduce((a,b)=>a+b.amount,0)
  let html = `<div class="smallMuted">Total Funds: $${(state.total||0).toFixed(2)}</div>`
  html += `<div class="smallMuted">Total Spent: $${(totalSpent||0).toFixed(2)}</div>`
  html += `<div class="smallMuted">Remaining: $${((state.total||0)-totalSpent).toFixed(2)}</div>`
  s.innerHTML = html
}

function render(){
  $('totalFunds').value = state.total || ''
  renderCategories(); renderExpenses(); renderSummary()
}

// wire up
window.addEventListener('load', ()=>{
  load()
  $('addCat').onclick = ()=>{
    addCategory($('catName').value, $('catPct').value)
    $('catName').value=''; $('catPct').value=''
  }
  $('distribute').onclick = ()=>distribute()
  $('resetAll').onclick = ()=>{ if(confirm('Reset all data?')) clearAll() }
  $('addExpense').onclick = ()=>{
    const amt = Number($('expenseAmt').value)||0
    const cat = $('expenseCat').value
    const catId = cat==='__uncategorized'?null:cat
    const desc = $('expenseDesc').value
    if(amt<=0) return alert('Enter amount')
    addExpense(amt,catId,desc)
    $('expenseAmt').value=''; $('expenseDesc').value=''
  }
  $('clearExpenses').onclick = ()=>{ if(confirm('Clear all expenses?')){ state.expenses=[]; save(); render() } }
})
