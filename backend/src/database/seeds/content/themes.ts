/**
 * Holiday categories, themes and styles, and the package shapes used to fill every destination
 * with eight itineraries.
 */
import { AtlasTag } from './atlas';

export interface Term {
  type: 'category' | 'theme' | 'style';
  name: string;
  description: string;
  /** Cover photo: destination name and one of its two spare photos (17 or 18), used nowhere else. */
  cover: [string, number];
}

const term = (type: Term['type'], name: string, description: string, destination: string, index = 17): Term => ({ type, name, description, cover: [destination, index] });

export const TERMS: Term[] = [
  term('category', 'Senior Citizens', 'Easy pacing, fewer hotel changes and time to rest.', 'Varanasi and Ayodhya', 18),
  term('category', 'Friends', 'Shared rooms, late evenings and things to do together.', 'Goa'),
  term('category', 'Pilgrimage', 'Darshan-led journeys with comfortable travel between shrines.', 'Varanasi and Ayodhya'),
  term('category', 'Solo Travel', 'Travel on your own with transfers and stays arranged.', 'Pokhara'),
  term('category', 'Women-only Groups', 'Private departures for women travelling together.', 'Ubud Bali'),
  term('category', 'Student Tours', 'College and school groups with a coordinator.', 'Yogyakarta'),
  term('theme', 'Beaches', 'Sand, sea and slow afternoons.', 'Phuket'),
  term('theme', 'Hills and Valleys', 'Cool air, tea slopes and winding roads.', 'Kerala'),
  term('theme', 'Snow', 'Snowfields, cable cars and mountain railways.', 'Interlaken and Jungfrau'),
  term('theme', 'Heritage and Forts', 'Palaces, forts and old cities.', 'Rajasthan'),
  term('theme', 'Temples and Spiritual', 'Temples, stupas and river aartis.', 'Kathmandu'),
  term('theme', 'Wildlife and Safari', 'Safaris and national parks.', 'Yala'),
  term('theme', 'Food Trails', 'Markets, kitchens and regional plates.', 'Hanoi'),
  term('theme', 'Wellness and Ayurveda', 'Spa days, yoga and Ayurveda.', 'Bentota'),
  term('theme', 'Island Escapes', 'Ferries, reefs and barefoot evenings.', 'Andaman Islands'),
  term('theme', 'City Lights', 'Skylines, shopping and nights out.', 'Tokyo'),
  term('theme', 'Adventure Sports', 'Treks, rafting, ziplines and more.', 'Ras Al Khaimah'),
  term('theme', 'Rail Journeys', 'Scenic lines and fast trains, with the view as part of the trip.', 'Europe by Rail'),
  term('style', 'Luxury', 'Top-category stays and private touring.', 'Amalfi Coast'),
  term('style', 'Premium Comfort', 'Four-star stays with well-paced days.', 'Lucerne'),
  term('style', 'Smart Budget', 'Good-value stays and shared sightseeing.', 'Bangkok'),
  term('style', 'Weekend Getaway', 'Short breaks of about four days.', 'Goa', 18),
  term('style', 'Slow Travel', 'Longer in each place, less packing.', 'Hallstatt and Salzkammergut'),
  term('style', 'Grand Circuit', 'The long route that takes in much more.', 'Rome and Vatican'),
  term('style', 'Private and Tailor-made', 'Your own vehicle and your own timings.', 'Sigiriya and Dambulla'),
  term('style', 'Escorted Group', 'Fixed departures with a tour coordinator.', 'Kyoto'),
];

export const TAG_THEMES: Record<AtlasTag, string> = {
  beach: 'Beaches', hills: 'Hills and Valleys', snow: 'Snow', heritage: 'Heritage and Forts', spiritual: 'Temples and Spiritual',
  wildlife: 'Wildlife and Safari', food: 'Food Trails', wellness: 'Wellness and Ayurveda', island: 'Island Escapes', city: 'City Lights',
  adventure: 'Adventure Sports', rail: 'Rail Journeys',
};

export interface PackageShape {
  key: string;
  title: (place: string) => string;
  days: number;
  multiplier: number;
  tourType: 'private' | 'group';
  level: 'easy' | 'moderate' | 'challenging';
  category: string;
  style: string;
  stay: string;
  highlight: string;
  summary: (days: number, sights: string[]) => string;
  /** Lines rotated through the itinerary days to give each shape its own character. */
  flavour: string[];
}

const list = (sights: string[]) => `${sights[0]}, ${sights[1]} and ${sights[2]}`;

export const SHAPES: PackageShape[] = [
  {
    key: 'classic', title: (p) => `Classic ${p}`, days: 6, multiplier: 1, tourType: 'private', level: 'easy', category: 'Leisure', style: 'Premium Comfort',
    stay: 'Four-star hotels with daily breakfast', highlight: 'The essential sights at a comfortable pace',
    summary: (days, s) => `${days} well-paced days taking in ${list(s)}.`,
    flavour: ['Take your time and enjoy the views.', 'The evening is free to explore on your own.', 'Your driver can suggest a good local dinner stop.'],
  },
  {
    key: 'family', title: (p) => `${p} Family Holiday`, days: 5, multiplier: 1, tourType: 'private', level: 'easy', category: 'Family', style: 'Private and Tailor-made',
    stay: 'Family rooms in well-located hotels', highlight: 'Short transfers and time to rest, planned around children and parents',
    summary: (days, s) => `${days} easy days for all ages around ${list(s)}.`,
    flavour: ['Breaks are built in so children and grandparents stay happy.', 'Back at the hotel in time for an early dinner.', 'Plenty of time for family photographs.'],
  },
  {
    key: 'honeymoon', title: (p) => `${p} Honeymoon Escape`, days: 5, multiplier: 1.3, tourType: 'private', level: 'easy', category: 'Honeymoon', style: 'Premium Comfort',
    stay: 'Romantic boutique hotels and resorts', highlight: 'One special dinner for two',
    summary: (days, s) => `${days} unhurried days for two, with ${list(s)}.`,
    flavour: ['Return for a quiet evening together.', 'A leisurely start, with breakfast as late as you like.', 'Stay on for sunset.'],
  },
  {
    key: 'group', title: (p) => `${p} Group Departure`, days: 6, multiplier: 0.85, tourType: 'group', level: 'easy', category: 'Group Tours', style: 'Escorted Group',
    stay: 'Three- and four-star hotels on twin sharing', highlight: 'Tour coordinator and coach sightseeing',
    summary: (days, s) => `${days} days in good company covering ${list(s)}.`,
    flavour: ['Your coordinator manages tickets and timings.', 'Dinner together with the group.', 'Free time for shopping before returning.'],
  },
  {
    key: 'budget', title: (p) => `${p} Smart Saver`, days: 4, multiplier: 0.65, tourType: 'group', level: 'easy', category: 'Friends', style: 'Smart Budget',
    stay: 'Clean, well-rated three-star stays', highlight: 'Good-value stays with the key sights included',
    summary: (days, s) => `A ${days}-day value break with ${list(s)}.`,
    flavour: ['Local food options keep costs friendly.', 'Shared transfers where they make sense.', 'Spend the evening as you wish.'],
  },
  {
    key: 'luxury', title: (p) => `${p} Signature Luxury`, days: 6, multiplier: 2.1, tourType: 'private', level: 'easy', category: 'Leisure', style: 'Luxury',
    stay: 'Five-star and heritage properties', highlight: 'Private vehicle and priority planning throughout',
    summary: (days, s) => `${days} indulgent days around ${list(s)}, with the finest stays.`,
    flavour: ['Your private car waits while you linger.', 'Enjoy the hotel’s spa or pool afterwards.', 'A reserved table can be arranged for the evening.'],
  },
  {
    key: 'weekend', title: (p) => `${p} Long Weekend`, days: 4, multiplier: 0.95, tourType: 'private', level: 'easy', category: 'Leisure', style: 'Weekend Getaway',
    stay: 'Central hotels', highlight: 'Fits around a long weekend',
    summary: (days, s) => `${days} days that fit a long weekend: ${list(s)}.`,
    flavour: ['A full day without rushing.', 'End with dinner somewhere lively.', 'Keep the afternoon flexible.'],
  },
  {
    key: 'adventure', title: (p) => `${p} Adventure Trail`, days: 6, multiplier: 1.1, tourType: 'group', level: 'moderate', category: 'Adventure', style: 'Escorted Group',
    stay: 'Lodges, camps and simple hotels', highlight: 'Active days with local guides',
    summary: (days, s) => `${days} active days out around ${list(s)}.`,
    flavour: ['Wear sturdy shoes and carry water.', 'Activities run subject to weather and safety checks.', 'An early start rewards you with the best light.'],
  },
  {
    key: 'darshan', title: (p) => `${p} Darshan and Blessings`, days: 4, multiplier: 0.9, tourType: 'group', level: 'easy', category: 'Pilgrimage', style: 'Escorted Group',
    stay: 'Comfortable hotels close to the shrines', highlight: 'Darshan timings planned in advance, with vegetarian meal options on request',
    summary: (days, s) => `A ${days}-day spiritual journey with ${list(s)}.`,
    flavour: ['Time is kept for prayer and quiet.', 'Modest dress is recommended at places of worship.', 'Elders are helped with a comfortable pace.'],
  },
  {
    key: 'heritage', title: (p) => `${p} Heritage and Culture`, days: 5, multiplier: 1.05, tourType: 'private', level: 'easy', category: 'Family', style: 'Slow Travel',
    stay: 'Character hotels near the old quarters', highlight: 'Guided walks with local storytellers where available',
    summary: (days, s) => `${days} days of stories and architecture: ${list(s)}.`,
    flavour: ['A guide brings the history alive.', 'Browse craft lanes on the way back.', 'Stay for the evening lights.'],
  },
  {
    key: 'food', title: (p) => `${p} Food Trail`, days: 5, multiplier: 1.05, tourType: 'group', level: 'easy', category: 'Friends', style: 'Escorted Group',
    stay: 'Well-placed hotels near food districts', highlight: 'Tastings and market walks, with vegetarian choices on request',
    summary: (days, s) => `${days} delicious days between ${list(s)}.`,
    flavour: ['Come hungry: there is a tasting stop on the way.', 'Vegetarian and Jain preferences can be noted when you enquire.', 'End at a night market.'],
  },
  {
    key: 'seniors', title: (p) => `${p} Easy Pace for Seniors`, days: 6, multiplier: 1.15, tourType: 'group', level: 'easy', category: 'Senior Citizens', style: 'Slow Travel',
    stay: 'Hotels with lifts and easy access, requested at booking', highlight: 'Gentle timings and fewer stairs where possible',
    summary: (days, s) => `${days} gentle days with ${list(s)} and time to rest.`,
    flavour: ['No early rush today.', 'Seating and rest stops are planned in.', 'Back early with the evening free.'],
  },
  {
    key: 'friends', title: (p) => `${p} Friends Getaway`, days: 4, multiplier: 0.9, tourType: 'private', level: 'easy', category: 'Friends', style: 'Weekend Getaway',
    stay: 'Lively hotels and villas', highlight: 'Flexible days and late checkouts where available',
    summary: (days, s) => `${days} days with your gang: ${list(s)}.`,
    flavour: ['Plan the night your way.', 'Room for one more photo stop.', 'Change the order of the day whenever you like.'],
  },
  {
    key: 'grand', title: (p) => `Grand ${p} Explorer`, days: 8, multiplier: 1.1, tourType: 'group', level: 'easy', category: 'Group Tours', style: 'Grand Circuit',
    stay: 'Four-star hotels throughout', highlight: 'The long route, including places shorter trips skip',
    summary: (days, s) => `${days} full days for those who want it all, from ${s[0]} to ${s[1]} and ${s[2]}.`,
    flavour: ['A full and rewarding day.', 'Relax over dinner at the hotel.', 'Time for keepsakes and local sweets.'],
  },
];
