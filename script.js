let data = JSON.parse(localStorage.getItem("bartab")) || { customers: [] };

function save() { localStorage.setItem("bartab", JSON.stringify(data)); }
function now() { return new Date().toLocaleString(); }
function server() { return document.getElementById("serverName").value.trim() || "Unknown"; }

function addCustomer() {
  const name = document.getElementById("newName").value.trim();
  if (!name) return;
  const id = "c" + Date.now().toString();
  data.customers.push({ id, name, purchases: [], payments: [], pending: [] });
  document.getElementById("newName").value = "";
  save(); render();
}

function deleteCustomer(cid) {
  if (!confirm("Delete this customer and all records?")) return;
  data.customers = data.customers.filter(c => c.id !== cid);
  save(); render();
}

function clearBalance(cid) {
  const c = data.customers.find(c => c.id === cid);
  if (!c) return;
  c.purchases = [];
  c.payments = [];
  c.pending = [];
  save(); render();
}

function clearAllBalances() {
  if (!confirm("Clear ALL balances for ALL customers?")) return;
  data.customers.forEach(c => {
    c.purchases = [];
    c.payments = [];
    c.pending = [];
  });
  save(); render();
}

function deleteAllData() {
  if (!confirm("⚠️ Are you sure you want to permanently DELETE ALL DATA? This cannot be undone.")) return;
  localStorage.removeItem("bartab");
  data = { customers: [] };
  render();
}

function addPending(cid, price, title="Item") {
  const c = data.customers.find(c => c.id === cid);
  if (!c) return;
  c.pending.push({ title, price, qty: 1, date: now(), server: server() });
  save(); render();
}

function confirmPending(cid, index) {
  const c = data.customers.find(c => c.id === cid);
  if (!c) return;
  const order = c.pending.splice(index, 1)[0];
  c.purchases.push(order);
  save(); render();
}

function confirmAllPending(cid) {
  const c = data.customers.find(c => c.id === cid);
  if (!c) return;
  c.purchases.push(...c.pending);
  c.pending = [];
  save(); render();
}

function cancelPending(cid, index) {
  const c = data.customers.find(c => c.id === cid);
  if (!c) return;
  c.pending.splice(index, 1);
  save(); render();
}

function addCustomPurchase(cid) {
  const amt = parseFloat(prompt("Price?", "10"));
  if (isNaN(amt)) return;
  const qty = parseInt(prompt("Quantity?", "1"));
  const c = data.customers.find(c => c.id === cid);
  if (!c) return;
  c.pending.push({ title: "Custom", price: amt, qty: qty, date: now(), server: server() });
  save(); render();
}

function addPayment(cid) {
  const amt = parseFloat(prompt("Payment amount:", "10"));
  if (isNaN(amt) || amt <= 0) return;
  const c = data.customers.find(c => c.id === cid);
  if (!c) return;
  c.payments.push({ amount: amt, date: now(), server: server() });
  save(); render();
}

function subtotal(p) { return p.price * (p.qty||1); }
function totalPurchases(c) { return c.purchases.reduce((s,p)=>s+subtotal(p),0); }
function totalPayments(c) { return c.payments.reduce((s,p)=>s+p.amount,0); }
function balance(c) { return totalPurchases(c) - totalPayments(c); }

function toggleStatement(cid) {
  const el = document.getElementById("statement-" + cid);
  el.style.display = (el.style.display === "none" ? "block" : "none");
}

function showAllStatements() {
  const div = document.getElementById("allStatements");
  div.style.display = div.style.display === "none" ? "block" : "none";
  if (div.style.display === "none") return;
  div.innerHTML = "<h2>📑 All Accounts Statement</h2>";
  data.customers.forEach(c => {
    const bal = balance(c);
    const balText = bal < 0 ? `In Credit: $${Math.abs(bal).toFixed(2)}` : `Owing: $${bal.toFixed(2)}`;
    let purchaseList = c.purchases.map(p =>
      `<li>${p.title} ×${p.qty} — $${subtotal(p).toFixed(2)} <small>(${p.date}, ${p.server})</small></li>`
    ).join("") || "<li>None</li>";
    let paymentList = c.payments.map(p =>
      `<li>Payment — $${p.amount.toFixed(2)} <small>(${p.date}, ${p.server})</small></li>`
    ).join("") || "<li>None</li>";
    div.innerHTML += `
      <div style="margin:1em 0; padding:1em; border:1px solid #444; border-radius:6px;">
        <strong>${c.name}</strong><br>
        Purchases: $${totalPurchases(c).toFixed(2)}<br>
        Payments: $${totalPayments(c).toFixed(2)}<br>
        <strong>${balText}</strong>
        <h4>Purchases</h4><ul>${purchaseList}</ul>
        <h4>Payments</h4><ul>${paymentList}</ul>
      </div>`;
  });
}

function render() {
  const div = document.getElementById("customers");
  div.innerHTML = "";
  const search = document.getElementById("searchBox").value.toLowerCase();

  data.customers
    .filter(c => c.name.toLowerCase().includes(search))
    .forEach(c => {
      const el = document.createElement("div");
      el.className = "customer";

      const bal = balance(c);
      const balClass = bal < 0 ? "credit" : (bal > 0 ? "debt" : "");
      const balText = bal < 0 ? `In Credit: $${Math.abs(bal).toFixed(2)}` : `Owing: $${bal.toFixed(2)}`;

      let pendingList = c.pending.map((p,i) =>
        `<li>${p.title} ×${p.qty} — $${subtotal(p).toFixed(2)} 
          <small>(${p.date}, ${p.server})</small>
          <button onclick="confirmPending('${c.id}',${i})">✔️</button>
          <button onclick="cancelPending('${c.id}',${i})">❌</button>
        </li>`).join("") || "<li>None</li>";

      let purchaseList = c.purchases.map(p =>
        `<li>${p.title} ×${p.qty} — $${subtotal(p).toFixed(2)} <small>(${p.date}, ${p.server})</small></li>`
      ).join("") || "<li>None</li>";

      let paymentList = c.payments.map(p =>
        `<li>Payment — $${p.amount.toFixed(2)} <small>(${p.date}, ${p.server})</small></li>`
      ).join("") || "<li>None</li>";

      el.innerHTML = `
        <div><strong>${c.name}</strong></div>
        <div>Purchases: $${totalPurchases(c).toFixed(2)}</div>
        <div>Payments: $${totalPayments(c).toFixed(2)}</div>
        <div class="balance ${balClass}">${balText}</div>

        <h4>Pending Orders</h4>
        <ul>${pendingList}</ul>
        ${c.pending.length > 0 ? `<button onclick="confirmAllPending('${c.id}')">✔️ Confirm All Pending</button>` : ""}

        <div>
          <button onclick="addPending('${c.id}',4,'Beer')">🍺 Beer $4</button>
          <button onclick="addPending('${c.id}',5,'RTD')">🥤 RTD $5</button>
          <button onclick="addPending('${c.id}',2,'Soft Drink')">🧃 Soft $2</button>
          <button onclick="addCustomPurchase('${c.id}')">➕ Custom</button>
          <button onclick="addPayment('${c.id}')">💵 Payment</button>
        </div>
        <div>
          <button onclick="clearBalance('${c.id}')">🧹 Clear Balance</button>
          <button onclick="deleteCustomer('${c.id}')">🗑️ Delete Customer</button>
          <button onclick="toggleStatement('${c.id}')">📄 Statement</button>
        </div>
        <div class="statement" id="statement-${c.id}">
          <h3>Purchases</h3>
          <ul>${purchaseList}</ul>
          <h3>Payments</h3>
          <ul>${paymentList}</ul>
          <strong>${balText}</strong>
        </div>
      `;
      div.appendChild(el);
    });
}

render();