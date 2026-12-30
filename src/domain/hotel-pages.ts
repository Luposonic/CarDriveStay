/**
 * Editorial content for each hotel's landing page, keyed by primary LiteAPI id.
 *
 * Photos are the hotel's own, from LiteAPI, chosen by eye on 28 and 31 Dec 2026 (first one leads).
 * Keep parking copy within what curated-hotels.ts records: none of it is confirmed with the hotels.
 * Seasonal closures are the usual pattern, not live road status.
 */
import { CURATED_HOTELS, type CuratedHotel } from "./curated-hotels";

export type PagePhoto = { url: string; alt: string; position?: string };

export type HotelPage = {
  slug: string;
  /** Short place label, e.g. "Chianti, Tuscany". */
  area: string;
  /** One or two words on parking for image captions. */
  parkingTag: string;
  /** One sentence: why a driver would stay here. */
  lead: string;
  parkingTitle: string;
  roadsTitle: string;
  roadsSummary: string;
  stay: { title: string; body: string };
  roads: { name: string; note: string }[];
  photos: PagePhoto[];
};

const cupid = (id: string, alt: string, position?: string): PagePhoto => ({ url: `https://static.cupid.travel/hotels/${id}.jpg`, alt, position });

const PAGES: Record<string, HotelPage> = {
  lp5380c: {
    slug: "castel-monastero",
    area: "Chianti, Tuscany",
    parkingTag: "Valet",
    lead: "A walled Tuscan hamlet with the Chiantigiana on one side and the Crete Senesi on the other.",
    parkingTitle: "Valet or self-park",
    roadsTitle: "Between two classics",
    roadsSummary: "Vineyard bends to the north-west and open clay hills to the south, both within a morning's drive.",
    stay: { title: "A hamlet of its own", body: "Rooms sit around a brick piazza, with two restaurants, a spa and pools, so the cars can stay put once you arrive." },
    roads: [
      { name: "SR222 Chiantigiana", note: "The wine road between Florence and Siena, through Greve and Castellina in Chianti." },
      { name: "Crete Senesi loop", note: "Bare, rolling clay hills south-east of Siena, around Asciano." },
    ],
    photos: [
      cupid("ex_40b1ec82_z", "The brick piazza and tower at Castel Monastero"),
      cupid("ex_009e49df_z", "Castel Monastero among woodland from the air"),
      cupid("ex_4efed413_z", "A red scooter above the Chianti hills"),
      cupid("ex_6b2cf49f_z", "The pools below the hamlet"),
    ],
  },
  lp65d66: {
    slug: "castello-di-casole",
    area: "Val d'Elsa, Tuscany",
    parkingTag: "Valet",
    lead: "A hilltop castle at the end of a cypress-lined drive, on the way to Volterra.",
    parkingTitle: "Valet or self-park",
    roadsTitle: "The road to Volterra",
    roadsSummary: "The SR68 climbs to Volterra and runs on towards the coast. Quieter hills start to the south-west.",
    stay: { title: "A proper arrival", body: "A Belmond hotel with two restaurants, an outdoor pool, a spa and terraces facing the hills you just drove through." },
    roads: [
      { name: "Volterra and the SR68", note: "Up from Colle di Val d'Elsa to the walls of Volterra, then down towards Cecina and the sea." },
      { name: "Colline Metallifere", note: "Wooded, winding country south-west of the hotel, towards Massa Marittima." },
    ],
    photos: [
      cupid("323501035", "The cypress-lined drive up to Castello di Casole"),
      cupid("259742604", "Castello di Casole at dusk", "85% 50%"),
      cupid("538812725", "A terrace with red geraniums facing the hills"),
      cupid("157805873", "The castle and its grounds from the air"),
    ],
  },
  lp6cdbd: {
    slug: "palazzo-di-varignana",
    area: "Bologna hills, Emilia",
    parkingTag: "Large bays",
    lead: "A hillside resort in Motor Valley, close to Imola and the old Mille Miglia passes.",
    parkingTitle: "Room for trailers",
    roadsTitle: "Motor Valley on the doorstep",
    roadsSummary: "Imola is the next town along the Via Emilia, Maranello is a day trip, and the Futa climbs south from Bologna.",
    stay: { title: "Space for a group", body: "A large resort with seven outdoor pools, open May to September, and a 2,500 m² spa for anyone who would rather not drive." },
    roads: [
      { name: "Futa and Raticosa passes", note: "The SS65, the old Bologna to Florence road, used in many editions of the Mille Miglia." },
      { name: "Imola circuit", note: "The Autodromo Enzo e Dino Ferrari. Check the calendar before you go." },
      { name: "Maranello day trip", note: "Ferrari's home town and its museum, west beyond Bologna." },
    ],
    photos: [
      cupid("565948438", "The paved approach at Palazzo di Varignana"),
      cupid("168527805", "The palazzo and gardens from the air"),
      cupid("565948408", "The resort in the hills above the Via Emilia"),
      cupid("565948410", "Hillside rooms at Palazzo di Varignana"),
    ],
  },
  lp6556b87d: {
    slug: "forestis",
    area: "Brixen, Dolomites",
    parkingTag: "Garage",
    lead: "High on the Plose above Brixen, with a garage and a mountain road to reach it.",
    parkingTitle: "Garage and roofed spaces",
    roadsTitle: "The drive up counts",
    roadsSummary: "The Plose road climbs from Brixen to the hotel, and the Passo delle Erbe is close by.",
    stay: { title: "Peaks from the room", body: "Suites with balconies facing the Dolomites, a pool terrace and a spa. A quiet place to stop, better for couples than convoys." },
    roads: [
      { name: "Plose road", note: "The climb from Brixen to the hotel. Expect snow in winter." },
      { name: "Passo delle Erbe", note: "Narrow and dramatic, beneath the Peitlerkofel. Normally closed in winter, so check before you set off." },
    ],
    photos: [
      cupid("294328499", "The pool terrace at Forestis facing the Dolomites at dusk"),
      cupid("266264805", "The road past Forestis through the pines"),
      cupid("242740033", "A fire pit with the Dolomites behind"),
      cupid("266261366", "A suite terrace with mountain views"),
    ],
  },
  lp655b1a84: {
    slug: "alpenroyal",
    area: "Val Gardena, Dolomites",
    parkingTag: "Covered",
    lead: "Underground parking in Selva, with the Sella Ronda passes starting from the door.",
    parkingTitle: "Underground and covered",
    roadsTitle: "Four passes, one loop",
    roadsSummary: "Gardena, Campolongo, Pordoi and Sella make one circuit, and you can start it straight after breakfast.",
    stay: { title: "Made for early starts", body: "A family-style alpine hotel with three pools, saunas and a gourmet restaurant to come back to." },
    roads: [
      { name: "Sella Ronda", note: "The Gardena, Campolongo, Pordoi and Sella passes. Go early in summer, and check for bike-day closures in June and September." },
    ],
    photos: [
      cupid("48776831", "The red and timber front of Alpenroyal in summer", "70% 50%"),
      cupid("542403592", "A car charging in the garage at Alpenroyal"),
      cupid("190654315", "The gardens and pool with Val Gardena behind"),
      cupid("221661263", "The garden terrace below the forest"),
    ],
  },
  lp320f4: {
    slug: "hotel-du-castellet",
    area: "Le Castellet, Provence",
    parkingTag: "Secure",
    lead: "Next to Circuit Paul Ricard, with a secure car park and the coast road within reach.",
    parkingTitle: "Secure, with valet",
    roadsTitle: "Track and coast",
    roadsSummary: "The former French Grand Prix circuit is minutes away, and the cliffs above Cassis are an easy run.",
    stay: { title: "Calm after the circuit", body: "Colonnades, gardens and a long pool looking towards the sea, with a spa and Mediterranean cooking." },
    roads: [
      { name: "Circuit Paul Ricard", note: "About 1.5 km away. Event weekends change both the traffic and the room rates." },
      { name: "Route des Crêtes", note: "The clifftop road between Cassis and La Ciotat. It can close in high wind." },
    ],
    photos: [
      cupid("ex_11d0f151_z", "The white colonnade at Hôtel du Castellet"),
      cupid("ex_4cd843e8_z", "The garden terrace with palms"),
      cupid("ex_58e91b8a_z", "Pines and pool with the hills beyond"),
      cupid("ex_98611e31_z", "The long pool and lawns"),
    ],
  },
  lp464f1: {
    slug: "la-bastide-de-moustiers",
    area: "Verdon, Provence",
    parkingTag: "Free",
    lead: "A small country house below the cliffs of Moustiers, at the start of the Verdon rim roads.",
    parkingTitle: "Free, on site",
    roadsTitle: "The Verdon, both sides",
    roadsSummary: "Take one rim of the gorge out and the other one home, with Moustiers at the start and finish.",
    stay: { title: "Dinner worth arriving for", body: "Alain Ducasse's Provençal house, cooking from its own kitchen garden. Small, so book early for a group." },
    roads: [
      { name: "Gorges du Verdon rim roads", note: "The D952 follows the north side and the D71 Corniche Sublime the south." },
      { name: "Route des Crêtes, La Palud", note: "A one-way viewpoint loop off the D952. Its middle section closes from about late November to late March." },
    ],
    photos: [
      cupid("94321634", "La Bastide de Moustiers below the cliffs"),
      cupid("110632700", "An archway onto the shaded terrace"),
      cupid("95235324", "The stone front door framed by climbers"),
      cupid("25189563", "The village of Moustiers-Sainte-Marie under its cliffs"),
    ],
  },
  lp7653a: {
    slug: "coquillade-provence",
    area: "Luberon, Provence",
    parkingTag: "Private",
    lead: "A restored hamlet among Luberon vines, with Mont Ventoux on the horizon.",
    parkingTitle: "Private, on site",
    roadsTitle: "Ventoux country",
    roadsSummary: "The Giant of Provence and the Nesque gorge fit into one long, very good day.",
    stay: { title: "Easy to stay two nights", body: "Three restaurants, indoor and outdoor pools, a spa and EV charging listed on site." },
    roads: [
      { name: "Mont Ventoux", note: "Three roads up, from Bédoin, Malaucène and Sault. The summit road closes in winter." },
      { name: "Gorges de la Nesque", note: "The D942 cut into the cliff between Sault and Villes-sur-Auzon." },
    ],
    photos: [
      cupid("241829596", "Lavender in front of the stone buildings at Coquillade"),
      cupid("455238589", "A shaded loggia beside the pool"),
      cupid("455238437", "A vine-covered house on the estate"),
      cupid("455238766", "The restaurant terrace among the gardens"),
    ],
  },
  lp6571d462: {
    slug: "auberge-du-pere-bise",
    area: "Lake Annecy, French Alps",
    parkingTag: "Valet",
    lead: "On the water at Talloires, at the foot of the Col de la Forclaz.",
    parkingTitle: "Free valet, on site",
    roadsTitle: "A pass from the village",
    roadsSummary: "The Forclaz climbs straight out of Talloires, and the Aravis is the longer day out.",
    stay: { title: "Park up, sit by the lake", body: "Jean Sulpice's lakeside inn, with a gourmet restaurant, a bistro and a jetty for the end of the day." },
    roads: [
      { name: "Col de la Forclaz", note: "About 10 km up from Talloires to a viewpoint over the lake at 1,150 m." },
      { name: "Col des Aravis", note: "The pass above La Clusaz, with views to Mont Blanc on a clear day." },
    ],
    photos: [
      cupid("47930270", "Auberge du Père Bise from the water at Talloires"),
      cupid("104082167", "The auberge below snow-topped mountains"),
      cupid("100812578", "Lake Annecy and the Talloires bay from above"),
      cupid("100808006", "Loungers on the lake terrace"),
    ],
  },
  lp62c21: {
    slug: "borgo-dei-conti",
    area: "Perugia hills, Umbria",
    parkingTag: "Free",
    lead: "A country estate in the Umbrian hills, within reach of the Magione circuit and Lake Trasimeno.",
    parkingTitle: "Free, on site",
    roadsTitle: "Umbria's own circuit",
    roadsSummary: "The Autodromo dell'Umbria at Magione is under half an hour away, with the lake just beyond it.",
    stay: { title: "Grounds to come back to", body: "A Relais & Châteaux house with wooded gardens, a pool and a spa, well away from any town." },
    roads: [
      { name: "Autodromo dell'Umbria, Magione", note: "A short national circuit, listed at 26 to 28 minutes by car. Check the calendar before you go." },
      { name: "Lake Trasimeno loop", note: "The quiet roads around the lake, through Castiglione del Lago and Passignano." },
    ],
    photos: [
      cupid("148170980", "The drive and cedars in front of Borgo dei Conti"),
      cupid("528095027", "The pool and terraces on the estate"),
      cupid("590979858", "A brick terrace between the estate buildings"),
      cupid("25460394", "The villa and its drive at night"),
    ],
  },
  lpd4b70: {
    slug: "monastero-di-cortona",
    area: "Cortona, Tuscany",
    parkingTag: "Garage",
    lead: "A former monastery inside Cortona's walls, with garage parking on request and a view over the Valdichiana.",
    parkingTitle: "Garage, on request",
    roadsTitle: "Tuscany meets Umbria",
    roadsSummary: "The Val d'Orcia lies to the south-west and Lake Trasimeno just below, with Magione's circuit on the far side.",
    stay: { title: "A town on foot", body: "A pool, a spa under stone vaults and Cortona's lanes outside. Spaces are limited and the approach is tight, so ask before bringing a group." },
    roads: [
      { name: "Val d'Orcia", note: "Across the Valdichiana to Montepulciano and Pienza, then the cypress ridges beyond." },
      { name: "Lake Trasimeno and Magione", note: "Down to the lake shore and on to the Autodromo dell'Umbria." },
    ],
    photos: [
      cupid("348030061", "The garden and pool at Monastero di Cortona"),
      cupid("169682937", "The pool below the Cortona hills"),
      cupid("189355297", "The pergola terrace beside the pool"),
      cupid("348027623", "Loungers looking over the valley"),
    ],
  },
  lpe4a35: {
    slug: "opera02",
    area: "Motor Valley, Emilia",
    parkingTag: "Free",
    lead: "Lambrusco vineyards in the hills near Maranello, with Ferrari, Pagani and Lamborghini all within a day.",
    parkingTitle: "Free, on site",
    roadsTitle: "Three marques, one valley",
    roadsSummary: "Maranello is the nearest, Pagani sits on the plain below and Sant'Agata Bolognese is a little further north.",
    stay: { title: "Small and rural", body: "A wine estate with only a few suites, a pool over the vines and its own restaurant. Better for a few cars than a full club." },
    roads: [
      { name: "Ferrari Museum, Maranello", note: "The closest of the three, in the next valley. Tickets are bought from the museum." },
      { name: "Pagani, San Cesario sul Panaro", note: "The Horacio Pagani museum and atelier. Atelier tours need a reservation." },
      { name: "Lamborghini museum, Sant'Agata Bolognese", note: "At the factory, north of the Via Emilia. Factory tours need booking well ahead." },
    ],
    photos: [
      cupid("518015004", "Lambrusco on the terrace above the pool and vineyards at Opera02"),
      cupid("518009128", "The vineyards around Opera02 from the air"),
      cupid("518015492", "Red autumn vines below the estate"),
      cupid("491430585", "Dinner on the terrace facing the hills"),
    ],
  },
  lpfe198: {
    slug: "rua-frati-48",
    area: "Modena, Emilia",
    parkingTag: "Garage",
    lead: "A five-star hotel in the old centre of Modena, with garage parking listed and the Enzo Ferrari museum close by.",
    parkingTitle: "Garage and valet listed",
    roadsTitle: "Enzo's home town",
    roadsSummary: "The Enzo Ferrari museum is about a kilometre away, and Maranello, Pagani and Lamborghini are all short drives.",
    stay: { title: "The one city stop", body: "Not a country house, but the easiest base for a museum day, with a spa and dinner in Modena on foot. Ask the hotel how to drive in, as it sits in the old town." },
    roads: [
      { name: "Museo Enzo Ferrari, Modena", note: "Enzo's birthplace and a modern gallery beside it." },
      { name: "Ferrari Museum, Maranello", note: "South of the city, near the factory gates." },
      { name: "Pagani and Lamborghini", note: "San Cesario sul Panaro and Sant'Agata Bolognese, both east of Modena. Book any factory tour ahead." },
    ],
    photos: [
      cupid("201105939", "The painted front of Rua Frati 48 in Modena"),
      cupid("201107614", "The arcade and red blinds at the entrance"),
      cupid("201131392", "A room with a painted ceiling"),
      cupid("201109105", "The restaurant at Rua Frati 48"),
    ],
  },
  lp49408: {
    slug: "villa-abbondanzi",
    area: "Faenza, Romagna",
    parkingTag: "Free",
    lead: "A villa in its own park outside Faenza, one town along from the Imola circuit.",
    parkingTitle: "Free, on site",
    roadsTitle: "Imola, then the Apennines",
    roadsSummary: "The circuit is about 15 km up the Via Emilia, and the old Faenza to Florence road starts from town.",
    stay: { title: "Space around the villa", body: "Gardens, an outdoor pool, a spa and a restaurant, on the flat ground just outside Faenza." },
    roads: [
      { name: "Imola circuit", note: "The Autodromo Enzo e Dino Ferrari, listed at 18 minutes by car. Check the calendar before you go." },
      { name: "Colla di Casaglia, SR302", note: "Through Brisighella and Marradi, over the pass at 913 m and down to Borgo San Lorenzo, near Mugello. Storms have closed it before, so check first." },
    ],
    photos: [
      cupid("293151657", "Villa Abbondanzi and its park from the air"),
      cupid("78822091", "Roses in front of the garden buildings"),
      cupid("487844670", "The outdoor pool among the trees"),
      cupid("78821667", "The pool terrace and tiled roofs"),
    ],
  },
  lp39fb4: {
    slug: "l-albereta",
    area: "Franciacorta, Lombardy",
    parkingTag: "Garage",
    lead: "A creeper-covered villa above the Franciacorta vines, between a Porsche test track and Mille Miglia country.",
    parkingTitle: "Garage and valet",
    roadsTitle: "Porsche and the Mille Miglia",
    roadsSummary: "The Porsche Experience Center is a short run south at Castrezzato, and Brescia, where the Mille Miglia starts, is about 20 minutes away.",
    stay: { title: "Wine country, well run", body: "A Relais & Châteaux hotel with three restaurants, a large spa and a pool facing the vineyards." },
    roads: [
      { name: "Porsche Experience Center Franciacorta", note: "A 2.5 km circuit with training areas, at Castrezzato. Driving sessions are booked with Porsche." },
      { name: "Brescia and the Mille Miglia museum", note: "The start and finish city of the Mille Miglia, with its museum on the eastern edge. Check opening days." },
      { name: "Lake Iseo shore road", note: "Around the smallest of the big lakes, about 15 minutes north." },
    ],
    photos: [
      cupid("59203439", "L'Albereta above the Franciacorta vines"),
      cupid("501489285", "The creeper-covered villa behind a maple"),
      cupid("470843795", "The pool below the vineyard slope"),
      cupid("501489651", "The garden pavilion"),
    ],
  },
  lp1eba7: {
    slug: "hotel-de-la-ville-monza",
    area: "Monza, Lombardy",
    parkingTag: "Private",
    lead: "Opposite Monza's royal palace, about 3.5 km from the Autodromo.",
    parkingTitle: "Private, on site",
    roadsTitle: "The Temple of Speed",
    roadsSummary: "The circuit sits inside the park behind the palace, and Alfa Romeo's museum at Arese is across the north of Milan.",
    stay: { title: "Old-school comfort", body: "A Small Luxury Hotels address with panelled rooms and the Derby Grill restaurant. It is in town, so expect it to fill for race weekends." },
    roads: [
      { name: "Autodromo Nazionale Monza", note: "Listed at six minutes by car. Race and track-day dates change what you can see." },
      { name: "Museo Alfa Romeo, Arese", note: "About 70 cars over three floors. Closed on Tuesdays when last checked." },
    ],
    photos: [
      cupid("211404157", "The green front steps of Hotel de la Ville in Monza"),
      cupid("311357020", "Hotel de la Ville at dusk"),
      cupid("600045246", "A room hung with old motor racing photographs"),
      cupid("597517278", "The glass-roofed restaurant terrace"),
    ],
  },
  lp5587c: {
    slug: "mandarin-oriental-lago-di-como",
    area: "Lake Como, Lombardy",
    parkingTag: "Covered",
    lead: "Lakeside villas at Blevio, on the road to Bellagio and across the water from Villa d'Este.",
    parkingTitle: "Private and covered",
    roadsTitle: "The lake road",
    roadsSummary: "The narrow shore road runs from the hotel to Bellagio, and the Monza circuit is a morning's outing to the south.",
    stay: { title: "The grand one", body: "Terraces over the water, a spa and a pool. It is one of the most expensive stops on this list, and rates can be hard to find in winter." },
    roads: [
      { name: "SS583 Como to Bellagio", note: "Tight, walled and slow, with the lake below all the way. Go early." },
      { name: "Madonna del Ghisallo", note: "The climb above Bellagio to the cyclists' chapel, with a view back over the lake." },
      { name: "Autodromo Nazionale Monza", note: "South towards Milan. Check what is running before you go." },
    ],
    photos: [
      cupid("588126431", "The terrace at Mandarin Oriental beside Lake Como"),
      cupid("588126423", "The villas on the shore at Blevio"),
      cupid("588126414", "The pool deck above the lake"),
      cupid("588126449", "A stone terrace facing the mountains"),
    ],
  },
  lp4f476: {
    slug: "il-boscareto",
    area: "Barolo, Piedmont",
    parkingTag: "Covered",
    lead: "Covered parking on a ridge in Barolo country, with the Alta Langa roads starting to the south.",
    parkingTitle: "Covered, limited spaces",
    roadsTitle: "Barolo and the high hills",
    roadsSummary: "Short, twisting roads link the wine villages, and the Alta Langa climbs away behind them.",
    stay: { title: "Looking over the vines", body: "A modern five-star resort with an indoor pool, a spa and a terrace facing Serralunga's castle and the Alps." },
    roads: [
      { name: "Barolo villages loop", note: "Serralunga, Monforte, Barolo and La Morra, all within a few kilometres of each other." },
      { name: "Alta Langa", note: "Higher, emptier ridge roads towards Murazzano and Bossolasco." },
      { name: "Museo dell'Automobile, Turin", note: "Italy's national car museum, a longer drive north." },
    ],
    photos: [
      cupid("417191899", "Il Boscareto and its lawn"),
      cupid("547991446", "The terrace facing the Langhe hills and the Alps"),
      cupid("417021704", "A balcony over the vineyards"),
      cupid("547989340", "Serralunga d'Alba and its castle from the hotel"),
    ],
  },
  lp383e2: {
    slug: "ile-rousse-bandol",
    area: "Bandol, Provence",
    parkingTag: "Valet",
    lead: "A seafront hotel in Bandol with secured valet parking, down the hill from Circuit Paul Ricard.",
    parkingTitle: "Secured, by valet",
    roadsTitle: "Paul Ricard by the sea",
    roadsSummary: "The circuit is up on the plateau behind the town, and the clifftop Route des Crêtes is along the coast at La Ciotat.",
    stay: { title: "Beach after the track", body: "A sea-water spa, a pool and a restaurant above Renecros bay, with the port a short walk away." },
    roads: [
      { name: "Circuit Paul Ricard", note: "About 13 km inland in a straight line, up through the Bandol vineyards. Event weekends fill the area." },
      { name: "Route des Crêtes", note: "The clifftop road between La Ciotat and Cassis. It can close in high wind." },
    ],
    photos: [
      cupid("208612459", "The terraces of Île Rousse in Bandol"),
      cupid("208612846", "Bandol's harbour front and palms"),
      cupid("450280294", "Parasols on the beach below the hotel"),
      cupid("450244185", "A slatted balcony facing the sea"),
    ],
  },
  lp340df: {
    slug: "terre-blanche",
    area: "Pays de Fayence, Provence",
    parkingTag: "Secure",
    lead: "Covered, secured parking on a hillside estate between the Riviera and the Verdon.",
    parkingTitle: "Covered and secured",
    roadsTitle: "Up to the Route Napoléon",
    roadsSummary: "Grasse and the Route Napoléon are to the east, and the Verdon gorge is a full day out to the north-west.",
    stay: { title: "Room to spread out", body: "A golf resort with four restaurants, a spa and a long pool. Suites and villas are spread around the estate." },
    roads: [
      { name: "Route Napoléon", note: "The N85 from Grasse to Castellane, wide, fast and rarely straight." },
      { name: "Gorges du Verdon", note: "On from Castellane to the rim roads above the river." },
    ],
    photos: [
      cupid("ex_82d242e1_z", "The infinity pool at Terre Blanche"),
      cupid("ex_9a8d18bf_z", "The lake and wooded hills on the estate"),
      cupid("ex_76755386_z", "A private terrace at sunset"),
      cupid("ex_ef733b7e_z", "The grounds with the Var hills behind"),
    ],
  },
  lp374fb: {
    slug: "domaine-du-mas-de-pierre",
    area: "Saint-Paul-de-Vence, Riviera",
    parkingTag: "Garage",
    lead: "An underground garage below Saint-Paul-de-Vence, with the Col de Vence behind and Monaco along the coast.",
    parkingTitle: "Underground, by valet",
    roadsTitle: "Cols above, Monaco below",
    roadsSummary: "The Col de Vence starts a few kilometres away, and Monaco's car collection is an easy trip along the coast.",
    stay: { title: "A village of bastides", body: "Stone houses in gardens, two pools, a large spa and two restaurants below the old village." },
    roads: [
      { name: "Col de Vence", note: "Up from Vence to a bare limestone plateau at 963 m, with the sea behind you." },
      { name: "Gorges du Loup", note: "A loop through the gorge by way of Gourdon and Tourrettes-sur-Loup." },
      { name: "Monaco", note: "The Grand Prix streets, and the Prince's car collection on Port Hercule." },
    ],
    photos: [
      cupid("310021770", "The pool and stone houses at Mas de Pierre"),
      cupid("306115013", "The estate below Saint-Paul-de-Vence from the air"),
      cupid("305199610", "The lagoon pool and its sandy edge"),
      cupid("96668593", "A room looking out to the hills"),
    ],
  },
};

export type FeaturedHotel = CuratedHotel & { id: string; page: HotelPage };

/** Every curated hotel that has a landing page, in list order. */
export const HOTELS_WITH_PAGES: FeaturedHotel[] = CURATED_HOTELS.flatMap((h) => {
  const id = h.liteapiIds[0];
  return PAGES[id] ? [{ ...h, id, page: PAGES[id] }] : [];
});

const bySlug = new Map(HOTELS_WITH_PAGES.map((h) => [h.page.slug, h]));
const byAnyId = new Map(HOTELS_WITH_PAGES.flatMap((h) => h.liteapiIds.map((id) => [id, h] as const)));

export const hotelBySlug = (slug: string): FeaturedHotel | undefined => bySlug.get(slug);
export const hotelPageFor = (liteapiId: string): FeaturedHotel | undefined => byAnyId.get(liteapiId);

/** Landing page link, keeping the visitor's dates and party if they have searched. */
export function hotelHref(liteapiId: string, query?: Record<string, string>): string | undefined {
  const h = byAnyId.get(liteapiId);
  if (!h) return undefined;
  return `/hotels/${h.page.slug}${query ? `?${new URLSearchParams(query)}` : ""}`;
}

/** The four hotels shown on the homepage, each from a different region. */
export const HOMEPAGE_HOTELS: FeaturedHotel[] = ["lp65d66", "lp320f4", "lp6571d462", "lp655b1a84"].map((id) => byAnyId.get(id)!);
