'use client';

// One list of titles for every place a parent's or guardian's title is chosen.
export const PERSON_TITLES = [
  'Mr.', 'Mrs.', 'Miss', 'Ms.', 'Dr.', 'Prof.', 'Engr.', 'Barr.', 'Chief', 'Hon.',
  'Alhaji', 'Alhaja', 'Mallam', 'Pastor', 'Rev.',
];

const plain = (t: string) => t.replace(/\./g, '').trim().toLowerCase();

/**
 * Title dropdown. Records brought over from the old software hold titles such as
 * "Mr" or "MRS": those show as the matching option, and an unusual title is kept
 * as an option of its own, so opening a form never hides or changes it.
 */
export default function TitleSelect({ value, onChange, className, disabled }: {
  value: string;
  onChange: (title: string) => void;
  className?: string;
  disabled?: boolean;
}) {
  const current = (value || '').trim();
  const match = PERSON_TITLES.find(t => plain(t) === plain(current));
  return (
    <select
      className={className}
      aria-label="Title"
      disabled={disabled}
      value={match ?? current}
      onChange={e => onChange(e.target.value)}
    >
      <option value="">No title</option>
      {current && !match && <option value={current}>{current}</option>}
      {PERSON_TITLES.map(t => <option key={t} value={t}>{t}</option>)}
    </select>
  );
}
