/* AutoBazaar - page logic */
(function () {
  const { api, store, toast, esc, money, param, handleForm, fmtDate, adminPanel, statCards, img, icon } = window.App;
  const COMPARE_KEY = 'ab_compare';

  // Rs 58.5 lakh / Rs 1.59 crore
  function pkr(n) {
    if (n >= 10000000) return 'Rs ' + (n / 10000000).toFixed(2).replace(/\.?0+$/, '') + ' crore';
    if (n >= 100000) return 'Rs ' + (n / 100000).toFixed(1).replace(/\.0$/, '') + ' lakh';
    return money(n);
  }
  const km = (n) => Number(n).toLocaleString('en-PK') + ' km';
  const title = (c) => `${c.make} ${c.model}`;

  function carCard(c) {
    return `
      <a class="card card-hover car-card" href="/car?id=${encodeURIComponent(c.id)}">
        <div class="card-media">
          <img src="${img(c.image, 700)}" alt="${esc(c.year + ' ' + title(c))}" loading="lazy">
          ${c.featured ? `<span class="tag badge badge-accent">${icon('star')} Featured</span>` : ''}
          <span class="tag-right badge badge-dark">${c.year}</span>
        </div>
        <h3>${esc(title(c))}</h3>
        <div class="price">${pkr(c.price)}</div>
        <div class="car-specs">
          <span>${icon('gauge')} ${km(c.mileage)}</span>
          <span>${icon('fuel')} ${esc(c.fuel)}</span>
          <span>${icon('cog')} ${esc(c.transmission)}</span>
        </div>
        <div class="car-foot"><span>${icon('pin')} ${esc(c.city)}</span><span class="link-arrow">View details ${icon('arrow')}</span></div>
      </a>`;
  }

  async function fillSelects(map) {
    const meta = await api.get('/api/meta');
    Object.entries(map).forEach(([sel, key]) => {
      document.querySelectorAll(sel).forEach((el) => {
        el.innerHTML += meta[key].map((v) => `<option>${esc(v)}</option>`).join('');
      });
    });
    return meta;
  }

  async function initHome() {
    try {
      const meta = await fillSelects({ '#hMake': 'makes', '#hCity': 'cities' });
      document.getElementById('statsRow').innerHTML = [
        ['car', meta.stats.listed, 'Cars for sale'], ['badge', meta.stats.sold, 'Cars sold'],
        ['pin', meta.stats.cities, 'Cities covered'], ['users', '100%', 'Free to post'],
      ].map(([ic, v, l]) => `<div class="card feature"><div class="icon-box">${icon(ic)}</div><div><h3>${esc(v)}</h3><p>${esc(l)}</p></div></div>`).join('');
      document.getElementById('makeChips').innerHTML = meta.makes.filter((m) => m !== 'Other')
        .map((m) => `<a class="chip" href="/cars?make=${encodeURIComponent(m)}">${esc(m)}</a>`).join('');
      const cars = await api.get('/api/cars?featured=true');
      document.getElementById('featuredCars').innerHTML = cars.slice(0, 6).map(carCard).join('') || '<div class="empty">No featured cars right now.</div>';
    } catch (e) {
      document.getElementById('featuredCars').innerHTML = `<div class="empty">${esc(e.message)}</div>`;
    }
    handleForm(document.getElementById('heroSearch'), async (d) => {
      const q = new URLSearchParams(Object.entries(d).filter(([, v]) => v)).toString();
      location.href = '/cars' + (q ? '?' + q : '');
    });
  }

  async function initCars() {
    const form = document.getElementById('filterForm');
    const grid = document.getElementById('carsGrid');
    const count = document.getElementById('resultCount');
    try { await fillSelects({ '[name=make]': 'makes', '[name=city]': 'cities' }); } catch (e) { toast(e.message, 'error'); }
    new URLSearchParams(location.search).forEach((v, k) => { if (form.elements[k]) form.elements[k].value = v; });

    let t;
    async function load() {
      const params = new URLSearchParams();
      new FormData(form).forEach((v, k) => { if (String(v).trim()) params.set(k, String(v).trim()); });
      history.replaceState(null, '', '/cars' + (params.toString() ? '?' + params : ''));
      try {
        const cars = await api.get('/api/cars?' + params);
        count.textContent = `${cars.length} car${cars.length === 1 ? '' : 's'} found`;
        grid.innerHTML = cars.length ? cars.map(carCard).join('') : '<div class="empty">No cars match your filters. Try widening your search.</div>';
      } catch (e) { grid.innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
    }
    form.addEventListener('change', load);
    form.addEventListener('input', (e) => { if (e.target.type !== 'search' && e.target.type !== 'number') return; clearTimeout(t); t = setTimeout(load, 350); });
    form.addEventListener('submit', (e) => { e.preventDefault(); load(); });
    load();
  }

  const compare = {
    get: () => store.get(COMPARE_KEY, []),
    toggle(carId) {
      let ids = compare.get();
      if (ids.includes(carId)) ids = ids.filter((x) => x !== carId);
      else if (ids.length >= 3) throw new Error('You can compare up to 3 cars. Remove one first.');
      else ids.push(carId);
      store.set(COMPARE_KEY, ids);
      return ids.includes(carId);
    },
  };

  async function initCar() {
    const carId = param('id');
    if (!carId) { location.replace('/cars'); return; }
    const info = document.getElementById('carInfo');
    const form = document.getElementById('inquiryForm');
    const cmpBtn = document.getElementById('compareBtn');
    let car;
    try {
      car = await api.get('/api/cars/' + encodeURIComponent(carId));
    } catch (e) {
      info.innerHTML = `<div class="empty">${esc(e.message)}. <a href="/cars">Browse cars</a></div>`;
      form.classList.add('hidden'); cmpBtn.classList.add('hidden');
      document.getElementById('sellerBox').textContent = '';
      return;
    }
    document.title = `${car.year} ${title(car)} | AutoBazaar`;
    document.getElementById('carTitle').textContent = `${car.year} ${title(car)}`;
    document.getElementById('crumbName').textContent = title(car);
    document.getElementById('carHeader').style.backgroundImage = `url('${img(car.image, 1800)}')`;
    const fin = document.getElementById('financeBtn');
    fin.setAttribute('href', fin.getAttribute('href') + '?price=' + car.price);
    document.getElementById('carSub').textContent = `${pkr(car.price)} · ${car.city}`;
    const specs = [
      ['Make', car.make], ['Model', car.model], ['Year', car.year], ['Mileage', km(car.mileage)],
      ['Fuel', car.fuel], ['Transmission', car.transmission], ['Colour', car.color],
      ['Engine', car.engine || '-'], ['City', car.city], ['Ad ID', car.id], ['Posted', fmtDate(car.createdAt)],
    ];
    info.innerHTML = `
      <div class="car-hero"><img src="${img(car.image, 1300)}" alt="${esc(car.year + ' ' + title(car))}"></div>
      <div class="card" style="margin-top:24px">
      ${car.status === 'sold' ? '<span class="badge badge-red">SOLD</span>' : '<span class="badge badge-green">Available</span>'}
      <h2 style="margin-top:10px">${esc(car.year + ' ' + title(car))}</h2>
      <div class="price" style="font-size:1.6rem;margin-bottom:16px">${pkr(car.price)} <span class="muted" style="font-size:.95rem;font-weight:400">(${money(car.price)})</span></div>
      <div class="spec-grid">${specs.map(([k, v]) => `<div><span class="muted">${k}</span><strong>${esc(v)}</strong></div>`).join('')}</div>
      <h3 style="margin-top:24px">Seller's description</h3>
      <p class="muted" style="margin:0">${esc(car.description) || 'No description provided.'}</p>
      </div>`;
    document.getElementById('sellerBox').innerHTML = `
      <p style="margin:0"><strong>${esc(car.seller.name)}</strong></p>
      <a class="btn btn-light btn-block" style="margin-top:10px" href="tel:${esc(car.seller.phone.replace(/[^0-9+]/g, ''))}">📞 ${esc(car.seller.phone)}</a>`;
    if (car.status !== 'active') form.classList.add('hidden');

    const setLabel = () => { cmpBtn.textContent = compare.get().includes(car.id) ? '✓ In Compare (remove)' : '+ Add to Compare'; };
    setLabel();
    cmpBtn.addEventListener('click', () => {
      try {
        const added = compare.toggle(car.id);
        setLabel();
        toast(added ? 'Added to compare. Open the Compare page.' : 'Removed from compare');
      } catch (e) { toast(e.message, 'error'); }
    });

    handleForm(form, async (data, f) => {
      await api.post(`/api/cars/${encodeURIComponent(car.id)}/inquiries`, data);
      f.reset();
      toast('Inquiry sent! The seller will contact you soon.');
    });
  }

  async function initCompare() {
    const area = document.getElementById('compareArea');
    async function render() {
      const ids = compare.get();
      if (!ids.length) {
        area.innerHTML = '<div class="card empty">No cars selected yet. Open any car and click "Add to Compare". <br><br><a class="btn" href="/cars">Browse Cars</a></div>';
        return;
      }
      const cars = await api.get('/api/cars?ids=' + encodeURIComponent(ids.join(',')));
      if (cars.length !== ids.length) store.set(COMPARE_KEY, cars.map((c) => c.id));
      if (!cars.length) { store.set(COMPARE_KEY, []); return render(); }
      const rows = [
        ['Photo', (c) => `<img class="cmp-img" src="${img(c.image, 400)}" alt="">`],
        ['Price', (c) => pkr(c.price)], ['Year', (c) => c.year], ['Mileage', (c) => km(c.mileage)],
        ['Fuel', (c) => esc(c.fuel)], ['Transmission', (c) => esc(c.transmission)], ['Engine', (c) => esc(c.engine || '-')],
        ['Colour', (c) => esc(c.color)], ['City', (c) => esc(c.city)], ['Status', (c) => esc(c.status)],
      ];
      const cheapest = Math.min(...cars.map((c) => c.price));
      area.innerHTML = `<div class="table-wrap"><table>
        <thead><tr><th></th>${cars.map((c) => `<th><a href="/car?id=${encodeURIComponent(c.id)}">${esc(c.year + ' ' + title(c))}</a></th>`).join('')}</tr></thead>
        <tbody>
          ${rows.map(([label, fn]) => `<tr><th>${label}</th>${cars.map((c) =>
            `<td>${fn(c)}${label === 'Price' && c.price === cheapest && cars.length > 1 ? ' <span class="badge badge-green">Lowest</span>' : ''}</td>`).join('')}</tr>`).join('')}
          <tr><th></th>${cars.map((c) => `<td><button class="btn btn-sm btn-light" data-remove="${esc(c.id)}">Remove</button></td>`).join('')}</tr>
        </tbody></table></div>`;
    }
    area.addEventListener('click', (e) => {
      const b = e.target.closest('[data-remove]');
      if (!b) return;
      compare.toggle(b.dataset.remove);
      render().catch((err) => toast(err.message, 'error'));
    });
    render().catch((e) => { area.innerHTML = `<div class="empty">${esc(e.message)}</div>`; });
  }

  async function initSell() {
    try { await fillSelects({ '#make': 'makes', '#city': 'cities', '#fuel': 'fuels', '#transmission': 'transmissions' }); } catch (e) { toast(e.message, 'error'); }
    const yearEl = document.getElementById('year');
    yearEl.max = new Date().getFullYear() + 1;
    handleForm(document.getElementById('sellForm'), async (data) => {
      const car = await api.post('/api/cars', data);
      toast('Your ad is live!');
      setTimeout(() => { location.href = '/car?id=' + encodeURIComponent(car.id); }, 800);
    });
  }

  function initFinance() {
    const price = document.getElementById('fPrice');
    const down = document.getElementById('fDown');
    const rate = document.getElementById('fRate');
    const years = document.getElementById('fYears');
    if (Number(param('price')) > 0) price.value = Math.round(Number(param('price')));
    const set = (id, v) => { document.getElementById(id).textContent = v; };
    const calc = () => {
      const p = Math.max(0, Number(price.value) || 0);
      const d = Math.round(p * Number(down.value) / 100);
      const loan = p - d;
      const n = Number(years.value) * 12;
      const r = (Number(rate.value) || 0) / 100 / 12;
      const emi = loan <= 0 ? 0 : (r === 0 ? loan / n : (loan * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1));
      const totalPaid = emi * n;
      set('fDownPct', down.value + '%');
      set('emiValue', money(Math.round(emi)));
      set('emiDown', money(d));
      set('emiLoan', money(loan));
      set('emiInterest', money(Math.round(totalPaid - loan)));
      set('emiTotal', money(Math.round(totalPaid + d)));
      document.getElementById('emiBar').style.width = (totalPaid > 0 ? (loan / totalPaid) * 100 : 100) + '%';
    };
    [price, down, rate, years].forEach((el) => el.addEventListener('input', calc));
    calc();
  }

  function initAdmin() {
    const panel = adminPanel('ab_admin', async (headers) => {
      const [cars, inqs] = await Promise.all([api.get('/api/admin/cars', headers), api.get('/api/admin/inquiries', headers)]);
      document.getElementById('statsGrid').innerHTML = statCards([
        ['Total ads', cars.length], ['Active', cars.filter((c) => c.status === 'active').length],
        ['Sold', cars.filter((c) => c.status === 'sold').length], ['Inquiries', inqs.length],
      ]);
      document.getElementById('carsBody').innerHTML = cars.length ? cars.map((c) => `
        <tr>
          <td><strong>${esc(c.id)}</strong><br><span class="muted">${fmtDate(c.createdAt)}</span></td>
          <td><a href="/car?id=${encodeURIComponent(c.id)}">${esc(c.year + ' ' + title(c))}</a><br><span class="muted">${esc(c.city)}</span></td>
          <td>${pkr(c.price)}</td>
          <td>${esc(c.seller.name)}<br><span class="muted">${esc(c.seller.phone)}</span></td>
          <td>${c.status === 'active' ? '<span class="badge badge-green">Active</span>' : '<span class="badge badge-gray">Sold</span>'}</td>
          <td style="white-space:nowrap">
            <button class="btn btn-sm btn-light" data-toggle="${esc(c.id)}" data-next="${c.status === 'active' ? 'sold' : 'active'}">${c.status === 'active' ? 'Mark sold' : 'Re-activate'}</button>
            <button class="btn btn-sm btn-danger" data-delete="${esc(c.id)}">Delete</button>
          </td>
        </tr>`).join('') : '<tr><td colspan="6" class="empty">No ads.</td></tr>';
      document.getElementById('inqBody').innerHTML = inqs.length ? inqs.map((i) => `
        <tr><td>${fmtDate(i.createdAt)}</td><td>${esc(i.carTitle)}</td>
        <td>${esc(i.name)}<br><span class="muted">${esc(i.phone)}</span></td>
        <td>${i.offer ? pkr(i.offer) : '-'}</td><td>${esc(i.message)}</td></tr>`).join('')
        : '<tr><td colspan="5" class="empty">No inquiries yet.</td></tr>';
    });
    document.getElementById('carsBody').addEventListener('click', async (e) => {
      const tog = e.target.closest('[data-toggle]');
      const del = e.target.closest('[data-delete]');
      try {
        if (tog) {
          await api.patch('/api/admin/cars/' + encodeURIComponent(tog.dataset.toggle), { status: tog.dataset.next }, panel.headers());
          toast('Ad updated');
        } else if (del) {
          if (!window.confirm('Delete this ad permanently?')) return;
          await api.del('/api/admin/cars/' + encodeURIComponent(del.dataset.delete), panel.headers());
          toast('Ad deleted');
        } else return;
        panel.refresh();
      } catch (err) { toast(err.message, 'error'); }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const inits = { index: initHome, cars: initCars, car: initCar, compare: initCompare, sell: initSell, admin: initAdmin, finance: initFinance };
    const fn = inits[document.body.dataset.page];
    if (fn) fn();
  });
})();
