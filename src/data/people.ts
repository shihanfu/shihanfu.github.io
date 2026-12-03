// Co-authors whose names link to their homepages in every author list.
// A `card` adds a small hover note about how they've helped me.

const svg = (body: string) =>
  `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

const icons = {
  // two people side by side
  labmate: svg('<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.2A5 5 0 0 1 21 19"/>'),
  // graduation cap
  professor: svg('<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/><path d="M22 9v6"/>'),
  // star
  advisor: svg('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'),
};

export interface Person {
  url: string;
  card?: { icon: keyof typeof icons; title: string; text: string };
}

export const people: Record<string, Person> = {
  'Ha Le': {
    url: 'https://hvrlxy.github.io/',
    card: { icon: 'labmate', title: 'Lab mate', text: 'Great company in the lab, and even better to build things with.' },
  },
  'Akshat Choube': {
    url: 'https://akshat3011.github.io/',
    card: { icon: 'labmate', title: 'Lab senior · mentor', text: 'Patient with every half-baked idea, and always in my corner.' },
  },
  'Jiachen Li': {
    url: 'https://www.jiachen-li.com/',
    card: { icon: 'labmate', title: 'Lab senior · mentor', text: 'Generous with time and advice, the senior everyone hopes to have.' },
  },
  'Vedant Das Swain': {
    url: 'https://vedantdasswain.com/',
    card: { icon: 'professor', title: 'Professor · mentor', text: 'Has a knack for the one question that makes a paper click.' },
  },
  'Varun Mishra': {
    url: 'https://varunmishra.com/',
    card: { icon: 'advisor', title: 'My PhD advisor', text: 'Steers the big picture, and trusts me to find my own way there.' },
  },
};

export const cardIcon = (name: keyof typeof icons) => icons[name];
