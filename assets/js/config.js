/* Hotel configuration. Edit this file to change contact details everywhere. */
window.ANDOVER = {
  name: 'The Andover Hotel',            // final name to be confirmed
  tagline: 'Hospitality, spa, dining and leisure in the heart of Enugu',
  address: 'No 23 Vosan Drive, Achi St, Independence Layout, Enugu, Nigeria',
  phones: ['+234 703 903 7507', '+234 913 253 8526'],
  email: 'info@andoverhotel-ng.com',
  instagram: 'theandover.hotel',
  whatsapp: { reception: '2347039037507', spa: '2348162625360' },
  // Exact pin from the hotel's Google Maps listing (Plus Code CGRP+4XF).
  geo: { lat: 6.4403, lng: 7.5374 },
  airportKm: 10,
  // Provisional distances by road, in km, to be replaced with measured figures. Edit here to change the home page.
  nearby: [
    { name: 'Michael Okpara Square', km: 3 },
    { name: 'Unity Park', km: 3 },
    { name: 'International Conference Centre', km: 4 },
    { name: 'Polo Park', km: 4 },
    { name: 'Nike Lake Resort', km: 14 },
    { name: 'Ngwo Pine Forest and Caves', km: 15 }
  ],
  airports: [
    { name: 'Akanu Ibiam International Airport, Enugu', km: 10, shuttle: 'Complimentary with reservation' }
  ],
  currency: '₦',
  award: 'Awarded Best Hotel in the East'   // awarding body and year to be supplied
};

/* Editable content defaults. Each list can be changed in the staff dashboard; saved changes replace these. */
window.ANDOVER.content = {
  amenities: [
    { name: 'Restaurant and pool bar', cat: 'dine', tag: 'Open 24 hours', tagOk: true, text: 'One menu for the restaurant, the pool bar and the main bar.', link: 'restaurant.html' },
    { name: 'Room dining', cat: 'dine', tag: 'Any hour', tagOk: true, text: 'Scan the code in your room and a waiter will call to confirm your order.', link: 'restaurant.html' },
    { name: 'Swimming pool', cat: 'well', tag: 'Complimentary for guests', tagOk: true, text: 'Relax by the pool, with the pool bar close by.', link: '' },
    { name: 'Gym', cat: 'well', tag: 'Open 24 hours', tagOk: true, text: 'Complimentary for room guests. Membership for the community.', link: 'gym.html' },
    { name: 'Spa and salon', cat: 'well', tag: 'By appointment', tagOk: false, text: 'Massage, facials, nails, hair and packages.', link: 'spa.html' },
    { name: 'Airport shuttle', cat: 'go', tag: 'Complimentary with reservation', tagOk: true, text: 'Collected from the airport, about 10 km away, at no charge.', link: '' },
    { name: 'Event hall and meeting rooms', cat: 'biz', tag: 'On enquiry', tagOk: false, text: 'Weddings, conferences and corporate meetings.', link: 'events.html' },
    { name: 'Wi-Fi', cat: 'stay', tag: 'To be confirmed', tagOk: false, text: 'Details to be confirmed by the hotel.', link: '' },
    { name: 'Parking and security', cat: 'stay', tag: 'To be confirmed', tagOk: false, text: 'Details to be confirmed by the hotel.', link: '' }
  ],
  halls: [
    { name: 'Event hall', capacity: '', text: 'For weddings, conferences and larger celebrations.', equipment: '', image: '' },
    { name: 'Meeting rooms', capacity: '', text: 'For boardroom sessions, interviews and small workshops.', equipment: '', image: '' }
  ],
  gymEquipment: [
    { name: 'Cardio machines', text: 'Details to be confirmed.' },
    { name: 'Free weights', text: 'Details to be confirmed.' },
    { name: 'Weight machines', text: 'Details to be confirmed.' },
    { name: 'Stretching area', text: 'Details to be confirmed.' }
  ],
  info: [
    { label: 'Check-in', text: 'To be confirmed' },
    { label: 'Check-out', text: 'To be confirmed' },
    { label: 'Wi-Fi', text: 'To be confirmed' },
    { label: 'Parking', text: 'To be confirmed' },
    { label: 'Security', text: 'To be confirmed' },
    { label: 'Cancellation', text: 'To be confirmed' }
  ],
  nearby: JSON.parse(JSON.stringify(window.ANDOVER.nearby)),
  airports: JSON.parse(JSON.stringify(window.ANDOVER.airports))
};
