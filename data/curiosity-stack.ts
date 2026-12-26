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
  /** the exact recording at Apple, so a remix or a cover is never played for it */
  appleId?: number;
  /** for a record that is more than one song: the one that plays */
  plays?: string;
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
  /** what the handheld's list calls it, when its name takes two lines */
  short?: string;
  /** what its page on the handheld says */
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
  favoriteArtists: ["The Weeknd", "Kanye West", "Adele", "Seedhe Maut", "Justin Bieber", "Post Malone"],
  currentRotation: [
    {
      id: "track-1",
      title: "Cry For Me",
      artist: "The Weeknd",
      album: "Hurry Up Tomorrow",
      year: "2025",
      appleId: 1793702597,
    },
    {
      id: "track-2",
      title: "All of the Lights",
      artist: "Kanye West",
      album: "My Beautiful Dark Twisted Fantasy",
      year: "2010",
      appleId: 1443160568,
    },
    {
      id: "track-3",
      title: "Set Fire to the Rain",
      artist: "Adele",
      album: "21",
      year: "2011",
      appleId: 1544491988,
    },
    {
      id: "track-4",
      title: "Shakti",
      artist: "Seedhe Maut",
      album: "Shakti",
      year: "2024",
      appleId: 1762198508,
      plays: "Soyi Nahi",
    },
    {
      id: "track-5",
      title: "Kshama",
      artist: "Seedhe Maut",
      album: "Kshama",
      year: "2024",
      appleId: 1784666007,
      plays: "Shakti Aur Kshama",
    },
    {
      id: "track-6",
      title: "Raat Ki Rani",
      artist: "Seedhe Maut",
      album: "Shakti",
      year: "2024",
      appleId: 1762198511,
    },
    {
      id: "track-7",
      title: "Baby",
      artist: "Justin Bieber",
      album: "My World 2.0",
      year: "2010",
      appleId: 1472491703,
    },
    {
      id: "track-8",
      title: "Sunflower",
      artist: "Post Malone & Swae Lee",
      album: "Hollywood's Bleeding",
      year: "2018",
      appleId: 1477887415,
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
      title: "The Amazing Spider-Man",
      year: "2012",
      director: "Marc Webb",
      genre: ["Superhero", "Action"],
      category: "FAVORITES",
      recommendation: "Peter Parker builds his own web shooters, and learns what they cost.",
      letterboxdUrl: "https://letterboxd.com/film/the-amazing-spider-man/",
      imdbUrl: "https://www.imdb.com/title/tt0948470/",
    },
    {
      id: "movie-2",
      title: "The Shawshank Redemption",
      year: "1994",
      director: "Frank Darabont",
      genre: ["Drama"],
      category: "FAVORITES",
      recommendation: "Two friends, one prison and nineteen years of patience.",
      letterboxdUrl: "https://letterboxd.com/film/the-shawshank-redemption/",
      imdbUrl: "https://www.imdb.com/title/tt0111161/",
    },
    {
      id: "movie-3",
      title: "Iron Man",
      year: "2008",
      director: "Jon Favreau",
      genre: ["Superhero", "Action"],
      category: "FAVORITES",
      recommendation: "A man builds his way out of a cave, then keeps building.",
      letterboxdUrl: "https://letterboxd.com/film/iron-man-2008/",
      imdbUrl: "https://www.imdb.com/title/tt0371746/",
    },
    {
      id: "movie-4",
      title: "The Avengers",
      year: "2012",
      director: "Joss Whedon",
      genre: ["Superhero", "Action"],
      category: "FAVORITES",
      recommendation: "Six people who can't agree on anything save New York.",
      letterboxdUrl: "https://letterboxd.com/film/the-avengers-2012/",
      imdbUrl: "https://www.imdb.com/title/tt0848228/",
    },
    {
      id: "movie-5",
      title: "Blade Runner 2049",
      year: "2017",
      director: "Denis Villeneuve",
      genre: ["Sci-Fi", "Neo-Noir"],
      category: "FAVORITES",
      recommendation: "Huge, slow and lit like nothing else. Roger Deakins won the Oscar for it.",
      letterboxdUrl: "https://letterboxd.com/film/blade-runner-2049/",
      imdbUrl: "https://www.imdb.com/title/tt1856101/",
    },
    {
      id: "movie-6",
      title: "Ramayana",
      year: "2026",
      director: "Nitesh Tiwari",
      genre: ["Epic"],
      category: "FAVORITES",
      recommendation: "The epic of Rama and Sita, told for the big screen.",
      letterboxdUrl: "https://letterboxd.com/film/ramayana-part-one/",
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
      title: "Grand Theft Auto VI",
      short: "GTA VI",
      platform: "PlayStation 5 / Xbox Series",
      genre: "Open World",
      year: "2026",
      designTakeaway: "Lucia and Jason, on the run through Leonida. Vice City is back, and it's a lot bigger.",
    },
    {
      id: "game-2",
      title: "Grand Theft Auto V",
      short: "GTA V",
      platform: "PC / Console",
      genre: "Open World",
      year: "2013",
      designTakeaway: "Three leads, one city. You can switch from one to another in the middle of a heist.",
    },
    {
      id: "game-3",
      title: "GTA: Vice City",
      short: "GTA Vice City",
      platform: "PC / Console",
      genre: "Open World",
      year: "2002",
      designTakeaway: "Pink neon, white suits, and a car radio you don't want to turn off.",
    },
    {
      id: "game-4",
      title: "GTA: San Andreas",
      short: "GTA San Andreas",
      platform: "PC / Console",
      genre: "Open World",
      year: "2004",
      designTakeaway: "CJ, three cities and a whole state between them. Follow the train.",
    },
    {
      id: "game-5",
      title: "Battlegrounds Mobile India",
      short: "BGMI",
      platform: "Mobile",
      genre: "Battle Royale",
      year: "2021",
      designTakeaway: "A hundred people jump out of a plane. One squad gets the chicken dinner.",
    },
    {
      id: "game-6",
      title: "Valorant",
      platform: "PC / Console",
      genre: "Tactical Shooter",
      year: "2020",
      designTakeaway: "Five against five. One spike to plant, or to stop.",
    },
    {
      id: "game-7",
      title: "Detroit: Become Human",
      short: "Detroit",
      platform: "PC / PlayStation",
      genre: "Interactive Drama",
      year: "2018",
      designTakeaway: "Three androids, and every choice you make opens one road and shuts another.",
    },
    {
      id: "game-8",
      title: "Red Dead Redemption",
      short: "Red Dead",
      platform: "PC / Console",
      genre: "Open World Western",
      year: "2010",
      designTakeaway: "Outlaws at the end of the Wild West, and a horse you get attached to.",
    },
  ],
};
