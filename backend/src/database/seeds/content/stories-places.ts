/**
 * Practical notes for travellers from India, by country. Visa and entry rules change often, so they
 * say what kind of permission to expect and that it is confirmed before payment.
 */
export interface CountryFacts {
  flight: string;
  currency: string;
  language: string;
  time: string;
  plugs: string;
  entry: string;
  food: string;
  tip: string;
}

const EUROPE = {
  time: '3 hours 30 minutes behind India in summer, 4 hours 30 minutes in winter',
  entry: 'A Schengen visa is needed. Appointments fill up before summer, so apply early.',
};

export const COUNTRY_FACTS: Record<string, CountryFacts> = {
  France: {
    ...EUROPE,
    flight: 'About nine to ten hours to Paris, direct from Delhi and Mumbai',
    currency: 'Euro; cards are accepted almost everywhere',
    language: 'French, with English spoken in most tourist areas',
    plugs: 'Types C and E',
    food: 'Indian restaurants are common in Paris; vegetarian choices are best requested in advance.',
    tip: 'Book Eiffel Tower and Louvre slots ahead, and watch for pickpockets around the main sights.',
  },
  Europe: {
    ...EUROPE,
    flight: 'Eight to ten hours to the main European gateways',
    currency: 'Euro in much of Europe; Swiss francs in Switzerland and pounds in Britain',
    language: 'Varies by country; English is widely understood at stations',
    plugs: 'Types C, E, F and J; type G in Britain',
    food: 'Station food is easy; order vegetarian or Jain meals in advance on longer journeys.',
    tip: 'Travel light, as you lift your own bags on and off trains. Seat reservations on fast and scenic lines sell out.',
  },
  Turkey: {
    flight: 'About six to seven hours to Istanbul, direct from Delhi and Mumbai',
    currency: 'Turkish lira; cards are widely accepted in cities',
    language: 'Turkish, with English spoken in tourist areas',
    time: '2 hours 30 minutes behind India',
    plugs: 'Types C and F',
    entry: 'A visa is needed. The way to apply depends on the other visas you hold, and is confirmed before payment.',
    food: 'Meze, breads and lentil soup suit vegetarians; Indian restaurants are limited outside big cities.',
    tip: 'Cover shoulders and knees in mosques. Balloon flights depend on the weather, so keep a spare morning.',
  },
  Africa: {
    flight: 'Usually ten to thirteen hours to Arusha with one change',
    currency: 'Tanzanian shilling; US dollars are widely used for park fees and tips',
    language: 'Swahili and English',
    time: '2 hours 30 minutes behind India',
    plugs: 'Types D and G',
    entry: 'A visa or e-visa is needed, and a yellow fever certificate may be required for some routes. Confirmed before payment.',
    food: 'Safari lodges cater for vegetarians when told in advance.',
    tip: 'See a doctor about malaria precautions, pack neutral colours and keep luggage soft for small aircraft.',
  },
  Kenya: {
    flight: 'About six hours from Mumbai to Nairobi',
    currency: 'Kenyan shilling; cards in cities, cash for tips in the parks',
    language: 'English and Swahili',
    time: '2 hours 30 minutes behind India',
    plugs: 'Type G',
    entry: 'Entry permission is applied for online before you fly; the current rule is confirmed before payment.',
    food: 'Indian food is easy to find in Nairobi and Mombasa; lodges cater for vegetarians when told in advance.',
    tip: 'See a doctor about malaria precautions, pack neutral colours and carry binoculars.',
  },
  India: {
    flight: 'One to four hours from most metros, or an overnight train for nearer places',
    currency: 'Indian rupee; UPI is widely accepted, but carry some cash for remote areas',
    language: 'Local languages, with Hindi and English widely understood',
    time: 'Indian Standard Time',
    plugs: 'Types C, D and M, the same as at home',
    entry: 'No visa. Carry a government photo ID; a few border areas need a permit.',
    food: 'Vegetarian food is easy to find; say in advance if you need Jain meals.',
    tip: 'Book early for school holidays, Dussehra, Diwali and the New Year.',
  },
  Thailand: {
    flight: 'About 4 to 5 hours from Indian metros', currency: 'Thai baht', language: 'Thai; English is common in tourist areas',
    time: '1 hour 30 minutes ahead of India', plugs: 'Types A, B, C and O',
    entry: 'Entry rules for Indian passports have changed more than once; we confirm the current one before you pay.',
    food: 'Indian restaurants are common in Bangkok, Phuket and Pattaya. Ask for dishes without fish or oyster sauce.',
    tip: 'Cover shoulders and knees at temples and remove footwear.',
  },
  Indonesia: {
    flight: 'About 7 to 10 hours, direct from some cities or with one stop', currency: 'Indonesian rupiah', language: 'Bahasa Indonesia; English in tourist areas',
    time: '1 hour 30 minutes to 2 hours 30 minutes ahead, depending on the island', plugs: 'Types C and F',
    entry: 'Indian passports can usually get a visa on arrival or an e-visa; we confirm before you pay.',
    food: 'Bali has many Indian and vegetarian cafés. Check for shrimp paste in local dishes.',
    tip: 'A sarong is expected at many temples, and roads take longer than the distance suggests.',
  },
  'Sri Lanka': {
    flight: 'About 1 to 4 hours, shortest from South India', currency: 'Sri Lankan rupee', language: 'Sinhala and Tamil; English is widely used',
    time: 'Same as India', plugs: 'Types D, G and M',
    entry: 'An online travel authorisation is normally required; we confirm the current rule and fee.',
    food: 'Rice, hoppers and curries will feel familiar, and vegetarian choices are good.',
    tip: 'Dress modestly at Buddhist sites and never pose with your back to a statue.',
  },
  Nepal: {
    flight: 'About 2 hours from Delhi to Kathmandu; one stop from most southern cities', currency: 'Nepalese rupee; Indian notes are restricted by denomination, so carry local cash or cards', language: 'Nepali; Hindi is widely understood',
    time: '15 minutes ahead of India', plugs: 'Types C, D and M',
    entry: 'No visa for Indian citizens. Carry a passport or voter ID card.',
    food: 'Dal bhat and North Indian food are everywhere.',
    tip: 'Mountain flights and roads depend on weather, so keep a spare day.',
  },
  'United Arab Emirates': {
    flight: 'About 3 to 4 hours', currency: 'UAE dirham', language: 'Arabic; English and Hindi are widely spoken',
    time: '1 hour 30 minutes behind India', plugs: 'Type G',
    entry: 'A visa is needed for most Indian passports, usually applied for online.',
    food: 'Indian and vegetarian food is available almost everywhere.',
    tip: 'Summer is very hot; plan outdoor sights from October to April.',
  },
  Japan: {
    flight: 'About 8 to 10 hours, direct from a few cities', currency: 'Japanese yen; keep cash for small shops', language: 'Japanese; signs in cities are often in English',
    time: '3 hours 30 minutes ahead of India', plugs: 'Types A and B',
    entry: 'A visa is needed and is applied for before travel.',
    food: 'Vegetarians should plan ahead, as many broths contain fish. Indian restaurants help in big cities.',
    tip: 'Trains are punctual; blossom and autumn weeks sell out early.',
  },
  Vietnam: {
    flight: 'About 4 to 6 hours from Indian metros', currency: 'Vietnamese dong', language: 'Vietnamese; English in tourist areas',
    time: '1 hour 30 minutes ahead of India', plugs: 'Types A, B and C',
    entry: 'Indian passports need an e-visa, applied for online before travel.',
    food: 'Look for chay (vegetarian) kitchens; fish sauce is common otherwise.',
    tip: 'North and south have different seasons, so match the route to the month.',
  },
  Switzerland: {
    flight: 'About 9 to 11 hours to Zurich or Geneva', currency: 'Swiss franc', language: 'German, French and Italian by region; English is common',
    ...EUROPE, plugs: 'Types C and J',
    food: 'Indian restaurants are found in the main towns; dinner is early and pricey.',
    tip: 'Rail passes can cover trains, boats and buses; mountain views depend on the weather.',
  },
  Austria: {
    flight: 'About 8 to 10 hours, direct to Vienna from a few cities', currency: 'Euro', language: 'German; English is common',
    ...EUROPE, plugs: 'Types C and F',
    food: 'Vegetarian dishes are widely available and Vienna has many Indian kitchens.',
    tip: 'Many shops close on Sundays.',
  },
  Italy: {
    flight: 'About 8 to 10 hours to Rome or Milan', currency: 'Euro', language: 'Italian; English in tourist areas',
    ...EUROPE, plugs: 'Types C, F and L',
    food: 'Pizza and pasta suit vegetarians; ask about cheese rennet and meat stock if it matters to you.',
    tip: 'Book timed entry for the Vatican, the Colosseum and the Uffizi, and cover up in churches.',
  },
  Spain: {
    flight: 'About 10 to 13 hours, often with one stop', currency: 'Euro', language: 'Spanish, with Catalan and others by region',
    ...EUROPE, plugs: 'Types C and F',
    food: 'Ask for vegetarian clearly, as stock and ham turn up in many dishes.',
    tip: 'Dinner starts late, and pickpockets work busy areas.',
  },
  'United States': {
    flight: 'About 15 to 20 hours', currency: 'US dollar', language: 'English',
    time: '9 hours 30 minutes or more behind India, depending on state and season', plugs: 'Types A and B',
    entry: 'A US visitor visa is needed. Interview waiting times can run to months, so start very early.',
    food: 'Indian and vegetarian food is easy to find in large cities.',
    tip: 'Distances are large and tips of 15 to 20 percent are expected.',
  },
};
