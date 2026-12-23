/**
 * The longer information on each Events, MICE and Charters page. It describes what a visitor can ask
 * for and what to think about while planning. No performance claims, partners or certifications.
 */
export type Pair = [title: string, text: string];

export interface ServiceStory {
  /** Extra opening paragraphs, after the service's own description. */
  lead?: string[];
  heading: string;
  formats: Pair[];
  /** Seating or set-up options, shown as a second group of cards. */
  layouts?: Pair[];
  plan?: Pair[];
  brief?: string[];
  faqs: Pair[];
}

export const MODULE_DEFAULTS: Record<'events' | 'mice' | 'charters', { plan: Pair[]; brief: string[] }> = {
  events: {
    plan: [
      ['Fix the date and the guest count', 'Muhurtham dates and long weekends book up first, so settle these early and hold the venue.'],
      ['Choose venue and vendors', 'Compare itemised options for the venue, food, décor, photography and music before committing.'],
      ['Lock travel and rooms', 'Collect guest names and arrival times, then block rooms and plan station and airport pick-ups.'],
      ['Run sheet and rehearsal', 'One timed schedule shared with family and vendors, with a named person for each block.'],
    ],
    brief: ['Occasion and preferred dates', 'City or type of venue', 'Number of guests and how many travel in', 'Food preferences, including Jain or pure-vegetarian', 'Rituals or timings that cannot move', 'A working budget range'],
  },
  mice: {
    plan: [
      ['Brief and objectives', 'What the programme should achieve, who is attending and what it may cost per head.'],
      ['Proposal and venue choice', 'Options with dates, venues, rooms, transport and an itemised estimate.'],
      ['Registrations and travel', 'Names, documents, visas where needed, flights, rooming list and dietary notes.'],
      ['On the ground', 'Arrivals, signage, run sheet, a coordinator on site and a wrap-up of costs afterwards.'],
    ],
    brief: ['Purpose of the programme', 'Dates, or the window you can travel in', 'Number of people and departure cities', 'Indoor space and equipment needed', 'Budget per head or in total', 'Your company’s travel and billing rules'],
  },
  charters: {
    plan: [
      ['Send route and date', 'Where from, where to, when, and how many passengers with how much luggage.'],
      ['Compare the options', 'Vehicle or vessel choices with capacity, what is included and what is charged extra.'],
      ['Confirm and share details', 'Passenger names and identity documents as the operator requires, plus catering requests.'],
      ['Day of travel', 'Reporting time and place, contact number and any weather or permit updates.'],
    ],
    brief: ['Route with pick-up and drop points', 'Date, time and whether it is one way or a return', 'Passenger count, ages and mobility needs', 'Luggage, equipment or instruments', 'Catering and décor requests'],
  },
};

export const SERVICE_STORIES: Record<string, ServiceStory> = {
  // ---------------------------------------------------------------- MICE
  Meetings: {
    lead: [
      'A company meeting away from the office works when the travel is invisible: everyone arrives on time, the room is ready, the projector works and lunch does not break the flow. That is the part you hand over.',
      'Meetings range from a half-day board session in the city to a three-day leadership offsite in the hills or by the sea. The right choice depends on how much focused time you need, how far people can travel and whether you want evenings together.',
    ],
    heading: 'Kinds of meetings you can plan',
    formats: [
      ['Board and leadership meetings', 'A quiet, private room for 6 to 20 people, close to an airport, with good connectivity and meals served on schedule.'],
      ['Department offsites', 'One or two nights with a plenary room, breakout corners and an activity that gets teams talking.'],
      ['Sales and dealer meets', 'A larger room with a stage for reviews, launches and recognition, followed by dinner.'],
      ['Training and workshops', 'Classroom or cluster seating, writing walls, reliable Wi-Fi and longer stays for multi-day courses.'],
    ],
    layouts: [
      ['Boardroom', 'One table for up to about 20. Best for decisions and discussion.'],
      ['U-shape', 'Everyone sees the screen and each other. Good for training of 15 to 30.'],
      ['Classroom', 'Rows of tables facing the front, for note-taking and laptops.'],
      ['Clusters', 'Round tables of 6 to 8 for group work and workshops.'],
      ['Theatre', 'Chairs only, fitting the most people, for town halls and announcements.'],
    ],
    faqs: [
      ['How far ahead should we ask?', 'For a city meeting, two to four weeks is usually workable. For an offsite with flights, or anything in peak season from October to February, start two to three months ahead.'],
      ['Where are offsites usually held?', 'Within driving distance for short meetings, for example resorts around Hyderabad, Bengaluru or Mumbai. For a change of scene, Goa, Kerala, Rajasthan and the hills are common choices.'],
      ['Can food follow different dietary needs?', 'Yes. Share vegetarian, Jain, vegan or allergy needs with the rooming list so they can be written into the venue order.'],
      ['What equipment should we list?', 'Projector or LED screen, microphones, video-conferencing for remote joiners, clickers, flip charts and power points at the tables.'],
    ],
  },
  'Incentive Travel': {
    lead: [
      'An incentive trip is a reward people work for, so it has to feel like something they would not book for themselves: a better hotel, an experience money does not easily buy, and a gala where names are read out.',
      'Plan it around the qualifying period. Announce the destination at the start of the year or quarter, keep it visible while people are working towards it, and travel soon after results close.',
    ],
    heading: 'Ways to shape the reward',
    formats: [
      ['Short-haul getaway', 'Three or four nights in Thailand, Vietnam, Sri Lanka or Dubai, with short flights from Indian cities.'],
      ['Long-haul celebration', 'Europe, Japan or the United States for top performers, with visas started well in advance.'],
      ['India showcase', 'Palace stays in Rajasthan, a houseboat in Kerala or a beach weekend in Goa or the Andamans, with no visa needed.'],
      ['Couples or family add-on', 'Let winners bring a partner, or pay to extend the stay with their family.'],
    ],
    plan: [
      ['Set the rule and the budget', 'Who qualifies, by when, how many seats and what you will spend per person.'],
      ['Announce the destination', 'Share pictures and a short programme so the target feels real.'],
      ['Collect passports early', 'Check validity (six months beyond travel is a safe rule) and start visa paperwork for likely winners.'],
      ['Travel and recognise', 'Welcome kit, group experiences, free time and a gala evening with awards.'],
    ],
    faqs: [
      ['How long should an incentive trip be?', 'Three to five nights suits most groups: long enough to feel like a holiday, short enough that teams can be away.'],
      ['What if the number of winners changes?', 'Plan with a range. Ask for the date by which names can still be added or removed with each airline and hotel.'],
      ['Which months work best?', 'April to June suits Europe and Japan; October to March suits India, Southeast Asia and the Gulf.'],
      ['Are there tax points to check?', 'Rewards to employees or channel partners can have tax treatment. Confirm it with your accounts team or tax adviser before announcing.'],
    ],
  },
  Conferences: {
    lead: [
      'A conference has two programmes running at once: the one on stage and the one outside the hall, where delegates fly in, register, eat, move between sessions and go home. This page is about the second.',
      'Start with the hall and the dates, because everything else hangs on them. Then block rooms close by, so that delegates lose no time in traffic.',
    ],
    heading: 'Conference formats',
    formats: [
      ['Annual company conference', 'A plenary day, breakouts and an awards night, usually for one to two nights.'],
      ['Industry or association meet', 'Delegate registration, multiple tracks, sponsor booths and speaker travel.'],
      ['Medical and academic conference', 'Scientific halls, poster areas, faculty stays and timed transfers.'],
      ['Product and channel summit', 'A reveal on stage, a demonstration zone and dinner for dealers and partners.'],
    ],
    layouts: [
      ['Theatre', 'For plenaries and keynotes. Fits the most people in a hall.'],
      ['Classroom', 'For long technical sessions where delegates take notes.'],
      ['Banquet rounds', 'For awards dinners and table discussions.'],
      ['Breakout rooms', 'Smaller rooms near the main hall for parallel tracks.'],
      ['Foyer and expo', 'Registration desks, tea service and sponsor stalls between sessions.'],
    ],
    plan: [
      ['Six months or more before', 'Fix dates, shortlist city and hall, and block rooms.'],
      ['Three to four months before', 'Open registration, invite speakers and confirm sponsors.'],
      ['One month before', 'Lock numbers, menus, AV list, signage, badges and the shuttle plan.'],
      ['Conference days', 'Registration desk, speaker ready room, run sheet and on-site coordination.'],
    ],
    faqs: [
      ['How many rooms should we block?', 'Estimate the share of delegates travelling in, block slightly under that figure and agree a date to add or release rooms.'],
      ['What should the hall offer?', 'Ceiling height for the screen, sound and light, power back-up, Wi-Fi that can carry everyone, and space for registration and meals.'],
      ['Do international speakers need special visas?', 'India has a conference visa category, and some conferences need government clearances. Check early for every foreign speaker or delegate.'],
      ['Can it be hybrid?', 'Yes. List cameras, streaming, a moderator for remote questions and a wired internet line in the brief.'],
    ],
  },
  Exhibitions: {
    lead: [
      'Trade shows are expensive to attend and short, so the preparation decides the return: a stand that is ready on opening morning, a team that sleeps near the venue and meetings booked before anyone lands.',
      'In India the large shows run at venues such as Bharat Mandapam and Yashobhoomi in Delhi, the Bombay Exhibition Centre in Mumbai, BIEC in Bengaluru and HITEX in Hyderabad. Abroad, Dubai and the big European fairgrounds are frequent choices for Indian exhibitors.',
    ],
    heading: 'How you can take part',
    formats: [
      ['Exhibitor with a stand', 'Team travel and stays, plus coordination with stand builders and freight forwarders.'],
      ['Visiting delegation', 'Group registration, daily transfers to the fairground and time for factory or market visits.'],
      ['Buyer and seller meets', 'Scheduled one-to-one meetings in a lounge or nearby hotel.'],
      ['Roadshow', 'The same presentation taken to several cities, with venue and travel planned as one tour.'],
    ],
    layouts: [
      ['Shell scheme', 'A ready-made stall with walls, fascia and basic power. Quick and economical.'],
      ['Raw space', 'Floor area only, for a custom-built stand. Needs a builder and design approval.'],
      ['Corner or island', 'Open on two to four sides, with more visitor traffic at a higher rent.'],
    ],
    plan: [
      ['Six months before', 'Book space, register, and apply for visas and invitation letters.'],
      ['Three months before', 'Approve the stand design, plan freight and block hotels near the venue.'],
      ['One month before', 'Print material, set meetings and confirm customs paperwork.'],
      ['Show week', 'Set-up pass, daily transfers, lead capture and dismantling.'],
    ],
    faqs: [
      ['How do we take display goods abroad?', 'Goods that will come back can often travel on an ATA Carnet, issued in India by FICCI. A freight forwarder can confirm whether your destination accepts it.'],
      ['When do hotels near the fairground fill up?', 'For major international fairs, several months ahead. Book as soon as the stand is confirmed.'],
      ['Can an interpreter be arranged?', 'Yes, on request. Say which language and for how many days.'],
      ['What visa does a visitor need?', 'Usually a business visa with the fair’s invitation. Rules differ by country, so check for each traveller.'],
    ],
  },
  'Corporate Travel Management': {
    lead: ['Everyday business travel is many small decisions: which flight, which hotel, who approves it and where the invoice goes. Handing it to one desk keeps those decisions consistent.'],
    heading: 'What can sit with one desk',
    formats: [
      ['Flights and rail', 'Bookings within your policy, with changes and cancellations.'],
      ['Hotels', 'Stays near offices, sites and clients, with agreed room types.'],
      ['Visas and insurance', 'Document checklists, appointments and travel cover on request.'],
      ['Ground transport', 'Airport pick-ups, local cabs and inter-city drives.'],
    ],
    faqs: [
      ['What do you need to get started?', 'Your travel policy, approvers, billing details and a list of frequent routes and travellers.'],
      ['Can billing be consolidated?', 'It can be agreed as part of the arrangement, with the statement format your accounts team needs.'],
      ['What about urgent changes?', 'Share who may request changes and how to reach them, so a change does not wait for an approval chain.'],
    ],
  },

  // ---------------------------------------------------------------- Events
  'Indian Destination Weddings': {
    heading: 'Settings families ask about',
    formats: [
      ['Palace and fort weddings', 'Rajasthan’s heritage properties for mandap, baraat with horse or vintage car, and dinner in the courtyard.'],
      ['Beach weddings', 'Goa, Kerala and the Andamans for pheras at sunset. Check local permissions and tide timings.'],
      ['Hill weddings', 'Lawns in Himachal, Uttarakhand or Kashmir with cool afternoons and mountain views.'],
      ['Abroad', 'Thailand, Bali, Sri Lanka or the UAE, with guest visas and a priest planned in advance.'],
    ],
    plan: [
      ['Nine to twelve months before', 'Choose the dates around your muhurtham, shortlist venues and visit them.'],
      ['Six months before', 'Block rooms, book décor, catering, photography and entertainment.'],
      ['Three months before', 'Send invitations, collect travel details and plan arrivals.'],
      ['Wedding week', 'Arrival desk, room hampers, function-wise run sheet and vendor coordination.'],
    ],
    faqs: [
      ['How many functions can one venue hold?', 'Haldi, mehendi, sangeet, the wedding and reception can share a property if it has enough distinct spaces. Ask for a space plan for each function.'],
      ['Can we bring our own priest or caterer?', 'Some venues allow it, some charge for it and some do not. Ask before you book.'],
      ['Is a wedding abroad legally valid in India?', 'Legal registration has its own rules. Many couples register in India and hold the ceremony abroad; confirm with a legal adviser.'],
    ],
  },
  'Private Celebrations': {
    heading: 'Occasions families gather for',
    formats: [
      ['Milestone birthdays', 'A first, eighteenth, fiftieth or seventy-fifth, with a theme that suits the person.'],
      ['Anniversaries', 'Silver and golden jubilees with renewed garlands, music and old photographs.'],
      ['Family reunions', 'A few days under one roof, with activities for every age.'],
    ],
    faqs: [
      ['Villa or hotel?', 'A villa suits close family who want to cook or sit late together; a hotel suits larger groups and elders who need service at hand.'],
      ['Can activities include children and grandparents?', 'Yes. Plan one shared activity a day and leave free time around it.'],
    ],
  },
  'Corporate Events': {
    heading: 'Company occasions',
    formats: [
      ['Annual day', 'Performances, awards and dinner for employees and families.'],
      ['Product launch', 'Stage reveal, media seating and demonstration counters.'],
      ['Client evening', 'A smaller dinner with a talk or a performance.'],
      ['Festive celebration', 'Diwali, Ugadi, Onam or Christmas at the office or a nearby venue.'],
    ],
    faqs: [
      ['What permissions might be needed?', 'Loud music, alcohol, fireworks and outdoor stages can need licences that differ by city. Ask the venue which ones it holds.'],
      ['Can performers be booked?', 'Yes, on request. Share the audience and budget so suggestions fit.'],
    ],
  },
  'Special Occasions': {
    heading: 'Moments worth planning quietly',
    formats: [
      ['Proposals', 'A decorated deck, beach or rooftop, with a photographer hidden nearby.'],
      ['Vow renewals', 'A short ceremony with garlands, a few guests and a dinner.'],
      ['Surprise trips', 'Tickets, stay and a clue trail for someone who does not know yet.'],
    ],
    faqs: [
      ['How do we keep it a surprise?', 'Name one contact who receives all messages, and agree what the invoice and emails should say.'],
      ['What if it rains?', 'Ask for a covered alternative at the same property and decide by a set time.'],
    ],
  },
  'Haldi and Mehendi': {
    heading: 'Setting the afternoon',
    formats: [
      ['Marigold courtyard', 'Yellow drapes, urlis with petals and low seating under shade.'],
      ['Poolside haldi', 'Bright umbrellas and a splash zone, with non-slip flooring.'],
      ['Folk mehendi', 'Rajasthani or Punjabi musicians, bangle and jutti counters and chaat stalls.'],
    ],
    faqs: [
      ['How many mehendi artists do we need?', 'Plan roughly one for every ten to fifteen guests for simple designs over three hours, plus one or two for the bride.'],
      ['Morning or evening?', 'Haldi usually follows family custom and muhurtham. Mehendi is easiest in the afternoon so designs can set before the next function.'],
    ],
  },
  'Sangeet Night': {
    heading: 'Shaping the night',
    formats: [
      ['Family performances', 'Choreographed numbers by cousins, parents and friends.'],
      ['Couple’s entry and dance', 'A rehearsed moment with lighting cues.'],
      ['Live music', 'Dhol, a folk troupe or a band between performances.'],
    ],
    faqs: [
      ['When should rehearsals start?', 'Three to six weeks before. Online sessions work for relatives who live elsewhere, with one joint practice at the venue.'],
      ['How long should performances run?', 'About an hour, so the dance floor still opens while everyone has energy.'],
    ],
  },
  'Engagement and Roka': {
    heading: 'Names and customs',
    formats: [
      ['Nischitartham', 'The South Indian engagement with exchange of thamboolam and rings.'],
      ['Roka and tilak', 'North Indian blessings that mark the match as fixed.'],
      ['Ring ceremony', 'A modern stage, ring platter, cake and photographs.'],
    ],
    faqs: [
      ['Home or banquet?', 'Up to about fifty guests can be comfortable at home with a rented set-up; beyond that a hall is easier on the family.'],
      ['Who arranges the priest?', 'Many families bring their own. Coordination can be requested if you do not have one.'],
    ],
  },
  'Wedding Reception': {
    heading: 'Choosing the layout',
    formats: [
      ['Banquet hall', 'Air-conditioned, predictable and kind to heavy silk.'],
      ['Lawn', 'Open sky and fairy lights, best between November and February.'],
      ['Rooftop or waterside', 'For smaller guest lists and a view.'],
    ],
    faqs: [
      ['How much food should be planned?', 'Caterers usually plate for a share of the invitation count. Agree a minimum guarantee and how extra plates are charged.'],
      ['How do we keep the stage queue short?', 'A clear entry and exit, a waiting area with starters and a photographer who sets each group quickly.'],
    ],
  },
  'Baby Shower': {
    heading: 'Seemantham, godh bharai and more',
    formats: [
      ['Traditional seemantham', 'Bangles, flowers, blessings from elders and a festive lunch.'],
      ['Godh bharai', 'A decorated chair, gifts in the lap and music.'],
      ['Modern shower', 'Games, a dessert table and close friends.'],
    ],
    faqs: [
      ['What keeps the mother-to-be comfortable?', 'A short function, a supported seat, shade, plenty of water and food she can eat.'],
    ],
  },
  'Naming and Cradle Ceremony': {
    heading: 'Barasala and namkaran',
    formats: [
      ['Cradle décor', 'Fresh flowers or fabric around a traditional uyyala or cradle.'],
      ['Ritual corner', 'A quiet space for the priest and close family.'],
      ['Lunch', 'A leaf meal or buffet for guests.'],
    ],
    faqs: [
      ['What should be considered for a newborn?', 'Keep the guest list modest, avoid loud sound and smoke, and provide a private room for feeding and rest.'],
    ],
  },
  'Annaprashan and First Birthday': {
    heading: 'The first big milestones',
    formats: [
      ['Annaprashan', 'First rice, with a small ritual and the family gathered round.'],
      ['First birthday', 'A gentle theme, a smash cake and photographs.'],
      ['Both together', 'Ritual in the morning, party in the evening.'],
    ],
    faqs: [
      ['What time suits a one-year-old?', 'Late morning or early evening, around nap time rather than through it.'],
    ],
  },
  'Half-Saree and Dhoti Ceremony': {
    heading: 'Coming-of-age functions',
    formats: [
      ['Half-saree function', 'Langa voni, flower jewellery and a stage for blessings.'],
      ['Dhoti ceremony', 'Traditional dress presented by elders, with a family lunch.'],
      ['Reception style', 'An evening with music and photographs for friends.'],
    ],
    faqs: [
      ['What should be planned for the child?', 'Time for costume changes, a room to rest and a say in the theme.'],
    ],
  },
  Upanayanam: {
    heading: 'The thread ceremony',
    formats: [
      ['At a temple or mandapam', 'With space for the homam and seating for elders.'],
      ['At home', 'For close family, with cooks and a shamiana.'],
      ['With a lunch for all', 'A traditional meal served on leaves.'],
    ],
    faqs: [
      ['What venue points matter?', 'Permission for a sacred fire, ventilation, a place for the priests and running water nearby.'],
    ],
  },
  'Shashtipoorthi and Sathabhishekam': {
    heading: 'Honouring elders',
    formats: [
      ['Shashtipoorthi', 'The sixtieth year, often with a second exchange of garlands.'],
      ['Bhima ratha and sathabhishekam', 'The seventieth and eightieth milestones with homams and blessings.'],
      ['Temple destination', 'Combined with a family pilgrimage.'],
    ],
    faqs: [
      ['How can elders be kept at ease?', 'Ground-floor rooms or lifts, ramps, chairs with backs, short sessions and a doctor’s number at hand.'],
    ],
  },
  'Griha Pravesh': {
    heading: 'Stepping into a new home',
    formats: [
      ['Puja and homam', 'Set-up for the rituals at the auspicious time.'],
      ['Doorway décor', 'Mango-leaf torans, rangoli and marigolds.'],
      ['Guest meal', 'Catering sized to the home and the parking.'],
    ],
    faqs: [
      ['What should be checked at a new apartment?', 'Society rules on homam smoke, catering areas, lift booking and visitor parking.'],
    ],
  },
  'Navratri Dandiya and Festival Nights': {
    heading: 'Festive nights',
    formats: [
      ['Garba and dandiya', 'Open floor, live or recorded music, sticks and dress prizes.'],
      ['Bathukamma evenings', 'Flower stacks, circle dances and a water immersion where permitted.'],
      ['Community celebration', 'Stalls, performances and food for a society or club.'],
    ],
    faqs: [
      ['Are permissions needed?', 'Public sound and large gatherings usually need local permission and have a time limit. Start early.'],
    ],
  },
  'Holi and Diwali Parties': {
    heading: 'Colour and light',
    formats: [
      ['Holi by day', 'Skin-friendly colours, rain dance, thandai and snacks, with changing rooms.'],
      ['Diwali evening', 'Diyas, rangoli, games, dinner and gift hampers.'],
      ['Office festival', 'A short, inclusive celebration that suits everyone.'],
    ],
    faqs: [
      ['How do we keep it safe?', 'Choose herbal colours, keep first aid at hand, separate any flame from drapes and follow local firecracker rules.'],
    ],
  },

  // ---------------------------------------------------------------- Charters
  'Private Aircraft Charter': {
    heading: 'When a charter helps',
    formats: [
      ['Wedding and family groups', 'One flight to a destination without connecting services.'],
      ['Site and business visits', 'Several locations in one day.'],
      ['Pilgrimage', 'Helicopter or small-aircraft legs where roads are long, subject to season.'],
    ],
    faqs: [
      ['What affects the price?', 'Aircraft type, flying hours, positioning, crew halts, airport charges and taxes. The quotation should list each.'],
      ['How much notice is needed?', 'A few days can be enough for domestic flights with an available aircraft. International routes need longer for permissions.'],
    ],
  },
  'Yacht Charter': {
    heading: 'Days on the water',
    formats: [
      ['Sunset cruise', 'A few hours with snacks and music.'],
      ['Celebration on board', 'Birthdays and proposals with décor on request.'],
      ['Multi-day cruising', 'Sleeping on board with crew and meals.'],
    ],
    faqs: [
      ['What is usually extra?', 'Fuel beyond the agreed route, food and drinks, harbour fees and gratuity may be billed separately. Check each option.'],
      ['Is there a weather policy?', 'The captain decides whether to sail. Ask how rescheduling and refunds work before paying.'],
    ],
  },
  'Boat Charter': {
    heading: 'Boats for every water',
    formats: [
      ['Kerala houseboat', 'Private bedrooms, a cook on board and a slow route through the backwaters.'],
      ['Speedboat hops', 'Island and beach transfers on your own timing.'],
      ['River and lake rides', 'Shikaras and motorboats for small parties.'],
    ],
    faqs: [
      ['Is it safe for children and elders?', 'Confirm life jackets in every size, boarding steps and the operator’s licence for that water.'],
      ['When do services pause?', 'Many sea and island operators reduce or stop services in the monsoon.'],
    ],
  },
  'Bus and Coach Charter': {
    heading: 'Vehicles by group size',
    formats: [
      ['Tempo traveller', '12 to 17 seats for families and small teams.'],
      ['Mini coach', '20 to 30 seats for wedding parties and offsites.'],
      ['Full coach', '35 to 50 seats with luggage hold for schools, pilgrimages and large groups.'],
    ],
    faqs: [
      ['What should the rate cover?', 'Fuel, driver allowance, tolls, parking, state taxes and waiting time. Ask what is not included.'],
      ['How long can a driver work?', 'Plan rest halts and, for overnight distances, a second driver.'],
    ],
  },
  'Group Transportation': {
    heading: 'Moving many people',
    formats: [
      ['Arrival and departure days', 'Vehicles matched to flight and train times.'],
      ['Venue shuttles', 'Loops between hotels and the venue.'],
      ['Elders and VIPs', 'Separate cars with a named escort.'],
    ],
    faqs: [
      ['What do you need from us?', 'A guest list with arrival and departure details, hotel allocation and the function timings.'],
      ['What if a flight is late?', 'Keep a spare vehicle and one live contact number that guests can call.'],
    ],
  },
};
