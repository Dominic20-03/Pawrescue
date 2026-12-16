import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import {
  PawPrint,
  ArrowRight,
  Shield,
  Handshake,
  User as UserIcon,
  CircleNotch
} from '@phosphor-icons/react';
import { useAuth } from '@/context/AuthContext';
import type { Role } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface Testimonial {
  name: string;
  quote: string;
  tag: string;
  image: string;
}

const TESTIMONIALS: Testimonial[] = [
  {
    name: 'Milo & Family',
    quote: '“Milo found his forever home in just 4 days.”',
    tag: 'Adopted',
    image: '/rescue-cat.jpg'
  },
  {
    name: 'Luna & Rahim',
    quote: '“Luna was shy at first, now she owns our entire sofa.”',
    tag: 'Adopted',
    image: '/rescue-cat.jpg'
  },
  {
    name: 'Bruno & Ayesha',
    quote: '“The volunteers made adoption so easy and caring.”',
    tag: 'Adopted',
    image: '/rescue-cat.jpg'
  }
];

export function Auth() {
  const { login, register, quickLogin } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [quickBusy, setQuickBusy] = useState('');
  const [activeTestimonial, setActiveTestimonial] = useState(0);

  const pageRef = useRef<HTMLDivElement>(null);
  const fieldsRef = useRef<HTMLDivElement>(null);
  const rescuedRef = useRef<HTMLSpanElement>(null);
  const adoptedRef = useRef<HTMLSpanElement>(null);
  const volunteersRef = useRef<HTMLSpanElement>(null);
  const testimonialContentRef = useRef<HTMLDivElement>(null);

  // Guarantee light mode is active on the login page
  useEffect(() => {
    document.documentElement.classList.remove('dark');
  }, []);

  // Auto-rotate testimonials every 5 seconds (on desktop screens >= 1024px)
  useEffect(() => {
    const isDesktop = () => typeof window !== 'undefined' && window.innerWidth >= 1024;
    if (!isDesktop()) return;

    const timer = setInterval(() => {
      if (isDesktop()) {
        setActiveTestimonial((prev) => (prev + 1) % TESTIMONIALS.length);
      }
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  // Smooth fade + slight slide transition when testimonial rotates
  useEffect(() => {
    if (testimonialContentRef.current) {
      gsap.fromTo(
        testimonialContentRef.current,
        { opacity: 0, x: 8 },
        { opacity: 1, x: 0, duration: 0.45, ease: 'power2.out' }
      );
    }
  }, [activeTestimonial]);

  // GSAP Smooth page entrance
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      // Fade-in + slide-up entrance animation for the sections, staggered by 100ms each
      gsap.fromTo(
        '.auth-hero-item',
        { opacity: 0, y: 24 },
        {
          opacity: 1,
          y: 0,
          duration: 0.65,
          stagger: 0.1,
          ease: 'power2.out'
        }
      );

      // Animate right form container
      gsap.from('.auth-form-card', {
        opacity: 0,
        y: 18,
        scale: 0.985,
        duration: 0.6,
        ease: 'power3.out',
        delay: 0.05
      });

      // GSAP Count-up animation for impact statistics (subtle 1.2s count-up on load)
      const statsObj = { rescued: 0, adopted: 0, volunteers: 0 };
      gsap.to(statsObj, {
        rescued: 1248,
        adopted: 860,
        volunteers: 94,
        duration: 1.2,
        delay: 0.2,
        ease: 'power2.out',
        roundProps: 'rescued,adopted,volunteers',
        onUpdate: () => {
          if (rescuedRef.current) rescuedRef.current.textContent = statsObj.rescued.toLocaleString();
          if (adoptedRef.current) adoptedRef.current.textContent = statsObj.adopted.toLocaleString();
          if (volunteersRef.current) volunteersRef.current.textContent = statsObj.volunteers.toLocaleString();
        }
      });
    }, pageRef);

    return () => ctx.revert();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
      } else {
        await register(form);
      }
    } catch (e: any) {
      setError(e.message || 'Authentication failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleQuick(role: Role) {
    setError('');
    setQuickBusy(role);
    try {
      await quickLogin(role);
    } catch (e: any) {
      setError(e.message || 'Quick login failed');
    } finally {
      setQuickBusy('');
    }
  }

  return (
    <div
      ref={pageRef}
      className="min-h-screen flex flex-col lg:grid lg:grid-cols-2 bg-[#f9faf7] text-stone-900 antialiased selection:bg-emerald-200 selection:text-emerald-900"
    >
      {/* Left Hero Artwork & Mission (Rich Story, Emotion & Impact; Stacks cleanly under 1024px) */}
      <div className="flex flex-col justify-center items-center p-6 sm:p-8 lg:p-10 xl:p-12 bg-[#06180f] text-white relative overflow-hidden select-none">
        {/* Real Rescued Cat Photo with Dark Green Gradient Overlay */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <img
            src="/rescue-cat.jpg"
            alt="Rescued companion"
            className="w-full h-full object-cover object-center opacity-40 filter contrast-105 scale-105"
          />
          {/* Layered Deep Emerald Gradient Overlays */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#06190f] via-[#072417]/80 to-[#06180f]/85" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(6,25,16,0.25)_0%,rgba(5,20,13,0.9)_100%)]" />

          {/* Very subtle noise/grain overlay (3-4% opacity) on top of the green gradient */}
          <div className="absolute inset-0 grain-overlay" />
        </div>

        {/* Subtle Floating Paw Prints (Hidden on screens under 1024px, outer corners on desktop) */}
        <div className="hidden lg:block absolute inset-0 z-0 pointer-events-none overflow-hidden select-none">
          {/* Top-Right Corner */}
          <div className="absolute top-8 right-8 xl:top-12 xl:right-12 text-emerald-400 opacity-[0.06] float-paw-1">
            <PawPrint className="w-14 h-14 xl:w-16 xl:h-16 rotate-[24deg]" weight="fill" />
          </div>

          {/* Bottom-Left Corner */}
          <div className="absolute bottom-8 left-8 xl:bottom-12 xl:left-12 text-emerald-400 opacity-[0.05] float-paw-2">
            <PawPrint className="w-12 h-12 xl:w-14 xl:h-14 rotate-[-18deg]" weight="fill" />
          </div>

          {/* Bottom-Right Corner */}
          <div className="absolute bottom-10 right-10 xl:bottom-14 xl:right-14 text-emerald-400 opacity-[0.06] float-paw-3">
            <PawPrint className="w-16 h-16 xl:w-20 xl:h-20 rotate-[15deg]" weight="fill" />
          </div>
        </div>

        {/* Single Centered Container (Fixed Max-Width 480px, Shared Left & Right Edges) */}
        <div className="relative z-10 flex flex-col items-start text-left w-full max-w-[480px] gap-6 sm:gap-8 lg:gap-10 xl:gap-11 py-2 sm:py-4">
          {/* Section 1: Logo + Tagline (Exact Left Edge) */}
          <div className="auth-hero-item w-full flex flex-col items-start text-left">
            <div className="relative flex items-center gap-3.5 xl:gap-4 mb-3 sm:mb-4">
              {/* Soft radial green glow behind the logo */}
              <div className="absolute -left-6 -top-6 -bottom-6 w-56 bg-[radial-gradient(ellipse_at_center,rgba(74,222,128,0.28)_0%,rgba(16,185,129,0.12)_45%,transparent_70%)] blur-2xl pointer-events-none -z-10" />

              <div className="w-12 h-12 sm:w-14 sm:h-14 xl:w-16 xl:h-16 rounded-2xl bg-gradient-to-br from-white/15 via-white/10 to-emerald-500/10 border border-white/20 backdrop-blur-xl flex items-center justify-center text-emerald-300 shadow-[0_12px_36px_-8px_rgba(16,185,129,0.3)] shrink-0">
                <PawPrint className="h-7 w-7 sm:h-8 sm:w-8 xl:h-9 xl:w-9" weight="fill" />
              </div>
              <span className="font-extrabold text-3xl sm:text-4xl xl:text-5xl tracking-[-0.025em] text-white leading-none" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                Paw<span className="text-emerald-400">Rescue</span>
              </span>
            </div>

            <h1 className="text-lg sm:text-xl xl:text-2xl font-light text-white/[0.85] tracking-wide text-left leading-relaxed">
              Every paw deserves a{' '}
              <span className="italic font-medium text-[#4ade80]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                forever home.
              </span>
            </h1>
          </div>

          {/* Section 2: Auto-Rotating Testimonial Card + Dot Indicators (Hidden on screens under 1024px) */}
          <div className="hidden lg:flex auth-hero-item w-full flex-col gap-3">
            <div className="w-full rounded-[16px] bg-white/[0.05] backdrop-blur-md border border-white/[0.08] p-[18px] sm:p-[20px] shadow-[0_12px_32px_rgba(0,0,0,0.3)] flex items-center gap-4 transition-all duration-300 hover:bg-white/[0.07] hover:border-white/[0.12]">
              <div className="w-[56px] h-[56px] rounded-xl overflow-hidden shrink-0 border border-white/20 shadow-sm relative">
                <img
                  src={TESTIMONIALS[activeTestimonial].image}
                  alt={TESTIMONIALS[activeTestimonial].name}
                  className="w-full h-full object-cover object-top"
                />
              </div>

              <div ref={testimonialContentRef} className="min-w-0 flex-1 text-left">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[15px] font-semibold text-white">
                    {TESTIMONIALS[activeTestimonial].name}
                  </span>
                  <span className="text-[10px] bg-emerald-400/20 text-emerald-300 font-semibold px-2 py-0.5 rounded-full border border-emerald-400/30 uppercase tracking-wide">
                    {TESTIMONIALS[activeTestimonial].tag}
                  </span>
                </div>
                <p className="text-[14px] leading-[1.5] text-white/80">
                  {TESTIMONIALS[activeTestimonial].quote}
                </p>
              </div>
            </div>

            {/* 3 Dot Indicators showing active testimonial */}
            <div className="flex items-center justify-center gap-1.5 pt-0.5">
              {TESTIMONIALS.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveTestimonial(i)}
                  aria-label={`Show testimonial ${i + 1}`}
                  className={`transition-all duration-300 rounded-full ${activeTestimonial === i
                    ? 'w-5 h-1.5 bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]'
                    : 'w-1.5 h-1.5 bg-white/25 hover:bg-white/45'
                    }`}
                />
              ))}
            </div>
          </div>

          {/* Section 3: Live Impact Stats Row */}
          <div className="auth-hero-item w-full border-t border-white/15 pt-4 sm:pt-6">
            <div className="grid grid-cols-3 divide-x divide-white/15 text-center w-full">
              <div className="px-2 first:pl-0">
                <div className="text-[26px] sm:text-[32px] xl:text-[36px] font-bold text-white tracking-tight leading-none">
                  <span ref={rescuedRef}>0</span>
                </div>
                <div className="text-[11px] sm:text-[12px] font-medium uppercase tracking-[0.08em] text-[#4ade80]/85 mt-1 sm:mt-1.5">
                  RESCUED
                </div>
              </div>

              <div className="px-2">
                <div className="text-[26px] sm:text-[32px] xl:text-[36px] font-bold text-white tracking-tight leading-none">
                  <span ref={adoptedRef}>0</span>
                </div>
                <div className="text-[11px] sm:text-[12px] font-medium uppercase tracking-[0.08em] text-[#4ade80]/85 mt-1 sm:mt-1.5">
                  ADOPTED
                </div>
              </div>

              <div className="px-2 last:pr-0">
                <div className="text-[26px] sm:text-[32px] xl:text-[36px] font-bold text-white tracking-tight leading-none">
                  <span ref={volunteersRef}>0</span>
                </div>
                <div className="text-[11px] sm:text-[12px] font-medium uppercase tracking-[0.08em] text-[#4ade80]/85 mt-1 sm:mt-1.5">
                  VOLUNTEERS
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Form & Quick Access (Clean, Smooth Light Surface) */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <div className="auth-form-card w-full max-w-md space-y-6">
          {/* Main Auth Form Card */}
          <div className="bg-white rounded-2xl border border-stone-200/80 shadow-[0_10px_30px_-6px_rgba(0,0,0,0.06)] p-6 sm:p-8 transition-shadow">
            {/* Smooth Pill Tabs */}
            <Tabs
              value={mode}
              onValueChange={(v) => {
                setMode(v as 'login' | 'register');
                setError('');
              }}
              className="w-full mb-6"
            >
              <TabsList className="grid grid-cols-2 w-full p-1 bg-stone-100 rounded-xl h-11 border border-stone-200/60">
                <TabsTrigger
                  value="login"
                  className="rounded-lg font-semibold text-xs py-2 data-[state=active]:bg-white data-[state=active]:text-stone-900 data-[state=active]:shadow-sm transition-all"
                >
                  Sign In
                </TabsTrigger>
                <TabsTrigger
                  value="register"
                  className="rounded-lg font-semibold text-xs py-2 data-[state=active]:bg-white data-[state=active]:text-stone-900 data-[state=active]:shadow-sm transition-all"
                >
                  Create Account
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Heading (smooth crossfade & slide) */}
            <div className="mb-5 min-h-[58px] relative">
              <div
                className={`transition-all duration-300 ease-out ${
                  mode === 'login'
                    ? 'opacity-100 translate-y-0 relative'
                    : 'opacity-0 -translate-y-2 pointer-events-none absolute inset-x-0 top-0'
                }`}
              >
                <h2 className="text-2xl font-extrabold tracking-tight text-stone-900">
                  Welcome back
                </h2>
                <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                  Sign in to access rescue reports, animals, and operations.
                </p>
              </div>

              <div
                className={`transition-all duration-300 ease-out ${
                  mode === 'register'
                    ? 'opacity-100 translate-y-0 relative'
                    : 'opacity-0 translate-y-2 pointer-events-none absolute inset-x-0 top-0'
                }`}
              >
                <h2 className="text-2xl font-extrabold tracking-tight text-stone-900">
                  Create an account
                </h2>
                <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                  Join our verified network to report rescues or apply for adoption.
                </p>
              </div>
            </div>

            {/* Form Fields with Smooth Transition */}
            <form onSubmit={submit} className="space-y-4">
              <div ref={fieldsRef} className="space-y-3.5">
                {/* Animated Collapsible Register Fields (Full Name & Phone) */}
                <div
                  className={`grid overflow-hidden ${
                    mode === 'register'
                      ? 'grid-rows-[1fr] opacity-100 mb-3.5'
                      : 'grid-rows-[0fr] opacity-0 mb-0 pointer-events-none'
                  }`}
                  style={{
                    transitionProperty: 'grid-template-rows, opacity, margin-bottom',
                    transitionDuration: '320ms',
                    transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  <div className="overflow-hidden space-y-3.5 p-1 -m-1">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-stone-700">
                        Full Name <span className="text-rose-500">*</span>
                      </label>
                      <Input
                        required={mode === 'register'}
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="e.g. Alex Morgan"
                        className="h-10 rounded-xl border-stone-200 bg-stone-50/60 hover:border-stone-300 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus-visible:outline-none focus-visible:ring-offset-0 focus-visible:ring-2 focus-visible:ring-emerald-500/20 transition-all text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-stone-700">Phone Number</label>
                      <Input
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="+880 1700-000000"
                        className="h-10 rounded-xl border-stone-200 bg-stone-50/60 hover:border-stone-300 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus-visible:outline-none focus-visible:ring-offset-0 focus-visible:ring-2 focus-visible:ring-emerald-500/20 transition-all text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-stone-700">
                    Email Address <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    className="h-10 rounded-xl border-stone-200 bg-stone-50/60 hover:border-stone-300 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus-visible:outline-none focus-visible:ring-offset-0 focus-visible:ring-2 focus-visible:ring-emerald-500/20 transition-all text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-stone-700">
                    Password <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    type="password"
                    required
                    minLength={8}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="At least 8 characters"
                    className="h-10 rounded-xl border-stone-200 bg-stone-50/60 hover:border-stone-300 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus-visible:outline-none focus-visible:ring-offset-0 focus-visible:ring-2 focus-visible:ring-emerald-500/20 transition-all text-sm"
                  />
                </div>
              </div>

              {/* Error Notice */}
              {error && (
                <div className="p-3 text-xs rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                  {error}
                </div>
              )}

              {/* Submit Button with smooth content transition */}
              <Button
                type="submit"
                className="w-full h-11 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-sm shadow-md shadow-emerald-900/15 active:scale-[0.985] transition-all gap-2 mt-2 relative overflow-hidden"
                disabled={busy || !!quickBusy}
              >
                {busy ? (
                  <div className="flex items-center justify-center gap-2">
                    <CircleNotch className="h-4 w-4 animate-spin" />
                    <span>Verifying credentials...</span>
                  </div>
                ) : (
                  <div className="relative w-full h-full flex items-center justify-center">
                    <div
                      className={`flex items-center justify-center gap-2 transition-all duration-300 ease-out absolute inset-0 ${
                        mode === 'login'
                          ? 'opacity-100 translate-y-0 scale-100'
                          : 'opacity-0 translate-y-3 scale-95 pointer-events-none'
                      }`}
                    >
                      <span>Sign In to Workspace</span>
                      <ArrowRight className="h-4 w-4" />
                    </div>
                    <div
                      className={`flex items-center justify-center gap-2 transition-all duration-300 ease-out absolute inset-0 ${
                        mode === 'register'
                          ? 'opacity-100 translate-y-0 scale-100'
                          : 'opacity-0 -translate-y-3 scale-95 pointer-events-none'
                      }`}
                    >
                      <span>Create Account</span>
                      <ArrowRight className="h-4 w-4" />
                    </div>
                  </div>
                )}
              </Button>
            </form>
          </div>

          {/* Quick Demo Personas */}
          <div
            className={`grid overflow-hidden ${
              mode === 'login'
                ? 'grid-rows-[1fr] opacity-100 mt-6'
                : 'grid-rows-[0fr] opacity-0 mt-0 pointer-events-none'
            }`}
            style={{
              transitionProperty: 'grid-template-rows, opacity, margin-top',
              transitionDuration: '320ms',
              transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <div className="overflow-hidden space-y-3 pt-1">
              <div className="relative text-center">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-stone-200" />
                </div>
                <span className="relative bg-[#f9faf7] px-3 text-[11px] font-bold uppercase text-stone-500 tracking-wider">
                  One-Click Demo Roles
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleQuick('ADMIN')}
                  disabled={!!quickBusy || busy}
                  className="flex flex-col items-center justify-center p-3 rounded-xl border border-stone-200/90 bg-white hover:bg-purple-50/50 hover:border-purple-300 transition-all shadow-sm active:scale-95 group text-center"
                >
                  <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
                    {quickBusy === 'ADMIN' ? (
                      <CircleNotch className="h-4 w-4 animate-spin" />
                    ) : (
                      <Shield className="h-4 w-4" weight="fill" />
                    )}
                  </div>
                  <span className="text-xs font-bold text-stone-800">Admin</span>
                  <span className="text-[10px] text-stone-500 mt-0.5">Full Oversight</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuick('VOLUNTEER')}
                  disabled={!!quickBusy || busy}
                  className="flex flex-col items-center justify-center p-3 rounded-xl border border-stone-200/90 bg-white hover:bg-sky-50/50 hover:border-sky-300 transition-all shadow-sm active:scale-95 group text-center"
                >
                  <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
                    {quickBusy === 'VOLUNTEER' ? (
                      <CircleNotch className="h-4 w-4 animate-spin" />
                    ) : (
                      <Handshake className="h-4 w-4" weight="fill" />
                    )}
                  </div>
                  <span className="text-xs font-bold text-stone-800">Volunteer</span>
                  <span className="text-[10px] text-stone-500 mt-0.5">Field Dispatch</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuick('USER')}
                  disabled={!!quickBusy || busy}
                  className="flex flex-col items-center justify-center p-3 rounded-xl border border-stone-200/90 bg-white hover:bg-emerald-50/50 hover:border-emerald-300 transition-all shadow-sm active:scale-95 group text-center"
                >
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
                    {quickBusy === 'USER' ? (
                      <CircleNotch className="h-4 w-4 animate-spin" />
                    ) : (
                      <UserIcon className="h-4 w-4" weight="fill" />
                    )}
                  </div>
                  <span className="text-xs font-bold text-stone-800">Adopter</span>
                  <span className="text-[10px] text-stone-500 mt-0.5">Community User</span>
                </button>
              </div>
            </div>
          </div>

          <p className="text-center text-xs text-stone-500 leading-relaxed px-4">
            Protecting companion animals with emergency response, medical care, and safe foster placement.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Auth;
