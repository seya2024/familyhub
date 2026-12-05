/**
 * FamilyHub - family lookup/reference data.
 * Purpose: centralized selectable values used by family-space forms.
 */

/** Relationship options shown when inviting/adding a family member. */
export const FAMILY_RELATIONSHIPS: string[] = [
  // Immediate family
  'Father', 'Mother', 'Husband', 'Wife', 'Son', 'Daughter', 'Brother', 'Sister',
  // Grandparents and grandchildren
  'Grandfather', 'Grandmother', 'Grandson', 'Granddaughter',
  // Aunts, uncles and cousins
  'Uncle', 'Aunt', 'Cousin', 'First Cousin', 'Second Cousin', 'Great-Uncle', 'Great-Aunt', 'Cousin Once Removed',
  // Nephews and nieces
  'Nephew', 'Niece', 'Grandnephew', 'Grandniece',
  // In-laws
  'Father-in-law', 'Mother-in-law', 'Son-in-law', 'Daughter-in-law', 'Brother-in-law', 'Sister-in-law', 'Co-father-in-law', 'Co-mother-in-law',
  // Step and blended family
  'Stepfather', 'Stepmother', 'Stepson', 'Stepdaughter', 'Stepbrother', 'Stepsister', 'Half-brother', 'Half-sister',
  // Great-grandparents and descendants
  'Great-grandfather', 'Great-grandmother', 'Great-grandson', 'Great-granddaughter', 'Great-great-grandfather', 'Great-great-grandmother',
  // Other family relationships
  'Guardian', 'Adoptive Father', 'Adoptive Mother', 'Adopted Son', 'Adopted Daughter', 'Foster Father', 'Foster Mother', 'Foster Son', 'Foster Daughter', 'Godfather', 'Godmother', 'Godson', 'Goddaughter',
];
