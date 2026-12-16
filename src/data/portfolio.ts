import { idOverlay } from './translations';

export interface ProjectItem {
  id: string;
  title: string;
  year: string;
  category: string;
  summary: string;
  coverImage: string;
  coverAlt: string;
  /** Extra screenshots shown after the cover in the project pop-up. */
  gallery?: string[];
  tags: {
    label: string;
    tone: 'periwinkle' | 'pink' | 'mint' | 'yellow' | 'lilac';
  }[];
  role: string;
  duration: string;
  challenge: string;
  solution: string;
  highlights: string[];
  liveUrl: string;
  repoUrl: string;
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  period: string;
  location: string;
  description: string;
  nodeTone: 'periwinkle' | 'pink' | 'mint';
  skills: string[];
  /** optional documentation photos, shown as a small slider in the detail panel */
  images?: string[];
  imageAlt?: string;
}

export interface ToolBadge {
  name: string;
  tone: 'periwinkle' | 'pink' | 'mint' | 'yellow' | 'lilac';
}

export interface EducationItem {
  school: string;
  degree: string;
  period: string;
  note: string;
  tone: 'periwinkle' | 'pink' | 'mint' | 'yellow' | 'lilac';
}

export interface SocialLink {
  id: string;
  label: string;
  href: string;
  tone: 'periwinkle' | 'pink' | 'mint' | 'yellow' | 'lilac';
}

export interface AchievementItem {
  id: string;
  /** Competition or event name, e.g. "5th International Youth Conference (5th IYC)". */
  event: string;
  /** One line per award, "Title · detail" (e.g. "Silver Medal · Food category"). */
  awards: string[];
  organizer: string;
  location: string;
  date: string;
  description: string;
  images: string[];
  imageAlt: string;
  tone: 'periwinkle' | 'pink' | 'mint' | 'yellow' | 'lilac';
}

/** Translated text laid over the English content (see src/data/translations.ts). */
export interface ContentOverlay {
  person?: Partial<
    Record<'role' | 'greeting' | 'tagline' | 'location' | 'availability' | 'portraitAlt' | 'polaroidNote', string>
  >;
  marqueePhrase?: string;
  stickyFacts?: { yellow?: string; mint?: string };
  about?: {
    heading?: string;
    lead?: string;
    paragraphs?: string[];
    education?: Partial<EducationItem>[];
  };
  contact?: { heading?: string; subtext?: string };
  achievements?: Record<
    string,
    Partial<Pick<AchievementItem, 'event' | 'awards' | 'location' | 'date' | 'description' | 'imageAlt'>>
  >;
  experience?: Record<
    string,
    Partial<Pick<ExperienceItem, 'role' | 'period' | 'location' | 'description' | 'skills' | 'imageAlt'>>
  >;
  projects?: Record<
    string,
    Partial<
      Pick<
        ProjectItem,
        'category' | 'summary' | 'coverAlt' | 'role' | 'duration' | 'challenge' | 'solution' | 'highlights'
      >
    >
  >;
}

export const portfolioData = {
  person: {
    firstName: 'Alya',
    initials: 'AP',
    fullName: 'Alya Permata',
    role: 'Full Stack Developer & UI Enthusiast',
    greeting: "Hi, I'm",
    tagline: 'Crafting calm, playful interfaces and resilient full-stack products with a soft touch for detail.',
    location: 'Bandung, Indonesia',
    email: 'fajrialyaya78@gmail.com',
    availability: 'Open to thoughtful collaborations & full-time roles',
    portraitImage: '/src/assets/images/alya_portrait_polaroid_1796611341587.jpg',
    portraitAlt: 'Portrait of Alya Permata smiling in a sunlit creative studio',
    polaroidNote: 'chai latte + pixel grids ♡',
  },

  marqueePhrase: 'FULL STACK · FRONTEND · UI/UX · CREATIVE DEV · ',

  navLinks: [
    { id: 'about', label: 'Tentang' },
    { id: 'education', label: 'Pendidikan' },
    { id: 'work', label: 'Proyek' },
    { id: 'experience', label: 'Pengalaman' },
    { id: 'achievements', label: 'Prestasi' },
    { id: 'contact', label: 'Kontak' },
  ],

  stickyFacts: {
    yellow: 'Built my first CSS layout at 14 for a pixel diary blog!',
    mint: 'Favorite comfort stack: TypeScript, React & hot jasmine tea.',
  },

  projects: [
    {
      id: 'kroomoney',
      title: 'Kroomoney',
      year: '2026',
      category: 'Full Stack',
      summary:
        'An internal finance dashboard for the startup Kroombox to record, monitor, and analyze every transaction in real time.',
      coverImage: '/images/projects/kroomoney.png',
      gallery: ['/images/projects/kroomoney-2.png', '/images/projects/kroomoney-3.png'],
      coverAlt: 'Kroomoney landing page with the headline Kelola Semua Transaksi Keuangan',
      tags: [
        { label: 'React', tone: 'periwinkle' },
        { label: 'Vite', tone: 'mint' },
        { label: 'Tailwind CSS', tone: 'lilac' },
        { label: 'REST API', tone: 'pink' },
      ],
      role: 'Full Stack Developer',
      duration: '',
      challenge: 'Kroombox needed one place to record and monitor its daily operational finances across divisions.',
      solution:
        'Built a centralized finance portal for employees with automatic bookkeeping, internal billing, and interactive analytics.',
      highlights: [
        'Real-time cash flow dashboard with automatic financial reports',
        'Electronic invoices with scheduled payment reminders',
        'Automatic balance, profit, and loss calculation',
        'End-to-end encryption, access control, and activity audit logs',
      ],
      liveUrl: 'https://kroomoney.kroombox.com/',
      repoUrl: '',
    },
    {
      id: 'paud-husnul-khoir',
      title: 'PAUD Husnul Khoir',
      year: '2026',
      category: 'Front-end',
      summary:
        'A cheerful school website for PAUD Husnul Khoir in Bandung that presents its programs, activity gallery, news, and contact details for parents.',
      coverImage: '/images/projects/paud-sentra-kreasi.png',
      gallery: ['/images/projects/paud-sentra-kreasi-2.png', '/images/projects/paud-sentra-kreasi-3.png'],
      coverAlt: 'PAUD Husnul Khoir landing page with the headline Tumbuh & Berkembang',
      tags: [
        { label: 'React', tone: 'periwinkle' },
        { label: 'Vite', tone: 'mint' },
        { label: 'Tailwind CSS', tone: 'lilac' },
        { label: 'Framer Motion', tone: 'pink' },
      ],
      role: 'Front-end Developer',
      duration: '',
      challenge:
        'The school needed a friendly online presence where parents could learn about its programs and get in touch.',
      solution: 'Designed a bright, responsive landing page with profile, gallery, news, and contact pages.',
      highlights: [
        'Sections for the sentra curriculum, character education, and interactive classes',
        'Activity gallery and news pages for parents',
        'Contact and location details with quick links to enrollment',
      ],
      liveUrl: 'https://paud.sentrakreasi.org/',
      repoUrl: '',
    },
    {
      id: 'kwt-community-app',
      title: 'KWT Melati Sorgum Community App',
      year: '2026',
      category: 'Front-end',
      summary:
        "A community app from the Bestari project for the KWT Melati Sorgum women's farming group, where members can read the latest information, discuss with one another, and follow the activity schedule.",
      coverImage: '/images/projects/livinglabs-community.png',
      gallery: [],
      coverAlt: 'KWT Melati Sorgum community app landing page with the headline Menanam Bersama, Tumbuh Bersama',
      tags: [
        { label: 'React', tone: 'periwinkle' },
        { label: 'TypeScript', tone: 'mint' },
        { label: 'Tailwind CSS', tone: 'lilac' },
        { label: 'Express', tone: 'pink' },
        { label: 'Prisma', tone: 'yellow' },
        { label: 'Socket.IO', tone: 'periwinkle' },
      ],
      role: 'Front-end Developer',
      duration: '',
      challenge: 'The farming group needed a simple digital space to stay connected and keep track of their harvests.',
      solution:
        'Built the front end of a community app with information updates, a discussion space for members, and an activity schedule.',
      highlights: [
        'Information board with the latest news for members',
        'Discussion space where members can talk and share',
        'Activity schedule so no group event is missed',
        'Registration and sign-in for members',
      ],
      liveUrl: 'https://community.livinglabs.id/',
      repoUrl: '',
    },
    {
      id: 'lapakq',
      title: 'LapakQ',
      year: '2026',
      category: 'Full Stack',
      summary:
        'An online store builder for small businesses: create a store link, manage products and stock from a phone, and accept QRIS or bank payments.',
      coverImage: '/images/projects/lapakq.png',
      gallery: ['/images/projects/lapakq-2.png', '/images/projects/lapakq-3.png', '/images/projects/lapakq-4.png'],
      coverAlt: 'LapakQ landing page with the headline Daftarkan nama tokomu sekarang',
      tags: [
        { label: 'React', tone: 'periwinkle' },
        { label: 'TypeScript', tone: 'mint' },
        { label: 'Tailwind CSS', tone: 'lilac' },
        { label: 'Express', tone: 'pink' },
        { label: 'PostgreSQL', tone: 'yellow' },
        { label: 'Supabase', tone: 'periwinkle' },
      ],
      role: 'Full Stack Developer',
      duration: '',
      challenge: 'Small business owners want their own online store without needing technical skills.',
      solution:
        'Built a CMS where anyone can open a store in minutes, manage products from a phone, and share a personal store link.',
      highlights: [
        'Personal store address such as tokomu.lapakq.com',
        'Product, price, variant, and stock management from a phone',
        'Order processing with automatic receipts sent to WhatsApp',
        'QRIS and bank transfer payments',
      ],
      liveUrl: 'https://lapakq.com/',
      repoUrl: '',
    },
    {
      id: 'sakralin',
      title: 'Sakralin',
      year: '2026',
      category: 'Full Stack',
      summary:
        'A digital wedding invitation platform with ad-free designs, a personal link for every guest, ready-to-send WhatsApp messages, and gifts that go straight to the couple.',
      coverImage: '/images/projects/sakralin.png',
      gallery: [
        '/images/projects/sakralin-2.png',
        '/images/projects/sakralin-3.png',
        '/images/projects/sakralin-4.png',
      ],
      coverAlt: 'Sakralin landing page showing a wedding invitation on a phone',
      tags: [
        { label: 'React', tone: 'periwinkle' },
        { label: 'TypeScript', tone: 'mint' },
        { label: 'Three.js', tone: 'lilac' },
        { label: 'Tailwind CSS', tone: 'pink' },
        { label: 'Express', tone: 'yellow' },
      ],
      role: 'Full Stack Developer',
      duration: '',
      challenge: 'Couples want digital invitations that feel personal and elegant, without ads or deducted gifts.',
      solution:
        'Built an invitation platform with a design catalog, personal guest links, and WhatsApp messages filled in automatically.',
      highlights: [
        'Ad-free invitations that open in under a second',
        'Personal link and greeting for each guest',
        "WhatsApp messages with the guest's name filled in automatically",
        'Design catalog from traditional to modern, including 3D themes',
      ],
      liveUrl: 'https://sakralin.kroombox.com/',
      repoUrl: '',
    },
    {
      id: 'looksee',
      title: 'LOOKSEE',
      year: '2025',
      category: 'Full Stack',
      summary:
        "A fashion app that recommends outfits based on the user's mood and style preferences, complete with a style journal, community trends, and a shop.",
      coverImage: '/images/projects/looksee-home.png',
      gallery: ['/images/projects/looksee-2.png', '/images/projects/looksee-3.png'],
      coverAlt: 'LOOKSEE landing page with the headline New Woman Tops Collection',
      tags: [
        { label: 'Laravel', tone: 'periwinkle' },
        { label: 'PHP', tone: 'mint' },
        { label: 'MySQL', tone: 'lilac' },
        { label: 'Bootstrap', tone: 'pink' },
        { label: 'jQuery', tone: 'yellow' },
      ],
      role: 'Full Stack Developer',
      duration: '',
      challenge: 'Many people find it hard to decide what to wear each day and to keep up with current styles.',
      solution:
        'Built a Laravel web app that suggests outfits from a mood slider and personal preferences, then connects them to products ready to buy.',
      highlights: [
        'Outfit recommendations based on mood and style preferences',
        "Style Journal and Today's Outfit for daily inspiration",
        'Community trends with posts, likes, and comments',
        'Cart, checkout, and payment with an admin dashboard',
      ],
      liveUrl: '',
      repoUrl: '',
    },
  ] as ProjectItem[],

  about: {
    heading: 'A little about me',
    lead: "Hi, I'm Alya Permata Nur Fajri, a full stack web developer from Bandung who turns ideas into web apps that look great and run reliably.",
    paragraphs: [
      'I handle the whole process, from designing the interface to building the API and database, using React, TypeScript, Express, and Laravel. My live projects include a finance app, an e-commerce CMS, and a digital wedding invitation platform.',
      "I'm currently pursuing a diploma in Information Systems at Telkom University. Through campus organizations and event committees, I've learned to communicate clearly, work well in a team, and deliver on time.",
    ],
    tools: [
      { name: 'React', tone: 'periwinkle' },
      { name: 'TypeScript', tone: 'mint' },
      { name: 'Node.js', tone: 'yellow' },
      { name: 'Laravel', tone: 'pink' },
      { name: 'Three.js', tone: 'lilac' },
      { name: 'Figma', tone: 'pink' },
      { name: 'Tailwind CSS', tone: 'periwinkle' },
      { name: 'PostgreSQL', tone: 'mint' },
    ] as ToolBadge[],
    education: [
      {
        school: 'SMK Telkom Bandung',
        degree: 'Computer & Network Engineering',
        period: '2021 — 2024',
        note: 'Bandung, Indonesia · where I first learned networking and computer hardware',
        tone: 'mint',
      },
      {
        school: 'Telkom University',
        degree: 'Diploma in Information Systems',
        period: '2024 — Present',
        note: 'Bandung, Indonesia · focused on web development',
        tone: 'periwinkle',
      },
    ] as EducationItem[],
  },

  experience: [
    {
      id: 'kroombox-marketing-intern',
      role: 'Head of Marketing',
      company: 'Kroombox',
      period: 'Jun 2026 — Present',
      location: '',
      description:
        "Leading the marketing team at Kroombox, a startup, by planning and running the company's marketing activities.",
      nodeTone: 'mint',
      skills: ['Marketing', 'Leadership', 'Team Management'],
      images: ['/images/experience/kroombox-forum-aisindo.jpg', '/images/experience/kroombox-booth.jpg'],
      imageAlt:
        'The Kroombox team at the Forum Nasional Pemerintah Digital & Rakernas AISINDO 2026 at Telkom University',
    },
    {
      id: 'iyc-2026-seminar',
      role: 'International Seminar Participant',
      company: '5th International Youth Conference',
      period: 'Nov 2026',
      location: 'Kuala Lumpur, Malaysia',
      description:
        'Took part in the international seminar held alongside the 2nd IFLC, 5th IYC, 2nd ISF and INOVATECH 2026 in Kuala Lumpur, Malaysia, organized by Sentosa Foundation, Nusantara Muda, International Student Festival and Next Impact with INSAN, Universiti Sains Islam Malaysia.',
      nodeTone: 'lilac',
      skills: ['Research', 'Academic Writing', 'Networking'],
      images: ['/images/experience/iyc-2026-seminar-certificate.webp'],
      imageAlt: 'International seminar participant certificate from the 5th International Youth Conference, Malaysia',
    },
    {
      id: 'kolab-member',
      role: 'Member',
      company: 'Kolab',
      period: '',
      location: '',
      description: 'Collaborated with other members to build projects together.',
      nodeTone: 'mint',
      skills: ['Collaboration', 'Teamwork'],
    },
    {
      id: 'search-design-coordinator',
      role: 'Club Study Design Coordinator',
      company: 'SEARCH Telkom University',
      period: 'Feb 2026 — Jan 2027',
      location: 'Bandung',
      description:
        'Coordinated the Design Club Study by managing club members, running design mentoring sessions, and joining various organization programs, including leading the event division of CR Youth 2026.',
      nodeTone: 'periwinkle',
      skills: ['Leadership', 'Mentoring', 'UI/UX Design', 'Event Management'],
      images: ['/images/experience/search-trial-class.jpg'],
      imageAlt: 'Members of the SEARCH Design Club Study posing together after a trial class session',
    },
    {
      id: 'grabitfast-aet-2026',
      role: 'Academic and Evaluation Team',
      company: 'GRAB IT FAST 2026',
      period: 'Jun 2025 — Feb 2026',
      location: '',
      description:
        'Served on the Academic and Evaluation Team at GRAB IT FAST 2026, supporting the academic side and evaluation of the event. I also handled the certificate sub-division: preparing, checking, and distributing participant certificates.',
      nodeTone: 'yellow',
      skills: ['Evaluation', 'Certificate Management', 'Attention to Detail'],
      images: [],
      imageAlt: '',
    },
    {
      id: 'pkkmb-discipline-2025',
      role: 'Discipline & Motivation Team',
      company: 'PKKMB Telkom University 2025',
      period: 'May 2025 — Sep 2025',
      location: '',
      description:
        'Served on the discipline committee (Komdis) at PKKMB Telkom University 2025, keeping the program orderly, enforcing the rules, and motivating new students to stay engaged throughout the activities.',
      nodeTone: 'pink',
      skills: ['Discipline', 'Public Speaking', 'Teamwork'],
      images: [],
      imageAlt: '',
    },
    {
      id: 'budi-pekerti-community',
      role: 'Community Service Division Member',
      company: 'Budi Pekerti',
      period: 'Dec 2024 — Dec 2025',
      location: 'Bandung',
      description:
        'Carried out social outreach such as sharing visits to orphanages and nursing homes, and helped organize webinars and seminars.',
      nodeTone: 'pink',
      skills: ['Teamwork', 'Event Organizing', 'Communication'],
      images: ['/images/experience/budi-pekerti-panti-werdha.jpg'],
      imageAlt:
        'Budi Pekerti team with residents of Panti Sosial Tresna Werdha during a social outreach visit in Bandung',
    },
  ] as ExperienceItem[],

  achievements: [
    {
      id: 'iyc-2026',
      event: '5th International Youth Conference',
      awards: ['Silver Medal · Food category', 'Favorite Paper'],
      organizer: 'Nusantara Muda × INSAN, Universiti Sains Islam Malaysia',
      location: 'Kuala Lumpur, Malaysia',
      date: 'Nov 21–22, 2026',
      description:
        'Presented my paper at an international youth conference with participants from several countries, and brought home two awards: a Silver Medal in the Food category and the Favorite Paper award.',
      images: [
        '/images/achievements/iyc-2026-awards.jpg',
        '/images/achievements/iyc-2026-team.jpg',
        '/images/achievements/iyc-2026-silver-medal.webp',
        '/images/achievements/iyc-2026-favorite-paper.webp',
      ],
      imageAlt: 'Alya holding the Silver Medal and Favorite Paper boards with a trophy at the 5th IYC in Malaysia',
      tone: 'yellow',
    },
  ] as AchievementItem[],

  resume: {
    heading: 'Want the tidy PDF version?',
    subtext: 'Everything from shipped architectures and leadership highlights to education in one clean sheet.',
    buttonLabel: 'Download Resume',
    fileName: 'Alya_Permata_Resume.html',
  },

  contact: {
    heading: "Let's make something lovely",
    subtext:
      'Whether you have a product idea, a creative engineering role, or simply want to say hello, my inbox is always open.',
    socials: [
      {
        id: 'github',
        label: 'GitHub',
        href: 'https://github.com',
        tone: 'periwinkle',
      },
      {
        id: 'linkedin',
        label: 'LinkedIn',
        href: 'https://linkedin.com',
        tone: 'mint',
      },
      {
        id: 'instagram',
        label: 'Instagram',
        href: 'https://instagram.com',
        tone: 'pink',
      },
    ] as SocialLink[],
  },

  translations: { id: idOverlay } as { id?: ContentOverlay },
};
