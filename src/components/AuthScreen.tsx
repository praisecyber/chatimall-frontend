import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  ChevronDown,
  Loader2,
  Lock,
  Mail,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Search,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import BrandMark from '@/components/BrandMark';
import { useAuth } from '@/lib/authContext';
import { ApiError, api } from '@/lib/http';
import { initialsAvatar, normalizePhone } from '@/lib/format';
import { Country, COUNTRIES, DEFAULT_COUNTRY } from '@/lib/countries';
import CountryFlag from '@/components/CountryFlag';
import { trackLogin, trackSignUp } from '@/lib/analytics';
import { useBranding } from '@/lib/useBranding';

function Shell({
  children,
  wide = false,
  split = false,
}: {
  children: React.ReactNode;
  wide?: boolean;
  split?: boolean;
}) {
  return (
    <div className="relative flex min-h-[100svh] w-full flex-col overflow-hidden bg-[#f3f8f5] text-ink">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-32 -top-40 h-[26rem] w-[26rem] rounded-full bg-emerald-200/25 blur-3xl" />
        <div className="absolute -bottom-48 -right-28 h-[30rem] w-[30rem] rounded-full bg-lime-100/45 blur-3xl" />
        <div className="absolute inset-0 opacity-[0.18] [background-image:radial-gradient(#8aab98_0.7px,transparent_0.7px)] [background-size:22px_22px]" />
      </div>
      <div className="relative z-10 flex min-w-0 flex-1 flex-col px-4 py-5 sm:px-8 sm:py-8">
        <main
          className={`mx-auto grid w-full flex-1 items-center gap-8 py-5 ${
            split
              ? 'max-w-[1080px] grid-cols-1 lg:grid-cols-[1fr_0.92fr] lg:gap-14'
              : wide
                ? 'max-w-[900px]'
                : 'max-w-[460px]'
          }`}
        >
          {split && (
            <section className="hidden max-w-[440px] flex-col items-start lg:flex">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-[20px] bg-white shadow-[0_12px_30px_rgba(21,102,60,0.12)] ring-1 ring-emerald-900/5">
                  <BrandMark size={40} />
                </div>
                <div>
                  <div className="text-[21px] font-extrabold leading-none tracking-[-0.04em] text-[#14231c]">Chatimall</div>
                  <div className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#718178]">THE SOCIAL NETWORKS</div>
                </div>
              </div>
              <div className="mt-14 inline-flex items-center gap-2 rounded-full border border-emerald-900/5 bg-white/75 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#168253] shadow-sm">
                <ShieldCheck className="h-4 w-4" />
                Secure account access
              </div>
              <h2 className="mt-6 text-[clamp(2.6rem,5vw,4.1rem)] font-extrabold leading-[1.02] tracking-[-0.065em] text-[#14231c]">
                Good to have
                <br />
                you back.
              </h2>
              <p className="mt-5 max-w-[390px] text-[16px] leading-7 text-[#66756c]">
                Keep your conversations close. Sign in with your phone and we’ll send a one-time verification code to your email.
              </p>
              <div className="mt-9 grid gap-3">
                <div className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white/65 px-4 py-3.5 shadow-sm">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e9f7ef] text-[#0d9460]">
                    <Mail className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="text-sm font-bold text-[#25382d]">A code sent to your email</div>
                    <div className="mt-0.5 text-xs text-[#7b8981]">No password to remember</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white/65 px-4 py-3.5 shadow-sm">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e9f7ef] text-[#0d9460]">
                    <Smartphone className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="text-sm font-bold text-[#25382d]">Your number keeps you connected</div>
                    <div className="mt-0.5 text-xs text-[#7b8981]">Quick, familiar account recovery</div>
                  </div>
                </div>
              </div>
            </section>
          )}
          <div className="w-full">
            <div className={`mb-6 flex flex-col items-center gap-3 text-center ${split ? 'lg:hidden' : ''}`}>
              <div className="flex h-14 w-14 items-center justify-center rounded-[19px] bg-white shadow-[0_8px_24px_rgba(15,169,88,0.12)] ring-1 ring-emerald-900/5">
                <BrandMark size={38} />
              </div>
              <div>
                <div className="text-[20px] font-extrabold leading-none tracking-[-0.04em] text-[#14231c]">Chatimall</div>
                <div className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#7b8981]">THE SOCIAL NETWORKS</div>
              </div>
            </div>
            <div className="relative w-full rounded-[30px] border border-white/90 bg-white/95 p-5 shadow-[0_28px_80px_-38px_rgba(20,67,42,0.28)] ring-1 ring-emerald-950/[0.035] backdrop-blur-xl sm:p-8">
              <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-emerald-300/80 to-transparent" />
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

const inputCls =
  'w-full rounded-2xl border border-transparent bg-[#f3f6f4] px-4 py-4 text-[15px] font-medium text-ink outline-none transition placeholder:text-[#9aa59f] focus:border-emerald-200 focus:bg-white focus:ring-4 focus:ring-[#0fa958]/10';
const btnCls =
  'flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#0fa958] to-[#07864b] py-4 text-[15px] font-bold text-white shadow-[0_14px_28px_rgba(15,169,88,0.24)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_32px_rgba(15,169,88,0.3)] active:translate-y-0 active:scale-[0.99] disabled:opacity-50';

/** Phone-and-email account sign-in, plus linked-device access. */
export function AuthScreen() {
  const {
    requestPhoneEmailOtp,
    verifyPhoneEmailOtp,
    requestPhoneRecoveryOtp,
    verifyPhoneRecoveryOtp,
    completeLinkedSignIn,
  } = useAuth();
  const [devCode, setDevCode] = useState<string | null>(null);
  const [loginMethod, setLoginMethod] = useState<'phone' | 'device'>('phone');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phoneInput, setPhoneInput] = useState('');
  const [phone, setPhone] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  const [secondFactorRequired, setSecondFactorRequired] = useState(false);
  const [phoneRecoveryMode, setPhoneRecoveryMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [linkChallenge, setLinkChallenge] = useState<{ link_id: string; secret: string; pairing_code: string } | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  useEffect(() => {
    if (loginMethod !== 'device' || linkChallenge) return;
    let active = true;
    setError(null);
    void api<{ link_id: string; secret: string; pairing_code: string }>('/api/devices/link/start', {
      body: { platform: 'web' },
    }).then((challenge) => {
      if (active) setLinkChallenge(challenge);
    }).catch((err: unknown) => {
      if (active) setError(err instanceof Error ? err.message : 'Could not start device linking.');
    });
    return () => {
      active = false;
    };
  }, [loginMethod, linkChallenge]);

  useEffect(() => {
    if (loginMethod !== 'device' || !linkChallenge) return;
    let active = true;
    let polling = false;
    let terminal = false;
    const poll = async () => {
      if (!active || polling || terminal) return;
      polling = true;
      try {
        const result = await api<{ status: 'pending' | 'approved' | 'completed' | 'expired'; token?: string }>(
          '/api/devices/link/status',
          { body: { link_id: linkChallenge.link_id, secret: linkChallenge.secret } }
        );
        if (!active) return;
        if (result.status === 'expired' || result.status === 'completed') {
          terminal = true;
          setError('This QR code has expired. Generate a new code to try again.');
        } else if (result.status === 'approved' && result.token) {
          terminal = true;
          await completeLinkedSignIn(result.token, linkChallenge.link_id);
          trackLogin('device');
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Could not check the linking request.');
      } finally {
        polling = false;
      }
    };
    void poll();
    const timer = window.setInterval(() => void poll(), 2000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [loginMethod, linkChallenge, completeLinkedSignIn]);

  const [selectedCountry, setSelectedCountry] = useState<Country>(DEFAULT_COUNTRY);
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const countryPickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showCountryPicker) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (countryPickerRef.current && !countryPickerRef.current.contains(e.target as Node)) {
        setShowCountryPicker(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showCountryPicker]);

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.includes(q) ||
        c.iso.toLowerCase().includes(q)
    );
  }, [countrySearch]);

  const normalizePhoneInput = () => {
    const raw = phoneInput.trim();
    if (!raw) {
      setError('Enter your phone number to continue.');
      return null;
    }

    let fullNumber = raw;
    if (!raw.startsWith('+')) {
      const national = raw.replace(/^0+/, '');
      fullNumber = `${selectedCountry.code}${national}`;
    }

    const normalized = normalizePhone(fullNumber);
    if (!normalized) {
      setError(`Please enter a valid phone number for ${selectedCountry.name} (${selectedCountry.code}).`);
      return null;
    }
    return normalized;
  };

  // Phone and email are captured together on one screen, then the code is emailed.
  const sendPhoneEmailCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    const normalizedPhone = normalizePhoneInput();
    if (!normalizedPhone) return;
    const normalizedEmail = emailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    setBusy(true);
    try {
      const res = await requestPhoneEmailOtp(normalizedPhone, normalizedEmail);
      setPhone(normalizedPhone);
      setDevCode(res.devCode ?? null);
      setEmail(normalizedEmail);
      setCode('');
      setPin('');
      setSecondFactorRequired(false);
      setPhoneRecoveryMode(false);
      setStep('otp');
      setCooldown(30);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the verification email.');
    } finally {
      setBusy(false);
    }
  };

  const recoverWithPhone = async (recoveryPhone = phone) => {
    setError(null);
    setBusy(true);
    try {
      const res = await requestPhoneRecoveryOtp(recoveryPhone);
      setPhone(recoveryPhone);
      setDevCode(res.devCode ?? null);
      setEmail('');
      setCode('');
      setPin('');
      setSecondFactorRequired(false);
      setPhoneRecoveryMode(true);
      setStep('otp');
      setCooldown(30);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start account recovery.');
    } finally {
      setBusy(false);
    }
  };

  const recoverFromPhoneEntry = () => {
    setError(null);
    const normalized = normalizePhoneInput();
    if (normalized) void recoverWithPhone(normalized);
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (code.trim().length < 4) {
      setError('Enter the code we sent you.');
      return;
    }
    setBusy(true);
    try {
      if (phoneRecoveryMode) {
        await verifyPhoneRecoveryOtp(phone, code.trim(), secondFactorRequired ? pin : undefined);
      } else {
        await verifyPhoneEmailOtp(phone, email, code.trim(), secondFactorRequired ? pin : undefined);
      }
      trackLogin(phoneRecoveryMode ? 'phone_recovery' : 'phone');
      // on success the auth context takes over and the app opens
    } catch (err) {
      if (err instanceof ApiError && err.code === 'SECOND_FACTOR_REQUIRED') {
        setSecondFactorRequired(true);
        setError(null);
      } else if (err instanceof ApiError && err.code === 'BAD_SECOND_FACTOR') {
        setSecondFactorRequired(true);
        setError('That security PIN is incorrect.');
      } else {
        setError(err instanceof Error ? err.message : 'Could not verify the code.');
      }
      setBusy(false);
    }
  };

  return (
    <Shell wide={loginMethod === 'device'} split={loginMethod === 'phone'}>
      {step === 'phone' && (
        <div className="mx-auto mb-7 grid w-full max-w-[380px] grid-cols-2 gap-1.5 rounded-[20px] border border-[#e9efeb] bg-[#f0f5f2] p-1.5" role="group" aria-label="Choose sign-in method">
          <button
            type="button"
            aria-pressed={loginMethod === 'phone'}
            onClick={() => {
              setLoginMethod('phone');
              setLinkChallenge(null);
              setError(null);
            }}
            className={`flex items-center justify-center gap-2 rounded-2xl px-2 py-3 text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${loginMethod === 'phone' ? 'bg-white text-[#0d9460] shadow-[0_4px_12px_rgba(17,71,42,0.08)]' : 'text-[#718078] hover:bg-white/60 hover:text-ink'}`}
          >
            <Smartphone className="h-4 w-4 shrink-0" /> Phone
          </button>
          <button
            type="button"
            aria-pressed={loginMethod === 'device'}
            onClick={() => {
              setLoginMethod('device');
              setLinkChallenge(null);
              setError(null);
            }}
            className={`flex items-center justify-center gap-2 rounded-2xl px-2 py-3 text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${loginMethod === 'device' ? 'bg-white text-[#0d9460] shadow-[0_4px_12px_rgba(17,71,42,0.08)]' : 'text-[#718078] hover:bg-white/60 hover:text-ink'}`}
          >
            <QrCode className="h-4 w-4 shrink-0" /> Link device
          </button>
        </div>
      )}

      {step === 'phone' && loginMethod === 'phone' ? (
        <form onSubmit={sendPhoneEmailCode} className="space-y-5">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full bg-[#eaf7ef] px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#168253]">
              <ShieldCheck className="h-3.5 w-3.5" /> Secure sign-in
            </div>
            <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.045em] text-[#16241e]">
              Sign in with your phone
            </h1>
            <p className="mx-auto mt-2 max-w-[330px] text-[14px] leading-relaxed text-[#748178]">
              Enter your phone number and email — we'll send a one-time code to your email. No password needed.
            </p>
          </div>

          <div className="space-y-3">
            <label className="block text-[11px] font-bold uppercase tracking-[0.11em] text-[#53645a]">
              Phone number
            </label>
            <div className="flex gap-2">
              {/* Country Selector Trigger */}
              <div className="relative" ref={countryPickerRef}>
                <button
                  type="button"
                  onClick={() => setShowCountryPicker((prev) => !prev)}
                  className="flex items-center gap-1.5 rounded-2xl border border-[#e9efeb] bg-[#f3f6f4] px-3.5 py-4 text-sm font-semibold text-ink transition hover:border-emerald-200 hover:bg-white select-none"
                  title="Select Country"
                  aria-label={`Selected country: ${selectedCountry.name} (${selectedCountry.code})`}
                >
                  <CountryFlag country={selectedCountry} size="lg" />
                  <span className="text-sm font-bold tracking-tight text-ink">{selectedCountry.code}</span>
                  <ChevronDown className={`w-4 h-4 text-[#8a968f] transition-transform duration-200 ${showCountryPicker ? 'rotate-180 text-[#0fa958]' : ''}`} />
                </button>

                {/* Country Picker Popover Dropdown */}
                {showCountryPicker && (
                  <div className="absolute left-0 top-full mt-2 z-50 w-72 sm:w-80 max-h-84 rounded-2xl bg-white shadow-2xl border border-black/10 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
                    <div className="p-2.5 border-b border-black/[0.06] bg-paper-mist/60">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ink-mute" />
                        <input
                          type="text"
                          autoFocus
                          value={countrySearch}
                          onChange={(e) => setCountrySearch(e.target.value)}
                          placeholder="Search country or code..."
                          className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-white border border-black/[0.08] focus:border-brand-600 outline-none text-ink placeholder-ink-faint shadow-inner"
                        />
                      </div>
                    </div>
                    <div className="overflow-y-auto flex-1 divide-y divide-black/[0.03] max-h-60 p-1">
                      {filteredCountries.map((country) => {
                        const isSelected = selectedCountry.iso === country.iso && selectedCountry.code === country.code;
                        return (
                          <button
                            key={`${country.iso}-${country.code}`}
                            type="button"
                            onClick={() => {
                              setSelectedCountry(country);
                              setShowCountryPicker(false);
                              setCountrySearch('');
                            }}
                            className={`w-full flex items-center justify-between px-3 py-2 text-left rounded-xl transition text-xs ${
                              isSelected ? 'bg-brand-50 text-brand-700 font-bold' : 'hover:bg-paper-mist text-ink'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 truncate">
                              <CountryFlag country={country} size="md" />
                              <span className="truncate">{country.name}</span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0 ml-2">
                              <span className="text-[11px] font-mono font-semibold text-ink-soft">{country.code}</span>
                              {isSelected && <Check className="w-3.5 h-3.5 text-brand-600 shrink-0" />}
                            </div>
                          </button>
                        );
                      })}
                      {filteredCountries.length === 0 && (
                        <div className="py-6 text-center text-xs text-ink-mute">
                          No matching country found
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Local Phone Input */}
              <input
                autoFocus
                type="tel"
                inputMode="tel"
                placeholder={selectedCountry.format || 'e.g. 912 159 8033'}
                value={phoneInput}
                onChange={(e) => {
                  const val = e.target.value;
                  // If user pasted a full international number starting with +
                  if (val.startsWith('+')) {
                    const match = COUNTRIES.find((c) => val.startsWith(c.code));
                    if (match) {
                      setSelectedCountry(match);
                      setPhoneInput(val.slice(match.code.length).trim());
                      return;
                    }
                  }
                  setPhoneInput(val);
                }}
                required
                className="min-w-0 flex-1 rounded-2xl border border-transparent bg-[#f3f6f4] px-4 py-4 text-[15px] font-medium text-ink outline-none transition placeholder:text-[#9aa59f] focus:border-emerald-200 focus:bg-white focus:ring-4 focus:ring-[#0fa958]/10"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-[11px] font-bold uppercase tracking-[0.11em] text-[#53645a]">
              Email address
            </label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a9a90]" />
              <input
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={emailInput}
                onChange={(event) => setEmailInput(event.target.value)}
                className={`${inputCls} pl-11`}
                required
              />
            </div>
          </div>

          {error && <p className="text-center text-[13px] font-semibold text-[#de5b5b]">{error}</p>}
          <button type="submit" disabled={busy} className={btnCls}>
            {busy && <Loader2 className="w-4 h-4 animate-spin" />} Send code
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={recoverFromPhoneEntry}
            className="w-full text-center text-[13px] font-semibold text-[#68746d] transition hover:text-ink disabled:opacity-50"
          >
            Can’t sign in? Recover account
          </button>
        </form>
      ) : step === 'phone' && loginMethod === 'device' ? (
        <div className="mx-auto grid w-full max-w-3xl items-center gap-8 md:grid-cols-[1fr_auto] md:gap-12">
          <div className="space-y-5">
            <div>
              <h1 className="text-[24px] font-extrabold leading-tight tracking-[-0.03em] text-[#16241e]">Link Chatimall to your phone</h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-mute">
                Open Chatimall on your phone, go to Settings, and link this desktop using the QR code or the code below.
              </p>
            </div>
            <ol className="space-y-3 text-sm text-ink-soft">
              <li className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">1</span><span>Open <b>Settings → Link an existing account</b> on your phone.</span></li>
              <li className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">2</span><span>Scan this QR code, or choose code entry and type the code shown here.</span></li>
              <li className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">3</span><span>Approve the request on your phone. This page will sign in automatically.</span></li>
            </ol>
            {linkChallenge && (
              <div className="rounded-xl border border-paper-line bg-paper-mist px-4 py-3 text-center md:text-left">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-mute">Or enter this code on your phone</p>
                <p className="mt-1 font-mono text-2xl font-bold tracking-[0.25em] text-ink">{linkChallenge.pairing_code}</p>
              </div>
            )}
            {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
            {(!linkChallenge || error?.includes('expired')) && (
              <button
                type="button"
                onClick={() => {
                  setLinkChallenge(null);
                  setError(null);
                }}
                className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:text-brand-800"
              >
                <RefreshCw className="h-4 w-4" /> Generate a new code
              </button>
            )}
          </div>
          <div className="mx-auto flex min-h-64 w-full max-w-64 items-center justify-center rounded-2xl border border-paper-line bg-white p-4 shadow-sm">
            {linkChallenge ? (
              <QRCodeSVG
                value={`chatimall://device-link?link_id=${encodeURIComponent(linkChallenge.link_id)}&secret=${encodeURIComponent(linkChallenge.secret)}`}
                size={224}
                level="M"
                title="QR code to link this desktop"
              />
            ) : error ? (
              <div className="text-center text-sm text-ink-mute"><QrCode className="mx-auto mb-2 h-7 w-7 text-brand-600" />Unable to load a linking code.</div>
            ) : (
              <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={verify} className="space-y-5">
          <div className="text-center">
            <h1 className="text-[24px] font-extrabold leading-tight tracking-[-0.03em] text-[#16241e]">
              Check your email
            </h1>
            <p className="mt-2 text-[14.5px] leading-relaxed text-[#68746d]">
              {phoneRecoveryMode
                ? `If this number has an account with a verified email, a code was sent to that email. Phone +${phone.replace(/^\+/, '')}`
                : <>Enter the code we sent to <span className="font-semibold text-[#3c4843]">{email}</span> for phone <span className="font-mono font-semibold text-[#3c4843]">+{phone.replace(/^\+/, '')}</span>.</>}
            </p>
            {devCode && (
              <p className="mt-2 text-xs text-amber-700">Dev mode: your code is <b className="tabular-nums">{devCode}</b></p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setStep('phone');
              setCode('');
              setPin('');
              setSecondFactorRequired(false);
              setPhoneRecoveryMode(false);
              setError(null);
            }}
            className="mx-auto flex items-center gap-1 text-[13px] font-medium text-[#8a968f] transition hover:text-ink"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> {phoneRecoveryMode ? 'Back' : 'Change details'}
          </button>
          <input
            autoFocus
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={8}
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            className={`${inputCls} text-center text-lg tabular-nums tracking-[0.4em]`}
          />
          {secondFactorRequired && (
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9aa59f]" />
              <input
                id="account-security-pin"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={12}
                placeholder="Account security PIN"
                value={pin}
                onChange={(event) => setPin(event.target.value.replace(/\D/g, ''))}
                className={`${inputCls} pl-11 text-center text-lg tabular-nums tracking-[0.3em]`}
              />
            </div>
          )}
          {error && <p className="text-center text-[13px] font-semibold text-rose-600">{error}</p>}
          <button type="submit" disabled={busy} className={btnCls}>
            {busy && <Loader2 className="w-4 h-4 animate-spin" />} Verify
          </button>
          <button
            type="button"
            disabled={cooldown > 0 || busy}
            onClick={() => phoneRecoveryMode
              ? void recoverWithPhone()
              : void sendPhoneEmailCode()}
            className="w-full text-center text-[13px] font-semibold text-[#0d9460] transition disabled:text-[#8a968f]"
          >
            {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
          </button>
        </form>
      )}
      <div className="mt-7 flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#8a968f]">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0fa958]" />
        <span className="text-center leading-snug">
          Your sign-in details are protected and used only to access your account.
        </span>
      </div>
    </Shell>
  );
}

/** First-time setup: name + photo. */
export function ProfileSetup({ onComplete }: { onComplete?: () => void }) {
  const { profile, updateProfile, uploadAvatar } = useAuth();
  const [name, setName] = useState(profile?.name ?? '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile?.avatar_url ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const pick = async (file?: File | null) => {
    if (!file) return;
    setBusy(true);
    try {
      setAvatarUrl(await uploadAvatar(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    }
    setBusy(false);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }
    setBusy(true);
    try {
      await updateProfile({ name: name.trim(), avatar_url: avatarUrl });
      // ProfileSetup only runs for accounts without a name, i.e. brand-new sign-ups.
      trackSignUp('phone');
      onComplete?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save');
    }
    setBusy(false);
  };

  return (
    <Shell>
      <form onSubmit={save} className="space-y-6">
        <div className="text-center">
          <h1 className="text-[24px] font-extrabold leading-tight tracking-[-0.03em] text-[#16241e]">Set up your profile</h1>
          <p className="mt-2 text-[14.5px] leading-relaxed text-[#68746d]">This is how your friends will see you.</p>
        </div>
        <div className="flex justify-center">
          <button type="button" onClick={() => fileRef.current?.click()} className="relative">
            <img
              src={avatarUrl || initialsAvatar(name, profile?.phone ?? '')}
              alt="avatar"
              className="w-24 h-24 rounded-full object-cover border-2 border-brand-600/30"
            />
            <span className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center border-2 border-[#131b29]">
              <Camera className="w-4 h-4 text-white" />
            </span>
          </button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
        </div>
        <input
          autoFocus
          maxLength={40}
          placeholder="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputCls}
        />
        {error && <p className="text-xs text-rose-600">{error}</p>}
        <button type="submit" disabled={busy} className={btnCls}>
          {busy && <Loader2 className="w-4 h-4 animate-spin" />} Continue
        </button>
      </form>
    </Shell>
  );
}

export function FullScreenSpinner() {
  const { appName, splashUrl } = useBranding();

  return (
    <div role="status" aria-label={`Loading ${appName}`} className="fixed inset-0 bg-white dark:bg-[#070A08]">
      {splashUrl ? (
        <img src={splashUrl} alt="" className="block h-full w-full object-cover" />
      ) : (
        <picture className="block h-full w-full">
          <source media="(prefers-color-scheme: dark) and (min-aspect-ratio: 1/1)" srcSet="/splash/splash-dark-wide.png" />
          <source media="(prefers-color-scheme: dark)" srcSet="/splash/splash-dark.png" />
          <source media="(min-aspect-ratio: 1/1)" srcSet="/splash/splash-light-wide.png" />
          <img
            src="/splash/splash-light.png"
            alt=""
            className="block h-full w-full object-cover"
          />
        </picture>
      )}
    </div>
  );
}
