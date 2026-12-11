// Gift Ideas page: search, budget, category and sort for the gift list, plus gifts added in the app's /admin/gifts.
(function () {
  var grid = document.getElementById('ggrid'); if (!grid) return;
  var q = document.getElementById('f-q'), price = document.getElementById('f-price'), sort = document.getElementById('f-sort');
  var chipsBox = document.querySelector('.fchips'), status = document.querySelector('.fstatus'), none = document.querySelector('.fnone');
  var count = document.querySelector('.fcount');
  document.querySelector('.ftools').hidden = false; chipsBox.hidden = false;
  var cat = '';
  var cards = function () { return Array.prototype.slice.call(grid.querySelectorAll('.gcard')); };
  var num = function (v, d) { return v === '' || v == null ? d : Number(v); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  function apply(push) {
    var words = (q.value || '').toLowerCase().split(/\s+/).filter(Boolean), band = price.value, shown = 0;
    var list = cards();
    list.forEach(function (c) {
      var ok = (!cat || c.dataset.cat === cat) && words.every(function (w) { return c.dataset.q.indexOf(w) >= 0; });
      if (ok && band) ok = band === '50+' ? (c.dataset.price === '$50–$100' || c.dataset.price === '$100+') : c.dataset.price === band;
      c.hidden = !ok; if (ok) shown++;
    });
    var by = sort.value;
    list.sort(function (a, b) {
      if (by === 'az') return a.querySelector('h3').textContent.localeCompare(b.querySelector('h3').textContent);
      if (by === 'cat') return a.dataset.cat.localeCompare(b.dataset.cat) || num(a.dataset.min, 1e9) - num(b.dataset.min, 1e9);
      if (by === 'price-desc') return num(b.dataset.max, -1) - num(a.dataset.max, -1) || num(a.dataset.i, 0) - num(b.dataset.i, 0);
      return num(a.dataset.min, 1e9) - num(b.dataset.min, 1e9) || num(a.dataset.i, 0) - num(b.dataset.i, 0);
    }).forEach(function (c) { grid.appendChild(c); });
    status.textContent = shown === list.length ? 'Showing all ' + list.length + ' gift ideas' : 'Showing ' + shown + ' of ' + list.length + ' gift ideas';
    none.hidden = shown > 0;
    if (count) count.textContent = '(' + list.length + ' ideas)';
    if (push) {
      var u = new URL(location.href);
      if (cat) u.searchParams.set('cat', cat); else u.searchParams.delete('cat');
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    }
  }
  function setCat(c, push) {
    cat = c;
    chipsBox.querySelectorAll('.chip').forEach(function (b) { var on = b.dataset.cat === c; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    apply(push);
  }
  chipsBox.addEventListener('click', function (e) { var b = e.target.closest('.chip'); if (b) setCat(b.dataset.cat, true); });
  q.addEventListener('input', function () { apply(false); });
  price.addEventListener('change', function () { apply(false); });
  sort.addEventListener('change', function () { apply(false); });
  document.querySelector('.fclear').addEventListener('click', function () { q.value = ''; price.value = ''; setCat('', true); });

  var start = new URL(location.href).searchParams.get('cat') || '';
  setCat(chipsBox.querySelector('.chip[data-cat="' + start.replace(/"/g, '') + '"]') ? start : '', false);

  // Gifts added in the app's dashboard: add any the page doesn't have yet.
  if (!window.fetch) return;
  fetch('https://play.stolenelephants.com/api/gift-ideas', { mode: 'cors' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d || !d.items) return;
    var have = {}; cards().forEach(function (c) { have[c.dataset.id] = 1; });
    var added = 0, base = cards().length;
    d.items.forEach(function (x, i) {
      if (have[x.id] || !x.title || !x.links || !x.links.length) return;
      var el = document.createElement('article');
      el.className = 'gcard';
      el.dataset.id = x.id; el.dataset.cat = x.category || 'More finds'; el.dataset.price = x.priceText || '';
      el.dataset.min = x.min == null ? '' : x.min; el.dataset.max = x.max == null ? '' : x.max; el.dataset.i = base + i;
      el.dataset.q = [x.title, x.quip, x.description, x.category, x.priceText].join(' ').toLowerCase();
      el.innerHTML = '<div class="gart" aria-hidden="true">' + esc(x.art || '🎁') + '</div><div class="gbody"><div class="gtop"><h3>' + esc(x.title) + '</h3><span class="price">' + esc(x.priceText) + '</span></div>' +
        '<p class="gcat">' + esc(x.category) + '</p>' + (x.quip ? '<p class="quip">' + esc(x.quip) + '</p>' : '') + (x.description ? '<p class="desc">' + esc(x.description) + '</p>' : '') +
        '<div class="buyrow">' + x.links.map(function (l) { return '<a class="buy' + (l.store === 'Amazon' ? ' amz' : '') + '" href="' + esc(l.shopUrl || l.url) + '" target="_blank" rel="nofollow sponsored noopener">Buy on ' + esc(l.store) + ' →</a>'; }).join('') + '</div></div>';
      grid.appendChild(el); added++;
      var c = el.dataset.cat, chip = chipsBox.querySelector('.chip[data-cat="' + c.replace(/"/g, '') + '"]');
      if (chip) { var n = chip.querySelector('span'); if (n) n.textContent = Number(n.textContent) + 1; }
      else { var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.cat = c; b.setAttribute('aria-pressed', 'false'); b.innerHTML = esc(c) + ' <span>1</span>'; chipsBox.appendChild(b); }
    });
    if (added) apply(false);
  }).catch(function () {});
})();
