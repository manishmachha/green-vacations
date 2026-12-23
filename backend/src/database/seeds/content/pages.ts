import { photo } from './images';

/**
 * Page rows. The slugs below are reserved: the matching public page takes its heading,
 * introduction, cover image and SEO metadata from here.
 *
 * The legal texts are a working draft adapted from the company's previous website to
 * describe how this application behaves. They should be reviewed by the business
 * (and ideally a lawyer) before launch.
 */
export interface PageSeed {
  slug: string;
  title: string;
  eyebrow?: string;
  subtitle?: string;
  heroImage?: string;
  content?: string;
  seoTitle: string;
  seoDescription: string;
  status?: 'draft' | 'published';
}

const CONTACT = '<p>Email <a href="mailto:info@greenvacations.co">info@greenvacations.co</a>, call or message <a href="tel:+919030305305">+91 90303 05305</a>, or write to Green Vacations LLC, 26-35 Shop No. 7, #3-6-365/UG, Liberty Road, opposite Stanza Show Room, Himayatnagar, Hyderabad, Telangana 500029.</p>';

export const PAGES: PageSeed[] = [
  {
    slug: 'home', title: 'Home',
    seoTitle: 'Green Vacations | Holidays, Events, MICE and Charters',
    seoDescription: 'Plan domestic and international holidays, destination weddings, corporate travel and private charters with Green Vacations, Hyderabad.',
  },
  {
    slug: 'holidays', title: 'Holidays', eyebrow: 'Packages', heroImage: photo('1643029891412-92f9a81a8c16', 2000),
    subtitle: 'Itineraries you can book as they are or reshape around your dates, pace and budget.',
    seoTitle: 'Holiday Packages in India and Abroad | Green Vacations',
    seoDescription: 'Browse family, honeymoon, group, adventure and leisure holiday packages with day-by-day itineraries.',
  },
  {
    slug: 'destinations', title: 'Destinations', eyebrow: 'Where to go', heroImage: photo('1693307458881-ab948b3c82a9', 2000),
    subtitle: 'India close to home, and the places further afield worth the flight.',
    seoTitle: 'Destinations | Green Vacations',
    seoDescription: 'Explore destinations across India, Europe, Asia, the Middle East and the United States.',
  },
  {
    slug: 'events', title: 'Events and Weddings', eyebrow: 'Events', heroImage: photo('1763129636673-df7c37cf251d', 2000),
    subtitle: 'Destination weddings, private celebrations and company occasions, planned with the travel built in.',
    seoTitle: 'Destination Weddings and Events | Green Vacations',
    seoDescription: 'Venue, guest travel, stays and on-site coordination for destination weddings, celebrations and corporate events.',
  },
  {
    slug: 'mice', title: 'Meetings, Incentives, Conferences and Exhibitions', eyebrow: 'MICE', heroImage: photo('1603478804503-dc909c7f5ce5', 2000),
    subtitle: 'Corporate travel and event management from the first brief to the final transfer.',
    seoTitle: 'MICE and Corporate Travel | Green Vacations',
    seoDescription: 'Meetings, incentive travel, conferences, exhibitions and managed corporate travel.',
  },
  {
    slug: 'charters', title: 'Private Charters', eyebrow: 'Charters', heroImage: photo('1474302770737-173ee21bab63', 2000),
    subtitle: 'Hire the whole aircraft, yacht, boat or coach for your group alone.',
    seoTitle: 'Aircraft, Yacht, Boat and Bus Charter | Green Vacations',
    seoDescription: 'Request a quotation for private aircraft, yacht, boat, bus and group transport charters.',
  },
  {
    slug: 'gallery', title: 'Gallery', eyebrow: 'In pictures', subtitle: 'Places, celebrations and journeys to set you planning.',
    seoTitle: 'Travel Gallery | Green Vacations',
    seoDescription: 'Browse destination, wedding, corporate and charter photography.',
  },
  {
    slug: 'plan-my-trip', title: 'Plan a trip around you', eyebrow: 'Tailor-made', heroImage: photo('1488646953014-85cb44e25828', 2000),
    subtitle: 'Tell us where, when and who. We reply with an itinerary and quotation you can change.',
    seoTitle: 'Customised Holiday Planning | Green Vacations',
    seoDescription: 'Request a tailor-made holiday built around your dates, group and budget.',
  },
  {
    slug: 'about-us', title: 'About Green Vacations', eyebrow: 'About us', heroImage: photo('1658815366134-a5e628c8cc0e', 2000),
    subtitle: 'A Hyderabad travel company for holidays, celebrations, business travel and charters.',
    content: '<p>Welcome to Green Vacations LLC, your travel companion for journeys worth remembering. We were founded out of a passion for exploration and a love of creating meaningful experiences, and we are here to inspire, guide and support travellers from all walks of life.</p><p>We believe travel is not only about visiting places but about the stories you bring home, the cultures you meet and what you discover about yourself along the way. Whether you are planning a weekend away, a special holiday, a wedding abroad or a company offsite, we help you shape it and take care of the arrangements.</p><h2>How we work</h2><p>Start with a package or a blank page. We listen, propose an itinerary with a clear quotation, and adjust it until it fits. Nothing is booked until you approve it.</p><h2>Visit or call us</h2><p>Our office is on Liberty Road, Himayatnagar, Hyderabad.</p>',
    seoTitle: 'About Us | Green Vacations',
    seoDescription: 'Green Vacations LLC is a Hyderabad travel company arranging holidays, events, MICE and charters.',
  },
  {
    slug: 'contact-us', title: 'Contact us', eyebrow: 'Talk to us', subtitle: 'Send a message to the right team, or call us directly.',
    seoTitle: 'Contact Green Vacations | Hyderabad',
    seoDescription: 'Phone, email, WhatsApp and office address for Green Vacations in Himayatnagar, Hyderabad.',
  },
  {
    slug: 'privacy-policy', title: 'Privacy Policy',
    content: `<p>Green Vacations LLC ("we") is committed to protecting your privacy. This policy explains what we collect through this website, why, and your choices.</p>
<h2>1. Information we collect</h2><p>Details you give us in enquiry, contact, booking and review forms or when creating an account: name, email address, phone number, company, travel dates, traveller numbers and names, preferences and messages. We also record technical request logs (such as pages requested, response times and errors) to run and secure the service. This website does not take online payments and does not ask for card details.</p>
<h2>2. How we use it</h2><ul><li>To answer enquiries and prepare quotations.</li><li>To process booking requests and keep you informed.</li><li>To manage your account and reviews.</li><li>To keep the website secure and improve it.</li></ul>
<h2>3. Sharing</h2><p>We do not sell or rent personal information. We share what is necessary with the airlines, hotels, transport operators and other partners who deliver your arrangements, and with the service providers that host this website and deliver our email.</p>
<h2>4. Storage in your browser</h2><p>If you sign in, a session token is stored in your browser so you stay signed in. We do not use advertising cookies.</p>
<h2>5. Security and retention</h2><p>We apply technical and organisational measures to protect your data and keep it only as long as needed for the purpose it was given, and to meet legal and accounting duties.</p>
<h2>6. Your rights</h2><p>You may ask to access, correct or delete your personal data by writing to us.</p>
<h2>7. Changes</h2><p>We may update this policy. The revision date on this page shows when it last changed.</p>
<h2>8. Contact</h2>${CONTACT}`,
    seoTitle: 'Privacy Policy | Green Vacations',
    seoDescription: 'How Green Vacations collects, uses and protects your personal information.',
  },
  {
    slug: 'terms', title: 'Terms and Conditions',
    content: `<p>These terms govern your use of this website and our services. By using them you agree to these terms.</p>
<h2>1. Enquiries and booking requests</h2><p>Submitting an enquiry or booking request does not create a confirmed booking and no payment is taken on this website. A booking is confirmed only when we confirm it to you in writing, subject to availability.</p>
<h2>2. Prices</h2><p>Prices shown are indicative, per person on the stated sharing basis, and may change with season, availability and exchange rates. The quotation we send you sets out the price, taxes and fees that apply.</p>
<h2>3. Payments</h2><p>Payment amounts, due dates and accepted methods are stated in your quotation or booking confirmation.</p>
<h2>4. Cancellations and changes</h2><p>Cancellation and change charges depend on the airlines, hotels and operators involved and on our own terms as stated in your confirmation.</p>
<h2>5. Your responsibilities</h2><p>Provide accurate information, hold valid passports, visas and health documents, and do not use this website for unlawful or harmful purposes.</p>
<h2>6. Intellectual property</h2><p>The text, design and marks of this website belong to Green Vacations LLC or their respective owners and may not be reproduced without permission.</p>
<h2>7. Limitation of liability</h2><p>Green Vacations LLC is not liable for loss, damage, delay or changes caused by third-party suppliers or by events beyond its reasonable control.</p>
<h2>8. Reviews</h2><p>Reviews are moderated before publication. We may decline or remove content that is unlawful, abusive or not based on your own experience.</p>
<h2>9. Governing law</h2><p>These terms are governed by the laws of India.</p>
<h2>10. Contact</h2>${CONTACT}`,
    seoTitle: 'Terms and Conditions | Green Vacations',
    seoDescription: 'Terms governing enquiries, booking requests and use of the Green Vacations website.',
  },
  {
    // Draft until the business confirms the percentages and fees.
    slug: 'refund-policy', title: 'Cancellation and Refund Policy', status: 'draft',
    content: `<p>Please confirm these figures before publishing.</p>
<h2>Deposits</h2><p>Deposits paid to secure a package, hotel, tour or activity are non-refundable unless your booking agreement states otherwise.</p>
<h2>Cancellation by you</h2><p>Send cancellation requests in writing to info@greenvacations.co.</p><ul><li>30 days or more before departure: full refund less processing fees and non-refundable deposits.</li><li>15 to 29 days: 50% refund.</li><li>7 to 14 days: 25% refund.</li><li>Less than 7 days or no-show: no refund.</li></ul><p>Airline, hotel, cruise and event supplier rules may override these figures.</p>
<h2>Cancellation by a supplier or by us</h2><p>We offer an alternative date or comparable arrangement, or a refund or travel credit less non-recoverable third-party fees.</p>
<h2>Refund timing</h2><p>Approved refunds are processed to the original payment method within 7 to 14 business days.</p>
<h2>Changes</h2><p>Date, name or package changes are subject to availability and may carry a change fee of ₹500 per booking plus supplier differences.</p>`,
    seoTitle: 'Cancellation and Refund Policy | Green Vacations',
    seoDescription: 'Cancellation, refund and change terms for Green Vacations bookings.',
  },
];
