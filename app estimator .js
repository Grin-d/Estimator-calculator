// ========== STATE ==========
var parts  = [];
var labors = [];
var partId  = 0;
var laborId = 0;

// ========== SETTINGS ==========
function getSettings() {
  return {
    rate:      parseFloat(document.getElementById('defaultRate').value)  || 115,
    markup:    parseFloat(document.getElementById('defaultMarkup').value) || 50,
    mobileFee: parseFloat(document.getElementById('mobileFee').value)    || 50,
    bizName:   document.getElementById('bizName').value || 'Mobile Mechanic'
  };
}
function saveSettings() { recalcTotals(); }

// ========== TABS ==========
function switchTab(name, btn) {
  document.querySelectorAll('.panel').forEach(function(p) { p.classList.remove('active'); });
  document.querySelectorAll('.tab').forEach(function(t)   { t.classList.remove('active'); });
  document.getElementById('tab-' + name).classList.add('active');
  btn.classList.add('active');
}

// ========== QUICK CALC ==========
function calcQuick() {
  var cost   = parseFloat(document.getElementById('qcCost').value)   || 0;
  var markup = parseFloat(document.getElementById('qcMarkup').value) || 0;
  document.getElementById('markupLabel').textContent = markup + '%';
  var price  = cost * (1 + markup / 100);
  var profit = price - cost;
  var margin = price > 0 ? (profit / price * 100) : 0;
  document.getElementById('qcPrice').textContent  = '$' + price.toFixed(2);
  document.getElementById('qcProfit').textContent = '$' + profit.toFixed(2);
  document.getElementById('qcMargin').textContent = margin.toFixed(1) + '%';
}

// ========== MARKUP TABLE ==========
function buildMarkupTable() {
  var rows = [10, 20, 30, 40, 50, 60, 70, 80, 100, 120, 150];
  var base = 50;
  var body = document.getElementById('markupTableBody');
  body.innerHTML = '';
  rows.forEach(function(mu) {
    var price     = base * (1 + mu / 100);
    var profit    = price - base;
    var margin    = (profit / price * 100).toFixed(1);
    var ratingCls = mu >= 60 ? 'color-green' : mu >= 40 ? 'color-yellow' : 'color-red';
    var ratingTxt = mu >= 60 ? 'Great'        : mu >= 40 ? 'Good'          : 'Low';
    var highlight = (mu === 50 || mu === 60) ? 'highlight-row' : '';
    body.innerHTML +=
      '<tr class="' + highlight + '">' +
        '<td>' + mu + '%</td>' +
        '<td>$' + price.toFixed(2)  + '</td>' +
        '<td style="color:var(--green)">$' + profit.toFixed(2) + '</td>' +
        '<td>' + margin + '%</td>' +
        '<td><span class="' + ratingCls + '" style="font-weight:600">' + ratingTxt + '</span></td>' +
      '</tr>';
  });
}

// ========== PARTS ==========
function addPart() {
  var s  = getSettings();
  var id = ++partId;
  parts.push({ id: id, desc: '', cost: 0, markup: s.markup, qty: 1 });
  renderParts();
}

function renderParts() {
  var c = document.getElementById('partsContainer');
  c.innerHTML = '';
  parts.forEach(function(p) {
    var row = document.createElement('div');
    row.className = 'line-item';
    row.innerHTML =
      '<input type="text"   placeholder="Description / Part" value="' + p.desc + '"   onchange="updatePart(' + p.id + ',\'desc\',this.value)">' +
      '<input type="number" placeholder="0.00"  value="' + (p.cost   || '') + '" oninput="updatePart(' + p.id + ',\'cost\',this.value)">' +
      '<input type="number" placeholder="50"    value="' + (p.markup || '') + '" oninput="updatePart(' + p.id + ',\'markup\',this.value)">' +
      '<input type="number" placeholder="1"     value="' + (p.qty    || 1)  + '" oninput="updatePart(' + p.id + ',\'qty\',this.value)">' +
      '<div class="line-total">' + calcPartTotal(p) + '</div>' +
      '<button class="btn-del" onclick="removePart(' + p.id + ')">&times;</button>';
    c.appendChild(row);
  });
  recalcTotals();
}

function calcPartTotal(p) {
  var cost   = parseFloat(p.cost)   || 0;
  var markup = parseFloat(p.markup) || 0;
  var qty    = parseFloat(p.qty)    || 1;
  return '$' + (cost * (1 + markup / 100) * qty).toFixed(2);
}

function updatePart(id, field, val) {
  var p = parts.find(function(x) { return x.id === id; });
  if (p) { p[field] = val; recalcTotals(); }
}

function removePart(id) {
  parts = parts.filter(function(x) { return x.id !== id; });
  renderParts();
}

// ========== LABOR ==========
function addLabor() {
  var s  = getSettings();
  var id = ++laborId;
  labors.push({ id: id, desc: '', rate: s.rate, hours: 1 });
  renderLabors();
}

function renderLabors() {
  var c = document.getElementById('laborContainer');
  c.innerHTML = '';
  labors.forEach(function(l) {
    var row = document.createElement('div');
    row.className = 'line-item';
    row.innerHTML =
      '<input type="text"   placeholder="Labor description" value="' + l.desc + '"  onchange="updateLabor(' + l.id + ',\'desc\',this.value)">' +
      '<input type="number" placeholder="115"  value="' + (l.rate  || '') + '"       oninput="updateLabor(' + l.id + ',\'rate\',this.value)">' +
      '<input type="number" placeholder="1.0"  value="' + (l.hours || '') + '" step="0.25" oninput="updateLabor(' + l.id + ',\'hours\',this.value)">' +
      '<div></div>' +
      '<div class="line-total">' + calcLaborTotal(l) + '</div>' +
      '<button class="btn-del" onclick="removeLabor(' + l.id + ')">&times;</button>';
    c.appendChild(row);
  });
  recalcTotals();
}

function calcLaborTotal(l) {
  return '$' + ((parseFloat(l.rate) || 0) * (parseFloat(l.hours) || 0)).toFixed(2);
}

function updateLabor(id, field, val) {
  var l = labors.find(function(x) { return x.id === id; });
  if (l) { l[field] = val; recalcTotals(); }
}

function removeLabor(id) {
  labors = labors.filter(function(x) { return x.id !== id; });
  renderLabors();
}

// ========== TOTALS ==========
function recalcTotals() {
  var partsSell = 0, partsCost = 0;
  parts.forEach(function(p) {
    var cost = (parseFloat(p.cost) || 0) * (parseFloat(p.qty) || 1);
    var sell = cost * (1 + (parseFloat(p.markup) || 0) / 100);
    partsCost += cost;
    partsSell += sell;
  });

  var laborTotal = 0;
  labors.forEach(function(l) {
    laborTotal += (parseFloat(l.rate) || 0) * (parseFloat(l.hours) || 0);
  });

  var s        = getSettings();
  var fee      = parseFloat(s.mobileFee) || 0;
  var subtotal = partsSell + laborTotal + fee;
  var taxEl    = document.getElementById('taxRate');
  var taxRate  = taxEl ? (parseFloat(taxEl.value) || 0) / 100 : 0;
  var tax      = subtotal * taxRate;
  var grand    = subtotal + tax;
  var partsProfit  = partsSell - partsCost;
  var totalProfit  = partsProfit + laborTotal + fee;
  var margin   = grand > 0 ? (totalProfit / grand * 100) : 0;

  document.getElementById('totParts').textContent      = '$' + partsSell.toFixed(2);
  document.getElementById('totPartsCost').textContent  = '$' + partsCost.toFixed(2);
  document.getElementById('totPartsProfit').textContent= '$' + partsProfit.toFixed(2);
  document.getElementById('totLabor').textContent      = '$' + laborTotal.toFixed(2);
  document.getElementById('totTax').textContent        = '$' + tax.toFixed(2);
  document.getElementById('totGrand').textContent      = '$' + grand.toFixed(2);

  var badge = document.getElementById('overallMarginBadge');
  var cls   = margin >= 40 ? 'profit-good' : margin >= 25 ? 'profit-ok' : 'profit-low';
  badge.className   = 'profit-badge ' + cls;
  badge.textContent = margin.toFixed(1) + '% margin';
}

// ========== PRINT ==========
function printEstimate() {
  var s       = getSettings();
  var name    = document.getElementById('custName').value    || '';
  var phone   = document.getElementById('custPhone').value   || '';
  var vehicle = document.getElementById('custVehicle').value || '';
  var miles   = document.getElementById('custMiles').value   || '';
  var service = document.getElementById('custService').value || '';

  var partsRows = parts.map(function(p) {
    var cost = (parseFloat(p.cost) || 0) * (parseFloat(p.qty) || 1);
    var sell = cost * (1 + (parseFloat(p.markup) || 0) / 100);
    return '<tr><td>' + (p.desc || 'Part') + '</td><td style="text-align:right">' + (parseFloat(p.qty) || 1) + '</td><td style="text-align:right">$' + sell.toFixed(2) + '</td></tr>';
  }).join('');

  var laborRows = labors.map(function(l) {
    var total = (parseFloat(l.rate) || 0) * (parseFloat(l.hours) || 0);
    return '<tr><td>' + (l.desc || 'Labor') + '</td><td style="text-align:right">' + (parseFloat(l.hours) || 0) + ' hr</td><td style="text-align:right">$' + total.toFixed(2) + '</td></tr>';
  }).join('');

  var partsSell = 0;
  parts.forEach(function(p) {
    var c = (parseFloat(p.cost) || 0) * (parseFloat(p.qty) || 1);
    partsSell += c * (1 + (parseFloat(p.markup) || 0) / 100);
  });
  var laborTotal = 0;
  labors.forEach(function(l) { laborTotal += (parseFloat(l.rate) || 0) * (parseFloat(l.hours) || 0); });
  var fee      = parseFloat(s.mobileFee) || 0;
  var subtotal = partsSell + laborTotal + fee;
  var taxEl    = document.getElementById('taxRate');
  var taxRate  = taxEl ? (parseFloat(taxEl.value) || 0) / 100 : 0;
  var tax      = subtotal * taxRate;
  var grand    = subtotal + tax;

  var w = window.open('', '_blank');
  w.document.write(
    '<html><head><meta charset="UTF-8"><title>Estimate</title>' +
    '<style>' +
      'body{font-family:Arial,sans-serif;max-width:680px;margin:30px auto;color:#111}' +
      'h1{color:#e07a00}' +
      'table{width:100%;border-collapse:collapse;margin:10px 0}' +
      'th{background:#f5f5f5;padding:8px;text-align:left;border-bottom:2px solid #ddd}' +
      'td{padding:7px;border-bottom:1px solid #eee}' +
      '.total-row{font-weight:bold;font-size:1.1em}' +
      '.footer{margin-top:30px;font-size:11px;color:#999}' +
    '</style></head><body>' +
    '<h1>' + s.bizName + '</h1>' +
    '<p><strong>Customer:</strong> ' + name + ' &nbsp; <strong>Phone:</strong> ' + phone + '</p>' +
    '<p><strong>Vehicle:</strong> '  + vehicle + ' &nbsp; <strong>Mileage:</strong> ' + miles + '</p>' +
    '<p><strong>Service:</strong> '  + service + '</p>' +
    '<h3>Parts &amp; Materials</h3>' +
    '<table><tr><th>Description</th><th>Qty</th><th>Price</th></tr>' + partsRows + '</table>' +
    '<h3>Labor</h3>' +
    '<table><tr><th>Description</th><th>Time</th><th>Total</th></tr>' + laborRows + '</table>' +
    '<table>' +
      '<tr><td>Mobile Service Fee</td><td></td><td style="text-align:right">$' + fee.toFixed(2) + '</td></tr>' +
      '<tr><td>Tax</td><td></td><td style="text-align:right">$' + tax.toFixed(2) + '</td></tr>' +
      '<tr class="total-row"><td>TOTAL</td><td></td><td style="text-align:right;color:#e07a00">$' + grand.toFixed(2) + '</td></tr>' +
    '</table>' +
    '<div class="footer">This estimate is valid for 30 days. Prices may vary based on final parts and labor required.</div>' +
    '</body></html>'
  );
  w.document.close();
  w.print();
}

// ========== INIT ==========
calcQuick();
buildMarkupTable();
addPart();
addPart();
addLabor();
document.getElementById('taxRate').addEventListener('input', recalcTotals);
