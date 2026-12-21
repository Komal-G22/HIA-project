export const HIA_PUBLIC_CONTACT_DETAILS: { phone: string; email: string } = {
  phone: '',
  email: 'hiaharohalli@gmail.com',
};

export const ABOUT_PAGE_DEFAULTS = {
  heading: 'About Harohalli Industrial Association',
  heroBadge: 'Apex Industrial Representation',
  description: '',
  descriptionImages: [] as Array<{ url: string; alt: string; caption: string }>,
  introduction:
    'Established in 2008, HIA is the recognized apex representative organization uniting manufacturing, engineering, automotive, agro-processing, and allied enterprises in the KIADB Harohalli Industrial Area.',
  sectionOrder: { history: 0, visionMission: 1, objectives: 2, achievements: 3, leadership: 4 },
  sections: {
    history: { isVisible: true },
    visionMission: { isVisible: true },
    objectives: { isVisible: true },
    achievements: { isVisible: true },
    leadership: { isVisible: true },
    officeBearers: { isVisible: true },
    managementCommittee: { isVisible: true },
    charterMembers: { isVisible: true },
  },
  navigation: [
    { label: 'History & Overview', target: 'history' },
    { label: 'Vision & Mission', target: 'vision-mission' },
    { label: 'Objectives', target: 'objectives' },
    { label: 'Key Achievements', target: 'achievements' },
    { label: 'Office Bearers (2026–2028)', target: 'office-bearers' },
    { label: 'Management Committee', target: 'management-committee' },
    { label: 'Charter Members', target: 'charter-members' },
  ],
  history: {
    badge: 'Background',
    heading: 'Association History',
    paragraphs: [
      'The **Harohalli Industrial Association (HIA)** was founded in 2008 by a consortium of visionary industrial pioneers who set up their initial manufacturing units during the Phase 1 development of the Karnataka Industrial Areas Development Board (KIADB) Harohalli Industrial Area.',
      'Situated strategically along National Highway 948 (Bangalore–Kanakapura road) in Ramanagara district, the industrial area rapidly expanded from an initial 600 acres to over 3,200 acres across three major phases. Recognizing the pressing need for coordinated representation with government agencies like BESCOM, KIADB, KSPCB, and the Department of Factories, the association was registered under the Karnataka Societies Registration Act.',
      'Today, HIA stands as the authoritative collective voice for over 450 enterprises, championing robust multi-axle freight roads, dedicated 66kV industrial power feeders, common hazardous waste containment, and continuous technical workforce skilling.',
    ],
  },
  vision: {
    heading: 'Our Vision',
    text: 'To transform Harohalli Industrial Area into South India’s most resilient, sustainable, and technologically advanced manufacturing hub—characterized by zero-downtime infrastructure, vibrant MSME competitiveness, and environmental stewardship.',
    caption: 'World-Class Industrial Ecosystem',
  },
  mission: {
    heading: 'Our Mission',
    items: [
      'Provide proactive liaison with state, central, and municipal authorities on industrial policies.',
      'Advocate for quality 24/7 power, reliable water supply, and clean industrial storm drainage.',
      'Foster peer-to-peer B2B vendor partnerships and joint procurement initiatives among members.',
      'Ensure zero-accident safety practices and environmental compliance through specialized workshops.',
    ],
    caption: 'Empowering 450+ Member Industries',
  },
  objectives: {
    badge: 'Core Mandate',
    heading: 'Association Objectives',
    items: [
      {
        heading: 'Policy Representation',
        description:
          'Represent member industries before KIADB, KSPCB, BESCOM, Commerce & Industries Department, and Ramanagara District Administration.',
      },
      {
        heading: 'Infrastructure Development',
        description:
          'Monitor and upgrade arterial roads, truck parking facilities, streetlighting, industrial security checkpoints, and fire station readiness.',
      },
      {
        heading: 'Workforce Skilling',
        description:
          'Partner with GTTC, NTTF, and technical polytechnics to supply trained machinists, safety officers, and quality engineers to local units.',
      },
    ],
  },
  achievements: {
    badge: 'Track Record',
    heading: 'Key Achievements',
    items: [
      {
        heading: 'Dedicated 66/11kV Substation Commissioning',
        description:
          'Successfully lobbied with KPTCL and BESCOM to establish an exclusive 66kV industrial substation in 2nd Phase, reducing feeder trips by 72%.',
      },
      {
        heading: 'Harohalli Fire Station & Emergency Response Unit',
        description:
          'Secured land allotment from KIADB and expedited the establishment of a fully equipped round-the-clock industrial fire station with foam tender.',
      },
      {
        heading: 'Common Effluent Treatment Pipeline Liaison',
        description:
          'Facilitated collective compliance for 60+ chemical and textile units by coordinating common CETP connectivity and zero liquid discharge monitoring.',
      },
      {
        heading: 'Industrial Security & CCTV Spine Network',
        description:
          'Deployed 48 high-definition ANPR cameras across all industrial access gates integrated directly with the Harohalli Police Station control desk.',
      },
    ],
  },
  leadership: {
    badge: 'Governance & Leadership',
    heading: 'Members Information',
    description:
      'The leadership body overseeing the executive management and governance of HIA. (Note: For the full company directory, visit the separate',
    officeBearersHeading: 'Office Bearers',
    officeBearersDescription: 'Duly elected HIA leadership for the 2026–2028 term.',
    activeTerm: 'Active Term',
    unavailable: 'Office bearer information is currently unavailable.',
    committeeHeading: 'Management Committee 2026–2028',
    committeeDescription: 'Executive council members driving sector-specific sub-committees.',
    charterHeading: 'Charter Members',
    charterDescription:
      'Pioneering industries that founded and incorporated Harohalli Industrial Association in 2008.',
  },
};

export const INDUSTRIES_PAGE_DEFAULTS = {
  heading: 'Harohalli Industrial Association',
  description:
    'A premier industrial manufacturing hub situated along NH-948 in Ramanagara District, developed by the Karnataka Industrial Areas Development Board (KIADB) and nurtured by HIA.',
  heroBadge: 'Karnataka Industrial Corridor',
  sectionOrder: { overview: 0, sectors: 1, infrastructure: 2, map: 3 },
  sections: {
    overview: { isVisible: true },
    sectors: { isVisible: true },
    infrastructure: { isVisible: true },
    map: { isVisible: true },
  },
  statisticsNotice:
    'Note on Industrial Statistics: Historical dates, unit counts, and technical capacities shown on this page are clearly labelled demonstration placeholders pending final verification from KIADB and the HIA Secretariat.',
  overview: {
    heading: 'Industrial Area Overview',
    paragraphs: [
      "Harohalli Industrial Area is one of Karnataka's most strategic industrial estates, located approximately 45 kilometers south of Bengaluru central business district. Spread across 3,200+ acres spanning Phases 1, 2, and 3, the estate provides high-capacity connectivity to Bengaluru, Mysore, and Tamil Nadu via the Kanakapura highway corridor.",
      'Originally conceived by KIADB to decongest Bengaluru’s core industrial belts, Harohalli has evolved into a self-sustaining ecosystem encompassing precision engineering, automotive Tier-1 supplier clusters, agro-industries, and modern logistics parks.',
    ],
    locationHeading: 'Location Advantages',
    locationAdvantages: [
      '45 km to Bengaluru City Centre',
      'Direct access to National Highway 948',
      'Proximity to NICE Peripheral Ring Road',
      'Easy transit to Bidadi & Hosur industrial belts',
    ],
  },
  timeline: {
    heading: 'Growth & Development Timeline',
    items: [
      {
        phase: 'Phase 1 Notification & Groundwork',
        year: '2006–2008 (Sample Timeline)',
        details:
          'Initial acquisition of 600 acres by KIADB. Early light engineering and forging industries establish foundational factories.',
      },
      {
        phase: 'Phase 2 Expansion & Heavy Sector Allotment',
        year: '2012–2015 (Sample Timeline)',
        details:
          'Acquisition of over 1,200 additional acres. Influx of automotive tier-1 manufacturers and heavy fabrication plants along Main Spine Road.',
      },
      {
        phase: 'Phase 3 Multi-Sector Industrial Park',
        year: '2018–2022 (Sample Timeline)',
        details:
          'Development of 1,400+ acres dedicated to large-scale warehousing, food processing clusters, and modern automated component units.',
      },
      {
        phase: 'Modernization & Digital Green Park',
        year: '2024–Present (Current Phase)',
        details:
          'Integration of 66kV dedicated sub-station, CETP connectivity, fiber optic backbone, and rooftop solar adoption across member plants.',
      },
    ],
  },
  sectors: {
    badge: 'Manufacturing Profile',
    heading: 'Key Industrial Sectors',
    description:
      'Diverse industrial verticals operating with advanced machinery and global quality certifications.',
    items: [
      {
        icon: 'factory',
        name: 'Manufacturing & Heavy Machinery',
        description:
          'Precision machining units, press tooling, machine tool fabrication, heavy industrial enclosures, and capital equipment.',
        unitsCount: '120+ Units (Estimated)',
        keyProducts: 'CNC parts, hydraulic presses, molds, conveyor systems',
      },
      {
        icon: 'wrench',
        name: 'Engineering & Structural Fabrication',
        description:
          'Pre-engineered steel buildings (PEB), structural trusses, industrial cranes, pressure vessels, and metal processing.',
        unitsCount: '85+ Units (Estimated)',
        keyProducts: 'Heavy steel beams, storage tanks, boiler equipment',
      },
      {
        icon: 'car',
        name: 'Automotive & Auto Components',
        description:
          'Tier-1 and Tier-2 OEM component suppliers, robotic welding lines, chassis assemblies, sheet metal stampings, and fasteners.',
        unitsCount: '90+ Units (Estimated)',
        keyProducts: 'Brake assemblies, stamped panels, precision shafts, wiring harnesses',
      },
      {
        icon: 'food',
        name: 'Food & Beverage Processing',
        description:
          'Agro-processing units, fruit pulp canning, automated spice processing, grain packaging, and food-grade clean cold storage.',
        unitsCount: '45+ Units (Estimated)',
        keyProducts: 'Packaged food staples, pulp extracts, organic processed spices',
      },
      {
        icon: 'truck',
        name: 'Logistics, Warehousing & Supply Chain',
        description:
          'Grade-A industrial distribution hubs, 3PL supply chain fulfillment, hazardous cargo transit, and bonded logistics parks.',
        unitsCount: '50+ Facilities (Estimated)',
        keyProducts: 'Multi-temperature warehousing, fleet transit hubs',
      },
      {
        icon: 'cpu',
        name: 'IT, Telecom & Digital Hardware',
        description:
          'Industrial automation instrumentation, telecom tower sub-assemblies, electronic testing enclosures, and IoT device assembly.',
        unitsCount: '30+ Units (Estimated)',
        keyProducts: 'Industrial sensors, power supplies, telecom cabinets',
      },
      {
        icon: 'layers',
        name: 'Chemicals, Polymers & Packaging',
        description:
          'Industrial polymers, biodegradable packaging films, anti-corrosive coatings, specialty resins, and corrugated containers.',
        unitsCount: '40+ Units (Estimated)',
        keyProducts: 'Packaging films, industrial polybags, masterbatches',
      },
    ],
  },
  infrastructure: {
    badge: 'Support Facilities',
    heading: 'Industrial Infrastructure',
    description:
      'State-of-the-art basic utilities, safety services, and industrial support systems in KIADB Harohalli.',
    items: [
      {
        icon: 'truck',
        heading: 'Roads & Freight Connectivity',
        description:
          '4-lane concrete Main Spine Road and wide 24-meter internal industrial avenues engineered for heavy multi-axle freight trailers and container trucks.',
      },
      {
        icon: 'power',
        heading: 'Electricity & Power Substation',
        description:
          'Dedicated 66/11kV industrial power substation supplying dual-source reliability, automated SCADA fault isolation, and open access green power feeder.',
      },
      {
        icon: 'water',
        heading: 'Water Supply & Drainage',
        description:
          'KIADB piped industrial water supply network, rainwater harvesting lakes, underground storm drains, and zero-overflow retention basins.',
      },
      {
        icon: 'recycle',
        heading: 'Waste Management & CETP',
        description:
          'Tie-ups with authorized Common Effluent Treatment Plants (CETP), KSPCB certified hazardous waste containment, and authorized scrap processing yards.',
      },
    ],
  },
  map: {
    badge: 'Visual Location Guide',
    heading: 'Industrial Map & Layout',
    linkLabel: 'Open in Google Maps Satellite',
    url: 'https://maps.google.com/?q=KIADB+Harohalli+Industrial+Area+Ramanagara',
    embedUrl:
      'https://maps.google.com/maps?q=KIADB+Industrial+Area+Harohalli+Karnataka&t=&z=13&ie=UTF8&iwloc=&output=embed',
  },
  gallery: [
    {
      image:
        'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=600&auto=format&fit=crop&q=80',
      alt: 'Automated Production Floor',
    },
    {
      image:
        'https://images.unsplash.com/photo-1504917599217-d4dc5ebe6122?w=600&auto=format&fit=crop&q=80',
      alt: 'Machinery Welding Shop',
    },
    {
      image:
        'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=600&auto=format&fit=crop&q=80',
      alt: 'Container Freight Depot',
    },
  ],
};

export const CONTACT_PAGE_DEFAULTS = {
  heading: 'Contact Harohalli Industrial Association',
  description:
    'Select an inquiry category below to connect directly with the specialized desk at the HIA Secretariat.',
  address:
    'Plot No. 1, 2nd Phase Main Spine Road, KIADB Harohalli Industrial Area, Ramanagara District, Karnataka – 562112',
  phone: HIA_PUBLIC_CONTACT_DETAILS.phone,
  email: HIA_PUBLIC_CONTACT_DETAILS.email,
  categoryHeading: 'Select Your Inquiry Department',
  categoryDescription: 'Click any card to pre-fill the submission form with the relevant service desk.',
  formHeading: 'Inquiry & Support Form',
  successHeading: 'Inquiry Lodged Successfully!',
  addressHeading: 'Official Association Address & Coordinates',
  addressLabel: 'HIA Secretariat Headquarters:',
  telephoneLabel: 'Telephone & Hotline:',
  emailLabel: 'Official Inquiries Email:',
  workingHoursLabel: 'Working Hours:',
  workingHours: 'Mon to Sat: 9:30 AM – 5:30 PM (2nd & 4th Sat Holidays)',
  directionsPrompt: 'Need driving directions?',
  directionsLabel: 'Directions Link',
  directionsUrl: 'https://maps.google.com/?q=Harohalli+Industrial+Area+Karnataka',
  mapEmbedUrl:
    'https://maps.google.com/maps?q=KIADB+Harohalli+Industrial+Area&t=&z=13&ie=UTF8&iwloc=&output=embed',
  serviceCards: [
    {
      id: 'General Inquiry',
      title: '1. General Inquiry',
      description: 'Questions from public visitors, researchers, and media.',
    },
    {
      id: 'Membership Inquiry',
      title: '2. Membership Inquiry',
      description: 'Questions on joining HIA, statutory criteria, and benefits.',
    },
    {
      id: 'Events & Programs',
      title: '3. Events & Programs',
      description: 'Inquiries regarding workshop schedules, nominations, and conclaves.',
    },
    {
      id: 'Business Support',
      title: '4. Business Support',
      description: 'Assistance for vendor matching, industrial land, and government liaison.',
    },
    {
      id: 'Grievance / Support',
      title: '5. Grievance / Support',
      description: 'Report power, water, roads, or security issues in Harohalli.',
    },
  ],
};

export const HOME_PAGE_DEFAULTS = {
  sectionOrder: {
    hero: 0,
    announcements: 1,
    statistics: 2,
    events: 3,
    members: 4,
    opportunities: 5,
    gallery: 6,
    cta: 7,
  },
  sections: {
    hero: { isVisible: true },
    announcements: { isVisible: true },
    statistics: { isVisible: true },
    events: { isVisible: true },
    members: { isVisible: true },
    opportunities: { isVisible: true },
    gallery: { isVisible: true },
    cta: { isVisible: true },
  },
  gallery: [
    {
      image:
        'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=500&auto=format&fit=crop&q=80',
      altKey: 'altCnc',
      captionKey: 'captionCnc',
      alt: '',
      caption: '',
    },
    {
      image:
        'https://images.unsplash.com/photo-1504917599217-d4dc5ebe6122?w=500&auto=format&fit=crop&q=80',
      altKey: 'altSteel',
      captionKey: 'captionSteel',
      alt: '',
      caption: '',
    },
    {
      image:
        'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=500&auto=format&fit=crop&q=80',
      altKey: 'altWarehousing',
      captionKey: 'captionWarehousing',
      alt: '',
      caption: '',
    },
    {
      image:
        'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=500&auto=format&fit=crop&q=80',
      altKey: 'altAutomotive',
      captionKey: 'captionAutomotive',
      alt: '',
      caption: '',
    },
  ],
};

export const HOME_STATISTICS_DEFAULTS = {
  totalMemberIndustries: '450+',
  industrialAcresDeveloped: '3,200+',
  directEmploymentGenerated: '65,000+',
  annualExportTurnover: '₹4,800 Cr+',
};
