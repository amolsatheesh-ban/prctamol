// The work, in the order of the old Framer site. Images: img/p<n>-<k>.jpg, from his own folders
// (Downloads/<project> prtfolio, 2026-10-26; cover first). The old Behance pulls are in img/_behance.
const COUNTS = [2, 2, 3, 2, 4, 3, 2];   // images per project
// Fields left as '' are not known yet; fill them in rather than guess.
export const PROJECTS = [
  { title: 'Guwahati Half Marathon', line: 'Visual identity, posters and digital content for the Guwahati Half Marathon.', year: '2024', kind: 'Brand identity design', role: 'Visual branding team', tags: ['Illustrations', 'Brand Design', 'Management'],
    // his words, from the Roles and Responsibilities slide of the GHM case on Behance
    about: "As part of the visual branding team for the Guwahati Half Marathon, we developed and oversaw the event's visual identity, ensuring it aligned with the theme. We were responsible for creating promotional materials, including posters and digital content, to effectively communicate the marathon's message.", url: 'https://www.behance.net/gallery/204702055/Guwahati-Half-Marathon-Branding' },
  { title: 'TvinAI', line: 'Brand and visual design for TvinAI.', year: '', kind: '', role: '', url: 'https://www.behance.net/gallery/239366683/TvinAI' },
  { title: 'Samuhum', line: 'A warm, community-first identity for a mental wellness brand run by psychologists.', year: '', kind: 'Brand identity', role: '', url: 'https://www.behance.net/gallery/236418349/SAMUHUM-Brand-Identity' },
  { title: 'Funniche', line: "Visual identity for Funniche 2024, IIT Guwahati's gaming event, online and on the ground.", year: '2024', kind: '', role: '', url: 'https://www.behance.net/gallery/204749637/Funniche-2024' },
  { title: 'Spirit', line: 'Spiritfolio: a visual design collection from 2024.', year: '2024', kind: 'Visual design', role: '', url: 'https://www.behance.net/gallery/202789945/Spiritfolio-Visual-Design' },
  { title: 'Logofolio Vol. 01', line: 'Logofolio Vol. 01: a collection of my logos from 2024.', year: '2024', kind: 'Logo collection', role: '', url: 'https://www.behance.net/gallery/229305131/LOGOFOLIO-2024' },
  { title: 'DEXIF', line: 'Visual communication and UX work from my 2025 summer internship at DEXIF.', year: '2025', kind: 'Summer internship', role: 'Visual communication / UX intern', url: 'https://www.behance.net/gallery/236418425/Visual-Communication-UX-Internship-Work-Complation' },
].map((p, i) => ({ ...p, images: Array.from({ length: COUNTS[i] }, (_, k) => `img/p${i + 1}-${k + 1}.jpg`) }));
