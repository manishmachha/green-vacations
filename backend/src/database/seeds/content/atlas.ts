/**
 * Catalogue atlas: nine or ten destinations in each of thirteen countries, chosen with travellers from India
 * in mind, plus the focus places at the end (see focus.seed.ts). Each place lists real sights; they drive the generated itineraries and photo captions.
 * Entries marked `existing` already have hand-written packages in the starter content.
 */
export type AtlasTag = 'heritage' | 'beach' | 'hills' | 'snow' | 'spiritual' | 'wildlife' | 'city' | 'island' | 'adventure' | 'food' | 'wellness' | 'rail';

export interface AtlasPlace {
  name: string;
  city: string;
  bestTime: string;
  tags: AtlasTag[];
  short: string;
  sights: string[];
  existing: boolean;
}

export interface AtlasCountry {
  country: string;
  region: 'india' | 'europe' | 'asia' | 'middle_east' | 'americas' | 'africa';
  /** Indicative land cost per person per day on twin sharing, in rupees. */
  perDay: number;
  places: AtlasPlace[];
}

const place = (name: string, city: string, bestTime: string, tags: string, short: string, sights: string): AtlasPlace => ({
  name, city, bestTime, short, existing: false, tags: tags.split(' ') as AtlasTag[], sights: sights.split('|'),
});
const existing = (name: string, city: string, tags: string, sights: string): AtlasPlace => ({
  name, city, bestTime: '', short: '', existing: true, tags: tags.split(' ') as AtlasTag[], sights: sights.split('|'),
});

export const ATLAS: AtlasCountry[] = [
  {
    country: 'India', region: 'india', perDay: 6500, places: [
      existing('Kerala', 'Kochi', 'hills beach wellness food', 'Alappuzha backwaters|Munnar tea plantations|Fort Kochi Chinese fishing nets|Periyar National Park|Varkala beach|Kathakali performance|Athirappilly Falls|Kovalam lighthouse beach|Kumarakom houseboat'),
      existing('Rajasthan', 'Jaipur', 'heritage wildlife food', 'Amber Fort Jaipur|Hawa Mahal|City Palace Udaipur|Lake Pichola|Mehrangarh Fort Jodhpur|Jaisalmer Fort|Sam Sand Dunes Thar|Ranthambore tiger|Pushkar ghats'),
      existing('Himachal Pradesh', 'Manali', 'hills snow adventure', 'Rohtang Pass|Solang Valley|Shimla Ridge|Dharamshala McLeod Ganj|Key Monastery Spiti|Khajjiar meadow|Hidimba Devi Temple|Chandratal lake|Kalka Shimla Railway'),
      existing('Ladakh', 'Leh', 'hills adventure spiritual', 'Pangong Tso|Nubra Valley|Thiksey Monastery|Khardung La|Leh Palace|Magnetic Hill Ladakh|Shanti Stupa Leh|Hemis Monastery|Tso Moriri'),
      place('Goa', 'Panaji', 'November to February', 'beach food city', 'Palm beaches, Portuguese quarters and long seafood lunches.', 'Palolem beach|Basilica of Bom Jesus|Fontainhas Panaji|Dudhsagar Falls|Aguada Fort|Anjuna beach|Mandovi river cruise|Chapora Fort|Shri Mangeshi Temple'),
      place('Kashmir', 'Srinagar', 'April to October and December to February', 'hills snow', 'Shikara mornings, meadow drives and snow above Gulmarg.', 'Dal Lake shikara|Gulmarg|Pahalgam valley|Sonamarg|Shalimar Bagh Srinagar|Nigeen Lake houseboat|Tulip garden Srinagar|Betaab Valley|Shankaracharya Temple Srinagar'),
      place('Andaman Islands', 'Port Blair', 'October to May', 'island beach adventure', 'Clear water, white sand and coral off Havelock and Neil.', 'Radhanagar Beach|Cellular Jail|Neil Island natural bridge|Elephant Beach Havelock|Ross Island Andaman|Chidiya Tapu|Havelock Island|North Bay Island|Baratang limestone caves'),
      place('Varanasi and Ayodhya', 'Varanasi', 'October to March', 'spiritual heritage food', 'Ganga aarti, temple lanes and the ghats at first light.', 'Ganga aarti Varanasi|Varanasi ghats boat|Kashi Vishwanath Temple|Sarnath Dhamek Stupa|Ram Mandir Ayodhya|Triveni Sangam Prayagraj|Ramnagar Fort|Manikarnika Ghat|Assi Ghat'),
      place('Meghalaya', 'Shillong', 'October to May', 'hills adventure wildlife', 'Living root bridges, waterfalls and the cleanest river you may see.', 'Living root bridge Meghalaya|Nohkalikai Falls|Umiam Lake|Dawki river|Mawlynnong village|Elephant Falls Shillong|Mawsmai Cave|Laitlum Canyon|Cherrapunji'),
    ],
  },
  {
    country: 'Thailand', region: 'asia', perDay: 8500, places: [
      place('Bangkok', 'Bangkok', 'November to February', 'city food spiritual', 'Golden temples, floating markets and nights that run late.', 'Grand Palace Bangkok|Wat Arun|Wat Pho reclining Buddha|Damnoen Saduak floating market|Chao Phraya river|Chatuchak market|Yaowarat Chinatown|Jim Thompson House|Ayutthaya Wat Mahathat'),
      place('Phuket', 'Phuket', 'November to April', 'beach island', 'Beach days, old-town shophouses and boats to the islands.', 'Patong Beach|Big Buddha Phuket|Old Phuket Town|Promthep Cape|Kata Beach|Phang Nga Bay|James Bond Island|Wat Chalong|Karon Beach'),
      place('Krabi', 'Krabi', 'November to April', 'beach island adventure', 'Limestone cliffs rising straight out of turquoise water.', 'Railay Beach|Phra Nang Beach|Four Islands Krabi|Hong Island Krabi|Tiger Cave Temple Krabi|Emerald Pool Krabi|Ao Nang|Phi Phi Islands|Maya Bay'),
      place('Pattaya', 'Pattaya', 'November to February', 'beach city', 'An easy beach break with shows and water parks near Bangkok.', 'Pattaya Beach|Sanctuary of Truth|Ko Lan island|Nong Nooch Tropical Garden|Wat Phra Yai Pattaya|Pattaya viewpoint|Jomtien Beach|Khao Chi Chan Buddha|Pattaya floating market'),
      place('Chiang Mai', 'Chiang Mai', 'November to February', 'hills heritage food wellness', 'Lanna temples, mountain air and night markets.', 'Wat Phra That Doi Suthep|Doi Inthanon|Wat Chedi Luang|Chiang Mai night market|Elephant Nature Park|Wat Phra Singh|Bua Thong waterfall|Mae Ya waterfall|Yi Peng lantern festival'),
      place('Chiang Rai', 'Chiang Rai', 'November to February', 'hills heritage', 'The white temple, the blue temple and the hills of the north.', 'Wat Rong Khun|Wat Rong Suea Ten|Golden Triangle Thailand|Baan Dam Museum|Doi Tung|Singha Park Chiang Rai|Phu Chi Fa|Choui Fong tea plantation|Wat Huay Pla Kang'),
      place('Koh Samui', 'Koh Samui', 'January to August', 'island beach wellness', 'Coconut groves, quiet coves and resort days by the Gulf.', 'Chaweng Beach|Big Buddha Koh Samui|Ang Thong Marine Park|Lamai Beach|Na Muang Waterfall|Wat Plai Laem|Fisherman Village Bophut|Hin Ta Hin Yai rocks|Koh Tao'),
      place('Kanchanaburi', 'Kanchanaburi', 'November to February', 'wildlife heritage adventure', 'River Kwai railway, tiered waterfalls and jungle stays.', 'Bridge over the River Kwai|Erawan Waterfall|Death Railway Thailand|Sai Yok National Park|Prasat Muang Sing|Srinagarind Dam|Hellfire Pass|River Kwai raft house|Wat Tham Sua Kanchanaburi'),
      place('Hua Hin', 'Hua Hin', 'November to April', 'beach heritage', 'A gentle royal seaside town for families who want calm.', 'Hua Hin beach|Hua Hin railway station|Phraya Nakhon Cave|Khao Sam Roi Yot|Cicada market Hua Hin|Wat Huay Mongkol|Khao Takiab|Phra Nakhon Khiri|Kaeng Krachan National Park'),
    ],
  },
  {
    country: 'Indonesia', region: 'asia', perDay: 9000, places: [
      place('Ubud Bali', 'Ubud', 'April to October', 'hills spiritual wellness food', 'Rice terraces, temple offerings and jungle pool villas.', 'Tegallalang rice terrace|Sacred Monkey Forest Ubud|Tirta Empul temple|Ubud Palace|Tegenungan Waterfall|Goa Gajah|Campuhan Ridge Walk|Kecak dance Bali|Gunung Kawi temple'),
      place('Seminyak and Kuta', 'Denpasar', 'April to October', 'beach city food', 'Surf, sunset cafes and Bali’s liveliest evenings.', 'Seminyak beach|Kuta beach Bali|Tanah Lot|Uluwatu Temple|Jimbaran beach|Canggu|Garuda Wisnu Kencana|Waterbom Bali|Pura Petitenget'),
      place('Nusa Penida', 'Sanur', 'April to October', 'island beach adventure', 'Dramatic cliffs, manta water and postcard beaches.', 'Kelingking Beach|Angel Billabong|Broken Beach Nusa Penida|Diamond Beach Nusa Penida|Crystal Bay Nusa Penida|Atuh Beach|Nusa Lembongan|Peguyangan waterfall|Nusa Ceningan'),
      place('Nusa Dua', 'Nusa Dua', 'April to October', 'beach wellness', 'Manicured resorts and calm water made for families and weddings.', 'Nusa Dua beach|Waterblow Nusa Dua|Puja Mandala|Tanjung Benoa|Pandawa Beach|Melasti Beach Bali|Geger beach|Museum Pasifika|Sawangan beach'),
      place('Lombok and Gili', 'Mataram', 'April to October', 'island beach adventure', 'Bali’s quieter neighbour and the car-free Gili islands.', 'Gili Trawangan|Mount Rinjani|Tanjung Aan beach|Gili Air|Senggigi beach|Sendang Gile waterfall|Selong Belanak|Gili Meno|Sasak Sade village'),
      place('Yogyakarta', 'Yogyakarta', 'April to October', 'heritage spiritual', 'Borobudur at dawn and the temple towers of Prambanan.', 'Borobudur|Prambanan temple|Kraton Yogyakarta|Taman Sari water castle|Mount Merapi|Ratu Boko|Malioboro street|Ramayana ballet Prambanan|Mendut temple'),
      place('Jakarta and Bandung', 'Jakarta', 'May to September', 'city food', 'A big-city stopover with volcano country a drive away.', 'National Monument Jakarta|Kota Tua Jakarta|Istiqlal Mosque|Tangkuban Perahu|Kawah Putih|Gedung Sate Bandung|Thousand Islands Jakarta|Bogor Botanical Gardens|Braga street Bandung'),
      place('Komodo and Flores', 'Labuan Bajo', 'April to November', 'island wildlife adventure', 'Dragons, pink sand and sailing between volcanic islands.', 'Komodo dragon|Padar Island|Pink Beach Komodo|Labuan Bajo|Kelimutu crater lakes|Rinca Island|Wae Rebo village|Kanawa Island|Manta Point Komodo'),
      place('Bromo and Ijen', 'Surabaya', 'April to October', 'hills adventure', 'Sunrise over a smoking crater and the blue fire of Ijen.', 'Mount Bromo sunrise|Ijen crater|Tumpak Sewu waterfall|Bromo Tengger Semeru|Madakaripura waterfall|Mount Semeru|Baluran National Park|Surabaya Cheng Ho Mosque|Teletubbies hill Bromo'),
    ],
  },
  {
    country: 'Sri Lanka', region: 'asia', perDay: 8500, places: [
      place('Colombo', 'Colombo', 'December to March', 'city food', 'Seaside promenades, temples and an easy first night.', 'Galle Face Green|Gangaramaya Temple|Colombo Lotus Tower|Independence Memorial Hall Colombo|Pettah market Colombo|Red Mosque Colombo|Mount Lavinia beach|Viharamahadevi Park|Old Parliament Colombo'),
      place('Kandy', 'Kandy', 'December to April', 'hills spiritual heritage', 'The Temple of the Tooth beside a hill-country lake.', 'Temple of the Tooth Kandy|Kandy Lake|Royal Botanical Gardens Peradeniya|Kandyan dance|Bahiravakanda Buddha|Pinnawala elephant orphanage|Udawatta Kele|Lankatilaka temple|Ambuluwawa tower'),
      place('Nuwara Eliya', 'Nuwara Eliya', 'February to April', 'hills', 'Cool tea country with Ramayana trail temples.', 'Nuwara Eliya tea plantation|Gregory Lake|Seetha Amman Temple|Horton Plains World’s End|Ramboda Falls|Hakgala Botanical Garden|Nuwara Eliya post office|Pedro tea estate|Devon Falls'),
      place('Ella', 'Ella', 'January to April', 'hills adventure', 'The blue train, the Nine Arch Bridge and ridge walks.', 'Nine Arches Bridge|Little Adam’s Peak|Ella Rock|Ravana Falls|Sri Lanka hill country train|Lipton’s Seat|Diyaluma Falls|Ella Gap|Demodara loop'),
      place('Sigiriya and Dambulla', 'Sigiriya', 'January to April', 'heritage wildlife', 'The rock fortress, painted caves and elephant herds.', 'Sigiriya rock fortress|Pidurangala Rock|Dambulla cave temple|Minneriya National Park elephants|Polonnaruwa Vatadage|Gal Vihara|Kaudulla National Park|Sigiriya frescoes|Nalanda Gedige'),
      place('Bentota', 'Bentota', 'November to April', 'beach wellness', 'River safaris, golden beach and Ayurveda by the sea.', 'Bentota beach|Madu River safari|Kosgoda turtle hatchery|Brief Garden Bentota|Kande Viharaya|Lunuganga garden|Beruwala lighthouse|Induruwa beach|Bentota River'),
      place('Galle and Mirissa', 'Galle', 'November to April', 'beach heritage', 'A walled Dutch fort and whale watching off the south coast.', 'Galle Fort|Galle lighthouse|Mirissa beach|Coconut Tree Hill Mirissa|Unawatuna beach|Stilt fishermen Sri Lanka|Blue whale Mirissa|Jungle Beach Unawatuna|Japanese Peace Pagoda Unawatuna'),
      place('Yala', 'Tissamaharama', 'February to July', 'wildlife adventure', 'Leopard country where the jungle meets the ocean.', 'Yala National Park leopard|Yala elephants|Kataragama temple|Tissa Wewa lake|Sithulpawwa|Bundala National Park|Kirinda temple|Udawalawe National Park|Yatala Vehera'),
      place('Trincomalee', 'Trincomalee', 'May to September', 'beach spiritual', 'East-coast calm, snorkelling reefs and Koneswaram.', 'Koneswaram Temple|Nilaveli beach|Pigeon Island National Park|Marble Beach Trincomalee|Fort Frederick Trincomalee|Uppuveli beach|Kanniya hot springs|Pathirakali Amman Temple|Trincomalee harbour'),
    ],
  },
  {
    country: 'Nepal', region: 'asia', perDay: 6000, places: [
      place('Kathmandu', 'Kathmandu', 'October to April', 'spiritual heritage city', 'Pashupatinath, great stupas and old royal squares.', 'Pashupatinath Temple|Boudhanath stupa|Swayambhunath|Kathmandu Durbar Square|Budhanilkantha|Thamel|Kopan Monastery|Garden of Dreams Kathmandu|Kumari Ghar'),
      place('Pokhara', 'Pokhara', 'October to April', 'hills adventure', 'Lakeside evenings under the Annapurna peaks.', 'Phewa Lake|Sarangkot sunrise|World Peace Pagoda Pokhara|Davis Falls|Gupteshwor Cave|Begnas Lake|Paragliding Pokhara|Machapuchare|Tal Barahi Temple'),
      place('Chitwan', 'Bharatpur', 'October to March', 'wildlife', 'Rhino safaris and river canoes in the Terai.', 'Chitwan National Park rhinoceros|Rapti River Chitwan|Elephant breeding centre Chitwan|Tharu cultural dance|Chitwan canoe|Gharial Chitwan|Sauraha|Bishazari Tal|Chitwan sunset'),
      place('Lumbini', 'Bhairahawa', 'October to March', 'spiritual heritage', 'The birthplace of the Buddha, in gardens and monasteries.', 'Maya Devi Temple Lumbini|Ashoka pillar Lumbini|World Peace Pagoda Lumbini|Lumbini monastic zone|Puskarini sacred pond|Tilaurakot|Thai monastery Lumbini|Myanmar Golden Temple Lumbini|Lumbini Museum'),
      place('Nagarkot and Bhaktapur', 'Bhaktapur', 'October to April', 'hills heritage', 'A medieval city and Himalayan sunrise in one trip.', 'Bhaktapur Durbar Square|Nyatapola Temple|Nagarkot sunrise|Changu Narayan|Pottery Square Bhaktapur|Dattatreya Square|Patan Durbar Square|Dhulikhel|Peacock window Bhaktapur'),
      place('Muktinath and Mustang', 'Jomsom', 'April to October', 'spiritual hills adventure', 'High-desert valleys on the way to Muktinath darshan.', 'Muktinath Temple|Jomsom|Kagbeni|Marpha village|Upper Mustang Lo Manthang|Kali Gandaki valley|Dhaulagiri view|Jharkot|Lubra village'),
      place('Everest Region', 'Lukla', 'March to May and September to November', 'snow adventure hills', 'Sherpa villages and the walk, or flight, towards Everest.', 'Mount Everest|Namche Bazaar|Tengboche Monastery|Lukla airport|Ama Dablam|Everest Base Camp|Khumjung|Sagarmatha National Park|Gokyo Lakes'),
      place('Annapurna Foothills', 'Ghandruk', 'October to April', 'hills adventure', 'Stone villages, rhododendron forest and close mountain views.', 'Ghandruk village|Poon Hill sunrise|Ghorepani|Annapurna South|Annapurna Base Camp|Jhinu Danda|Dhampus|Australian Camp Nepal|Rhododendron forest Nepal'),
      place('Janakpur', 'Janakpur', 'October to March', 'spiritual heritage', 'Sita’s birthplace, the Ramayana circuit and Mithila art.', 'Janaki Mandir|Ram Janaki Vivah Mandap|Dhanush Sagar|Ganga Sagar Janakpur|Mithila painting|Janakpur Chhath festival|Dhanushadham|Ram Mandir Janakpur|Janakpur railway'),
    ],
  },
  {
    country: 'United Arab Emirates', region: 'middle_east', perDay: 13000, places: [
      existing('Dubai', 'Dubai', 'city beach', 'Burj Khalifa|Dubai Marina|Palm Jumeirah|Dubai desert safari|Dubai Fountain|Burj Al Arab|Al Fahidi Dubai|Museum of the Future|Dubai Creek abra'),
      place('Abu Dhabi', 'Abu Dhabi', 'November to March', 'city heritage spiritual', 'The Grand Mosque, the BAPS Hindu Mandir and Yas Island.', 'Sheikh Zayed Grand Mosque|BAPS Hindu Mandir Abu Dhabi|Louvre Abu Dhabi|Yas Island Ferrari World|Abu Dhabi Corniche|Qasr Al Watan|Emirates Palace|Qasr al-Hosn|Saadiyat beach'),
      place('Sharjah', 'Sharjah', 'November to March', 'heritage city', 'Museums, souqs and the cultural capital of the Gulf.', 'Al Noor Mosque Sharjah|Blue Souk Sharjah|Sharjah Museum of Islamic Civilization|Al Qasba Sharjah|Heart of Sharjah|Al Majaz Waterfront|Mleiha desert|House of Wisdom Sharjah|Khor Fakkan'),
      place('Ras Al Khaimah', 'Ras Al Khaimah', 'October to April', 'hills adventure beach', 'Mountain ziplines and beach resorts a short drive from Dubai.', 'Jebel Jais|Ras Al Khaimah beach|Dhayah Fort|Al Jazirah Al Hamra|Hajar Mountains Ras Al Khaimah|National Museum Ras Al Khaimah|Al Marjan Island|Suwaidi Pearl Farm|Wadi Shawka'),
      place('Fujairah', 'Fujairah', 'October to April', 'beach adventure', 'The quiet east coast with diving and old forts.', 'Fujairah Fort|Al Bidya Mosque|Snoopy Island|Al Aqah beach|Sheikh Zayed Mosque Fujairah|Wadi Wurayah|Dibba|Fujairah corniche|Al Hayl Castle'),
      place('Al Ain', 'Al Ain', 'October to April', 'heritage wildlife', 'Date-palm oasis, mountain roads and a safari-style zoo.', 'Al Ain Oasis|Jebel Hafeet|Al Jahili Fort|Al Ain Zoo|Qasr Al Muwaiji|Green Mubazzarah|Hili Archaeological Park|Al Ain Palace Museum|Al Ain camel market'),
      place('Liwa Desert', 'Liwa', 'November to February', 'adventure wellness', 'Towering dunes and desert resorts under open skies.', 'Liwa Oasis|Moreeb Dune|Rub al Khali dunes|Qasr Al Sarab|Liwa desert camel|Liwa dates|Empty Quarter sunset|Liwa fort|Arabian oryx'),
      place('Hatta', 'Hatta', 'October to April', 'hills adventure', 'Turquoise reservoir kayaking in the Hajar mountains.', 'Hatta Dam|Hatta Heritage Village|Hatta mountains|Hatta kayaking|Hajar Mountains Dubai|Hatta Fort|Hatta Wadi Hub|Hatta sign|Hatta hiking trail'),
      place('Yas and Saadiyat', 'Abu Dhabi', 'November to March', 'city beach', 'Theme parks by day, calm island beaches by evening.', 'Yas Marina Circuit|Ferrari World Abu Dhabi|Warner Bros World Abu Dhabi|Yas Waterworld|Saadiyat Island|Abrahamic Family House|Yas Marina|Mangrove National Park Abu Dhabi|Etihad Towers'),
      place('Ajman', 'Ajman', 'October to April', 'beach heritage', 'Quiet beaches, mangroves and an old fort a short drive from Dubai.', 'Ajman Corniche|Ajman Museum|Ajman beach|Al Zorah mangroves|Sheikh Zayed Mosque Ajman|Ajman dhow yard|Masfout|Ajman souq|Al Murabbaa watchtower'),
    ],
  },
  {
    country: 'Switzerland', region: 'europe', perDay: 28000, places: [
      existing('Switzerland', 'Zurich', 'hills snow', 'Matterhorn|Jungfraujoch|Chapel Bridge Lucerne|Lake Geneva Chillon Castle|Glacier Express|Interlaken|Rhine Falls|Lake Brienz|Zurich old town'),
      place('Lucerne', 'Lucerne', 'April to October', 'city heritage hills', 'The wooden Chapel Bridge, lake cruises and Mount Pilatus.', 'Chapel Bridge|Mount Pilatus|Lake Lucerne|Lion Monument Lucerne|Mount Rigi|Mount Titlis|Lucerne old town|Musegg Wall|Burgenstock'),
      place('Interlaken and Jungfrau', 'Interlaken', 'May to September and December to February', 'snow hills adventure', 'Top of Europe, two lakes and a valley of waterfalls.', 'Jungfraujoch Sphinx|Harder Kulm|Lauterbrunnen valley|Grindelwald|Lake Thun|Staubbach Falls|Schilthorn Piz Gloria|Murren|First Cliff Walk Grindelwald'),
      place('Zermatt', 'Zermatt', 'June to September and December to March', 'snow hills adventure', 'A car-free village beneath the Matterhorn.', 'Matterhorn Riffelsee|Gornergrat railway|Zermatt village|Matterhorn glacier paradise|Stellisee|Sunnegga|Gorner Glacier|Schwarzsee Zermatt|Zermatt church'),
      place('Geneva and Montreux', 'Geneva', 'April to October', 'city food', 'Lakefront promenades, vineyards and Chillon Castle.', 'Jet d’Eau Geneva|Chillon Castle|Montreux promenade|Lavaux vineyards|Geneva old town|Freddie Mercury statue Montreux|Gruyeres castle|Vevey|Broken Chair Geneva'),
      place('Zurich', 'Zurich', 'April to October and December', 'city food', 'Guild houses, chocolate and day trips to the Rhine Falls.', 'Grossmunster|Limmat river Zurich|Bahnhofstrasse|Uetliberg|Rhine Falls Schaffhausen|Lake Zurich|Lindt Home of Chocolate|Fraumunster|Zurich Christmas market'),
      place('Bern and Emmental', 'Bern', 'May to September', 'heritage food', 'An arcaded old capital and cheese country beyond.', 'Zytglogge Bern|Bern old town Aare|Federal Palace of Switzerland|Bear Park Bern|Emmental landscape|Thun Castle|Oeschinensee|Blausee|Bern rose garden'),
      place('St. Moritz and Engadin', 'St. Moritz', 'June to September and December to March', 'snow hills', 'Turquoise lakes and the Bernina line through the Alps.', 'Lake St. Moritz|Bernina Express viaduct|Landwasser Viaduct|Morteratsch glacier|Lake Sils|Muottas Muragl|Guarda village|Piz Bernina|Swiss National Park'),
      place('Lugano and Ticino', 'Lugano', 'April to October', 'beach heritage food', 'The Italian-speaking south with palms and lakeside piazzas.', 'Lake Lugano|Monte San Salvatore|Monte Bre|Castelgrande Bellinzona|Verzasca valley|Ascona|Gandria|Morcote|Lake Maggiore Locarno'),
      place('Gstaad', 'Gstaad', 'June to September and December to March', 'snow hills wellness', 'A chalet village with glacier walks and mountain lakes.', 'Gstaad village promenade|Saanen old village|Glacier 3000|Peak Walk by Tissot|Lake Lauenen|Arnensee|Wispile cable car|GoldenPass train to Montreux|Les Diablerets'),
    ],
  },
  {
    country: 'Austria', region: 'europe', perDay: 20000, places: [
      existing('Austria', 'Vienna', 'heritage snow', 'Schonbrunn Palace|Hallstatt|Salzburg fortress|Innsbruck old town|Belvedere Vienna|Grossglockner road|St. Stephen’s Cathedral Vienna|Melk Abbey|Zell am See'),
      place('Vienna', 'Vienna', 'April to October and December', 'city heritage food', 'Imperial palaces, concert halls and coffee houses.', 'Hofburg Palace|Vienna State Opera|Prater Ferris wheel|Upper Belvedere|Schonbrunn Gloriette|Rathaus Vienna Christmas market|Karlskirche|Naschmarkt|Hundertwasserhaus'),
      place('Salzburg', 'Salzburg', 'April to October and December', 'heritage city', 'Mozart’s city of spires under a hilltop fortress.', 'Hohensalzburg Fortress|Mirabell Gardens|Getreidegasse|Salzburg Cathedral|Hellbrunn Palace|Salzach river Salzburg|Mozart birthplace|Untersberg|Leopoldskron'),
      place('Hallstatt and Salzkammergut', 'Hallstatt', 'May to September', 'hills heritage', 'The lake village every photograph promises.', 'Hallstatt village lake|Dachstein Five Fingers|Wolfgangsee|St. Gilgen|Dachstein Ice Cave|Gosausee|Mondsee church|Traunsee Schloss Ort|Hallstatt salt mine'),
      place('Innsbruck', 'Innsbruck', 'June to September and December to March', 'snow hills adventure', 'Pastel houses with the Nordkette rising behind.', 'Golden Roof Innsbruck|Nordkette|Swarovski Crystal Worlds|Ambras Castle|Bergisel ski jump|Maria-Theresien-Strasse|Innsbruck Inn river houses|Stubai glacier|Hofkirche Innsbruck'),
      place('Zell am See and Kaprun', 'Zell am See', 'June to September and December to March', 'snow hills adventure', 'Glacier snow in summer beside a clear alpine lake.', 'Zell am See lake|Kitzsteinhorn|Kaprun reservoirs|Sigmund-Thun gorge|Schmittenhohe|Krimml Waterfalls|Liechtenstein Gorge|Grossglockner High Alpine Road|Kaprun castle'),
      place('Graz and Styria', 'Graz', 'April to October', 'heritage food', 'A red-roofed old town and vineyard roads.', 'Graz clock tower|Kunsthaus Graz|Eggenberg Palace|Murinsel Graz|Southern Styrian Wine Road|Riegersburg Castle|Graz main square|Green Lake Styria|Mariazell Basilica'),
      place('Wachau Valley', 'Krems', 'April to October', 'heritage food', 'Danube cruises past abbeys, castles and apricot orchards.', 'Melk Abbey library|Durnstein|Danube Wachau|Gottweig Abbey|Aggstein castle|Spitz vineyards|Krems old town|Schallaburg|Wachau apricot blossom'),
      place('Kitzbuhel and Tyrol', 'Kitzbuhel', 'June to September and December to March', 'snow hills', 'Painted chalets, cable cars and meadow walks.', 'Kitzbuhel town|Schwarzsee Kitzbuhel|Wilder Kaiser|Achensee|Seefeld in Tirol|Zillertal railway|Kufstein fortress|Alpbach village|Hahnenkamm'),
    ],
  },
  {
    country: 'Italy', region: 'europe', perDay: 20000, places: [
      existing('Italy', 'Rome', 'heritage food', 'Colosseum|Trevi Fountain|Venice Grand Canal|Florence Cathedral|Leaning Tower of Pisa|Amalfi Coast Positano|Cinque Terre|Lake Como|Dolomites Seceda'),
      place('Rome and Vatican', 'Rome', 'April to June and September to October', 'heritage city food', 'Two and a half thousand years on every corner.', 'Roman Forum|St. Peter’s Basilica|Pantheon Rome|Spanish Steps|Piazza Navona|Vatican Museums|Castel Sant’Angelo|Trastevere|Villa Borghese'),
      place('Venice', 'Venice', 'April to June and September to October', 'heritage city', 'Gondolas, glass islands and quiet back canals.', 'St Mark’s Square|Rialto Bridge|Burano|Murano glass|Gondola Venice|Doge’s Palace|Santa Maria della Salute|Bridge of Sighs|Venice Carnival'),
      place('Florence and Tuscany', 'Florence', 'April to June and September to October', 'heritage food', 'Renaissance streets and cypress-lined hills.', 'Ponte Vecchio|Piazzale Michelangelo|Uffizi Gallery|Val d’Orcia|Siena Piazza del Campo|San Gimignano|Boboli Gardens|Chianti vineyards|Piazza della Signoria'),
      place('Amalfi Coast', 'Naples', 'May to September', 'beach food', 'Cliff villages, lemon groves and the Tyrrhenian blue.', 'Positano|Amalfi Cathedral|Ravello Villa Rufolo|Capri Faraglioni|Blue Grotto Capri|Sorrento|Pompeii|Path of the Gods|Atrani'),
      place('Milan and Lake Como', 'Milan', 'April to October', 'city heritage', 'Design capital first, lake villas after.', 'Milan Cathedral|Galleria Vittorio Emanuele II|Bellagio|Varenna|Villa del Balbianello|Sforza Castle|Navigli Milan|Villa Carlotta|Isola Bella'),
      place('Cinque Terre', 'La Spezia', 'April to October', 'beach hills adventure', 'Five coloured villages linked by train and footpath.', 'Manarola|Vernazza|Riomaggiore|Monterosso al Mare|Corniglia|Portovenere|Portofino|Camogli|Sentiero Azzurro'),
      place('Dolomites', 'Bolzano', 'June to September and December to March', 'snow hills adventure', 'Pale peaks, green pastures and mirror lakes.', 'Lago di Braies|Tre Cime di Lavaredo|Val di Funes|Alpe di Siusi|Lago di Carezza|Cortina d’Ampezzo|Passo Giau|Lago di Misurina|Ortisei'),
      place('Sicily', 'Palermo', 'April to June and September to October', 'island beach heritage food', 'Greek temples, baroque towns and Etna smoking above.', 'Valley of the Temples Agrigento|Taormina Greek theatre|Mount Etna|Cefalu|Palermo Cathedral|Ortygia Syracuse|Monreale Cathedral|San Vito Lo Capo|Isola Bella Taormina'),
    ],
  },
  {
    country: 'Spain', region: 'europe', perDay: 19000, places: [
      existing('Spain', 'Madrid', 'heritage beach food', 'Sagrada Familia|Alhambra|Plaza de Espana Seville|Royal Palace of Madrid|Park Guell|Mezquita Cordoba|Toledo view|Ronda bridge|City of Arts and Sciences Valencia'),
      place('Barcelona', 'Barcelona', 'April to June and September to October', 'city beach food', 'Gaudi curves, tapas lanes and a city beach.', 'Casa Batllo|La Rambla|Barceloneta beach|Casa Mila|Gothic Quarter Barcelona|Montjuic|Palau de la Musica Catalana|Camp Nou|Montserrat monastery'),
      place('Madrid and Toledo', 'Madrid', 'April to June and September to October', 'city heritage', 'Grand boulevards, great art and a walled day trip.', 'Plaza Mayor Madrid|Prado Museum|Retiro Park Crystal Palace|Gran Via|Puerta del Sol|Alcazar of Toledo|Segovia aqueduct|Alcazar of Segovia|Temple of Debod'),
      place('Seville and Cordoba', 'Seville', 'March to May and October', 'heritage food', 'Orange trees, flamenco and Moorish arches.', 'Seville Cathedral Giralda|Real Alcazar Seville|Metropol Parasol|Flamenco Seville|Triana bridge|Cordoba patios|Roman bridge of Cordoba|Italica|Maria Luisa Park'),
      place('Granada and Andalusia', 'Granada', 'April to June and September to October', 'heritage hills', 'The Alhambra and white villages in the sierra.', 'Court of the Lions Alhambra|Generalife|Albaicin|Sierra Nevada Spain|Frigiliana|Nerja Balcon de Europa|Zahara de la Sierra|Caminito del Rey|Granada Cathedral'),
      place('Valencia', 'Valencia', 'March to October', 'city beach food', 'Futuristic museums, old silk halls and paella by the sea.', 'Hemisferic Valencia|Valencia Cathedral|Llotja de la Seda|Malvarrosa beach|Central Market Valencia|Albufera|Turia gardens|Fallas festival|Oceanografic Valencia'),
      place('Majorca and Ibiza', 'Palma', 'May to September', 'island beach', 'Coves of clear water and golden stone towns.', 'Palma Cathedral|Cala d’Or|Valldemossa|Cap de Formentor|Soller tram|Dalt Vila Ibiza|Es Vedra|Deia village|Cuevas del Drach'),
      place('Costa del Sol', 'Malaga', 'April to October', 'beach city', 'Sunshine coast towns with Gibraltar next door.', 'Malaga Alcazaba|Marbella old town|Puerto Banus|Mijas|Gibraltar rock|Puente Nuevo Ronda|Butterfly Park Benalmadena|Malaga port|Setenil de las Bodegas'),
      place('Northern Spain', 'Bilbao', 'June to September', 'food beach hills', 'Green coast, pintxos and the titanium Guggenheim.', 'Guggenheim Museum Bilbao|La Concha beach San Sebastian|San Juan de Gaztelugatxe|Picos de Europa|Santiago de Compostela Cathedral|Santillana del Mar|Lakes of Covadonga|Cathedrals beach Ribadeo|Comillas El Capricho'),
    ],
  },
  {
    country: 'Japan', region: 'asia', perDay: 22000, places: [
      existing('Japan', 'Tokyo', 'city heritage food', 'Mount Fuji Chureito Pagoda|Fushimi Inari torii|Shibuya Crossing|Kinkakuji|Nara deer park|Osaka Castle|Senso-ji|Arashiyama bamboo grove|Itsukushima torii'),
      place('Tokyo', 'Tokyo', 'March to May and October to November', 'city food', 'Neon districts and quiet shrines, side by side.', 'Tokyo Tower|Meiji Shrine|Tokyo Skytree|Shinjuku night|Akihabara|Rainbow Bridge Tokyo|Ueno Park cherry blossom|Imperial Palace Tokyo|Odaiba'),
      place('Kyoto', 'Kyoto', 'March to May and October to November', 'heritage spiritual', 'Temple gardens, tea houses and lantern lanes.', 'Kiyomizu-dera|Gion|Ginkakuji|Ryoanji rock garden|Nijo Castle|Philosopher’s Path|Yasaka Pagoda|Tenryuji|Togetsukyo bridge'),
      place('Osaka and Nara', 'Osaka', 'March to May and October to November', 'city food heritage', 'Street food capital with ancient Nara next door.', 'Dotonbori|Todai-ji|Universal Studios Japan|Umeda Sky Building|Kasuga Taisha|Shitennoji|Kuromon market|Tsutenkaku|Osaka Aquarium Kaiyukan'),
      place('Hakone and Mount Fuji', 'Hakone', 'April to May and October to November', 'hills wellness', 'Hot-spring inns and Fuji across the lake.', 'Lake Ashi torii|Mount Fuji Kawaguchiko|Owakudani|Hakone ropeway|Oshino Hakkai|Hakone Open-Air Museum|Gotemba|Lake Ashi pirate ship|Fuji shibazakura'),
      place('Hokkaido', 'Sapporo', 'June to August and January to February', 'snow hills food', 'Snow festivals in winter, flower fields in summer.', 'Sapporo Snow Festival|Otaru canal|Furano lavender|Shirogane Blue Pond|Niseko|Mount Yotei|Lake Toya|Hakodate night view|Noboribetsu Jigokudani'),
      place('Hiroshima and Miyajima', 'Hiroshima', 'March to May and October to November', 'heritage island', 'The floating torii and a city rebuilt for peace.', 'Itsukushima Shrine|Hiroshima Peace Memorial|Miyajima deer|Hiroshima Castle|Mount Misen|Shukkeien|Kintai Bridge|Onomichi|Daisho-in'),
      place('Takayama and Shirakawa-go', 'Takayama', 'April to May and October to February', 'hills heritage snow', 'Thatched farmhouses in the Japan Alps.', 'Shirakawa-go|Takayama old town|Kenrokuen garden|Higashi Chaya Kanazawa|Matsumoto Castle|Kamikochi|Kanazawa Castle|Magome|Snow monkeys Jigokudani'),
      place('Okinawa', 'Naha', 'April to June and October', 'island beach wellness', 'Coral seas and a subtropical culture all its own.', 'Shurijo Castle|Kerama Islands|Cape Manzamo|Churaumi Aquarium|Kouri Bridge|Taketomi Island|Kabira Bay|Cape Hedo|Kokusai Street Naha'),
    ],
  },
  {
    country: 'Vietnam', region: 'asia', perDay: 9000, places: [
      existing('Vietnam', 'Hanoi', 'heritage beach food', 'Ha Long Bay|Hoi An lanterns|Golden Bridge Da Nang|Temple of Literature Hanoi|Sapa rice terraces|Trang An Ninh Binh|Imperial City Hue|Cai Rang floating market|Mui Ne sand dunes'),
      place('Hanoi', 'Hanoi', 'October to April', 'city food heritage', 'Old Quarter lanes, lake walks and egg coffee.', 'Hoan Kiem Lake|Hanoi Old Quarter|Ho Chi Minh Mausoleum|One Pillar Pagoda|Tran Quoc Pagoda|Hanoi Train Street|St. Joseph’s Cathedral Hanoi|Thang Long water puppet|Long Bien Bridge'),
      place('Ha Long Bay', 'Ha Long', 'October to April', 'island beach', 'Overnight cruises among two thousand limestone islets.', 'Ha Long Bay junk boat|Sung Sot Cave|Ti Top Island|Lan Ha Bay|Cat Ba Island|Bai Tu Long Bay|Ha Long Bay kayaking|Thien Cung Cave|Bai Chay Bridge'),
      place('Da Nang and Ba Na Hills', 'Da Nang', 'February to August', 'beach city hills', 'The Golden Bridge held up by giant stone hands.', 'Golden Bridge Ba Na Hills|My Khe beach|Dragon Bridge Da Nang|Marble Mountains|Linh Ung Pagoda|Ba Na Hills French village|Hai Van Pass|My Son Sanctuary|Da Nang Cathedral'),
      place('Hoi An', 'Hoi An', 'February to April', 'heritage food beach', 'A lantern-lit trading town on a slow river.', 'Japanese Covered Bridge Hoi An|Hoi An ancient town|Thu Bon River lanterns|An Bang beach|Coconut boat Hoi An|Tra Que vegetable village|Phuc Kien Assembly Hall|Hoi An market|Cham Islands'),
      place('Ho Chi Minh City', 'Ho Chi Minh City', 'December to April', 'city food', 'Fast, friendly Saigon with the delta a day away.', 'Notre-Dame Cathedral Saigon|Ben Thanh Market|Saigon Central Post Office|Cu Chi tunnels|Independence Palace|Bitexco Financial Tower|Jade Emperor Pagoda|Nguyen Hue street|Mekong Delta boat'),
      place('Phu Quoc', 'Duong Dong', 'November to April', 'island beach wellness', 'Sunset beaches and the long sea cable car.', 'Sao Beach Phu Quoc|Hon Thom cable car|Phu Quoc sunset|Grand World Phu Quoc|Long Beach Phu Quoc|Ho Quoc Pagoda|Phu Quoc night market|An Thoi islands|Ong Lang beach'),
      place('Sapa', 'Sapa', 'March to May and September to November', 'hills adventure', 'Terraced valleys and hill villages above the clouds.', 'Muong Hoa valley|Fansipan summit|Cat Cat village|Silver Waterfall Sapa|O Quy Ho Pass|Ta Van village|Sapa stone church|Love Waterfall Sapa|Ham Rong Mountain'),
      place('Ninh Binh', 'Ninh Binh', 'January to April', 'heritage adventure', 'Rowboats through karst caves and rice fields.', 'Tam Coc|Mua Cave viewpoint|Bai Dinh Pagoda|Hoa Lu ancient capital|Bich Dong Pagoda|Van Long nature reserve|Cuc Phuong National Park|Phat Diem Cathedral|Thung Nham bird park'),
    ],
  },
  {
    country: 'United States', region: 'americas', perDay: 26000, places: [
      existing('New York & East Coast', 'New York', 'city heritage', 'Statue of Liberty|Times Square|Brooklyn Bridge|Central Park|Niagara Falls|United States Capitol|Lincoln Memorial|Empire State Building|Liberty Bell'),
      place('Los Angeles', 'Los Angeles', 'March to May and September to November', 'city beach', 'Studios, Pacific piers and the Hollywood hills.', 'Hollywood Sign|Santa Monica Pier|Griffith Observatory|Universal Studios Hollywood|Venice Beach California|Walt Disney Concert Hall|Disneyland Anaheim|Getty Center|Rodeo Drive'),
      place('San Francisco', 'San Francisco', 'September to November', 'city food', 'Golden Gate fog, cable cars and wine country.', 'Golden Gate Bridge|Alcatraz Island|San Francisco cable car|Painted Ladies|Lombard Street|Fisherman’s Wharf|Napa Valley vineyard|Bixby Creek Bridge|Palace of Fine Arts'),
      place('Las Vegas and Grand Canyon', 'Las Vegas', 'March to May and September to November', 'city adventure', 'The Strip at night, then red-rock silence.', 'Las Vegas Strip|Grand Canyon South Rim|Bellagio fountains|Hoover Dam|Antelope Canyon|Horseshoe Bend|Red Rock Canyon Nevada|Fremont Street|Valley of Fire'),
      place('Orlando and Florida', 'Orlando', 'March to May and October to November', 'city beach', 'Theme park capital with beaches and a space centre.', 'Cinderella Castle Magic Kingdom|Universal Orlando|Kennedy Space Center|South Beach Miami|Everglades|Epcot|Clearwater Beach|Seven Mile Bridge|SeaWorld Orlando'),
      place('Washington D.C.', 'Washington', 'March to May and September to November', 'heritage city', 'Monuments, museums and blossom along the Tidal Basin.', 'White House|Washington Monument|Jefferson Memorial cherry blossoms|Smithsonian National Air and Space Museum|Library of Congress|Thomas Jefferson Building|Arlington National Cemetery|National Mall|Georgetown canal'),
      place('Chicago', 'Chicago', 'May to October', 'city food', 'Architecture river cruises and lakefront parks.', 'Cloud Gate|Chicago River skyline|Willis Tower Skydeck|Navy Pier|Millennium Park|Buckingham Fountain|Magnificent Mile|Chicago Theatre|Lake Michigan Chicago skyline'),
      place('Hawaii', 'Honolulu', 'April to June and September to November', 'island beach adventure', 'Volcanoes, reef lagoons and Pacific sunsets.', 'Waikiki Beach|Diamond Head|Na Pali Coast|Hanauma Bay|Haleakala sunrise|Hawaii Volcanoes National Park|Lanikai Beach|Waimea Canyon|Road to Hana'),
      place('Yellowstone and the Rockies', 'Jackson', 'June to September', 'wildlife adventure hills', 'Geysers, bison and jagged Teton peaks.', 'Old Faithful|Grand Prismatic Spring|Grand Teton|Bison Yellowstone|Lower Yellowstone Falls|Mammoth Hot Springs|Moraine Park Rocky Mountain|Maroon Bells|Jackson Lake'),
    ],
  },
  {
    country: 'France', region: 'europe', perDay: 24000, places: [
      place('Paris', 'Paris', 'April to June and September to October', 'city heritage food', 'The Eiffel Tower, the Louvre and long evenings by the Seine.', 'Eiffel Tower|Louvre Museum|Arc de Triomphe|Notre-Dame cathedral|Sacre-Coeur and Montmartre|Seine river cruise|Palace of Versailles|Champs-Elysees|Musee d’Orsay'),
    ],
  },
  {
    country: 'Europe', region: 'europe', perDay: 27000, places: [
      place('Europe by Rail', 'Paris', 'April to October and December', 'rail city heritage', 'Scenic trains and fast lines linking Europe’s great cities and Alpine passes.', 'TGV from Paris to Switzerland|GoldenPass panoramic line|Glacier Express|Bernina Express|Italy by Frecciarossa|Austria by Railjet|Semmering mountain railway|Rhine Valley by train|Eurostar to London'),
    ],
  },
  {
    country: 'Turkey', region: 'europe', perDay: 14000, places: [
      place('Turkey Grand Tour', 'Istanbul', 'April to June and September to November', 'heritage city food adventure', 'Istanbul, the balloons of Cappadocia, Pamukkale and the ancient city of Ephesus.', 'Hagia Sophia|Blue Mosque|Topkapi Palace|Bosphorus cruise|Cappadocia hot air balloons|Goreme fairy chimneys|Pamukkale terraces|Ephesus|Antalya old town'),
    ],
  },
  {
    country: 'Africa', region: 'africa', perDay: 32000, places: [
      place('African Safari', 'Arusha', 'June to October and January to February', 'wildlife adventure', 'Game drives across Tanzania’s Serengeti and the Ngorongoro Crater.', 'Serengeti National Park|Ngorongoro Crater|Tarangire National Park|Lake Manyara|Serengeti lion country|Serengeti cheetah plains|Great Migration|Mount Kilimanjaro views|Maasai village visit'),
    ],
  },
  {
    country: 'Kenya', region: 'africa', perDay: 24000, places: [
      place('Masai Mara', 'Nairobi', 'July to October and January to February', 'wildlife adventure', 'Big cats, open savannah and, from July, the wildebeest migration.', 'Masai Mara game drive|Masai Mara lions|Mara River|Maasai village|Masai Mara balloon safari|Masai Mara elephants|Masai Mara cheetahs|Masai Mara giraffes|Masai Mara sunset drive'),
      place('Kenya Grand Tour', 'Nairobi', 'June to October and January to March', 'wildlife heritage beach', 'Rift Valley lakes, Amboseli’s elephants and the coast at Diani.', 'Nairobi National Park|Giraffe Centre Nairobi|Lake Nakuru|Amboseli National Park|Lake Naivasha|Tsavo East National Park|Samburu National Reserve|Diani Beach|Fort Jesus Mombasa'),
    ],
  },
];
