import { photo } from './images';

/** Contact details come from the company's previous website; confirm them in Site settings. */
export const SETTINGS: Record<string, string> = {
  siteName: 'Green Vacations',
  tagline: 'Holidays, celebrations, business travel and charters',
  contactEmail: 'info@greenvacations.co',
  contactPhone: '+91 90303 05305',
  whatsapp: '919030305305',
  address: '26-35 Shop No. 7, #3-6-365/UG, Liberty Road, opposite Stanza Show Room, Himayatnagar, Hyderabad, Telangana 500029',
  businessHours: 'Monday to Friday, 9:00 AM to 8:00 PM IST',
  footerText: 'Green Vacations LLC plans holidays, destination events, corporate travel and private charters from Hyderabad.',
  showPrices: 'true',
  currencyCode: 'INR',
  announcementEnabled: 'false',
  announcementText: '',
  announcementUrl: '',
};

export const CATEGORIES: { name: string; description: string; image: string }[] = [
  { name: 'Honeymoon', description: 'Time for two, with better rooms and quieter days.', image: '1768611262511-7244714fc921' },
  { name: 'Family', description: 'Comfortable pacing and things every age can enjoy.', image: '1715936885835-397b8763d1af' },
  { name: 'Group Tours', description: 'Travel together with a coordinator taking care of the details.', image: '1578469645742-46cae010e5d4' },
  { name: 'Adventure', description: 'Treks, rides and days out on the water.', image: '1581793745862-99fde7fa73d2' },
  { name: 'Leisure', description: 'Unhurried sightseeing with room to breathe.', image: '1601571574713-349e4e867fa6' },
];

export const HERO_BANNERS = [
  {
    title: 'Travel planned around you', subtitle: 'Holidays in India and abroad, shaped to your dates, your people and your pace.',
    image: photo('1520631023082-a5fe1cf21c5f', 2400), ctaLabel: 'Explore holidays', ctaUrl: '/holidays',
  },
  {
    title: 'Slow water, green hills', subtitle: 'Kerala by road and houseboat, four ways.',
    image: photo('1593693411515-c20261bcad6e', 2400), ctaLabel: 'See Kerala', ctaUrl: '/destinations/kerala',
  },
  {
    title: 'Celebrate somewhere remarkable', subtitle: 'Destination weddings and private events with the travel built in.',
    image: photo('1768611261577-09f64ebec3db', 2400), ctaLabel: 'Plan an event', ctaUrl: '/events',
  },
];

export const PROMO_BANNERS = [
  {
    title: 'Not on the list? We will build it.', subtitle: 'Send your dates, group size and wish list for a tailor-made proposal.',
    image: photo('1533656338503-b22f63e96cd8', 2000), ctaLabel: 'Plan my trip', ctaUrl: '/plan-my-trip',
  },
];

/** Home page blocks, in order. All of them are editable, reorderable and can be switched off. */
export const HOME_SECTIONS: { type: string; title: string | null; subtitle: string | null; config: Record<string, unknown> }[] = [
  { type: 'hero', title: 'Hero', subtitle: null, config: {} },
  {
    type: 'services', title: 'Four ways we travel with you', subtitle: 'One team for the holiday, the celebration, the conference and the charter.',
    config: {
      eyebrow: 'What we do',
      items: [
        { title: 'Holidays', text: 'Domestic and international packages, honeymoons, family and group tours, or tailor-made.', imageUrl: photo('1643029891412-92f9a81a8c16', 900), url: '/holidays' },
        { title: 'Events', text: 'Destination weddings, private celebrations and company occasions.', imageUrl: photo('1733687050194-3fa9dc23467c', 900), url: '/events' },
        { title: 'MICE', text: 'Meetings, incentives, conferences, exhibitions and corporate travel.', imageUrl: photo('1540575467063-178a50c2df87', 900), url: '/mice' },
        { title: 'Charters', text: 'A whole aircraft, yacht, boat or coach for your group.', imageUrl: photo('1567899378494-47b22a2ae96a', 900), url: '/charters' },
      ],
    },
  },
  { type: 'featured_destinations', title: 'Where will you go?', subtitle: 'Each destination has four starting itineraries.', config: { eyebrow: 'Destinations', limit: 6, ctaLabel: 'All destinations', ctaUrl: '/destinations' } },
  { type: 'featured_products', title: 'Journeys to start from', subtitle: 'Take one as it is, or change anything about it.', config: { eyebrow: 'Holiday packages', limit: 4, ctaLabel: 'All holidays', ctaUrl: '/holidays' } },
  { type: 'events_spotlight', title: 'Weddings and celebrations', subtitle: 'We look after venues, rooms, guest travel and the run of the day.', config: { eyebrow: 'Events', limit: 3, ctaLabel: 'Explore events', ctaUrl: '/events' } },
  { type: 'mice_spotlight', title: 'Business travel that runs to time', subtitle: 'Meetings, incentives, conferences and exhibitions.', config: { eyebrow: 'MICE', limit: 4, ctaLabel: 'Explore MICE', ctaUrl: '/mice' } },
  { type: 'charters_spotlight', title: 'Charter the whole vehicle', subtitle: 'Your route, your timing, your guests only.', config: { eyebrow: 'Charters', limit: 4, ctaLabel: 'Explore charters', ctaUrl: '/charters' } },
  { type: 'promo_banner', title: 'Promotion', subtitle: null, config: {} },
  {
    type: 'how_it_works', title: 'From first message to take-off', subtitle: null,
    config: {
      eyebrow: 'How it works',
      items: [
        { title: 'Tell us the outline', text: 'Send an enquiry or a booking request. You receive a reference number.' },
        { title: 'Get a proposal', text: 'We come back with an itinerary and an itemised quotation.' },
        { title: 'Shape it', text: 'Change hotels, days or pace until it fits.' },
        { title: 'Confirm', text: 'Nothing is booked or charged until you approve it and we confirm in writing.' },
      ],
    },
  },
  // Stays hidden on the website until an administrator features an approved review.
  { type: 'testimonials', title: 'From our travellers', subtitle: null, config: { limit: 3 } },
  { type: 'gallery_preview', title: 'In pictures', subtitle: null, config: { eyebrow: 'Gallery', limit: 8, ctaLabel: 'Open the gallery', ctaUrl: '/gallery' } },
  { type: 'cta', title: 'Have a trip in mind?', subtitle: 'Tell us about it and we will take it from there.', config: { ctaLabel: 'Plan my trip', ctaUrl: '/plan-my-trip', imageUrl: photo('1658815366134-a5e628c8cc0e', 2000) } },
];

export const MENUS: { location: 'header' | 'footer'; label: string; url: string }[] = [
  { location: 'header', label: 'Holidays', url: '/holidays' },
  { location: 'header', label: 'Destinations', url: '/destinations' },
  { location: 'header', label: 'Events', url: '/events' },
  { location: 'header', label: 'MICE', url: '/mice' },
  { location: 'header', label: 'Charters', url: '/charters' },
  { location: 'header', label: 'Gallery', url: '/gallery' },
  { location: 'header', label: 'About', url: '/about' },
  { location: 'header', label: 'Contact', url: '/contact' },
  { location: 'footer', label: 'Tailor-made trips', url: '/plan-my-trip' },
  { location: 'footer', label: 'Offers', url: '/offers' },
  { location: 'footer', label: 'About us', url: '/about' },
  { location: 'footer', label: 'Contact us', url: '/contact' },
  { location: 'footer', label: 'Privacy Policy', url: '/privacy-policy' },
  { location: 'footer', label: 'Terms and Conditions', url: '/terms' },
];

export const GALLERY_CATEGORIES = ['Destinations', 'Weddings and Celebrations', 'Corporate and MICE', 'Charters'] as const;

type Shape = 'landscape' | 'portrait' | 'square';
export const EVENT_GALLERY: { category: (typeof GALLERY_CATEGORIES)[number]; title: string; image: string; shape: Shape }[] = [
  { category: 'Weddings and Celebrations', title: 'Floral arch by the sea', image: '1763129636673-df7c37cf251d', shape: 'landscape' },
  { category: 'Weddings and Celebrations', title: 'Vows under a floral canopy', image: '1587271636175-90d58cdad458', shape: 'portrait' },
  { category: 'Weddings and Celebrations', title: 'Reception under drapes', image: '1772127822525-7eda37383b9f', shape: 'square' },
  { category: 'Weddings and Celebrations', title: 'Long-table dinner', image: '1536392706976-e486e2ba97af', shape: 'landscape' },
  { category: 'Weddings and Celebrations', title: 'Sunset on the sand', image: '1768611261570-6b7b79b3d649', shape: 'portrait' },
  { category: 'Corporate and MICE', title: 'Keynote session', image: '1762968269894-1d7e1ce8894e', shape: 'landscape' },
  { category: 'Corporate and MICE', title: 'Round-table conference room', image: '1511578314322-379afb476865', shape: 'square' },
  { category: 'Corporate and MICE', title: 'Exhibition floor', image: '1775314054195-85f31de0c944', shape: 'landscape' },
  { category: 'Charters', title: 'Private jet on the apron', image: '1684838200815-36eef38f353c', shape: 'landscape' },
  { category: 'Charters', title: 'Cabin interior', image: '1768346564233-d71f37bd19b6', shape: 'square' },
  { category: 'Charters', title: 'Yacht in a quiet bay', image: '1781872324499-e51350ed640e', shape: 'portrait' },
  { category: 'Charters', title: 'Coach on a mountain road', image: '1544620347-c4fd4a3d5957', shape: 'landscape' },
];

export const SHOWCASE: { module: 'events' | 'mice' | 'charters'; service: string; title: string; image: string }[] = [
  { module: 'events', service: 'Destination Weddings', title: 'Beach ceremony', image: '1768611262966-7e64055feb5a' },
  { module: 'events', service: 'Destination Weddings', title: 'Mandap in a ballroom', image: '1587271407850-8d438ca9fdf2' },
  { module: 'events', service: 'Private Celebrations', title: 'Candle-lit table', image: '1767441358087-e789114a61c8' },
  { module: 'events', service: 'Corporate Events', title: 'Formal dinner', image: '1519167758481-83f550bb49b3' },
  { module: 'mice', service: 'Conferences', title: 'Delegates in session', image: '1523580494863-6f3031224c94' },
  { module: 'mice', service: 'Meetings', title: 'Team workshop', image: '1542744173-8e7e53415bb0' },
  { module: 'mice', service: 'Exhibitions', title: 'Trade hall', image: '1775314054195-85f31de0c944' },
  { module: 'charters', service: 'Private Aircraft Charter', title: 'Jet cabin', image: '1625513123245-fcb02d69ad12' },
  { module: 'charters', service: 'Yacht Charter', title: 'Under way', image: '1763877320106-803a588a0e72' },
  { module: 'charters', service: 'Boat Charter', title: 'Island run', image: '1779772088643-33c556274ae7' },
  { module: 'charters', service: 'Bus and Coach Charter', title: 'Seats for the whole party', image: '1778911276681-6fc6d31832f9' },
];
