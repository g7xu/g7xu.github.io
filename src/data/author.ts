import avatar from '../assets/bio-photo.png';

const email = 'g7xu@stanford.edu';

export const author = {
  name: 'Guoxuan Xu',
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
  siteTitle: 'Jason (Guoxuan) Xu',
  siteDescription:
    'Personal website of Guoxuan (Jason) Xu, M.S. Computer Science student at Stanford. Projects, notes, and a learning wiki.',
};
