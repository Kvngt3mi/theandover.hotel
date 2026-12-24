/* Sample content so the demo is not empty. Every price, number and description here is a PLACEHOLDER
   until the hotel supplies the real figures. */
window.AndoverSeed = function () {
  var S = window.Store;
  if (S.seeded()) return;
  S.replace('rooms', [
    { id: 'standard', name: 'Standard Room', count: 8, tag: 'Comfort', rate: null, sleeps: 2, bed: 'Queen bed', size: null,
      blurb: 'A calm, well-appointed room for the independent traveller.',
      features: ['Air conditioning', 'Wi-Fi', 'Flat-screen TV', 'En-suite bathroom', 'Work desk'] },
    { id: 'deluxe', name: 'Deluxe Room', count: null, tag: 'Most popular', rate: null, sleeps: 2, bed: 'King bed', size: null,
      blurb: 'More space, finer finishes and a refined sitting area.',
      features: ['Air conditioning', 'Wi-Fi', 'Smart TV', 'Mini fridge', 'Sitting area', 'Rain shower'] },
    { id: 'super-deluxe', name: 'Super Deluxe Room', count: null, tag: 'Elevated', rate: null, sleeps: 3, bed: 'King bed', size: null,
      blurb: 'Generous proportions with premium bedding and added privacy.',
      features: ['Air conditioning', 'Wi-Fi', 'Smart TV', 'Mini bar', 'Lounge area', 'Bathtub'] },
    { id: 'executive', name: 'Executive Room', count: null, tag: 'Business', rate: null, sleeps: 2, bed: 'King bed', size: null,
      blurb: 'Designed for the discerning business guest, with a full work setting.',
      features: ['Executive work desk', 'Wi-Fi', 'Smart TV', 'Mini bar', 'Lounge seating', 'Priority service'] },
    { id: 'connecting', name: 'Connecting Rooms', count: 4, tag: 'Family', rate: null, sleeps: 4, bed: '2 rooms, interlinked', size: null,
      blurb: 'Two rooms joined by an internal door, ideal for families and groups.',
      features: ['Interlinked rooms', 'Wi-Fi', 'Two bathrooms', 'Air conditioning', 'Flexible bedding'] },
    { id: 'odogwu', name: 'Odogwu Suite', count: 2, tag: 'Signature', rate: null, sleeps: 3, bed: 'King bed', size: null,
      blurb: 'Our signature suite: a private living room, bedroom and the finest finishes.',
      features: ['Separate living room', 'Wi-Fi', 'Smart TV', 'Mini bar', 'Bathtub and rain shower', 'Butler on request'] }
  ]);
  /* Menu: sections and items. Prices and descriptions are SAMPLES until the restaurant supplies the real menu.
     Everything here can be added, edited, re-ordered or removed from the staff dashboard (Menu), including photos. */
  var MENU = {
 "Food": [
  {
   "id": "cold-starters",
   "name": "Cold starters",
   "items": [
    [
     "Prawn Cocktail",
     7500,
     "Chilled king prawns, crisp lettuce and Marie Rose sauce, with lemon."
    ],
    [
     "Chicken Caesar Salad",
     6500,
     "Romaine, grilled chicken, parmesan, croutons and classic Caesar dressing."
    ],
    [
     "Garden Salad",
     4500,
     "Fresh seasonal vegetables with a light vinaigrette."
    ]
   ]
  },
  {
   "id": "soups",
   "name": "Soups",
   "items": [
    [
     "Ofe Onugbu",
     9500,
     "Bitterleaf soup with assorted meat and stockfish. Served with a swallow of your choice."
    ],
    [
     "Egusi Soup",
     9000,
     "Melon seed soup with leafy greens and assorted meat. Served with a swallow of your choice."
    ],
    [
     "Catfish Pepper Soup",
     8500,
     "Fresh catfish in a hot, aromatic pepper soup with native spices."
    ]
   ]
  },
  {
   "id": "nigerian-delicacies",
   "name": "Nigerian delicacies",
   "items": [
    [
     "Party Jollof Rice",
     8500,
     "Smoky tomato rice served with grilled chicken and fried plantain."
    ],
    [
     "Ofada Rice and Ayamase",
     9500,
     "Local ofada rice with the green pepper stew, assorted meat and egg."
    ],
    [
     "Abacha and Ugba",
     7000,
     "Shredded cassava with oil bean, garden egg leaves, crayfish and dried fish."
    ],
    [
     "Nkwobi",
     9000,
     "Spiced cow foot in a rich palm oil sauce, with utazi leaf."
    ]
   ]
  },
  {
   "id": "continental",
   "name": "Continental dishes",
   "items": [
    [
     "Club Sandwich",
     7000,
     "Toasted bread layered with chicken, egg, bacon and tomato. Served with fries."
    ],
    [
     "Grilled Chicken Breast",
     10500,
     "Herb-marinated chicken breast with seasonal vegetables and a choice of sauce."
    ],
    [
     "Classic Beef Burger",
     8500,
     "Grilled beef patty, cheese, lettuce and tomato in a toasted bun, with fries."
    ],
    [
     "Spaghetti Bolognese",
     8000,
     "Spaghetti with a slow-cooked beef and tomato ragu, finished with parmesan."
    ]
   ]
  },
  {
   "id": "proteins",
   "name": "Proteins",
   "items": [
    [
     "Peppered Catfish",
     12000,
     "Fresh catfish in a rich pepper sauce, served with yam or rice."
    ],
    [
     "Grilled Tilapia",
     11000,
     "Whole tilapia marinated in local spices and grilled over charcoal."
    ],
    [
     "Suya Platter",
     6000,
     "Spiced beef skewers with sliced onions, tomato and yaji."
    ]
   ]
  },
  {
   "id": "extras",
   "name": "Extras and add-ons",
   "items": [
    [
     "Fried Plantain",
     2000,
     "A portion of golden ripe plantain."
    ],
    [
     "Pounded Yam",
     2500,
     "A smooth, freshly pounded portion to go with any soup."
    ],
    [
     "French Fries",
     2500,
     "Crisp, golden and lightly salted."
    ]
   ]
  }
 ],
 "Drinks": [
  {
   "id": "beer-soft",
   "name": "Beer and soft drinks",
   "items": [
    [
     "Star Lager",
     1800,
     "Chilled 60cl bottle."
    ],
    [
     "Heineken",
     2500,
     "Chilled 33cl bottle."
    ],
    [
     "Guinness Foreign Extra",
     2200,
     "Bold, full-bodied stout, served cold."
    ],
    [
     "Assorted Soft Drinks",
     1000,
     "Cola, orange or lemon-lime, served chilled."
    ],
    [
     "Bottled Water",
     800,
     "75cl still water, chilled."
    ]
   ]
  },
  {
   "id": "bitters",
   "name": "Bitters",
   "items": [
    [
     "Orijin Bitters",
     2000,
     "Herbal bitters, served as a shot or over ice."
    ],
    [
     "Campari and Soda",
     4000,
     "Italian bitter aperitif with soda, orange slice and ice."
    ]
   ]
  },
  {
   "id": "cognac",
   "name": "Cognac",
   "items": [
    [
     "Hennessy VS",
     9000,
     "A bright, fruity cognac with notes of oak and vanilla. Per shot."
    ],
    [
     "Rémy Martin VSOP",
     12000,
     "Smooth and aromatic, with dried fruit and a hint of spice. Per shot."
    ],
    [
     "Martell VS",
     8500,
     "A lively cognac with fresh fruit and a soft finish. Per shot."
    ]
   ]
  },
  {
   "id": "whiskey",
   "name": "Whiskey",
   "items": [
    [
     "Johnnie Walker Black Label",
     8000,
     "A rich, smoky blended Scotch with a long finish. Per shot."
    ],
    [
     "Jameson",
     6500,
     "Smooth, triple-distilled Irish whiskey. Per shot."
    ],
    [
     "Jack Daniel’s",
     6500,
     "Charcoal-mellowed Tennessee whiskey with caramel notes. Per shot."
    ]
   ]
  },
  {
   "id": "wine",
   "name": "Wine",
   "items": [
    [
     "House Red (glass)",
     4500,
     "A smooth, medium-bodied red wine."
    ],
    [
     "House White (glass)",
     4500,
     "A crisp, refreshing white wine."
    ],
    [
     "Sparkling Wine (bottle)",
     30000,
     "A bottle of chilled sparkling wine, ideal for celebrations."
    ]
   ]
  },
  {
   "id": "cocktails",
   "name": "Cocktails",
   "items": [
    [
     "Chapman",
     3000,
     "The Nigerian classic: citrus, grenadine and bitters over ice, with cucumber."
    ],
    [
     "Mojito",
     5000,
     "White rum, fresh mint, lime and soda over crushed ice."
    ]
   ]
  },
  {
   "id": "smoothies",
   "name": "Smoothies",
   "items": [
    [
     "Tropical Smoothie",
     3500,
     "Pineapple, mango and banana. Ready in up to 5 minutes."
    ],
    [
     "Green Detox Smoothie",
     3500,
     "Apple, cucumber, spinach and ginger. Ready in up to 5 minutes."
    ]
   ]
  }
 ]
};
  var secs = [], items = [];
  Object.keys(MENU).forEach(function (g) {
    MENU[g].forEach(function (s) {
      secs.push({ id: s.id, group: g, name: s.name });
      s.items.forEach(function (it) { items.push({ id: S.uid(), group: g, section: s.id, name: it[0], price: it[1], desc: it[2], kind: s.id === 'smoothies' ? 'smoothie' : g === 'Drinks' ? 'drink' : 'meal', available: true, image: '', from: (({ 'Suya Platter': ['16:00', '03:00'], 'Nkwobi': ['12:00', '23:00'] })[it[0]] || [])[0] || '', to: (({ 'Suya Platter': ['16:00', '03:00'], 'Nkwobi': ['12:00', '23:00'] })[it[0]] || [])[1] || '' }); });
    });
  });
  S.replace('sections', secs);
  S.replace('menu', items);

  /* Sample history so Analytics and the Inbox have something to show. Flagged demo:true and hidden from the live order board. */
  var seedN = 7, rnd = function () { seedN = (seedN * 9301 + 49297) % 233280; return seedN / 233280; };
  var HOURS = [9, 10, 12, 12, 13, 13, 14, 15, 17, 18, 19, 19, 20, 20, 21, 22, 23, 1], demoOrders = [], dn = 0;
  for (var dd = 14; dd >= 0; dd--) {
    var cnt = (dd === 0 ? 4 : 4 + Math.floor(rnd() * 6)) + (((new Date(Date.now() - dd * 864e5).getDay()) % 6 === 5) ? 3 : 0);
    for (var q = 0; q < cnt; q++) {
      var nl = 1 + Math.floor(rnd() * 3), lines = [], tot = 0;
      for (var l = 0; l < nl; l++) { var it = items[Math.floor(rnd() * items.length)], qty = 1 + Math.floor(rnd() * 2); lines.push({ name: it.name, price: it.price, qty: qty }); tot += it.price * qty; }
      var at = new Date(Date.now() - dd * 864e5); at.setHours(HOURS[Math.floor(rnd() * HOURS.length)], Math.floor(rnd() * 60), 0, 0); if (dd === 0 && at > new Date()) at = new Date(Date.now() - (30 + q * 40) * 6e4);
      var acc = new Date(+at + (1 + Math.floor(rnd() * 8)) * 6e4), srv = new Date(+acc + (15 + Math.floor(rnd() * 35)) * 6e4), canc = rnd() < 0.06;
      dn++; demoOrders.push({ id: 'demo-o' + dn, demo: true, ref: 'AND-D-' + String(dn).padStart(4, '0'), team: 'restaurant', status: canc ? 'Cancelled' : 'Served', loc: (rnd() < 0.3 ? 'Room ' + (101 + Math.floor(rnd() * 40)) : 'Table ' + (1 + Math.floor(rnd() * 14))), name: 'Sample guest', phone: '', notes: '', lines: lines, total: tot, createdAt: at.toISOString(), history: [{ s: 'New', at: at.toISOString() }, { s: 'Accepted', at: acc.toISOString() }, { s: 'Served', at: srv.toISOString() }] });
    }
  }
  S.replace('orders', demoOrders);
  var nowIso = function (m) { return new Date(Date.now() - m * 6e4).toISOString(); };
  S.replace('chats', [
    { id: 'demo-c1', name: 'Mrs Okafor', loc: 'Room 204', unreadStaff: 1, unreadGuest: 0, updatedAt: nowIso(4), createdAt: nowIso(40), msgs: [
      { id: 'm1', from: 'system', by: '', text: 'Order received. A waiter will call you to confirm.', at: nowIso(38) },
      { id: 'm2', from: 'staff', by: 'Restaurant', text: 'Good evening. Your order is being prepared.', at: nowIso(30) },
      { id: 'm3', from: 'guest', by: '', text: 'Thank you. How long for the jollof rice? We have been waiting a while.', at: nowIso(4) }] },
    { id: 'demo-c2', name: 'Emeka', loc: 'Table 5', unreadStaff: 0, unreadGuest: 0, updatedAt: nowIso(95), createdAt: nowIso(120), msgs: [
      { id: 'm4', from: 'guest', by: '', text: 'Please can we get extra ice with the drinks?', at: nowIso(100) },
      { id: 'm5', from: 'staff', by: 'Restaurant', text: 'Of course, it is on its way.', at: nowIso(95) }] }]);
  S.replace('catalogue', [
    { id: 'c-standard', name: 'Standard room (1 night)', price: 70000 },
    { id: 'c-deluxe', name: 'Deluxe room (1 night)', price: 150000 },
    { id: 'c-superdeluxe', name: 'Super Deluxe room (1 night)', price: 190000 },
    { id: 'c-executive', name: 'Executive room (1 night)', price: 220000 },
    { id: 'c-odogwu', name: 'Odogwu Suite (1 night)', price: 400000 },
    { id: 'c-buffet', name: 'Buffet (per person)', price: 15000 },
    { id: 'c-wine', name: 'Bottle of wine', price: 30000 },
    { id: 'c-massage', name: 'Massage (60 min)', price: 45000 },
    { id: 'c-breakfast', name: 'Breakfast for two', price: 12000 },
    { id: 'c-dinner', name: 'Candlelit dinner for two', price: 40000 }
  ]);
  var t = S.today(), plus = function (d) { var x = new Date(); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10); };
  S.replace('packages', [
    { id: 'p-easter', name: 'Easter Family Package', season: 'Easter',
      description: 'A relaxed family celebration: a Deluxe room, a festive buffet for five, a bottle of wine and a restorative massage.',
      items: [{ name: 'Deluxe room (1 night)', price: 150000, qty: 1 }, { name: 'Buffet (per person)', price: 15000, qty: 5 }, { name: 'Bottle of wine', price: 30000, qty: 1 }, { name: 'Massage (60 min)', price: 45000, qty: 1 }],
      rack: 300000, discountMode: 'final', discountValue: 280000, price: 280000, saving: 20000, start: t, end: plus(60), status: 'live' },
    { id: 'p-valentine', name: 'Valentine Escape', season: 'Valentine',
      description: 'An intimate evening for two: Super Deluxe room, candlelit dinner and breakfast in bed.',
      items: [{ name: 'Super Deluxe room (1 night)', price: 190000, qty: 1 }, { name: 'Candlelit dinner for two', price: 40000, qty: 1 }, { name: 'Breakfast for two', price: 12000, qty: 1 }],
      rack: 242000, discountMode: 'percent', discountValue: 10, price: 217800, saving: 24200, start: plus(70), end: plus(90), status: 'draft' }
  ]);
  S.replace('settings', {});
  S.markSeeded();
};
window.AndoverSeed();
