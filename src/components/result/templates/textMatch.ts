/**
 * Matching a pupil's text-result lines to the term's areas of learning.
 *
 * A line is stored under the id of the topic it was entered for. When topics
 * are recreated (a new term, a migration) that id can point elsewhere, so a
 * line is also found by its topic name, as the old result sheets did.
 * Matched on both, nothing a teacher entered goes missing.
 */

const norm = (s: any) => String(s ?? '').toLowerCase().replace(/\s+/g, ' ').replace(/[.\s]+$/, '').trim();

export interface MatchedField { field_name: string; rating?: string; comment?: string; [k: string]: any }
export interface MatchedCategory { name: string; description?: string; fields: MatchedField[]; [k: string]: any }

/**
 * @param categories   the term's categories, each with fields_list [{id, name}]
 * @param resultData   the pupil's result_data
 * @param includeBlank list every topic of an area that has at least one entry
 *                     (blank rows for the rest), like the old sheet
 */
export function matchTextCategories(categories: any[], resultData: Record<string, any>, includeBlank = false): MatchedCategory[] {
  const byName = new Map<string, any>();
  Object.values(resultData || {}).forEach((v: any) => {
    if (v && typeof v === 'object' && v.field_name && !byName.has(norm(v.field_name))) byName.set(norm(v.field_name), v);
  });
  return (categories || []).map((cat: any) => {
    let found = 0;
    const fields: MatchedField[] = [];
    (cat.fields_list || []).forEach((f: any) => {
      const byId = resultData?.[String(f.id)];
      const saved = byId && byId.field_name ? byId : byName.get(norm(f.name));
      if (saved) {
        found += 1;
        fields.push({ ...saved, field_name: f.name || saved.field_name });
      } else if (includeBlank) {
        fields.push({ field_name: f.name, rating: '', comment: '' });
      }
    });
    return { ...cat, name: cat.name, fields, found };
  }).filter(c => c.found > 0);
}

/** What the old sheets printed for these ratings, when the school hasn't written its own. */
const KNOWN_RATINGS: Record<string, string> = {
  achieved: 'Pupil can consistently perform task with confidence.',
  consolidating: 'Pupil can perform task if given some support.',
  developing: 'Pupil is beginning to perform task.',
  emerging: 'Pupil is just starting to show this skill.',
};

/** The rating key: the school's own options, or else the ratings this pupil was given. */
export function ratingKey(options: any[], categories: MatchedCategory[]): { label: string; description: string }[] {
  if (options?.length) return options.map((o: any) => ({ label: o.label || o.value, description: o.description || o.remark || o.label || '' }));
  const used: string[] = [];
  categories.forEach(c => c.fields.forEach(f => {
    const r = String(f.rating || '').trim();
    if (r && !used.some(u => u.toLowerCase() === r.toLowerCase())) used.push(r);
  }));
  return used.map(r => ({ label: r, description: KNOWN_RATINGS[r.toLowerCase()] || '' }));
}
