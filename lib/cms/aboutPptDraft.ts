/**
 * "Who We Are" draft content prepared from the HIA presentation (21 slides).
 *
 * Only facts stated in the presentation are used. This content is NOT published
 * automatically: an administrator loads it into the Who We Are editor, reviews it,
 * then saves it as a draft or publishes it through the normal CMS workflow.
 *
 * Fields not listed here (vision, mission, objectives, achievements, leadership)
 * keep their current values, because the presentation does not cover them.
 */
export const ABOUT_PPT_DRAFT = {
  heading: 'About Harohalli Industries Association',
  heroBadge: 'Home of Industrialists',
  description:
    'Harohalli Industries Association (HIA) is the association of industries in the Harohalli Industrial Area, an industrial area established by the Karnataka Industrial Areas Development Board (KIADB) under the Department of Industries & Commerce, Government of Karnataka.',
  descriptionImages: [
    {
      url: '/images/about/hia-agm-24-nov-2025.jpg',
      alt: 'HIA members at the Annual General Meeting on 24 November 2025',
      caption: 'Annual General Meeting, 24 November 2025',
    },
    {
      url: '/images/about/hia-mc-oath-9-oct-2026.jpg',
      alt: 'HIA Management Committee members taking the oath of office on 9 October 2026',
      caption: 'Management Committee oath for the 2026–2028 term, 9 October 2026',
    },
  ],
  introduction:
    'The industrial area spans 3,490 acres. Around 350 industries are in operation in Phases I and II, while allotment and development are in progress in Phases III, IV and V.',
  history: {
    badge: 'Background',
    heading: 'Harohalli Industrial Area',
    paragraphs: [
      'Harohalli Industrial Area was established by the Karnataka Industrial Areas Development Board (KIADB) under the Department of Industries & Commerce, Government of Karnataka. Its first layout, Phase I, was approved on 3 October 2005, and Phase II was approved on 19 August 2008.',
      'Komarla Group, Saint-Gobain and Aerosmith were among the early industries to set up in the area.',
      'Today the industrial area covers 3,490 acres: Phase I (342 acres), Phase II (919 acres), Phase III (1,317 acres) and Phase V (912 acres). Around 350 industries are in operation in Phases I and II, and allotment and development are in progress in Phases III, IV and V.',
      'At the Annual General Meeting on 9 October 2026, the Management Committee for the 2026–2028 term took the oath of office.',
    ],
  },
};

export type AboutPptDraft = typeof ABOUT_PPT_DRAFT;
