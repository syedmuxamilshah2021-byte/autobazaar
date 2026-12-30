const { createApp, start } = require('./lib/server-base');
const { db, save, id } = require('./lib/db');
const { clean, missing, isPhone, adminOnly, mountContact } = require('./lib/util');

const app = createApp();
const MAKES = ['Toyota', 'Honda', 'Suzuki', 'Kia', 'Hyundai', 'Changan', 'MG', 'Nissan', 'Daihatsu', 'Mercedes', 'BMW', 'Audi', 'Volkswagen', 'Fiat', 'Opel', 'Jeep', 'Other'];
const CITIES = ['Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'Quetta', 'Hyderabad', 'Sialkot'];
const FUELS = ['Petrol', 'Diesel', 'Hybrid', 'Electric', 'CNG'];
const TRANS = ['Automatic', 'Manual'];
const DEFAULT_IMAGE = '1574023240744-64c47c8c0676'; // used until the seller's photos are reviewed

const active = () => db().cars.filter((c) => c.status === 'active');

app.get('/api/meta', (req, res) => {
  const cars = active();
  res.json({
    makes: MAKES, cities: CITIES, fuels: FUELS, transmissions: TRANS,
    stats: { listed: cars.length, sold: db().cars.filter((c) => c.status === 'sold').length, cities: new Set(cars.map((c) => c.city)).size },
  });
});

app.get('/api/cars', (req, res) => {
  const q = req.query;
  let cars = active();
  if (q.make) cars = cars.filter((c) => c.make === q.make);
  if (q.city) cars = cars.filter((c) => c.city === q.city);
  if (q.transmission) cars = cars.filter((c) => c.transmission === q.transmission);
  if (q.minPrice) cars = cars.filter((c) => c.price >= Number(q.minPrice));
  if (q.maxPrice) cars = cars.filter((c) => c.price <= Number(q.maxPrice));
  if (q.minYear) cars = cars.filter((c) => c.year >= Number(q.minYear));
  if (q.featured === 'true') cars = cars.filter((c) => c.featured);
  if (q.ids) {
    const ids = String(q.ids).split(',');
    cars = db().cars.filter((c) => ids.includes(c.id));
  }
  if (q.q) {
    const s = String(q.q).toLowerCase();
    cars = cars.filter((c) => `${c.make} ${c.model} ${c.color} ${c.city} ${c.year}`.toLowerCase().includes(s));
  }
  const sorts = {
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    'year-desc': (a, b) => b.year - a.year,
    'mileage-asc': (a, b) => a.mileage - b.mileage,
  };
  cars = cars.slice().sort(sorts[q.sort] || sorts.newest);
  res.json(cars);
});

app.get('/api/cars/:id', (req, res) => {
  const car = db().cars.find((c) => c.id === req.params.id);
  if (!car) return res.status(404).json({ error: 'Car not found' });
  res.json(car);
});

app.post('/api/cars', (req, res) => {
  const b = req.body || {};
  const err = missing(b, ['make', 'model', 'year', 'price', 'mileage', 'city', 'fuel', 'transmission', 'sellerName', 'sellerPhone']);
  if (err) return res.status(400).json({ error: err });
  if (!MAKES.includes(b.make)) return res.status(400).json({ error: 'Please choose a valid make' });
  if (!CITIES.includes(b.city)) return res.status(400).json({ error: 'Please choose a valid city' });
  if (!FUELS.includes(b.fuel) || !TRANS.includes(b.transmission)) return res.status(400).json({ error: 'Invalid fuel or transmission' });
  const year = Number(b.year), price = Number(b.price), mileage = Number(b.mileage);
  const thisYear = new Date().getFullYear();
  if (!(Number.isInteger(year) && year >= 1980 && year <= thisYear + 1)) return res.status(400).json({ error: `Year must be between 1980 and ${thisYear + 1}` });
  if (!(price >= 100000 && price <= 200000000)) return res.status(400).json({ error: 'Price must be between Rs 100,000 and Rs 200,000,000' });
  if (!(mileage >= 0 && mileage <= 1000000)) return res.status(400).json({ error: 'Please enter a valid mileage' });
  if (!isPhone(b.sellerPhone)) return res.status(400).json({ error: 'Please enter a valid phone number' });

  const car = {
    id: id('AB'),
    make: b.make,
    model: clean(b.model, 60),
    year, price: Math.round(price), mileage: Math.round(mileage),
    city: b.city, fuel: b.fuel, transmission: b.transmission,
    color: clean(b.color, 30) || 'Not specified',
    engine: clean(b.engine, 20),
    image: DEFAULT_IMAGE,
    description: clean(b.description, 1000),
    seller: { name: clean(b.sellerName, 60), phone: clean(b.sellerPhone, 20) },
    featured: false,
    status: 'active',
    createdAt: new Date().toISOString(),
  };
  db().cars.unshift(car);
  save();
  res.status(201).json(car);
});

app.post('/api/cars/:id/inquiries', (req, res) => {
  const car = db().cars.find((c) => c.id === req.params.id);
  if (!car) return res.status(404).json({ error: 'Car not found' });
  if (car.status !== 'active') return res.status(400).json({ error: 'This car is no longer available' });
  const b = req.body || {};
  const err = missing(b, ['name', 'phone', 'message']);
  if (err) return res.status(400).json({ error: err });
  if (!isPhone(b.phone)) return res.status(400).json({ error: 'Please enter a valid phone number' });
  const inq = {
    id: id('INQ'), carId: car.id, carTitle: `${car.year} ${car.make} ${car.model}`,
    name: clean(b.name, 60), phone: clean(b.phone, 20), message: clean(b.message, 1000),
    offer: Number(b.offer) > 0 ? Math.round(Number(b.offer)) : null,
    createdAt: new Date().toISOString(),
  };
  db().inquiries.unshift(inq);
  save();
  res.status(201).json({ ok: true, id: inq.id });
});

app.get('/api/admin/cars', adminOnly, (req, res) => res.json(db().cars));
app.get('/api/admin/inquiries', adminOnly, (req, res) => res.json(db().inquiries));

app.patch('/api/admin/cars/:id', adminOnly, (req, res) => {
  const car = db().cars.find((c) => c.id === req.params.id);
  if (!car) return res.status(404).json({ error: 'Car not found' });
  const b = req.body || {};
  if (b.status !== undefined) {
    if (!['active', 'sold'].includes(b.status)) return res.status(400).json({ error: 'Invalid status' });
    car.status = b.status;
  }
  if (b.featured !== undefined) car.featured = Boolean(b.featured);
  save();
  res.json(car);
});

app.delete('/api/admin/cars/:id', adminOnly, (req, res) => {
  const data = db();
  const before = data.cars.length;
  data.cars = data.cars.filter((c) => c.id !== req.params.id);
  if (data.cars.length === before) return res.status(404).json({ error: 'Car not found' });
  save();
  res.json({ ok: true });
});

mountContact(app);
start(app, 'AutoBazaar');
