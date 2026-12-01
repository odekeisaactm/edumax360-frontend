'use client';

/**
 * Score Template 4 — Detailed Score Sheet
 * File: src/components/result/templates/score/4_detailed/preview.tsx
 *
 * A bordered, information-dense sheet: student photo + school letterhead + logo,
 * a full info band, per-subject Highest / Lowest / Average / Position / Out of,
 * a subject-code column and a score chart by subject code. Works for midterm
 * (midterm fields and figures) and end of term.
 *
 * The code column comes from each subject's code in Subject settings. When the
 * codes are Arabic it is headed "المواد" and written right-to-left; when no
 * subject has a code the column is hidden. Nothing here is school-specific.
 */

import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from 'recharts';
import {
  dummySchool, dummyStudent, dummyScoreResult, dummyBehavior,
  dummyBehaviorRatings, dummyComments, dummyGradeList,
  dummySettings, dummyFieldList, dummyPeriod,
} from '@/lib/result-template-dummy-data';
import { getApiUrl } from '@/lib/getApiUrl';

const API_BASE_URL = typeof window !== 'undefined' ? getApiUrl() : (process.env.NEXT_PUBLIC_API_URL || '');

interface Props {
  student?: any;
  result?: any;
  settings?: any;
  behaviorCategories?: any[];
  behaviorRatings?: Record<string, number>;
  comments?: any;
  termType?: 'midterm' | 'end_of_term';
  gradeList?: any[];
  midtermGradeList?: any[];
  schoolInfo?: any;
  fieldList?: any[];
  subjectList?: any[];
}

const ARABIC = /[؀-ۿݐ-ݿ]/;

function hex(v: string | undefined, fallback: string): string {
  return v && v.startsWith('#') ? v : fallback;
}

function ordinal(n: any): string {
  const v = parseInt(String(n));
  if (isNaN(v)) return n ? String(n) : '—';
  const s = ['th', 'st', 'nd', 'rd'];
  const m = v % 100;
  return v + (s[(m - 20) % 10] || s[m] || s[0]);
}

function titleCase(s: string | null | undefined): string {
  if (!s) return '';
  return s.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
}

function abs(url?: string | null): string | undefined {
  if (!url) return undefined;
  if (url.startsWith('http') || url.startsWith('data:')) return url;
  return `${API_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

/** 70.0 -> "70", 70.5 -> "70.5", null -> "—" */
function num(v: any): string {
  if (v === null || v === undefined || v === '') return '—';
  const n = Number(v);
  if (isNaN(n)) return String(v);
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10);
}

function scoreColor(score: number | null | undefined): string {
  if (score === null || score === undefined || isNaN(Number(score))) return '#334155';
  const s = Number(score);
  if (s < 40) return '#dc2626';
  if (s < 45) return '#ca8a04';
  if (s < 70) return '#0f172a';
  if (s < 85) return '#16a34a';
  return '#2563eb';
}

function Photo({ src, fallback }: { src?: string; fallback: string }) {
  const [failed, setFailed] = React.useState(false);
  if (!src || failed) {
    return (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9', color: '#94a3b8', fontWeight: 800, fontSize: 22 }}>
        {fallback}
      </div>
    );
  }
  return <img src={src} alt="" onError={() => setFailed(true)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />;
}

export default function DetailedScoreTemplate({
  student: studentProp,
  result: resultProp,
  settings: settingsProp,
  behaviorCategories: behaviorCatProp,
  behaviorRatings: behaviorRatingsProp,
  comments: commentsProp,
  termType = 'end_of_term',
  gradeList: gradeListProp,
  midtermGradeList: midtermGradeListProp,
  schoolInfo: schoolInfoProp,
  fieldList: fieldListProp,
  subjectList: subjectListProp,
}: Props) {
  const isPreview = !studentProp && !resultProp;
  const school = schoolInfoProp ?? dummySchool;
  const student = studentProp ?? dummyStudent;
  const result = resultProp ?? { ...dummyScoreResult.summary, result_data: dummyScoreResult.subjects, session_name: dummyPeriod.session, period_name: dummyPeriod.term };
  const settings = settingsProp ?? dummySettings;
  const bCats = behaviorCatProp?.length ? behaviorCatProp : dummyBehavior.categories;
  const bRatings = behaviorRatingsProp && Object.keys(behaviorRatingsProp).length ? behaviorRatingsProp : dummyBehaviorRatings;
  const comments = commentsProp ?? dummyComments;
  const isMid = termType === 'midterm';
  const gradesRaw = isMid ? midtermGradeListProp : gradeListProp;
  const grades = gradesRaw?.length ? gradesRaw : dummyGradeList;
  const fields = fieldListProp?.length ? fieldListProp : dummyFieldList;
  const totalMax = isMid ? Number(settings.midterm_max_score || 20) : 100;

  // School colours from Result settings (same four the other templates use).
  const headerColor = hex(settings.header_color, '#2c5f8d');
  const primaryColor = hex(settings.primary_color, '#2c5f8d');
  const secondaryColor = hex(settings.secondary_color, '#f0f4f8');
  const accentColor = hex(settings.accent_color, '#1890ff');

  const resultData: Record<string, any> = result.result_data ?? {};

  const rows = useMemo(() => {
    const list = subjectListProp?.length
      ? subjectListProp.map((sub: any) => ({ id: String(sub.id), name: sub.name, code: sub.code, s: resultData[String(sub.id)] })).filter((r: any) => r.s)
      : Object.entries(resultData).map(([id, s]: [string, any]) => ({ id, name: s.subject_name, code: s.subject_code, s }));
    return list.map((r: any) => ({ ...r, name: titleCase(r.name || 'Subject'), code: String(r.s?.subject_code || r.code || '').trim() }));
  }, [subjectListProp, resultData]);

  const cols = useMemo(() => (isMid ? fields.filter((f: any) => f.is_midterm) : fields), [fields, isMid]);

  const hasCodes = rows.some((r: any) => r.code);
  const codesRtl = rows.some((r: any) => ARABIC.test(r.code));
  const codeHeader = codesRtl ? 'المواد' : 'Code';

  const fieldScore = (col: any, s: any): string => {
    const f = s?.fields;
    if (!f) return '—';
    if (f[col.name] !== undefined && f[col.name] !== null && f[col.name] !== '') return num(f[col.name]);
    const hit = Object.entries(f).find(([k]) => k.toLowerCase().trim() === String(col.name).toLowerCase().trim());
    return hit && hit[1] !== null && hit[1] !== '' ? num(hit[1]) : '—';
  };

  // Figures per subject, midterm or end of term.
  const fig = (s: any) => isMid
    ? {
        total: s?.midterm_total, highest: s?.midterm_highest, lowest: s?.midterm_lowest, average: s?.midterm_average,
        position: s?.midterm_position, grade: s?.midterm_grade, remark: s?.midterm_remark,
      }
    : {
        total: s?.total, highest: s?.highest_in_class, lowest: s?.lowest_in_class, average: s?.class_average ?? s?.average_score,
        position: s?.position, grade: s?.grade, remark: s?.remark,
      };

  const chartData = rows.map((r: any) => ({
    label: r.code && !ARABIC.test(r.code) ? r.code.toUpperCase() : r.name.slice(0, 4).toUpperCase(),
    name: r.name,
    score: Number(fig(r.s).total ?? 0) || 0,
  }));

  const showGraph = settings.show_end_of_term_graph !== false && chartData.some((d: any) => d.score > 0);
  const showBehaviour = settings.show_behavior_on_score_result !== false;
  const showPosition = settings.show_position_on_result !== false;

  const sessionName = result.session_name ?? (isPreview ? dummyPeriod.session : '');
  const periodName = result.period_name ?? (isPreview ? dummyPeriod.term : '');
  const studentName = student.last_name
    ? titleCase(`${student.first_name ?? ''} ${student.middle_name ?? ''} ${student.last_name}`.replace(/\s+/g, ' ').trim())
    : titleCase(student.full_name ?? '');
  const className = `${student.current_class?.name ?? ''} ${student.class_section ?? ''}`.trim();
  const overallPosition = result.position ?? (isPreview ? dummyScoreResult.summary.position : null);
  const present = comments.present_attendance ?? student.attendance?.present;
  const opened = comments.total_attendance ?? student.attendance?.total;
  const totalScore = result.total_score ?? (isPreview ? dummyScoreResult.summary.total_score : 0);
  const studentAvg = result.average_score ?? result.student_average;
  const classAvg = result.class_average;
  const customFields: string[] = settings.enable_custom_comment_fields ? (settings.custom_comment_fields ?? []) : [];

  const vendorName = school.vendor_name || 'Balabalutech Limited';
  const vendorSite = school.vendor_website || 'balabalutech.com';
  const vendorPhone = school.vendor_phone || '08163550192';

  // ── styles ──
  const B = `1px solid ${headerColor}`;
  const B2 = `2px solid ${headerColor}`;
  const th: React.CSSProperties = { border: `1px solid ${headerColor}`, padding: '3px 3px', fontSize: 10.5, fontWeight: 700, textAlign: 'center', background: headerColor, color: '#fff', lineHeight: 1.15 };
  const td: React.CSSProperties = { border: '1px solid #cbd5e1', padding: '3px 4px', fontSize: 11.5, textAlign: 'center', fontFamily: '"Courier New", Courier, monospace' };
  const band: React.CSSProperties = { background: headerColor, color: '#fff', borderTop: `3px solid ${accentColor}`, textAlign: 'center', fontWeight: 700, padding: '4px 6px', letterSpacing: '0.02em' };
  const sectionBar: React.CSSProperties = { background: headerColor, color: '#fff', textAlign: 'center', fontSize: 12, fontWeight: 700, padding: '3px 6px' };
  const info: React.CSSProperties = { whiteSpace: 'nowrap', marginRight: 14 };
  const lbl: React.CSSProperties = { color: primaryColor };

  return (
    <div style={{ width: '210mm', minHeight: '297mm', background: '#fff', margin: '0 auto', boxShadow: '0 4px 32px rgba(0,0,0,0.10)', padding: '6mm', fontFamily: 'Arial, sans-serif', color: '#111' }}>
      <div style={{ border: B2 }}>
        {/* ── Letterhead ── */}
        <div style={{ display: 'flex', height: 120, borderBottom: B }}>
          <div style={{ width: 105, borderRight: B, flexShrink: 0 }}>
            <Photo src={abs(student.image)} fallback={`${student.first_name?.[0] ?? ''}${student.last_name?.[0] ?? ''}`} />
          </div>
          <div style={{ flex: 1, textAlign: 'center', padding: '10px 8px', color: '#475569', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{ fontSize: 20, fontWeight: 800, fontFamily: 'Georgia, serif', textTransform: 'uppercase', color: headerColor }}>{school.name}</div>
            {school.motto && <div style={{ fontSize: 11, fontStyle: 'italic', color: primaryColor, marginTop: 2 }}>…{school.motto}…</div>}
            {school.address && <div style={{ fontSize: 12.5, marginTop: 4 }}>{titleCase(school.address)}</div>}
            <div style={{ fontSize: 12, marginTop: 4 }}>
              {[school.mobile_1, school.email?.toLowerCase(), school.website?.toLowerCase()].filter(Boolean).join('  |  ')}
            </div>
          </div>
          <div style={{ width: 105, borderLeft: B, flexShrink: 0, padding: 6 }}>
            {school.logo && <img src={abs(school.logo)} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />}
          </div>
        </div>

        {/* ── Title ── */}
        <div style={band}>
          Student Report Card For {isMid ? 'Mid ' : ''}{titleCase(periodName)} {sessionName}
        </div>

        {/* ── Info band ── */}
        <div style={{ borderBottom: B2, padding: 2 }}>
          <div style={{ border: B, borderRadius: 3, padding: '5px 6px', textAlign: 'center', fontSize: 11.5, fontWeight: 700, lineHeight: 1.7, background: secondaryColor }}>
            <span style={info}><span style={lbl}>Student Name:</span> {studentName}</span>|{' '}
            <span style={info}><span style={lbl}>Admission ID:</span> {String(student.registration_number ?? '').toUpperCase()}</span>|{' '}
            <span style={info}><span style={lbl}>Class:</span> {className.toUpperCase()}</span>|{' '}
            <span style={info}><span style={lbl}>Number in Class:</span> {result.number_of_student ?? '—'}</span>|{' '}
            {showPosition && overallPosition && <><span style={info}><span style={lbl}>Position:</span> {ordinal(overallPosition)}</span>|{' '}</>}
            <span style={info}><span style={lbl}>Gender:</span> {titleCase(student.gender)}</span>|{' '}
            <span style={info}><span style={lbl}>Attendance:</span> {present ?? '—'}</span>|{' '}
            <span style={info}><span style={lbl}>Days School Opened:</span> {opened ?? '—'}</span>
            {!isMid && (
              <>
                |{' '}<span style={info}><span style={lbl}>Term Closed:</span> {result.closing_date ?? '—'}</span>
                |{' '}<span style={info}><span style={lbl}>Next Term Opens:</span> {result.resumption_date ?? (isPreview ? dummyPeriod.next_term_open : '—')}</span>
              </>
            )}
          </div>
        </div>
        <div style={{ height: 6, borderBottom: B2 }} />

        {/* ── Score table ── */}
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th rowSpan={2} style={{ ...th, textAlign: 'left', paddingLeft: 8, fontSize: 13, minWidth: 140 }}>Subjects</th>
              {cols.map((c: any) => <th key={c.id ?? c.name} style={th}>{titleCase(c.name)}</th>)}
              <th style={th}>Total Score</th>
              <th style={th}>Highest Score</th>
              <th style={th}>Lowest Score</th>
              <th style={th}>Average Score</th>
              {showPosition && <th rowSpan={2} style={th}>Position</th>}
              {showPosition && <th rowSpan={2} style={th}>Out of</th>}
              <th rowSpan={2} style={th}>Grade</th>
              <th rowSpan={2} style={{ ...th, minWidth: 64 }}>Remark</th>
              {hasCodes && (
                <th rowSpan={2} style={{ ...th, fontSize: 13, minWidth: 70, textAlign: codesRtl ? 'right' : 'center', direction: codesRtl ? 'rtl' : 'ltr' }}>{codeHeader}</th>
              )}
            </tr>
            <tr>
              {cols.map((c: any) => <th key={`m${c.id ?? c.name}`} style={th}>{num(c.max_mark)}</th>)}
              {[0, 1, 2, 3].map(i => <th key={i} style={th}>{num(totalMax)}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r: any, ri: number) => {
              const f = fig(r.s);
              const has = f.total !== null && f.total !== undefined && f.total !== '';
              const color = scoreColor(has ? (Number(f.total) / totalMax) * 100 : null);
              const dash = (v: any) => (has ? num(v) : '—');
              return (
                <tr key={r.id} style={{ background: ri % 2 ? secondaryColor : '#fff' }}>
                  <td style={{ ...td, textAlign: 'left', fontWeight: 700, color: primaryColor }}>{r.name}</td>
                  {cols.map((c: any) => <td key={c.id ?? c.name} style={td}>{fieldScore(c, r.s)}</td>)}
                  <td style={{ ...td, fontWeight: 700, color: primaryColor }}>{dash(f.total)}</td>
                  <td style={td}>{dash(f.highest)}</td>
                  <td style={td}>{dash(f.lowest)}</td>
                  <td style={td}>{dash(f.average)}</td>
                  {showPosition && <td style={td}>{has && f.position ? f.position : '—'}</td>}
                  {showPosition && <td style={td}>{has ? (r.s?.students_counted ?? result.number_of_student ?? '—') : '—'}</td>}
                  <td style={{ ...td, fontWeight: 700, color }}>{has ? String(f.grade ?? '—').toUpperCase() : '—'}</td>
                  <td style={{ ...td, fontFamily: 'Arial, sans-serif', fontSize: 10.5, color }}>{has ? titleCase(f.remark) || '—' : '—'}</td>
                  {hasCodes && (
                    <td style={{ ...td, fontWeight: 700, textAlign: codesRtl ? 'right' : 'center', direction: codesRtl ? 'rtl' : 'ltr', fontFamily: codesRtl ? 'Arial, sans-serif' : td.fontFamily, fontSize: codesRtl ? 13 : 11.5 }}>
                      {r.code}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* ── Summary ── */}
        <div style={{ borderTop: B, borderBottom: B, textAlign: 'center', fontSize: 12.5, fontWeight: 700, color: primaryColor, padding: '4px 6px', background: secondaryColor }}>
          <span style={{ marginRight: 20 }}>{titleCase(periodName)} Total: {num(totalScore)}</span>
          <span style={{ marginRight: 20 }}>Student Average: {num(studentAvg)}%</span>
          <span>Class Average: {num(classAvg)}%</span>
        </div>

        {/* ── Behaviour ── */}
        {showBehaviour && bCats.length > 0 && (
          <>
            <div style={sectionBar}>
              Affective and Psychomotor Observation (Behavioural &amp; Physical Abilities)
            </div>
            <div style={{ display: 'flex' }}>
              {bCats.map((cat: any, ci: number) => (
                <div key={ci} style={{ flex: 1 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr>
                        <th style={{ ...th, textAlign: 'left', paddingLeft: 5 }}>{String(cat.name ?? '').toUpperCase()}</th>
                        <th style={{ ...th, width: 46 }}>Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(cat.fields_list ?? cat.items ?? cat.student_behaviour ?? []).map((item: any, ii: number) => {
                        const n = item.name ?? item;
                        const v = item.score ?? bRatings[n] ?? bRatings[String(n).toLowerCase()];
                        return (
                          <tr key={ii} style={{ background: ii % 2 ? secondaryColor : '#fff' }}>
                            <td style={{ ...td, textAlign: 'left', fontFamily: 'Arial, sans-serif', fontWeight: 700, fontSize: 11 }}>{titleCase(n)}</td>
                            <td style={{ ...td, fontWeight: 700, color: accentColor }}>{v ?? ''}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ── Rating + grading ── */}
        <div style={{ borderTop: B, borderBottom: B, textAlign: 'center', color: '#475569', padding: '3px 6px', background: secondaryColor }}>
          <div style={{ fontSize: 12, fontWeight: 700 }}>
            Rating: {Number(settings.behavior_max_rating || 5) === 5
              ? '5 - Excellent Trait, 4 - Good Trait, 3 - Fair Trait, 2 - Poor Trait, 1 - No Trait'
              : `1 to ${settings.behavior_max_rating}`}
          </div>
          <div style={{ fontSize: 12, borderTop: '1px solid #cbd5e1', marginTop: 3, paddingTop: 3 }}>
            Grading:{' '}
            {grades.map((g: any, i: number) => {
              const min = Math.round(g.min_score ?? g.end_of_term_min_mark ?? 0);
              const maxRaw = Math.round(g.max_score ?? g.end_of_term_max_mark ?? 0);
              const max = i < grades.length - 1 ? maxRaw - 1 : maxRaw;
              const label = g.remark || g.grade || g.end_of_term_name || '';
              return (
                <span key={i}>
                  <b style={{ color: primaryColor }}>{min} - {max}</b> = {titleCase(label)}{i < grades.length - 1 ? ' | ' : ''}
                </span>
              );
            })}
          </div>
        </div>

        {/* ── Comments ── */}
        <div style={{ padding: 2, borderBottom: B2 }}>
          <div style={{ border: B, borderRadius: 3, fontSize: 11.5 }}>
            {customFields.map((name: string) => (
              <div key={name} style={{ borderBottom: B, padding: '2px 6px' }}>
                <b><span style={lbl}>{name}:</span> {comments.custom_comments?.[name] || comments?.[name] || ''}</b>
              </div>
            ))}
            {[
              { title: 'Teacher', name: comments.form_teacher, comment: comments.form_teacher_comment, sig: comments.form_teacher_signature },
              { title: comments.head_teacher_title || 'Principal', name: comments.head_teacher, comment: comments.head_teacher_comment, sig: comments.head_teacher_signature },
            ].map((p, i) => (
              <div key={i} style={{ display: 'flex', borderBottom: i === 0 ? B : 'none' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ borderBottom: '1px solid #cbd5e1', padding: '2px 6px' }}><b><span style={lbl}>{p.title}&apos;s Name:</span> {p.name && p.name !== '—' ? titleCase(p.name) : ''}</b></div>
                  <div style={{ padding: '2px 6px' }}><span style={lbl}>{p.title}&apos;s Comment:</span> <i>{p.comment || ''}</i></div>
                </div>
                <div style={{ width: 120, borderLeft: B, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 2 }}>
                  {p.sig
                    ? <img src={abs(p.sig)} alt="Signature" style={{ maxHeight: 34, maxWidth: 112, objectFit: 'contain' }} />
                    : <span style={{ fontSize: 9, color: '#94a3b8' }}>Signature</span>}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Chart ── */}
        {showGraph && (
          <div style={{ padding: '6px 6px 2px' }}>
            <div style={{ textAlign: 'center', fontSize: 12.5, fontWeight: 700, color: primaryColor }}>
              {studentName} {className} {isMid ? 'Mid ' : ''}{titleCase(periodName)} Result
            </div>
            <ResponsiveContainer width="100%" height={190}>
              <BarChart data={chartData} margin={{ top: 16, right: 10, left: -12, bottom: 2 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#475569' }} axisLine={false} tickLine={false} interval={0} />
                <YAxis domain={[0, totalMax]} tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={28} />
                <Tooltip formatter={(v: any, _: any, p: any) => [v, p.payload.name]} contentStyle={{ fontSize: 11, borderRadius: 6 }} />
                <Bar dataKey="score" radius={[3, 3, 0, 0]} maxBarSize={34}>
                  <LabelList dataKey="score" position="top" style={{ fontSize: 9.5, fontWeight: 700, fill: '#334155' }} />
                  {chartData.map((d: any, i: number) => <Cell key={i} fill={scoreColor((d.score / totalMax) * 100)} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div style={{ textAlign: 'center', fontSize: 10, color: '#64748b', marginTop: 6 }}>
        Powered by <b style={{ color: '#334155' }}>{vendorName}</b> | {vendorSite} | {vendorPhone}
      </div>
    </div>
  );
}
