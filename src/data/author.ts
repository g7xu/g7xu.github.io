import avatar from '../assets/bio-photo.png';

const email = 'g7xu@stanford.edu';
const personDescription =
  'Guoxuan (Jason) Xu is an M.S. Computer Science student at Stanford University who builds agentic systems.';

export const author = {
  name: 'Guoxuan Xu',
  /** The name he goes by in English; also how older pages and profiles refer to him. */
  alternateName: 'Jason Xu',
  location: 'Stanford, CA',
  email,
  jobTitle: 'M.S. Computer Science Student',
  affiliation: 'Stanford University',
  alumniOf: 'University of California San Diego',
  avatar,
  favicon: '/images/bharal.png',
  links: [
    { label: 'GitHub', icon: 'github', url: 'https://github.com/g7xu' },
    {
      label: 'LinkedIn',
      icon: 'linkedin',
      url: 'https://www.linkedin.com/in/guoxuan-xu-30a572269/',
    },
    { label: 'X', icon: 'x', url: 'https://x.com/guoxuan_xu' },
    {
      label: 'Resume',
      icon: 'file',
      url: '/files/Jason Xu Resume - SDE track.pdf',
    },
    {
      label: 'CV',
      icon: 'file',
      url: '/files/Jason Xu CV.pdf',
    },
    { label: 'Email', icon: 'email', url: `mailto:${email}` },
  ],
  siteTitle: 'Guoxuan Xu',
  /** Describes the person, for structured data. */
  personDescription,
  /** Describes the site, for the meta description of pages that set none. */
  siteDescription: `${personDescription} Projects, notes, and a learning wiki.`,
};
