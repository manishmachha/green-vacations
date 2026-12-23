/** Longer information for the main pages. Editable afterwards under Content & settings, Pages. */
const cards = (title: string, items: [string, string][]) => `<h2>${title}</h2><ul>${items.map(([t, text]) => `<li><strong>${t}</strong>${text}</li>`).join('')}</ul>`;
const steps = (title: string, items: [string, string][]) => `<h2>${title}</h2><ol>${items.map(([t, text]) => `<li><strong>${t}</strong>${text}</li>`).join('')}</ol>`;
const ticks = (title: string, items: string[]) => `<h2>${title}</h2><ul class="ticks">${items.map((t) => `<li>${t}</li>`).join('')}</ul>`;
const faqs = (items: [string, string][]) => `<h2>Common questions</h2>${items.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}`;

export const PAGE_STORIES: Record<string, string> = {
  holidays: cards('Choosing the right holiday', [
    ['Honeymoon', 'Fewer hotel changes, private transfers and a room worth staying in.'],
    ['Family with children', 'Short drives, family rooms, early dinners and one big activity a day.'],
    ['With parents and grandparents', 'Lifts or ground floors, gentle days and familiar food.'],
    ['Friends and groups', 'Flexible rooming, shared vehicles and something lively after dark.'],
    ['Pilgrimage', 'Darshan timings, dress codes and rest between temples.'],
  ]) + ticks('What to check in any package', [
    'Which meals are included, and whether Jain or vegetarian is available', 'Hotel names or category, and room type',
    'Private or shared transfers', 'Entry tickets and activities that are extra', 'Flights and visa fees, usually priced separately',
    'Cancellation and date-change terms in your quotation',
  ]) + faqs([
    ['Are the prices final?', 'Prices shown are indicative, per person on the stated sharing basis. The quotation sets out the price, taxes and fees for your dates.'],
    ['Can I change an itinerary?', 'Yes. Add or remove days, change hotels or slow the pace when you enquire.'],
    ['How early should I book?', 'Two to three months for domestic peak season; three to six months where a visa is needed.'],
    ['Does sending a request confirm my booking?', 'No. A booking is confirmed only when it is confirmed to you in writing.'],
  ]),

  destinations: cards('When Indians travel, and where', [
    ['Summer holidays, April to June', 'Kashmir, Ladakh, Himachal, Switzerland, Austria and Japan in spring.'],
    ['Monsoon, July to September', 'Kerala in the green season, Bali, and Europe in late summer.'],
    ['Festive season, October and November', 'Rajasthan, Varanasi, Nepal and Vietnam.'],
    ['Winter, December to February', 'Goa, the Andamans, Thailand, Sri Lanka and the United Arab Emirates.'],
  ]) + faqs([
    ['Which places need no visa?', 'Everywhere in India, and Nepal for Indian citizens. For other countries the destination page says what to expect.'],
    ['Which are the shortest flights abroad?', 'Sri Lanka, Nepal and the United Arab Emirates are usually within about four hours.'],
  ]),

  events: cards('What you can hand over', [
    ['Venue', 'Shortlists, site visits and room blocks.'],
    ['Guests', 'Flights, trains, pick-ups and a help desk.'],
    ['Design and food', 'Décor themes, menus and tastings.'],
    ['Show', 'Sound, light, artists, photography and the run sheet.'],
  ]) + faqs([
    ['Can you plan only the travel?', 'Yes. Guest travel and stays can be requested without décor or catering.'],
    ['Do you work around a muhurtham?', 'Share the timing your priest gives and the run sheet is built around it.'],
    ['Is the proposal itemised?', 'Ask for each cost separately, so you can decide what to keep.'],
  ]),

  mice: cards('What MICE means', [
    ['M for Meetings', 'Board meetings, offsites, sales reviews and training, from half a day to three days.'],
    ['I for Incentives', 'Reward trips for teams, dealers and partners who meet a target.'],
    ['C for Conferences', 'Multi-session gatherings with registration, speakers, rooms and shuttles.'],
    ['E for Exhibitions', 'Trade-show delegations and stands, in India and abroad.'],
  ]) + ticks('Everything a programme can include', [
    'Venue search and rate comparison', 'Flights, trains and group visas', 'Hotel room blocks and rooming lists', 'AV, staging and signage',
    'Meals, breaks and gala dinners', 'Team-building and local experiences', 'Airport and venue transfers', 'On-site coordination and a cost wrap-up',
  ]) + faqs([
    ['What is the smallest group?', 'There is no fixed minimum for an enquiry. Fares and hotel rates for groups usually start at around ten people.'],
    ['Can you work to our procurement process?', 'Say what you need in the brief: itemised quotation, purchase order, billing details and payment terms.'],
    ['India or abroad?', 'Both can be requested. India avoids visas and suits short programmes; nearby Asia and the Gulf suit rewards.'],
  ]),

  charters: steps('How a charter request works', [
    ['Tell us the journey', 'Route, date, passengers and luggage.'],
    ['Receive options', 'Vehicle or vessel, capacity, inclusions and price.'],
    ['Check the terms', 'Cancellation, weather, permits and what is billed extra.'],
    ['Confirm in writing', 'Nothing is booked until you approve and it is confirmed.'],
  ]) + faqs([
    ['Who operates the vehicle?', 'A charter is run by the operator named in your quotation, under that operator’s licence and safety rules.'],
    ['Is a charter cheaper than tickets?', 'Usually it is chosen for timing and privacy. For large groups on a busy route it is worth comparing.'],
  ]),

  gallery: faqs([
    ['Are these photographs from your trips?', 'No. They illustrate places and kinds of occasions. Photographs from Wikimedia Commons name their photographer when opened.'],
  ]),

  'plan-my-trip': ticks('Helpful to share', [
    'Your departure city', 'Dates, or the month you prefer', 'Adults, children with ages and senior travellers', 'Hotel comfort you expect',
    'Food needs, such as Jain or vegetarian', 'Passport and visa status for foreign trips', 'Budget per person', 'Anything you do not want',
  ]),

  'contact-us': faqs([
    ['Which team should I write to?', 'Pick the subject in the form and it reaches the right desk. For anything urgent about travel today, call.'],
    ['Do you take payment on this website?', 'No. Payment amounts and methods are stated in your quotation or confirmation.'],
    ['Can I visit the office?', 'The address is on this page. Call ahead so someone is free to sit with you.'],
  ]),

  'about-us': cards('How we work', [
    ['Listen first', 'Who is travelling, what matters to them and what the budget allows.'],
    ['Put it in writing', 'An itinerary and quotation you can read, question and change.'],
    ['Confirm clearly', 'Nothing is booked until you approve it and it is confirmed in writing.'],
  ]) + cards('Who we plan for', [
    ['Families', 'Holidays, pilgrimages and celebrations.'],
    ['Couples', 'Honeymoons, anniversaries and proposals.'],
    ['Companies', 'Meetings, incentives, conferences and exhibitions.'],
    ['Groups', 'Friends, schools, societies and clubs.'],
  ]),
};
