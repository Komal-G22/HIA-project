export const LEADERSHIP_CATEGORIES = {
  key_people: 'Key People',
  previous_leaders: 'Previous Leaders of HIA',
  management_committee: 'Management Committee (2026–2028)',
  advisory_team: 'Advisory Team',
} as const;

export type LeadershipCategoryId = keyof typeof LEADERSHIP_CATEGORIES;

export const LEADERSHIP_CATEGORY_IDS = Object.keys(LEADERSHIP_CATEGORIES) as LeadershipCategoryId[];

export function emptyLeadershipCategories() {
  return Object.fromEntries(
    LEADERSHIP_CATEGORY_IDS.map((id) => [id, {
      description: { en: '', kn: '' },
      members: [],
    }])
  ) as Record<LeadershipCategoryId, { description: { en: string; kn: string }; members: any[] }>;
}
