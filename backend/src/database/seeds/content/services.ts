/** Events, MICE and Charter services. Copy describes what can be requested, without performance claims. */
export interface ServiceSeed {
  module: 'events' | 'mice' | 'charters';
  name: string;
  tagline: string;
  short: string;
  description: string;
  highlights: string[];
  image: string;
  featured?: boolean;
}

export const SERVICES: ServiceSeed[] = [
  {
    module: 'events', name: 'Destination Weddings', featured: true, image: '1733687050194-3fa9dc23467c',
    tagline: 'Palace courtyards, beachfronts and hill lawns',
    short: 'Venue shortlists, guest travel, rooms, décor and ceremony logistics for weddings away from home.',
    description: 'Tell us the season, guest count and the kind of setting you have in mind. We propose venues, hold room blocks, plan guest arrivals and coordinate local vendors so that both families can simply attend.\n\nEvery proposal is itemised, so you can see what each choice costs before committing.',
    highlights: ['Venue shortlisting and site visits', 'Guest flights and room blocks', 'Décor, catering and entertainment coordination', 'Arrival desk and local transport', 'Day-of schedule management'],
  },
  {
    module: 'events', name: 'Private Celebrations', featured: true, image: '1536392706976-e486e2ba97af',
    tagline: 'Anniversaries, milestone birthdays and reunions',
    short: 'Small or large gatherings planned around the people being celebrated.',
    description: 'From a long-table dinner for twenty to a three-day family reunion, we arrange the stay, the venue and the moments in between.',
    highlights: ['Venue and villa bookings', 'Menu planning', 'Photography and music', 'Group activities', 'Guest coordination'],
  },
  {
    module: 'events', name: 'Corporate Events', featured: true, image: '1768508950790-3bbdfe3973c1',
    tagline: 'Launches, annual days and client evenings',
    short: 'Production, venue and guest management for company occasions.',
    description: 'Share the purpose of the event and who should be in the room. We handle venue, staging, hospitality and the run sheet.',
    highlights: ['Venue sourcing', 'Stage, sound and lighting suppliers', 'Invitations and registration', 'Catering', 'On-site coordination'],
  },
  {
    module: 'events', name: 'Special Occasions', image: '1562050344-f7ad946cee35',
    tagline: 'Proposals, vow renewals and surprises',
    short: 'Discreet planning for moments that only happen once.',
    description: 'A proposal on a private deck or a vow renewal in the hills: describe the idea and we work out how to make it happen.',
    highlights: ['Private settings', 'Florals and styling', 'Photographer', 'Transfers', 'Weather back-up plan'],
  },
  {
    module: 'mice', name: 'Meetings', featured: true, image: '1517048676732-d65bc937f952',
    tagline: 'Board meetings and offsites',
    short: 'Meeting rooms, stays and transfers for leadership and team offsites.',
    description: 'We match the venue to the agenda: a quiet boardroom for planning sessions, or a resort with breakout space for a whole department.',
    highlights: ['Venue and room blocks', 'AV requirements', 'Meals and breaks', 'Airport transfers', 'Single point of contact'],
  },
  {
    module: 'mice', name: 'Incentive Travel', featured: true, image: '1622675363311-3e1904dc1885',
    tagline: 'Reward trips your team talks about',
    short: 'Group journeys for sales teams, partners and high performers.',
    description: 'Set the budget per head and the qualifying group size. We propose destinations, build the programme and manage visas and travel.',
    highlights: ['Destination options by budget', 'Group air and visa coordination', 'Gala evening', 'Team experiences', 'Travel kits on request'],
  },
  {
    module: 'mice', name: 'Conferences', featured: true, image: '1540575467063-178a50c2df87',
    tagline: 'Delegate travel to closing session',
    short: 'Venue, registration, accommodation and transport for multi-day conferences.',
    description: 'We take on the operational side of a conference so your team can concentrate on the programme and speakers.',
    highlights: ['Venue negotiation', 'Delegate registration', 'Speaker travel', 'Signage and badges', 'Shuttle scheduling'],
  },
  {
    module: 'mice', name: 'Exhibitions', image: '1775314054195-85f31de0c944',
    tagline: 'Trade-show travel and stand logistics',
    short: 'Travel, stays and coordination for exhibitors and visiting delegations.',
    description: 'Attending a fair at home or abroad? We organise the delegation and help coordinate stand fabrication and freight partners.',
    highlights: ['Delegation travel', 'Hotels near the venue', 'Stand and freight partners', 'Interpreter on request', 'City programme'],
  },
  {
    module: 'mice', name: 'Corporate Travel Management', image: '1521737604893-d14cc237f11d',
    tagline: 'Flights, hotels and visas for your people',
    short: 'Ongoing arrangements for business travel, handled by one team.',
    description: 'Give your travellers one place to ask. We arrange bookings against your travel policy and keep itineraries in one thread.',
    highlights: ['Flight and hotel booking', 'Visa assistance', 'Travel insurance on request', 'Itinerary changes', 'Consolidated billing by agreement'],
  },
  {
    module: 'charters', name: 'Private Aircraft Charter', featured: true, image: '1474302770737-173ee21bab63',
    tagline: 'The whole aircraft, on your schedule',
    short: 'Jets, turboprops and helicopters for groups and time-critical journeys.',
    description: 'Charters are arranged with licensed operators and depend on aircraft availability, permissions and weather. Share your route, date and passenger count for options and a quotation.',
    highlights: ['Jet, turboprop and helicopter options', 'Route and permission checks', 'Catering requests', 'Ground transfers', 'Quotation before commitment'],
  },
  {
    module: 'charters', name: 'Yacht Charter', featured: true, image: '1567899378494-47b22a2ae96a',
    tagline: 'Crewed yachts by the day or week',
    short: 'Private cruising with crew for couples, families and small groups.',
    description: 'Choose the coastline and dates. We return vessel options with crew, capacity and what is included, from operators licensed for those waters.',
    highlights: ['Crewed motor and sailing yachts', 'Day or multi-day hire', 'Route suggestions', 'Onboard catering', 'Safety briefing by operator'],
  },
  {
    module: 'charters', name: 'Boat Charter', featured: true, image: '1552160757-52790c6f4faf',
    tagline: 'Houseboats, speedboats and river craft',
    short: 'Exclusive boats for backwaters, islands and sunset cruises.',
    description: 'From a Kerala houseboat for one family to speedboats for island hopping, hire the whole boat for your party.',
    highlights: ['Houseboats and speedboats', 'Private sunset cruises', 'Life jackets and operator crew', 'Meals on request', 'Jetty transfers'],
  },
  {
    module: 'charters', name: 'Bus and Coach Charter', featured: true, image: '1570125909232-eb263c188f7e',
    tagline: 'Coaches and tempo travellers with drivers',
    short: 'Whole-vehicle hire for weddings, offsites, pilgrimages and school groups.',
    description: 'Tell us the group size, luggage and route. We propose vehicles with drivers and a clear rate covering fuel, tolls and waiting time.',
    highlights: ['12 to 50 seat vehicles', 'Point-to-point or multi-day', 'Driver and permits', 'Luggage planning', 'Itemised quotation'],
  },
  {
    module: 'charters', name: 'Group Transportation', image: '1759473434576-bcf2b4c01916',
    tagline: 'Many vehicles, one movement plan',
    short: 'Coordinated airport, hotel and venue transfers for large groups.',
    description: 'For conferences and weddings where hundreds of guests arrive at different times, we build and run the transfer schedule.',
    highlights: ['Arrival and departure matrix', 'Mixed fleet', 'Airport meet and greet', 'On-ground coordinator', 'Live contact number'],
  },
];
