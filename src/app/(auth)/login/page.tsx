'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { User, Lock, GraduationCap, AlertCircle, Loader2 } from 'lucide-react';
import PaySubscriptionModal from '@/components/billing/PaySubscriptionModal';
import { schoolInfoAPI } from '@/lib/api';
import { SOFTWARE_NAME } from '@/lib/constants';

const titleCase = (s: string) => s.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase()).trim();

/** A website or an email (vendors sometimes give an email instead) as a clickable link. */
function contactLink(raw?: string | null): { href: string; label: string } | null {
  const v = (raw || '').trim().replace(/^mailto:/i, '');
  if (!v) return null;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return { href: `mailto:${v}`, label: v };
  const label = v.replace(/^https?:\/\//i, '').replace(/\/$/, '');
  return { href: /^https?:\/\//i.test(v) ? v : `https://${v}`, label };
}

/** The software, shown small under the school's own branding. */
function PoweredBy() {
  return (
    <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur px-3 py-1.5 ring-1 ring-white/15">
      <span className="text-[10px] uppercase tracking-widest text-white/50">Powered by</span>
      <span className="w-5 h-5 rounded-md bg-indigo-600 flex items-center justify-center">
        <GraduationCap className="h-3.5 w-3.5 text-white" />
      </span>
      <span className="text-xs font-black text-white tracking-wide">{SOFTWARE_NAME}</span>
    </div>
  );
}

/** School name, logo, motto, login background and vendor details (public), cached for a fast first paint. */
function useSchoolBranding() {
  const [info, setInfo] = useState<any | null>(null);
  useEffect(() => {
    try {
      const raw = localStorage.getItem('school_info_cache');
      if (raw) setInfo(JSON.parse(raw));
    } catch {}
    schoolInfoAPI.get().then(i => {
      if (!i) return;
      setInfo(i);
      try { localStorage.setItem('school_info_cache', JSON.stringify({ ...i, _fetched_at: Date.now() })); } catch {}
    }).catch(() => {});
  }, []);
  return info;
}

export default function LoginPage() {
  const router = useRouter();
  const { login, loading } = useAuth();
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    rememberMe: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [payModal, setPayModal] = useState<any | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      const response = await login(formData.username, formData.password);

      const user = response.user;
      const permissions = response.permissions || [];
      const setup_status = response.setup_status || {};

      const hasSetupPermission =
        user.is_superuser ||
        permissions.includes('school_configuration.add_schoolinfomodel');

      if (hasSetupPermission) {
        if (!setup_status.school_info_exists) {
          window.location.href = '/dashboard/setup/school-info';
          return;
        } else if (!setup_status.school_settings_exists) {
          window.location.href = '/dashboard/setup/school-settings';
          return;
        }
      }

      switch (user.user_type) {
        case 'staff':
          window.location.href = '/dashboard/staff';
          break;
        case 'student':
          window.location.href = '/dashboard/student';
          break;
        case 'parent':
          window.location.href = '/dashboard/parent';
          break;
        default:
          window.location.href = '/dashboard';
      }

    } catch (err: any) {
      if (err.paymentRequired && err.payload) {
        setPayModal(err.payload);
        return;
      }
      setError(err.message || 'Login failed. Please try again.');
    }
  };

  const school = useSchoolBranding();
  const schoolName = titleCase(school?.name || '') || 'School Portal';
  const background = school?.login_background || '/images/background.png';
  const vendorName = (school?.vendor_name || '').trim();
  const vendorPhone = (school?.vendor_phone || '').trim();
  const vendorLinks = [school?.vendor_website, school?.vendor_email]
    .map(v => contactLink(v))
    .filter((v, i, all): v is { href: string; label: string } => !!v && all.findIndex(x => x?.label === v.label) === i);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-slate-900">
      {/* Background: the school's own photo (School Information) or the default */}
      <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url('${background}')` }} />
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950/85 via-slate-900/75 to-indigo-950/80" />

      <div className="relative min-h-screen flex flex-col">
        <main className="flex-1 flex items-center justify-center px-4 py-3 lg:py-4">
          {/* Desktop: school on the left, login on the right, so nothing needs scrolling.
              Phones: stacked and compact. */}
          <div className="w-full max-w-md lg:max-w-5xl grid lg:grid-cols-2 gap-4 lg:gap-16 items-center">
            {/* School identity */}
            <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
              {school?.logo ? (
                <img src={school.logo} alt={schoolName}
                  className="h-14 w-14 lg:h-28 lg:w-28 rounded-2xl bg-white object-contain p-1.5 lg:p-2 shadow-xl shadow-black/30 ring-4 ring-white/10" />
              ) : (
                <div className="h-14 w-14 lg:h-28 lg:w-28 rounded-2xl bg-white/10 ring-4 ring-white/10 flex items-center justify-center">
                  <GraduationCap className="h-8 w-8 lg:h-14 lg:w-14 text-white/80" />
                </div>
              )}
              <h1 className="mt-2 lg:mt-6 text-xl sm:text-2xl lg:text-5xl font-bold text-white tracking-tight lg:leading-tight">{schoolName}</h1>
              {school?.motto && <p className="mt-0.5 lg:mt-3 text-xs sm:text-sm lg:text-lg italic text-white/60">&ldquo;{school.motto}&rdquo;</p>}
              <div className="hidden lg:block mt-8"><PoweredBy /></div>
            </div>

            <div>
              <div className="bg-white rounded-2xl shadow-2xl shadow-black/40 overflow-hidden">
                <div className="p-5 lg:p-8">
                  <div className="mb-3 lg:mb-4 text-center lg:text-left">
                    <h2 className="text-xl font-bold text-slate-900">Portal Login</h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5 sm:mt-1">Enter your username &amp; password to continue</p>
                  </div>

                  {error && (
                    <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-3 mb-4 text-sm flex items-start gap-2" role="alert">
                      <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" /> {error}
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-3 lg:space-y-3.5">
                    <div>
                      <label htmlFor="yourUsername" className="block text-sm font-medium text-slate-700">Username</label>
                      <div className="form-input-group mt-1">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <User className="h-5 w-5 text-slate-400" />
                        </div>
                        <input type="text" name="username" className="form-input-with-icon" id="yourUsername"
                          value={formData.username} onChange={handleChange} required autoComplete="off" placeholder="Enter your username" />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="yourPassword" className="block text-sm font-medium text-slate-700">Password</label>
                      <div className="form-input-group mt-1">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <Lock className="h-5 w-5 text-slate-400" />
                        </div>
                        <input type="password" name="password" className="form-input-with-icon" id="yourPassword"
                          value={formData.password} onChange={handleChange} required placeholder="Enter your password" />
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <label htmlFor="rememberMe" className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                        <input id="rememberMe" name="rememberMe" type="checkbox" checked={formData.rememberMe} onChange={handleChange}
                          className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-slate-300 rounded" />
                        Remember me
                      </label>
                      <Link href="/forgot-password" className="text-sm font-medium text-indigo-600 hover:text-indigo-500">
                        Forgot password?
                      </Link>
                    </div>

                    <button type="submit"
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 shadow-md shadow-indigo-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      disabled={loading || !formData.username || !formData.password}>
                      {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Signing in...</> : 'Login'}
                    </button>
                  </form>

                  <p className="hidden sm:block mt-4 pt-3 border-t border-slate-100 text-center text-xs text-slate-500">
                    New here? Contact your school administrator for your login details.
                  </p>
                </div>
              </div>
              <div className="hidden sm:flex mt-4 justify-center lg:hidden"><PoweredBy /></div>
            </div>
          </div>
        </main>

        {/* Vendor details */}
        <footer className="px-4 pb-3 sm:pb-4 pt-1 text-center text-[11px] leading-relaxed text-white/50">
          <p className="hidden sm:block">&copy; {new Date().getFullYear()} {schoolName}. All rights reserved.</p>
          {vendorName && (
            <p className="mt-0.5">
              {SOFTWARE_NAME} by <span className="font-semibold text-white/75">{vendorName}</span>
              {vendorPhone && <> &middot; <a href={`tel:${vendorPhone.replace(/\s+/g, '')}`} className="hover:text-white">{vendorPhone}</a></>}
              {vendorLinks.map(l => (
                <React.Fragment key={l.href}>
                  {' '}&middot;{' '}
                  <a href={l.href} target={l.href.startsWith('mailto:') ? undefined : '_blank'} rel="noopener noreferrer"
                    className="underline decoration-white/30 underline-offset-2 hover:text-white">{l.label}</a>
                </React.Fragment>
              ))}
            </p>
          )}
        </footer>
      </div>

      {payModal && (
        <PaySubscriptionModal
          blockType={payModal.block_type}
          amountOwed={payModal.amount_owed}
          wards={payModal.wards || []}
          parentRef={formData.username}
          payerEmail=""
          onClose={() => setPayModal(null)}
        />
      )}
    </div>
  );
}