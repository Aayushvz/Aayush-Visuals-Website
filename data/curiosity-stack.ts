/*
  The Curiosity Stack — Data Architecture
  
  Curated configuration for the 4 archive overlays:
  1. The Soundtrack (Music)
  2. Between the Lines (Books)
  3. The Aftercredits (Movies)
  4. Player Two (Games)

  All content is cleanly separated from presentation. Add, modify or replace
  entries here without touching any UI component.
*/

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  year?: string;
  duration?: string;
  genre?: string;
  coverImage?: string;
  spotifyUrl?: string;
  note?: string;
}

export interface MusicArchiveData {
  archiveNo: string;
  title: string;
  eyebrow: string;
  tagline: string;
  intro: string;
  spotifyPlaylistUrl?: string;
  favoriteArtists: string[];
  currentRotation: MusicTrack[];
  allTracks: MusicTrack[];
}

export interface BookItem {
  id: string;
  title: string;
  author: string;
  year: string;
  genre: string;
  status: "READ" | "CURRENTLY READING" | "WANT TO READ";
  coverImage?: string;
  accentColor?: string;
  whyRecommend: string;
  personalThoughts: string;
  favoriteTakeaway: string;
  quote?: string;
}

export interface BooksArchiveData {
  archiveNo: string;
  title: string;
  eyebrow: string;
  tagline: string;
  intro: string;
  books: BookItem[];
}

export interface MovieItem {
  id: string;
  title: string;
  year: string;
  director: string;
  genre: string[];
  posterImage?: string;
  category: "FAVORITES" | "WATCHLIST" | "VISUAL INSPIRATION";
  recommendation: string;
  cinematographyNote?: string;
  letterboxdUrl?: string;
  imdbUrl?: string;
}

export interface MoviesArchiveData {
  archiveNo: string;
  title: string;
  eyebrow: string;
  tagline: string;
  intro: string;
  categories: ("ALL" | "FAVORITES" | "WATCHLIST" | "VISUAL INSPIRATION")[];
  movies: MovieItem[];
}

export interface GameItem {
  id: string;
  title: string;
  platform: string;
  genre: string;
  year: string;
  coverImage?: string;
  status: "COMPLETED" | "CURRENTLY PLAYING" | "WANT TO PLAY";
  notes: string;
  designTakeaway: string;
}

export interface GamesArchiveData {
  archiveNo: string;
  title: string;
  eyebrow: string;
  tagline: string;
  intro: string;
  games: GameItem[];
}

// ---------------------------------------------------------------------------
// 01. MUSIC ARCHIVE DATA
// ---------------------------------------------------------------------------
export const MUSIC_ARCHIVE: MusicArchiveData = {
  archiveNo: "001",
  title: "THE SOUNDTRACK",
  eyebrow: "SIDE A / SIDE B · VINYL ARCHIVE",
  tagline: "Soundscapes, rhythms and late-night focus tracks.",
  intro:
    "Music is the invisible architecture of design. These are the records, ambient soundscapes, and driving rhythms that shape my daily creative rhythm and late-night focus.",
  spotifyPlaylistUrl: "https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M?utm_source=generator",
  favoriteArtists: [
    "Daft Punk",
    "Jon Hopkins",
    "FKJ",
    "Tycho",
    "Khruangbin",
    "Nils Frahm",
    "Bonobo",
    "Kavinsky",
  ],
  currentRotation: [
    {
      id: "track-1",
      title: "Sailing",
      artist: "Christopher Cross",
      album: "Christopher Cross",
      year: "1979",
      genre: "Yacht Rock",
      note: "Warm and easy, and in no hurry at all.",
    },
    {
      id: "track-2",
      title: "In Your Letter",
      artist: "REO Speedwagon",
      album: "Hi Infidelity",
      year: "1980",
      genre: "Classic Rock",
      note: "Jangly guitars and one of the best choruses of the sixties.",
    },
    {
      id: "track-3",
      title: "The Less I Know The Better",
      artist: "Tame Impala",
      album: "Currents",
      year: "2015",
      genre: "Psychedelic Pop",
      note: "That bassline. Everything else is just along for the ride.",
    },
    {
      id: "track-4",
      title: "Veridis Quo",
      artist: "Daft Punk",
      album: "Discovery",
      year: "2001",
      genre: "French House",
      note: "Almost nothing happens, and it still gets you.",
    },
    {
      id: "track-5",
      title: "Awake",
      artist: "Tycho",
      album: "Awake",
      year: "2014",
      genre: "Chillwave",
      note: "Made by a designer who also makes the artwork. Sounds like late afternoon.",
    },
    {
      id: "track-6",
      title: "Texas Sun",
      artist: "Khruangbin & Leon Bridges",
      album: "Texas Sun",
      year: "2020",
      genre: "Psychedelic Soul",
      note: "Good bass, desert heat, no hurry.",
    },
    {
      id: "track-7",
      title: "Singularity",
      artist: "Jon Hopkins",
      album: "Singularity",
      year: "2018",
      genre: "Electronic",
      note: "Soft textures over a very sharp beat.",
    },
    {
      id: "track-8",
      title: "Ylang Ylang",
      artist: "FKJ",
      album: "French Kiwi Juice",
      year: "2017",
      genre: "Nu Jazz",
      note: "One man, a loop pedal and a saxophone, recorded in a room.",
    },
    {
      id: "track-9",
      title: "Kerala",
      artist: "Bonobo",
      album: "Migration",
      year: "2017",
      genre: "Downtempo",
      note: "Chopped vocals over a beat that never stops moving.",
    },
    {
      id: "track-10",
      title: "Nightcall",
      artist: "Kavinsky",
      album: "OutRun",
      year: "2010",
      genre: "Synthwave",
      note: "A night drive in four minutes.",
    },
    {
      id: "track-11",
      title: "Says",
      artist: "Nils Frahm",
      album: "Spaces",
      year: "2013",
      genre: "Neo-Classical",
      note: "One melody that keeps climbing until the room is full.",
    },
    {
      id: "track-12",
      title: "Dreams",
      artist: "Fleetwood Mac",
      album: "Rumours",
      year: "1977",
      genre: "Soft Rock",
      note: "The calmest song ever written about a breakup.",
    },
    {
      id: "track-13",
      title: "Midnight City",
      artist: "M83",
      album: "Hurry Up, We're Dreaming",
      year: "2011",
      genre: "Synth Pop",
      note: "The synth line, and then the sax at the end.",
    },
    {
      id: "track-14",
      title: "Africa",
      artist: "Toto",
      album: "Toto IV",
      year: "1982",
      genre: "Soft Rock",
      note: "Every player on this is exactly where they should be.",
    },
  ],
  allTracks: [],
};

// ---------------------------------------------------------------------------
// 02. BOOKS ARCHIVE DATA
// ---------------------------------------------------------------------------
export const BOOKS_ARCHIVE: BooksArchiveData = {
  archiveNo: "002",
  title: "BETWEEN THE LINES",
  eyebrow: "A COLLECTION OF THOUGHTS · READING ARCHIVE",
  tagline: "Writings on systems, craft, perception, and human curiosity.",
  intro:
    "Books that permanently rewired how I perceive objects, software, and human behavior. Not generic business guides, but profound reflections on craft, architecture, and enduring design.",
  books: [
    // SHELF 1
    {
      id: "jony-ive",
      title: "Jony Ive",
      author: "Leander Kahney",
      year: "2013",
      genre: "Industrial Design",
      status: "READ",
      accentColor: "#d1d5db",
      whyRecommend: "The definitive biography exploring the materials, machining, and fanaticism of Apple's industrial design studio.",
      personalThoughts: "How things get made matters as much as how they look. This one shows the making.",
      favoriteTakeaway: "True simplicity isn't just the lack of clutter; it's understanding the essence of an object so deeply that no other shape makes sense.",
    },
    {
      id: "helvetica",
      title: "HELVETICA",
      author: "Lars Müller",
      year: "2002",
      genre: "Typography / Swiss Design",
      status: "READ",
      accentColor: "#dc2626",
      whyRecommend: "Homage to the world's most ubiquitous typeface and the Swiss International Style.",
      personalThoughts: "A whole book about one typeface, and it never gets dull. Good type gets out of the way.",
      favoriteTakeaway: "Type shouldn't be expressive; the message itself is the expression.",
    },
    {
      id: "design-as-art",
      title: "Design as Art",
      author: "Bruno Munari",
      year: "1966",
      genre: "Graphic & Object Design",
      status: "READ",
      accentColor: "#f3f4f6",
      whyRecommend: "Playful, profound essays demystifying design, visual communication, and the artist's role in society.",
      personalThoughts: "Munari looks at a leaf or a chair as if nobody had ever seen one before.",
      favoriteTakeaway: "Complicating things is easy; simplifying them is what takes genius.",
    },
    {
      id: "atlas-car-design",
      title: "The Atlas of Car Design",
      author: "Jason Barlow / Phaidon",
      year: "2023",
      genre: "Automotive / Industrial Design",
      status: "READ",
      accentColor: "#111827",
      whyRecommend: "The world's most iconic car silhouettes examined through proportion, surfacing, and aerodynamic sculpture.",
      personalThoughts: "Decades of cars, page after page. Great for studying how a surface catches light.",
      favoriteTakeaway: "Stance, dash-to-axle ratio, and light lines determine emotional character before any detail is rendered.",
    },
    {
      id: "steve-jobs-young",
      title: "Steve Jobs",
      author: "Michael Moritz",
      year: "1984 / 2009",
      genre: "Biography & Silicon Valley",
      status: "READ",
      accentColor: "#1f2937",
      whyRecommend: "The raw, unvarnished early years of Apple Computer, NeXT, and the birth of the Macintosh.",
      personalThoughts: "Photos of Jobs before the myth. He looks like someone still working it out.",
      favoriteTakeaway: "Design is not just what it looks like and feels like. Design is how it works.",
    },

    // SHELF 2
    {
      id: "universal-ux",
      title: "Universal Principles of UX",
      author: "Irene Pereyra",
      year: "2021",
      genre: "User Experience Design",
      status: "READ",
      accentColor: "#1e293b",
      whyRecommend: "100 timeless heuristics for digital products, human attention spans, and spatial layout.",
      personalThoughts: "Short, practical and full of examples. It explains why a layout feels wrong.",
      favoriteTakeaway: "Consistency creates speed. When navigation is muscle memory, cognitive bandwidth is freed for what matters.",
    },
    {
      id: "david-thulstrup",
      title: "David Thulstrup",
      author: "Phaidon",
      year: "2021",
      genre: "Interior Architecture & Materials",
      status: "READ",
      accentColor: "#eab308",
      whyRecommend: "A masterclass in tactile Scandinavian architecture: galvanised steel, oiled oak, and brutalist elegance.",
      personalThoughts: "The designer behind Noma 2.0. Rooms that feel old and new at once.",
      favoriteTakeaway: "Honesty in materials. Never disguise a surface as something it is not.",
    },
    {
      id: "macos-app-icon",
      title: "The macOS App Icon Book",
      author: "Michael Flarup",
      year: "2022",
      genre: "Digital Craft & Iconography",
      status: "READ",
      accentColor: "#0f172a",
      whyRecommend: "A love letter to the visual craft of Macintosh application icons, squircle geometries, and skeuomorphic lighting.",
      personalThoughts: "An icon is a whole product in one small square. Here are hundreds of good ones.",
      favoriteTakeaway: "Lighting consistency across icons creates a cohesive desktop universe.",
    },
    {
      id: "finnish-architecture",
      title: "Finnish Architecture Review 2018",
      author: "MFA Helsinki",
      year: "2018",
      genre: "Nordic Architecture",
      status: "READ",
      accentColor: "#ca8a04",
      whyRecommend: "Light, pine timber, and functionalist public spaces designed for harsh northern winters.",
      personalThoughts: "Buildings made around daylight and people instead of showing off.",
      favoriteTakeaway: "Architecture should serve as an instrument that captures and reflects natural light.",
    },
    {
      id: "soled-out",
      title: "SOLED OUT",
      author: "Sneaker Freaker / Phaidon",
      year: "2021",
      genre: "Footwear & Advertising Culture",
      status: "READ",
      accentColor: "#171717",
      whyRecommend: "720 pages of vintage sneaker advertising, graphic design, and copywriting from the golden era.",
      personalThoughts: "Old sneaker ads with loud type and honest photos. Most ads now are far too careful.",
      favoriteTakeaway: "Provocative copywriting anchored to a single unmistakable image will always cut through noise.",
    },

    // SHELF 3
    {
      id: "prince-of-persia",
      title: "The Making of Prince of Persia",
      author: "Jordan Mechner",
      year: "2011",
      genre: "Game Development / Creative Journals",
      status: "READ",
      accentColor: "#1d4ed8",
      whyRecommend: "Raw daily journal entries documenting the rotoscoping, Apple II assembly language, and sheer grit behind a landmark title.",
      personalThoughts: "A diary of making a game, bad days included. Good to read when a project feels stuck.",
      favoriteTakeaway: "Rotoscoping real human movement created an uncanny emotional weight that crude pixel sprites never had.",
    },
    {
      id: "braun-designed-to-keep",
      title: "Braun: Designed to Keep",
      author: "Klaus Klemp",
      year: "2020",
      genre: "Product Design History",
      status: "READ",
      accentColor: "#e5e7eb",
      whyRecommend: "Comprehensive monograph covering 500+ Braun products from Dieter Rams, Dietrich Lubs, and Gerd Alfred Müller.",
      personalThoughts: "So much of what sits on a desk today looks the way it does because of these people.",
      favoriteTakeaway: "Good design is as little design as possible. Concentrating on essential aspects rather than burdened with non-essentials.",
    },
    {
      id: "dieter-rams-less",
      title: "dieter rams",
      author: "Klaus Klemp / Phaidon",
      year: "2020",
      genre: "Ten Principles for Good Design",
      status: "READ",
      accentColor: "#ea580c",
      whyRecommend: "The complete catalogue raisonné of Dieter Rams' industrial output across four decades.",
      personalThoughts: "The ten principles aren't rules to tick off. They're a way of leaving things out.",
      favoriteTakeaway: "You cannot understand good design if you do not understand people; design is made for people.",
    },
    {
      id: "steve-jobs-isaacson",
      title: "Steve Jobs",
      author: "Walter Isaacson",
      year: "2011",
      genre: "Biography",
      status: "READ",
      accentColor: "#fafafa",
      whyRecommend: "The landmark chronicle of the digital revolution's fiercest perfectionist.",
      personalThoughts: "Long, and not always flattering. High standards got people further than they thought they could go.",
      favoriteTakeaway: "Deciding what NOT to do is as important as deciding what to do.",
    },
    {
      id: "leica-m",
      title: "LEICA M",
      author: "Günter Osterloh",
      year: "2002",
      genre: "Optical Engineering & Photography",
      status: "READ",
      accentColor: "#18181b",
      whyRecommend: "The mechanical anatomy of the rangefinder camera that defined photojournalism from Cartier-Bresson to modern street photographers.",
      personalThoughts: "A camera built to be repaired, not replaced. Every dial clicks exactly once.",
      favoriteTakeaway: "Tactile haptic feedback creates an intimate physical connection between the craftsperson and their tool.",
    },
  ],
};

// ---------------------------------------------------------------------------
// 03. MOVIES ARCHIVE DATA
// ---------------------------------------------------------------------------
export const MOVIES_ARCHIVE: MoviesArchiveData = {
  archiveNo: "003",
  title: "THE AFTERCREDITS",
  eyebrow: "ROLL CAMERA · 35MM CINEMA ARCHIVE",
  tagline: "Frames, pacing, light, and visual storytelling.",
  intro:
    "Cinema teaches the purest lessons in art direction: how to frame an idea, how light shapes emotional weight, and how pacing dictates attention. Here are the films that stay with me long after the credits roll.",
  categories: ["ALL", "FAVORITES", "VISUAL INSPIRATION", "WATCHLIST"],
  movies: [
    {
      id: "movie-1",
      title: "Blade Runner 2049",
      year: "2017",
      director: "Denis Villeneuve",
      genre: ["Sci-Fi", "Neo-Noir", "Drama"],
      category: "FAVORITES",
      posterImage: "/work/mike-tyson/cover.jpg",
      recommendation:
        "Huge, slow and lit like nothing else. Roger Deakins earned that Oscar.",
      cinematographyNote:
        "Las Vegas in orange dust, and the water light moving across Wallace's office.",
      letterboxdUrl: "https://letterboxd.com/film/blade-runner-2049/",
      imdbUrl: "https://www.imdb.com/title/tt1856101/",
    },
    {
      id: "movie-2",
      title: "Spider-Man: Into the Spider-Verse",
      year: "2018",
      director: "Bob Persichetti, Peter Ramsey, Rodney Rothman",
      genre: ["Animation", "Action", "Comic Book"],
      category: "VISUAL INSPIRATION",
      posterImage: "/work/elevation/cover.jpg",
      recommendation:
        "It threw out how animated films were supposed to look: halftone dots, smears, characters moving on twos.",
      cinematographyNote:
        "The leap of faith, where Miles doesn't fall. The camera is upside down, so he rises.",
      letterboxdUrl: "https://letterboxd.com/film/spider-man-into-the-spider-verse/",
      imdbUrl: "https://www.imdb.com/title/tt4633694/",
    },
    {
      id: "movie-3",
      title: "Interstellar",
      year: "2014",
      director: "Christopher Nolan",
      genre: ["Sci-Fi", "Adventure", "Drama"],
      category: "FAVORITES",
      posterImage: "/work/riviera/cover.jpg",
      recommendation:
        "Real physics and a father trying to get home. It works as both.",
      cinematographyNote:
        "The docking scene.",
      letterboxdUrl: "https://letterboxd.com/film/interstellar/",
      imdbUrl: "https://www.imdb.com/title/tt0816692/",
    },
    {
      id: "movie-4",
      title: "Her",
      year: "2013",
      director: "Spike Jonze",
      genre: ["Drama", "Romance", "Sci-Fi"],
      category: "VISUAL INSPIRATION",
      posterImage: "/work/mike-tyson/cover.jpg",
      recommendation:
        "A future with warm wood and linen instead of blue holograms. The most believable one on film.",
      cinematographyNote:
        "Reds and creams everywhere, and almost no blue.",
      letterboxdUrl: "https://letterboxd.com/film/her/",
      imdbUrl: "https://www.imdb.com/title/tt1798709/",
    },
    {
      id: "movie-5",
      title: "The Grand Budapest Hotel",
      year: "2014",
      director: "Wes Anderson",
      genre: ["Comedy", "Drama", "Period"],
      category: "FAVORITES",
      posterImage: "/work/elevation/cover.jpg",
      recommendation:
        "Perfectly symmetrical, hand-built, and the screen changes shape with each era.",
      cinematographyNote:
        "Every sign, stamp and pastry box was designed for it.",
      letterboxdUrl: "https://letterboxd.com/film/the-grand-budapest-hotel/",
      imdbUrl: "https://www.imdb.com/title/tt2278388/",
    },
  ],
};

// ---------------------------------------------------------------------------
// 04. GAMES ARCHIVE DATA
// ---------------------------------------------------------------------------
export const GAMES_ARCHIVE: GamesArchiveData = {
  archiveNo: "004",
  title: "PLAYER TWO",
  eyebrow: "INSERT COIN · PRESS START · 16-BIT ARCHIVE",
  tagline: "Ludology, tactile feedback, agency and interactive worlds.",
  intro:
    "Video games are the ultimate intersection of human agency, physics simulation, sound design, and feedback loops. Studying how games communicate rules without tutorials directly informs how I design intuitive software.",
  games: [
    {
      id: "game-1",
      title: "Marvel's Spider-Man",
      platform: "PlayStation 5 / PC",
      genre: "Action / Traversal Adventure",
      year: "2018 / Remastered",
      status: "COMPLETED",
      coverImage: "/work/mike-tyson/cover.jpg",
      notes:
        "Swinging feels like it has real weight behind it. You could play it for hours without touching the story.",
      designTakeaway:
        "Getting around is the best part of the game. If moving feels good, the interface can stay out of the way.",
    },
    {
      id: "game-2",
      title: "The Legend of Zelda: Breath of the Wild",
      platform: "Nintendo Switch",
      genre: "Action RPG / Open World",
      year: "2017",
      status: "COMPLETED",
      coverImage: "/work/elevation/cover.jpg",
      notes:
        "Fire spreads in wind and metal draws lightning. The world has rules and never breaks them.",
      designTakeaway:
        "If a rule works in one place, people expect it to work everywhere.",
    },
    {
      id: "game-3",
      title: "Hades",
      platform: "PC / Console",
      genre: "Action Roguelike",
      year: "2020",
      status: "COMPLETED",
      coverImage: "/work/riviera/cover.jpg",
      notes:
        "You die, and the story moves forward. Losing is how you find out what happens next.",
      designTakeaway:
        "A dead end is fine if the way out of it is worth something.",
    },
    {
      id: "game-4",
      title: "Elden Ring",
      platform: "PC / PlayStation",
      genre: "Action RPG / Dark Fantasy",
      year: "2022",
      status: "CURRENTLY PLAYING",
      coverImage: "/work/mike-tyson/cover.jpg",
      notes:
        "No map full of markers. You see something in the distance and you go.",
      designTakeaway:
        "Leave things out and trust people to look around.",
    },
    {
      id: "game-5",
      title: "Monument Valley",
      platform: "iOS / Mobile",
      genre: "Isometric Puzzle",
      year: "2014",
      status: "COMPLETED",
      coverImage: "/work/elevation/cover.jpg",
      notes:
        "Escher drawings you can turn with a finger.",
      designTakeaway:
        "Turn the same thing a little and a new path appears.",
    },
  ],
};
