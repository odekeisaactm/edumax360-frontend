'use client';

import nextDynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';

// Every result design, by the id the school picks on the Templates page.
// Staff and parent pages both read this list, so a design added here shows everywhere.
const loading = () => (
  <div className="p-8 text-center">
    <Loader2 className="h-8 w-8 animate-spin mx-auto" />Loading template...
  </div>
);

export const resultTemplateComponents: Record<string, any> = {
  score_1_default:    nextDynamic(() => import('./score/1_default/preview'),    { loading, ssr: false }),
  score_2_modern:     nextDynamic(() => import('./score/2_modern/preview'),     { loading, ssr: false }),
  score_3_minimal:    nextDynamic(() => import('./score/3_minimal/preview'),    { loading, ssr: false }),
  score_4_detailed:   nextDynamic(() => import('./score/4_detailed/preview'),   { loading, ssr: false }),
  text_1_default:     nextDynamic(() => import('./text/1_default/preview'),     { loading, ssr: false }),
  text_2_modern:      nextDynamic(() => import('./text/2_modern/preview'),      { loading, ssr: false }),
  text_3_minimal:     nextDynamic(() => import('./text/3_minimal/preview'),     { loading, ssr: false }),
  combined_1_default: nextDynamic(() => import('./combined/1_default/preview'), { loading, ssr: false }),
  combined_2_modern:  nextDynamic(() => import('./combined/2_modern/preview'),  { loading, ssr: false }),
  combined_3_minimal: nextDynamic(() => import('./combined/3_minimal/preview'), { loading, ssr: false }),
};

// The design used when a school hasn't picked one (the same fallback the PDFs use).
export const DEFAULT_RESULT_TEMPLATE: Record<string, string> = {
  score: 'score_1_default',
  text: 'text_1_default',
  combined: 'combined_1_default',
};
