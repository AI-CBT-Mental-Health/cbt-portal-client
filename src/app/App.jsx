import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Home, Users, CalendarDays, MessageCircle, BookOpen,
  HeartPulse, ShieldAlert, UserCheck, BarChart3, LogOut, Send,
  ChevronRight, Check, X, Star, Clock, PlusCircle, AlertTriangle,
  Sparkles, NotebookPen, Library, Phone, Lock, Mail, UserPlus, LogIn,
  Eye, ListChecks, Newspaper, Pencil, Trash2
} from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, BarChart, Bar
} from "recharts";
import { initializeApp, deleteApp } from "firebase/app";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, signOut,
} from "firebase/auth";
import {
  getFirestore, doc, getDoc, setDoc, collection, onSnapshot,
  addDoc, updateDoc, deleteDoc, query, where, serverTimestamp, arrayUnion,
} from "firebase/firestore";
import { firebaseConfig } from "./firebase";

/* ---------------------------------------------------------------------- */
/* Firebase                                                                 */
/* ---------------------------------------------------------------------- */
const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);
const APP_DATA_DOC = doc(db, "appData", "shared"); 
const USERS_COLLECTION = "users"; 

const MESSAGES_COLLECTION = "messages";
const ARTICLES_COLLECTION = "articles";

async function createAuthUserWithoutSignIn(email, password) {
  const secondaryApp = initializeApp(firebaseConfig, `secondary-${Date.now()}`);
  try {
    const secondaryAuth = getAuth(secondaryApp);
    const cred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
    await signOut(secondaryAuth);
    return cred.user.uid;
  } finally {
    await deleteApp(secondaryApp);
  }
}

/* ---------------------------------------------------------------------- */
/* Theme                                                                   */
/* ---------------------------------------------------------------------- */

function ThemeStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800&family=Poppins:wght@500;600;700;900&display=swap');

      @media (prefers-reduced-motion: no-preference) { html { scroll-behavior: smooth; } }

      /* ================= TOKENS ================= */
      .an-nhien {
        --indigo: #4F46E5;
        --indigo-deep: #4338CA;
        --cyan: #06B6D4;
        --cyan-ink: #0E7490;
        --coral: #FF2E93;
        --yellow: #F59E0B;
        --dark: #0F172A;
        --light: #F8FAFC;

        --gradient-main: linear-gradient(135deg, var(--indigo), var(--cyan));
        --gradient-deep: linear-gradient(135deg, var(--indigo), #0891B2);
        --gradient-accent: linear-gradient(135deg, var(--coral), #FF8A71);
        --gradient-cta: linear-gradient(135deg, #E0167C, #F9527F);
        --shadow-glass: 0 8px 32px 0 rgba(31, 38, 135, 0.15);
        --shadow-card: 0 10px 30px rgba(15, 23, 42, 0.05);
        --transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);

        --bg: var(--light);
        --surface: #FFFFFF;
        --surface-soft: #EFF2FA;
        --ink: #0F172A;
        --ink-soft: #5B6A80;
        --border: #E2E8F0;
        --primary: var(--indigo);
        --primary-deep: var(--indigo-deep);
        --primary-soft: #ECEBFC;
        --accent: var(--coral);
        --accent-ink: #BE185D;
        --accent-soft: #FFE4F1;
        --danger: #DC2626;
        --danger-ink: #B91C1C;
        --danger-soft: #FEE2E2;
        --success: #059669;
        --success-ink: #047857;
        --success-soft: #D1FAE5;

        font-family: 'Nunito', sans-serif;
        color: var(--ink);
        background: var(--bg);
        overflow-x: clip;
      }

      .an-nhien h1, .an-nhien h2, .an-nhien h3, .an-nhien h4, .an-nhien .serif { font-family: 'Poppins', sans-serif; }
      .an-nhien a { text-decoration: none; }
      .an-nhien .font-medium, .an-nhien .font-semibold { font-weight: 700; }
      .an-nhien button { cursor: pointer; font-family: inherit; }
      .an-nhien button:disabled { cursor: not-allowed; }
      .an-nhien .news-card {
        text-align: left; background: var(--surface); border: 1px solid var(--border); border-radius: 14px;
        padding: 16px; display: flex; flex-direction: column; gap: 8px; cursor: pointer;
        transition: transform 0.2s ease, box-shadow 0.2s ease;
      }
      .an-nhien .news-card:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(15, 23, 42, 0.08); }
      .an-nhien .news-clamp { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
      .an-nhien .news-overlay {
        position: fixed; inset: 0; z-index: 60; background: rgba(15, 23, 42, 0.55);
        display: flex; align-items: flex-start; justify-content: center; padding: 32px 16px; overflow-y: auto;
      }
      .an-nhien .news-modal { position: relative; width: 100%; max-width: 720px; background: var(--surface); border-radius: 18px; padding: 28px; }
      .an-nhien .news-body { white-space: pre-wrap; line-height: 1.8; color: var(--ink); }
      .an-nhien .nav-badge {
        min-width: 18px; height: 18px; padding: 0 5px; margin-left: 6px; border-radius: 9px;
        background: var(--danger); color: #fff; font-size: 11px; font-weight: 800;
        display: inline-flex; align-items: center; justify-content: center;
      }
      .an-nhien :focus-visible { outline: 3px solid rgba(6, 182, 212, 0.55); outline-offset: 2px; }

      .an-nhien .bg-app { background: var(--bg); }
      .an-nhien .bg-surface { background: var(--surface); }
      .an-nhien .bg-surface-soft { background: var(--surface-soft); }
      .an-nhien .bg-primary { background: var(--gradient-main); }
      .an-nhien .bg-primary-deep { background: var(--primary-deep); }
      .an-nhien .bg-primary-soft { background: linear-gradient(135deg, rgba(79, 70, 229, 0.08), rgba(6, 182, 212, 0.10)); }
      .an-nhien .bg-accent { background: var(--gradient-accent); }
      .an-nhien .bg-accent-soft { background: var(--accent-soft); }
      .an-nhien .bg-danger { background: var(--danger); }
      .an-nhien .bg-danger-soft { background: var(--danger-soft); }
      .an-nhien .bg-success { background: var(--success); }
      .an-nhien .bg-success-soft { background: var(--success-soft); }

      .an-nhien .text-ink { color: var(--ink); }
      .an-nhien .text-soft { color: var(--ink-soft); }
      .an-nhien .text-primary { color: var(--primary-deep); }
      .an-nhien .text-accent { color: var(--accent-ink); }
      .an-nhien .text-danger { color: var(--danger-ink); }
      .an-nhien .text-success { color: var(--success-ink); }
      .an-nhien .text-onprimary { color: #FFFFFF; }

      .an-nhien .border-app { border-color: var(--border); }
      .an-nhien .divide-app > * + * { border-color: var(--border); }

      /* Bo góc mềm & thẻ nổi nhẹ, giống .srv-card / .price-card */
      .an-nhien .rounded-lg { border-radius: 22px; }
      .an-nhien .rounded-md { border-radius: 14px; }
      .an-nhien .bg-surface.rounded-lg { border-color: #EDF1F7; box-shadow: var(--shadow-card); }

      .an-nhien .btn-primary, .an-nhien .btn-accent, .an-nhien .btn-outline, .an-nhien .btn-ghost {
        display: inline-flex; align-items: center; justify-content: center; gap: 6px;
        border-radius: 50px; font-weight: 800; transition: var(--transition);
      }
      .an-nhien .btn-primary { background: var(--gradient-cta); color: #FFFFFF; border: none; box-shadow: 0 8px 18px rgba(224, 22, 124, 0.28); }
      .an-nhien .btn-primary:hover:not(:disabled) { transform: translateY(-2px) scale(1.03); box-shadow: 0 12px 22px rgba(224, 22, 124, 0.4); }
      .an-nhien .btn-primary:disabled { opacity: 0.5; box-shadow: none; }
      .an-nhien .btn-accent { background: var(--gradient-deep); color: #FFFFFF; border: none; box-shadow: 0 8px 18px rgba(79, 70, 229, 0.28); }
      .an-nhien .btn-accent:hover:not(:disabled) { transform: translateY(-2px) scale(1.03); box-shadow: 0 12px 22px rgba(79, 70, 229, 0.4); }
      .an-nhien .btn-outline { background: transparent; color: var(--primary); border: 2px solid var(--primary); }
      .an-nhien .btn-outline:hover:not(:disabled) { background: var(--primary-soft); transform: translateY(-2px); }
      .an-nhien .btn-ghost { background: transparent; color: var(--ink-soft); border: none; }
      .an-nhien .btn-ghost:hover { color: var(--indigo); background: var(--primary-soft); }

      /* Nút cỡ lớn dùng ở trang giới thiệu (.btn của bản HTML gốc) */
      .an-nhien .btn {
        padding: 12px 28px; border-radius: 50px; font-weight: 800; border: none;
        transition: var(--transition); display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      }
      .an-nhien .btn-glow { background: var(--gradient-cta); color: #FFFFFF; box-shadow: 0 10px 20px rgba(255, 46, 147, 0.3); }
      .an-nhien .btn-glow:hover:not(:disabled) { transform: translateY(-3px) scale(1.05); box-shadow: 0 15px 25px rgba(255, 46, 147, 0.5); }
      .an-nhien .btn-glow:disabled { opacity: 0.6; }
      .an-nhien .btn-soft { background: rgba(79, 70, 229, 0.1); color: var(--indigo-deep); }
      .an-nhien .btn-soft:hover { background: rgba(79, 70, 229, 0.18); transform: translateY(-3px); }
      .an-nhien .btn-line { background: transparent; color: var(--indigo-deep); border: 2px solid var(--indigo); }
      .an-nhien .btn-line:hover { background: var(--primary-soft); transform: translateY(-2px); }
      .an-nhien .btn-sm { padding: 8px 18px; font-size: 0.9rem; }

      .an-nhien .chip { border: 2px solid var(--border); color: var(--ink-soft); background: #FFFFFF; border-radius: 50px; font-weight: 700; transition: all 0.25s ease; }
      .an-nhien .chip:hover { border-color: var(--cyan); color: var(--indigo-deep); }
      .an-nhien .chip.selected { border-color: var(--primary); color: var(--primary-deep); background: var(--primary-soft); }

      .an-nhien .badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 12px; border-radius: 999px;
        font-size: 0.75rem; font-weight: 800; line-height: 1.5; white-space: nowrap;
      }
      .an-nhien .badge-primary { background: var(--primary-soft); color: var(--primary-deep); }
      .an-nhien .badge-accent { background: var(--accent-soft); color: var(--accent-ink); }
      .an-nhien .badge-danger { background: var(--danger-soft); color: var(--danger-ink); }
      .an-nhien .badge-success { background: var(--success-soft); color: var(--success-ink); }

      .an-nhien input[type="text"], .an-nhien input[type="email"], .an-nhien input[type="password"],
      .an-nhien input[type="date"], .an-nhien input[type="tel"], .an-nhien input[type="number"],
      .an-nhien textarea, .an-nhien select {
        background: #FFFFFF; border: 2px solid var(--border); color: var(--ink); border-radius: 12px;
        font-family: 'Nunito', sans-serif; transition: var(--transition);
      }
      .an-nhien input:focus, .an-nhien textarea:focus, .an-nhien select:focus {
        outline: none; border-color: var(--cyan); background: #F0FDFA; box-shadow: 0 0 0 4px rgba(6, 182, 212, 0.18);
      }
      .an-nhien input::placeholder, .an-nhien textarea::placeholder { color: #94A3B8; }

      .an-nhien .top-bar {
        background: var(--gradient-deep); color: #FFFFFF; padding: 8px 5%;
        display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 4px 20px;
        font-size: 0.85rem; font-weight: 600;
      }
      .an-nhien .top-bar span { display: inline-flex; align-items: center; gap: 6px; margin-right: 18px; }
      .an-nhien .top-bar-right span { margin-right: 0; }
      .an-nhien .top-bar svg { color: #A5F3FC; }

      .an-nhien .navbar {
        background: rgba(255, 255, 255, 0.85); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
        padding: 14px 5%; display: flex; justify-content: space-between; align-items: center; gap: 24px;
        position: sticky; top: 0; z-index: 1000; box-shadow: 0 4px 30px rgba(0, 0, 0, 0.05);
      }
      .an-nhien .logo { display: flex; align-items: center; gap: 10px; font-family: 'Poppins', sans-serif; font-size: 1.7rem; font-weight: 900; line-height: 1; white-space: nowrap; }
      .an-nhien .logo-text { background: var(--gradient-accent); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; }
      .an-nhien .logo.on-dark .logo-text { background: none; -webkit-text-fill-color: #FFFFFF; color: #FFFFFF; }

      .an-nhien .nav-links { display: flex; align-items: center; gap: 26px; list-style: none; margin: 0; padding: 0; }
      .an-nhien .nav-link {
        position: relative; display: inline-flex; align-items: center; gap: 8px; padding: 6px 0;
        background: none; border: none; font-weight: 700; font-size: 0.95rem; color: var(--dark); white-space: nowrap; transition: color 0.3s;
      }
      .an-nhien .nav-link::after {
        content: ''; position: absolute; left: 0; bottom: -4px; height: 3px; width: 0;
        background: var(--gradient-main); border-radius: 2px; transition: width 0.3s;
      }
      .an-nhien .nav-link:hover, .an-nhien .nav-link[aria-current="page"] { color: var(--indigo-deep); }
      .an-nhien .nav-link:hover::after, .an-nhien .nav-link[aria-current="page"]::after { width: 100%; }

      .an-nhien .app-nav-links { flex: 1; justify-content: center; }
      .an-nhien .nav-user { display: flex; align-items: center; gap: 12px; }
      .an-nhien .avatar {
        width: 40px; height: 40px; border-radius: 50%; background: var(--gradient-main); color: #FFFFFF;
        display: grid; place-items: center; font-family: 'Poppins', sans-serif; font-weight: 700; flex-shrink: 0;
      }
      .an-nhien .nav-user-name { font-weight: 800; font-size: 0.9rem; line-height: 1.2; max-width: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .an-nhien .nav-user-role { font-size: 0.78rem; color: var(--ink-soft); font-weight: 600; }

      .an-nhien .hero {
        position: relative; padding: 90px 5% 100px; display: flex; align-items: center; justify-content: space-between;
        gap: 40px; min-height: 86vh; background: #FFFFFF; overflow: hidden; scroll-margin-top: 80px;
      }
      .an-nhien .blob-1 { position: absolute; width: 600px; height: 600px; background: rgba(79, 70, 229, 0.1); filter: blur(80px); top: -100px; left: -200px; z-index: 0; border-radius: 50%; }
      .an-nhien .blob-2 { position: absolute; width: 500px; height: 500px; background: rgba(6, 182, 212, 0.15); filter: blur(80px); bottom: -100px; right: -100px; z-index: 0; border-radius: 50%; }
      .an-nhien .hero-content { flex: 1; z-index: 1; max-width: 600px; }
      .an-nhien .hero-tag {
        display: inline-flex; align-items: center; gap: 8px; background: rgba(6, 182, 212, 0.1); color: var(--cyan-ink);
        padding: 8px 15px; border-radius: 20px; font-weight: 800; font-size: 0.9rem; margin-bottom: 20px;
      }
      .an-nhien .hero-content h1 { font-size: 3.6rem; line-height: 1.2; margin-bottom: 20px; font-weight: 700; color: var(--dark); }
      .an-nhien .hero-content p { font-size: 1.2rem; color: #64748B; margin-bottom: 30px; line-height: 1.6; }
      .an-nhien .hero-cta { display: flex; gap: 15px; flex-wrap: wrap; }
      .an-nhien .grad-main { background: var(--gradient-main); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; }
      .an-nhien .grad-accent { background: var(--gradient-accent); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; }

      .an-nhien .hero-img-box { flex: 1; z-index: 1; position: relative; display: flex; justify-content: flex-end; }
      .an-nhien .hero-visual { position: relative; width: 90%; max-width: 550px; }
      .an-nhien .hero-art {
        display: block; width: 100%; height: auto; border-radius: 30px; box-shadow: 0 20px 50px rgba(0, 0, 0, 0.1);
        position: relative; z-index: 2;
      }
      .an-nhien .float-badge {
        position: absolute; background: #FFFFFF; padding: 15px 25px; border-radius: 20px; box-shadow: var(--shadow-glass);
        display: flex; align-items: center; gap: 15px; z-index: 3; font-weight: 700; animation: anFloat 5s ease-in-out infinite;
      }
      .an-nhien .badge-1 { top: 10%; left: -40px; }
      .an-nhien .badge-2 { bottom: 12%; right: -14px; animation-delay: 2s; }
      .an-nhien .float-icon { width: 45px; height: 45px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #FFFFFF; background: var(--yellow); flex-shrink: 0; }
      .an-nhien .float-badge h4 { font-size: 1.05rem; color: var(--dark); line-height: 1.2; }
      .an-nhien .float-badge p { font-size: 0.85rem; color: var(--indigo-deep); margin: 0; }
      @keyframes anFloat { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-20px); } }

      .an-nhien .section-header { text-align: center; margin: 0 auto 50px; padding: 0 5%; }
      .an-nhien .section-header h2 { font-size: 2.5rem; font-weight: 700; color: var(--dark); }
      .an-nhien .section-header p { color: #64748B; font-size: 1.1rem; margin-top: 6px; }

      .an-nhien .about-section { display: flex; align-items: center; gap: 60px; padding: 80px 5%; background: #FFFFFF; scroll-margin-top: 70px; }
      .an-nhien .about-img { flex: 1; position: relative; display: grid; place-items: center; min-height: 340px; border-radius: 20px; background: linear-gradient(135deg, rgba(79, 70, 229, 0.07), rgba(6, 182, 212, 0.12)); }
      .an-nhien .about-img svg { width: 100%; max-width: 340px; height: auto; }
      .an-nhien .about-lock { position: absolute; width: 64px; height: 64px; border-radius: 50%; display: grid; place-items: center; background: var(--gradient-main); color: #FFFFFF; box-shadow: 0 12px 24px rgba(79, 70, 229, 0.3); }
      .an-nhien .about-content { flex: 1; }
      .an-nhien .about-content h2 { font-size: 2.5rem; font-weight: 700; margin-bottom: 20px; color: var(--indigo-deep); }
      .an-nhien .about-content > p { font-size: 1.1rem; color: #64748B; margin-bottom: 25px; line-height: 1.7; }
      .an-nhien .feature-list { list-style: none; margin: 0; padding: 0; }
      .an-nhien .feature-list li { margin-bottom: 15px; font-size: 1.05rem; font-weight: 600; display: flex; align-items: center; gap: 15px; }
      .an-nhien .tick { width: 35px; height: 35px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; color: var(--cyan-ink); background: rgba(6, 182, 212, 0.12); }

      .an-nhien .services-wrap { padding: 80px 0 90px; scroll-margin-top: 70px; }
      .an-nhien .services-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 30px; padding: 0 5%; max-width: 1200px; margin: 0 auto; }
      .an-nhien .srv-card, .an-nhien .stat-card {
        background: #FFFFFF; border-radius: 25px; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.05);
        border: 1px solid #F1F5F9; transition: var(--transition);
      }
      .an-nhien .srv-card { padding: 40px 30px; text-align: center; }
      .an-nhien .srv-card:hover, .an-nhien .stat-card:hover { transform: translateY(-10px); border-color: var(--cyan); box-shadow: 0 20px 40px rgba(6, 182, 212, 0.15); }
      .an-nhien .srv-card h3 { font-size: 1.35rem; font-weight: 700; margin-bottom: 12px; }
      .an-nhien .srv-card p { color: #64748B; line-height: 1.6; }
      .an-nhien .srv-icon {
        width: 80px; height: 80px; margin: 0 auto 20px; border-radius: 20px; display: flex; align-items: center; justify-content: center;
        color: #FFFFFF; background: var(--gradient-main); transform: rotate(-10deg); transition: var(--transition);
      }
      .an-nhien .srv-card:hover .srv-icon, .an-nhien .stat-card:hover .srv-icon { transform: rotate(0deg) scale(1.1); }
      .an-nhien .icon-2 { background: var(--gradient-accent); }
      .an-nhien .icon-3 { background: linear-gradient(135deg, #10B981, #34D399); }
      .an-nhien .icon-4 { background: linear-gradient(135deg, #8B5CF6, #C084FC); }

      .an-nhien .stat-card { padding: 22px; display: flex; align-items: center; gap: 18px; }
      .an-nhien .stat-card:hover { transform: translateY(-6px); }
      .an-nhien .stat-card .srv-icon { width: 58px; height: 58px; margin: 0; border-radius: 16px; flex-shrink: 0; }
      .an-nhien .stat-card:nth-child(4n+2) .srv-icon { background: var(--gradient-accent); }
      .an-nhien .stat-card:nth-child(4n+3) .srv-icon { background: linear-gradient(135deg, #10B981, #34D399); }
      .an-nhien .stat-card:nth-child(4n+4) .srv-icon { background: linear-gradient(135deg, #8B5CF6, #C084FC); }
      .an-nhien .stat-value { font-family: 'Poppins', sans-serif; font-size: 1.8rem; font-weight: 700; line-height: 1.2; color: var(--dark); }
      .an-nhien .stat-label { font-size: 0.9rem; font-weight: 700; color: var(--ink-soft); margin-top: 2px; }
      .an-nhien .stat-sub { font-size: 0.8rem; color: var(--ink-soft); margin-top: 4px; }

      .an-nhien .booking-section {
        padding: 80px 5%; background: var(--gradient-deep); color: #FFFFFF;
        display: flex; flex-wrap: wrap; align-items: center; gap: 50px; scroll-margin-top: 60px;
      }
      .an-nhien .booking-info { flex: 1; min-width: 300px; }
      .an-nhien .booking-info h2 { font-size: 2.6rem; font-weight: 700; line-height: 1.25; margin-bottom: 20px; }
      .an-nhien .booking-info > p { font-size: 1.15rem; opacity: 0.95; margin-bottom: 30px; line-height: 1.6; max-width: 34rem; }
      .an-nhien .booking-perks { display: flex; gap: 28px; flex-wrap: wrap; }
      .an-nhien .booking-perks div { text-align: center; }
      .an-nhien .booking-perks p { font-size: 0.9rem; font-weight: 800; margin-top: 8px; }
      .an-nhien .booking-form {
        flex: 1; min-width: 300px; max-width: 520px; background: #FFFFFF; padding: 36px; border-radius: 25px;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.2); color: var(--dark);
      }
      .an-nhien .booking-form h3 { margin-bottom: 20px; font-size: 1.5rem; font-weight: 700; text-align: center; color: var(--indigo-deep); }
      .an-nhien .seg { display: flex; background: #F1F5F9; border-radius: 50px; padding: 5px; margin-bottom: 24px; }
      .an-nhien .seg button {
        flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 14px; border: none;
        border-radius: 50px; background: transparent; color: var(--ink-soft); font-weight: 800; transition: all 0.3s ease;
      }
      .an-nhien .seg button.active { background: var(--gradient-deep); color: #FFFFFF; box-shadow: 0 6px 14px rgba(79, 70, 229, 0.3); }
      .an-nhien .input-group { margin-bottom: 18px; }
      .an-nhien .input-group label { display: block; font-weight: 700; font-size: 0.9rem; margin-bottom: 8px; color: #475569; }
      .an-nhien .input-group input, .an-nhien .input-group select, .an-nhien .input-group textarea { width: 100%; padding: 13px 16px; font-size: 1rem; }
      .an-nhien .input-wrap { position: relative; }
      .an-nhien .input-wrap svg { position: absolute; left: 15px; top: 50%; transform: translateY(-50%); color: #94A3B8; pointer-events: none; }
      .an-nhien .input-group .input-wrap input { padding-left: 44px; }
      .an-nhien .form-error { background: var(--danger-soft); color: var(--danger-ink); font-size: 0.9rem; font-weight: 600; border-radius: 12px; padding: 10px 14px; margin-bottom: 18px; }
      .an-nhien .form-note { font-size: 0.85rem; color: var(--ink-soft); margin-bottom: 18px; }
      .an-nhien .form-row { display: flex; gap: 14px; }
      .an-nhien .form-row > .input-group { flex: 1; min-width: 0; }

      .an-nhien .site-footer { background: var(--dark); color: #94A3B8; padding: 60px 5% 26px; position: relative; overflow: hidden; }
      .an-nhien .footer-blob { position: absolute; width: 300px; height: 300px; background: var(--coral); filter: blur(100px); top: -150px; right: -100px; opacity: 0.2; pointer-events: none; }
      .an-nhien .footer-grid { position: relative; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 40px; border-bottom: 1px solid #334155; padding-bottom: 36px; }
      .an-nhien .footer-grid h3 { color: #FFFFFF; margin-bottom: 16px; font-size: 1.15rem; font-weight: 600; }
      .an-nhien .footer-grid p, .an-nhien .footer-grid li { font-size: 0.92rem; line-height: 1.7; }
      .an-nhien .footer-grid ul { list-style: none; margin: 0; padding: 0; }
      .an-nhien .footer-grid li { margin-bottom: 8px; }
      .an-nhien .footer-grid strong { color: #FFFFFF; }
      .an-nhien .footer-bottom { text-align: center; padding-top: 24px; font-size: 0.9rem; position: relative; }

      .an-nhien .app-main { width: 100%; max-width: 1500px; margin: 0 auto; padding: 44px 5% 90px; }
      .an-nhien .page-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 26px; }
      .an-nhien .page-head h2 { font-size: 2.1rem; font-weight: 700; line-height: 1.25; color: var(--dark); }
      .an-nhien .page-head h2::after { content: ''; display: block; width: 64px; height: 5px; margin-top: 10px; border-radius: 3px; background: var(--gradient-main); }
      .an-nhien .page-head .page-sub { color: var(--ink-soft); font-size: 1.02rem; margin-top: 12px; max-width: 46rem; }
      .an-nhien .page-head .hero-tag { margin-bottom: 14px; }

      .an-nhien .empty-state {
        display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; padding: 32px 20px;
        border: 2px dashed #CBD5E1; border-radius: 22px; background: rgba(79, 70, 229, 0.03); color: var(--ink-soft); font-size: 0.92rem; font-weight: 600;
      }
      .an-nhien .empty-state svg { color: var(--indigo); opacity: 0.7; }

      .an-nhien .crisis-banner { display: flex; gap: 14px; align-items: flex-start; background: var(--danger-soft); border: 2px solid rgba(220, 38, 38, 0.18); border-radius: 22px; padding: 16px 18px; }
      .an-nhien .crisis-icon { width: 38px; height: 38px; border-radius: 50%; background: var(--danger); color: #FFFFFF; display: grid; place-items: center; flex-shrink: 0; }

      .an-nhien .loader { width: 46px; height: 46px; border-radius: 50%; border: 5px solid rgba(79, 70, 229, 0.15); border-top-color: var(--indigo); border-right-color: var(--cyan); animation: anSpin 0.9s linear infinite; }
      @keyframes anSpin { to { transform: rotate(360deg); } }

      .an-nhien .fade-in { animation: anFadeIn 0.25s ease; }
      @keyframes anFadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }

      @media (max-width: 1100px) {
        .an-nhien .navbar-app { flex-wrap: wrap; row-gap: 10px; }
        .an-nhien .stat-card { padding: 16px; gap: 12px; }
        .an-nhien .stat-card .srv-icon { width: 46px; height: 46px; border-radius: 14px; }
        .an-nhien .stat-value { font-size: 1.5rem; }
        .an-nhien .app-nav-links { order: 3; width: 100%; flex: none; justify-content: flex-start; overflow-x: auto; padding-bottom: 10px; scrollbar-width: thin; }
      }
      @media (max-width: 992px) {
        .an-nhien .hero { flex-direction: column; text-align: center; padding: 50px 5% 60px; min-height: auto; }
        .an-nhien .hero-cta { justify-content: center; }
        .an-nhien .hero-img-box { justify-content: center; width: 100%; }
        .an-nhien .hero-visual { width: 100%; }
        .an-nhien .float-badge { display: none; }
        .an-nhien .about-section { flex-direction: column; }
        .an-nhien .about-img { width: 100%; }
      }
      @media (max-width: 768px) {
        .an-nhien .landing-links { display: none; }
        .an-nhien .navbar { gap: 12px; }
        .an-nhien .logo { font-size: 1.4rem; gap: 8px; }
        .an-nhien .logo svg { width: 26px; height: 26px; }
        .an-nhien .navbar > .btn { padding: 10px 18px; font-size: 0.9rem; white-space: nowrap; }
        .an-nhien .tb-hide { display: none !important; }
        .an-nhien .hero-content h1 { font-size: 2.6rem; }
        .an-nhien .section-header h2, .an-nhien .about-content h2 { font-size: 2rem; }
        .an-nhien .booking-info h2 { font-size: 2rem; }
        .an-nhien .booking-form { padding: 26px 20px; }
        .an-nhien .form-row { flex-direction: column; gap: 0; }
        .an-nhien .nav-user-text { display: none; }
        .an-nhien .page-head h2 { font-size: 1.75rem; }
        .an-nhien .app-main { padding-top: 30px; }
      }
      @media (prefers-reduced-motion: reduce) {
        .an-nhien .fade-in, .an-nhien .float-badge, .an-nhien .loader { animation: none; }
        .an-nhien .btn, .an-nhien .btn-primary, .an-nhien .srv-card, .an-nhien .stat-card { transition: none; }
        .an-nhien .btn-glow:hover, .an-nhien .btn-primary:hover, .an-nhien .srv-card:hover, .an-nhien .stat-card:hover { transform: none; }
      }
    `}</style>
  );
}

/* ---------------------------------------------------------------------- */
/* Mock data                                                                */
/* ---------------------------------------------------------------------- */

const HOTLINE = { name: "Đường dây nóng Ngày Mai", phone: "096 306 1414", hours: "08:00–20:00 hằng ngày" };
const EMERGENCY_PHONE = "115";
const SPECIALTY_TAGS = ["Trầm cảm", "Lo âu", "Căng thẳng", "Gia đình", "Thanh thiếu niên", "Sang chấn"];

const PHQ9_QUESTIONS = [
  "Ít hứng thú hoặc niềm vui khi làm việc",
  "Cảm thấy buồn, chán nản hoặc tuyệt vọng",
  "Khó ngủ, ngủ không sâu giấc, hoặc ngủ quá nhiều",
  "Cảm thấy mệt mỏi hoặc ít năng lượng",
  "Ăn không ngon miệng hoặc ăn quá nhiều",
  "Cảm thấy bản thân tồi tệ, thất bại, hoặc làm người thân thất vọng",
  "Khó tập trung vào việc gì đó, ví dụ đọc báo hoặc xem tivi",
  "Di chuyển/nói chậm chạp bất thường, hoặc ngược lại — bồn chồn hơn bình thường",
  "Có ý nghĩ rằng bản thân sẽ tốt hơn nếu đã chết, hoặc có ý định tự làm đau bản thân",
];
const PHQ9_OPTIONS = ["Không ngày nào", "Vài ngày", "Hơn nửa số ngày", "Gần như mỗi ngày"];

function severityFromScore(score) {
  if (score <= 4) return { level: "Tối thiểu", tags: ["Tự chăm sóc"] };
  if (score <= 9) return { level: "Nhẹ", tags: ["Căng thẳng"] };
  if (score <= 14) return { level: "Vừa", tags: ["Lo âu", "Trầm cảm"] };
  if (score <= 19) return { level: "Vừa – nặng", tags: ["Trầm cảm", "Lo âu"] };
  return { level: "Nặng", tags: ["Trầm cảm", "Sang chấn"] };
}

const SESSION_PLAN_BY_SEVERITY = {
  "Tối thiểu": 8,
  "Nhẹ": 8,
  "Vừa": 10,
  "Vừa – nặng": 11,
  "Nặng": 12,
};
function sessionPlanFromSeverity(level) {
  return SESSION_PLAN_BY_SEVERITY[level] ?? 8;
}

const THERAPY_SESSION_PLAN = [
  {
    session: 1,
    title: "Đánh giá & định hướng trị liệu",
    content: "Đánh giá nguy cơ, giới thiệu mô hình CBT (Tình huống – Suy nghĩ – Cảm xúc) và cùng đặt mục tiêu trị liệu.",
    modules: "Module 4 (Khái niệm hoá ca) · Module 7/5 (Định hướng) · Module 8/6 (Đặt mục tiêu)",
  },
  {
    session: 2,
    title: "Kỹ thuật nền tảng",
    content: "Bắt đầu can thiệp kỹ thuật nền tảng: hướng dẫn ghi nhận tâm trạng/hoạt động (nếu trầm cảm) hoặc tập thở sâu / giãn cơ PMR (nếu lo âu).",
    modules: "Module 13/11 (Kích hoạt hành vi) hoặc Module 16/13 (Kỹ thuật thư giãn)",
  },
  {
    session: 3,
    title: "Củng cố kỹ thuật hành vi/thư giãn",
    content: "Lên lịch các hoạt động tạo niềm vui/thành tựu, hoặc bổ sung bài tập dẫn dắt tưởng tượng.",
    modules: "Module 13/11 (Kích hoạt hành vi) và/hoặc Module 16/13 (Thư giãn)",
  },
  {
    session: 4,
    title: "Khởi động can thiệp nhận thức",
    content: "Nhận diện \"suy nghĩ nóng\" và tập điền bảng ghi nhận suy nghĩ 3 cột đầu (Tình huống – Suy nghĩ – Cảm xúc).",
    modules: "Module 11/9 (Nhận diện suy nghĩ không lành mạnh)",
  },
  {
    session: 5,
    title: "Nhận diện lỗi bóp méo nhận thức",
    content: "Nhận diện 11 lỗi bóp méo nhận thức và hướng dẫn nguyên lý tìm bằng chứng ủng hộ/phản bác suy nghĩ.",
    modules: "Module 11/9 & Module 12/10 (Thách thức suy nghĩ)",
  },
  {
    session: 6,
    title: "Bảng ghi nhận suy nghĩ 7 cột",
    content: "Thực hành hoàn chỉnh bảng ghi nhận suy nghĩ 7 cột: tìm bằng chứng, tạo suy nghĩ cân bằng mới và chấm lại mức độ cảm xúc.",
    modules: "Module 12/10 (Thách thức suy nghĩ tiêu cực)",
  },
  {
    session: 7,
    title: "Thân chủ tự làm chủ kỹ năng",
    content: "Thân chủ tự làm chủ bảng 7 cột; hoặc đẩy mạnh liệu pháp tiếp xúc (với ca ám ảnh/lo âu), hoặc dùng kỹ thuật SOLVED giải quyết vấn đề thực tế.",
    modules: "Module 12/10 · Module 14 (Tiếp xúc) · hoặc Module 15/12 (Giải quyết vấn đề)",
  },
  {
    session: 8,
    title: "Tổng kết & phòng ngừa tái phát",
    content: "Tổng kết kỹ năng, đo lường kết quả, lập kế hoạch phòng ngừa tái phát và lịch tự quản lý (self-management) tại nhà.",
    modules: "Module 18/14 (Kết thúc điều trị & Duy trì thay đổi)",
  },
];


const EXTENDED_SESSION_CONTENT = {
  title: "Củng cố & áp dụng thực tế",
  content: "Tiếp tục củng cố kỹ năng tái cấu trúc nhận thức, áp dụng bảng 7 cột vào các tình huống thực tế mới phát sinh, và tăng cường liệu pháp tiếp xúc/giải quyết vấn đề nếu cần.",
  modules: "Module 12/10 · Module 14 (Tiếp xúc) · Module 15/12 (Giải quyết vấn đề)",
};

function therapySessionContent(sessionNumber, totalSessions = 8) {
  if (sessionNumber >= totalSessions) {
    return { ...THERAPY_SESSION_PLAN[7], session: sessionNumber };
  }
  if (sessionNumber <= THERAPY_SESSION_PLAN.length) {
    return THERAPY_SESSION_PLAN[sessionNumber - 1];
  }
  return { ...EXTENDED_SESSION_CONTENT, session: sessionNumber };
}

const INITIAL_CLIENTS = [];
const INITIAL_COUNSELORS = [];

const INITIAL_EXERCISES = [
  { id: "ex1", title: "Nhật ký ba cột", category: "Tái cấu trúc nhận thức", duration: "10 phút",
    content: "Ghi lại: (1) Tình huống, (2) Suy nghĩ tự động, (3) Cảm xúc và mức độ (0–100%). Sau đó viết một suy nghĩ thay thế cân bằng hơn." },
  { id: "ex2", title: "Thở 4-7-8", category: "Thư giãn", duration: "5 phút",
    content: "Hít vào bằng mũi trong 4 giây, giữ hơi trong 7 giây, thở ra bằng miệng trong 8 giây. Lặp lại 4 chu kỳ." },
  { id: "ex3", title: "Kích hoạt hành vi", category: "Hành vi", duration: "20 phút",
    content: "Chọn một hoạt động nhỏ từng mang lại niềm vui, lên lịch thực hiện trong hôm nay và ghi lại cảm xúc trước/sau khi làm." },
  { id: "ex4", title: "Nhận diện bóp méo nhận thức", category: "Tái cấu trúc nhận thức", duration: "15 phút",
    content: "Xem lại một suy nghĩ tiêu cực gần đây và đối chiếu với các kiểu bóp méo nhận thức phổ biến (khái quát hoá quá mức, tư duy tất-cả-hoặc-không...)." },
  { id: "ex5", title: "Thang đo lo âu và bằng chứng", category: "Lo âu", duration: "10 phút",
    content: "Viết ra nỗi lo, đánh giá xác suất thực tế xảy ra (0–100%), liệt kê bằng chứng ủng hộ và phản bác." },
];

const INITIAL_MOOD_LOGS = {};

const MOOD_SCALE = [
  { v: 1, label: "Rất tệ" }, { v: 2, label: "Tệ" }, { v: 3, label: "Bình thường" },
  { v: 4, label: "Tốt" }, { v: 5, label: "Rất tốt" },
];

function upcomingSlots(n = 4) {
  const days = [];
  const today = new Date();
  for (let i = 1; i <= n; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    days.push(`${d.getDate()}/${d.getMonth() + 1}`);
  }
  const times = ["09:00", "15:00"];
  const slots = [];
  days.forEach((d) => times.forEach((t) => slots.push(`${d} · ${t}`)));
  return slots;
}
const SLOTS = upcomingSlots();

function aiReplyTo(text) {
  const t = text.toLowerCase();
  if (t.includes("lo") || t.includes("hồi hộp")) {
    return "Nghe có vẻ bạn đang lo lắng. Thử bài thở 4-7-8 trong 1 phút: hít vào 4 giây, giữ 7 giây, thở ra 8 giây. Bạn có muốn mình gợi ý thêm một bài tập CBT cho việc này không?";
  }
  if (t.includes("buồn") || t.includes("chán") || t.includes("mệt")) {
    return "Cảm ơn bạn đã chia sẻ. Đôi khi một hoạt động nhỏ mang lại niềm vui có thể giúp ích — đây gọi là 'kích hoạt hành vi'. Bạn có muốn thử ghi lại một việc nhỏ có thể làm hôm nay không?";
  }
  if (t.includes("cảm ơn")) {
    return "Rất vui vì có thể đồng hành cùng bạn. Bạn có thể quay lại đây bất cứ lúc nào giữa các buổi tư vấn.";
  }
  return "Mình đang lắng nghe. Bạn có thể mô tả rõ hơn suy nghĩ hoặc tình huống đang khiến bạn bận tâm không? Việc gọi tên nó ra là bước đầu của tái cấu trúc nhận thức.";
}

const EXERCISE_STATUS_LABEL = { todo: "Chưa làm", submitted: "Đã nộp, chờ chấm", done: "Hoàn thành" };
const EXERCISE_STATUS_TONE = { todo: "accent", submitted: "primary", done: "success" };


function gradeSubmission(exercise, submissionText) {
  const wordCount = submissionText.trim().split(/\s+/).filter(Boolean).length;
  if (wordCount < 15) {
    return {
      score: 5,
      feedback: `Bài làm còn khá ngắn. Hãy thử mô tả cụ thể hơn về tình huống, suy nghĩ và cảm xúc liên quan đến bài "${exercise.title}" để bài tập phát huy hiệu quả hơn.`,
    };
  }
  if (wordCount < 40) {
    return {
      score: 7,
      feedback: `Bạn đã mô tả được vấn đề khá rõ. Thử đào sâu thêm một bước: viết ra một suy nghĩ thay thế cân bằng hơn dựa trên bằng chứng thực tế, đúng tinh thần của "${exercise.category}".`,
    };
  }
  return {
    score: 9,
    feedback: `Bài làm chi tiết và có chiều sâu suy ngẫm. Bạn đã áp dụng khá tốt tinh thần của bài tập "${exercise.title}".`,
  };
}

function anonCode(prefix, id) {
  if (!id) return `${prefix}-•••••`;
  const str = String(id);
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  return `${prefix}-${(hash % 100000).toString().padStart(5, "0")}`;
}
const anonCounselorLabel = (id) => anonCode("TLV", id); // Tâm lý viên
const anonClientLabel = (id) => anonCode("TC", id); // Thân chủ

/* ---------------------------------------------------------------------- */
/* Small shared UI                                                         */
/* ---------------------------------------------------------------------- */

function Badge({ tone = "primary", children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

function SectionHeading({ eyebrow, title, action }) {
  const isShort = eyebrow && eyebrow.length <= 20;
  return (
    <div className="page-head">
      <div>
        {isShort && <div className="hero-tag">{eyebrow}</div>}
        <h2>{title}</h2>
        {eyebrow && !isShort && <p className="page-sub">{eyebrow}</p>}
      </div>
      {action}
    </div>
  );
}

function statIconFor(label = "") {
  const l = label.toLowerCase();
  if (l.includes("cảnh báo")) return ShieldAlert;
  if (l.includes("chờ duyệt")) return Clock;
  if (l.includes("đã duyệt")) return UserCheck;
  if (l.includes("thân chủ")) return Users;
  if (l.includes("lịch hẹn")) return CalendarDays;
  if (l.includes("sàng lọc")) return ListChecks;
  if (l.includes("cảm xúc")) return HeartPulse;
  if (l.includes("kho")) return Library;
  if (l.includes("bài tập")) return BookOpen;
  if (l.includes("đánh giá")) return Star;
  if (l.includes("ghi chú")) return NotebookPen;
  if (l.includes("theo dõi")) return Eye;
  return Sparkles;
}

function StatCard({ label, value, sub }) {
  const Icon = statIconFor(label);
  return (
    <div className="stat-card">
      <div className="srv-icon" aria-hidden="true"><Icon size={26} /></div>
      <div className="min-w-0">
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
        {sub && <div className="stat-sub">{sub}</div>}
      </div>
    </div>
  );
}

function EmptyState({ text }) {
  return (
    <div className="empty-state">
      <Sparkles size={20} aria-hidden="true" />
      <div>{text}</div>
    </div>
  );
}

function SessionPlanCard({ plan }) {
  if (!plan) return null;
  return (
    <div className="bg-surface-soft border border-app rounded-lg p-4">
      <div className="flex items-center justify-between gap-2 flex-wrap mb-1.5">
        <div className="font-medium text-ink text-sm flex items-center gap-1.5">
          <ListChecks size={14} className="text-primary" /> Buổi {plan.session}: {plan.title}
        </div>
      </div>
      <div className="text-sm text-soft mb-2">{plan.content}</div>
      <div className="text-xs text-primary">{plan.modules}</div>
    </div>
  );
}

function CrisisBanner() {
  return (
    <div className="crisis-banner" role="alert">
      <div className="crisis-icon"><AlertTriangle size={18} /></div>
      <div className="text-sm text-ink">
        <div className="font-medium mb-1">Nếu bạn đang gặp nguy hiểm ngay lúc này</div>
        <div className="text-soft">
          Gọi cấp cứu <span className="text-ink font-medium">{EMERGENCY_PHONE}</span> hoặc{" "}
          {HOTLINE.name}: <span className="text-ink font-medium">{HOTLINE.phone}</span> ({HOTLINE.hours}).
          Một tâm lý viên trực đã được thông báo về kết quả sàng lọc của bạn.
        </div>
      </div>
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="an-nhien min-h-screen flex flex-col items-center justify-center gap-4">
      <ThemeStyles />
      <div className="loader" role="status" aria-label="Đang tải" />
      <div className="text-sm text-soft">Đang tải dữ liệu...</div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Khung chung: thanh trên cùng, logo, chân trang                          */
/* ---------------------------------------------------------------------- */

function TopBar() {
  return (
    <div className="top-bar">
      <div className="top-bar-left">
        <span><Phone size={14} /> Cấp cứu: <strong>{EMERGENCY_PHONE}</strong></span>
        <span className="tb-hide"><Clock size={14} /> Hotline: {HOTLINE.hours}</span>
      </div>
      <div className="top-bar-right">
        <span className="tb-hide">{HOTLINE.name}: <strong>{HOTLINE.phone}</strong></span>
      </div>
    </div>
  );
}

function Logo({ onDark = false }) {
  return (
    <div className={`logo ${onDark ? "on-dark" : ""}`}>
      <HeartPulse size={30} color={onDark ? "var(--cyan)" : "var(--indigo)"} aria-hidden="true" />
      <span className="logo-text">An Nhiên</span>
    </div>
  );
}

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-blob" />
      <div className="footer-grid">
        <div>
          <div style={{ marginBottom: 16 }}><Logo onDark /></div>
          <p>Tư vấn tâm lý theo liệu pháp Nhận thức – Hành vi, trong một không gian riêng tư và an toàn.</p>
        </div>
        <div>
          <h3>Hỗ trợ khẩn cấp</h3>
          <ul>
            <li>Cấp cứu: <strong>{EMERGENCY_PHONE}</strong></li>
            <li>{HOTLINE.name}: <strong>{HOTLINE.phone}</strong></li>
            <li>{HOTLINE.hours}</li>
          </ul>
        </div>
        <div>
          <h3>Lưu ý</h3>
          <p>Kết quả sàng lọc và nhận xét của trợ lý AI chỉ mang tính tham khảo. Tâm lý viên sẽ đánh giá thêm khi trao đổi trực tiếp với bạn.</p>
        </div>
      </div>
      <div className="footer-bottom">&copy; {new Date().getFullYear()} An Nhiên. Hồ sơ tài khoản được lưu lại cho lần truy cập sau.</div>
    </footer>
  );
}

/* ---------------------------------------------------------------------- */
/* Auth screen (login + register)                                          */
/* ---------------------------------------------------------------------- */

function firebaseAuthErrorToVi(err) {
  const code = err?.code || "";
  if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found")) return "Email hoặc mật khẩu không đúng.";
  if (code.includes("email-already-in-use")) return "Email đã được sử dụng.";
  if (code.includes("weak-password")) return "Mật khẩu quá ngắn (tối thiểu 6 ký tự).";
  if (code.includes("invalid-email")) return "Email không hợp lệ.";
  if (code.includes("too-many-requests")) return "Bạn đã thử quá nhiều lần, vui lòng thử lại sau.";
  return "Đã có lỗi xảy ra, vui lòng thử lại.";
}

const LANDING_FEATURES = [
  { icon: MessageCircle, title: "Sàng lọc cùng trợ lý AI", text: "Trả lời bộ câu hỏi PHQ-9 ngay trong cuộc trò chuyện và nhận kết quả kèm gợi ý tâm lý viên phù hợp." },
  { icon: CalendarDays, title: "Đặt lịch tham vấn", text: "Chọn khung giờ với tâm lý viên đã được duyệt và theo dõi lộ trình 8–12 buổi ngay trên lịch hẹn." },
  { icon: BookOpen, title: "Bài tập CBT", text: "Nhận bài tập từ tâm lý viên, nộp bài làm và nhận nhận xét tham khảo từ trợ lý AI." },
  { icon: HeartPulse, title: "Nhật ký cảm xúc", text: "Ghi lại tâm trạng mỗi ngày và xem biểu đồ thay đổi giữa các buổi tư vấn." },
];
const LANDING_POINTS = [
  "Sàng lọc PHQ-9 ngay trong cuộc trò chuyện với trợ lý AI",
  "Ghép nối tâm lý viên theo mức độ và chuyên môn phù hợp",
  "Lộ trình CBT 8–12 buổi, mỗi buổi có nội dung định hướng rõ ràng",
  "Hồ sơ ẩn danh: thân chủ và tâm lý viên chỉ thấy mã định danh của nhau",
];

function HeroArt() {
  return (
    <svg className="hero-art" viewBox="0 0 550 450" role="img" aria-label="Hình minh họa sự bình an: trái tim giữa các vòng sóng">
      <defs>
        <linearGradient id="anHeroBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4F46E5" />
          <stop offset="1" stopColor="#06B6D4" />
        </linearGradient>
      </defs>
      <rect width="550" height="450" fill="url(#anHeroBg)" />
      <circle cx="450" cy="70" r="140" fill="#FFFFFF" opacity="0.12" />
      <circle cx="70" cy="400" r="160" fill="#FFFFFF" opacity="0.10" />
      <g fill="none" stroke="#FFFFFF" strokeWidth="2">
        <circle cx="275" cy="215" r="170" opacity="0.14" />
        <circle cx="275" cy="215" r="125" opacity="0.22" />
        <circle cx="275" cy="215" r="82" opacity="0.34" />
      </g>
      <circle cx="275" cy="215" r="48" fill="#FFFFFF" />
      <path d="M0 15 C -26 -3, -21 -24, -9 -24 C -3 -24, 0 -19, 0 -14 C 0 -19, 3 -24, 9 -24 C 21 -24, 26 -3, 0 15 Z"
        transform="translate(275 217) scale(1.15)" fill="var(--coral)" />
      <path d="M30 380 Q 92 336 154 380 T 278 380 T 402 380 T 520 380" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
      <circle cx="96" cy="110" r="11" fill="var(--coral)" />
      <circle cx="470" cy="300" r="9" fill="#FCD34D" />
      <circle cx="140" cy="300" r="6" fill="#FFFFFF" opacity="0.8" />
    </svg>
  );
}

function AuthScreen({ onLogin, onRegisterClient, onRegisterCounselor }) {
  const [mode, setMode] = useState("login"); // login | register
  const [regRole, setRegRole] = useState("client");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // login fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // register fields
  const [name, setName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [dob, setDob] = useState("");
  const [phone, setPhone] = useState("");
  const [exp, setExp] = useState("");
  const [bio, setBio] = useState("");
  const [specialty, setSpecialty] = useState([]);

  async function handleLogin(e) {
    e?.preventDefault();
    if (!email.trim() || !password) { setError("Vui lòng nhập email và mật khẩu."); return; }
    setError(""); setSubmitting(true);
    try {
      await onLogin(email.trim(), password);
    } catch (err) {
      setError(firebaseAuthErrorToVi(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    if (!name.trim() || !regEmail.trim() || !regPassword.trim()) { setError("Vui lòng điền đầy đủ thông tin bắt buộc."); return; }
    setError(""); setSubmitting(true);
    try {
      if (regRole === "client") {
        await onRegisterClient({ name: name.trim(), email: regEmail.trim(), password: regPassword, dob, phone });
      } else {
        await onRegisterCounselor({ name: name.trim(), email: regEmail.trim(), password: regPassword, exp, bio, specialty });
      }
    } catch (err) {
      setError(firebaseAuthErrorToVi(err));
    } finally {
      setSubmitting(false);
    }
  }

  function toggleSpecialty(tag) {
    setSpecialty((s) => s.includes(tag) ? s.filter((x) => x !== tag) : [...s, tag]);
  }

  function switchMode(next) { setMode(next); setError(""); }

  return (
    <div className="an-nhien min-h-screen">
      <ThemeStyles />
      <TopBar />

      {/* NAVBAR */}
      <nav className="navbar" aria-label="Điều hướng trang giới thiệu">
        <Logo />
        <ul className="nav-links landing-links">
          <li><a href="#top" className="nav-link">Trang chủ</a></li>
          <li><a href="#about" className="nav-link">Về An Nhiên</a></li>
          <li><a href="#services" className="nav-link">Tính năng</a></li>
        </ul>
        <a href="#booking" onClick={() => switchMode("login")} className="btn btn-glow">
          <LogIn size={17} /> Đăng nhập
        </a>
      </nav>

      {/* HERO */}
      <header className="hero" id="top">
        <div className="blob-1" />
        <div className="blob-2" />

        <div className="hero-content">
          <div className="hero-tag"><Sparkles size={16} aria-hidden="true" /> Tư vấn tâm lý theo liệu pháp Nhận thức – Hành vi</div>
          <h1>Tâm lý khỏe mạnh, <span className="grad-main">cuộc sống an nhiên</span></h1>
          <p>Sàng lọc bằng AI, ghép nối đúng tâm lý viên và đồng hành cùng bạn qua từng bài tập CBT — trong một không gian riêng tư và an toàn.</p>
          <div className="hero-cta">
            <a href="#booking" onClick={() => switchMode("register")} className="btn btn-glow">
              <UserPlus size={17} /> Bắt đầu ngay
            </a>
            <a href="#about" className="btn btn-soft">
              Tìm hiểu thêm <ChevronRight size={17} />
            </a>
          </div>
        </div>

        <div className="hero-img-box">
          <div className="hero-visual">
            <div className="float-badge badge-1">
              <div className="float-icon" style={{ background: "var(--cyan)" }}><MessageCircle size={20} /></div>
              <div>
                <h4>Sàng lọc PHQ-9</h4>
                <p>Ngay trong trò chuyện với AI</p>
              </div>
            </div>
            <div className="float-badge badge-2">
              <div className="float-icon"><CalendarDays size={20} /></div>
              <div>
                <h4>8–12 buổi</h4>
                <p>Lộ trình CBT theo mức độ</p>
              </div>
            </div>
            <HeroArt />
          </div>
        </div>
      </header>

      {/* VỀ AN NHIÊN */}
      <section className="about-section" id="about">
        <div className="about-img" aria-hidden="true">
          <svg viewBox="0 0 300 300">
            <circle cx="150" cy="150" r="120" fill="var(--primary-soft)" />
            <circle cx="150" cy="150" r="84" fill="rgba(6, 182, 212, 0.14)" />
            <circle cx="215" cy="85" r="34" fill="var(--accent-soft)" />
            <circle cx="70" cy="230" r="18" fill="rgba(245, 158, 11, 0.35)" />
          </svg>
          <div className="about-lock"><Lock size={28} /></div>
        </div>
        <div className="about-content">
          <h2>Tại sao chọn <span className="grad-accent">An Nhiên?</span></h2>
          <p>An Nhiên gom sàng lọc, đặt lịch, bài tập và nhật ký cảm xúc vào một nơi, để bạn luôn có điểm tựa giữa các buổi tư vấn.</p>
          <ul className="feature-list">
            {LANDING_POINTS.map((t) => (
              <li key={t}><span className="tick"><Check size={17} /></span> {t}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* TÍNH NĂNG */}
      <section className="services-wrap" id="services">
        <div className="section-header">
          <h2>Tính năng <span className="grad-accent">nổi bật</span></h2>
          <p>Từ lần sàng lọc đầu tiên đến buổi tổng kết cuối lộ trình</p>
        </div>
        <div className="services-grid">
          {LANDING_FEATURES.map((f, i) => (
            <div className="srv-card" key={f.title}>
              <div className={`srv-icon ${i === 1 ? "icon-2" : i === 2 ? "icon-3" : i === 3 ? "icon-4" : ""}`}><f.icon size={36} aria-hidden="true" /></div>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ĐĂNG NHẬP / ĐĂNG KÝ */}
      <section className="booking-section" id="booking">
        <div className="booking-info">
          <h2>Bắt đầu hành trình an nhiên <span style={{ color: "#FCD34D" }}>ngay hôm nay</span></h2>
          <p>Tạo tài khoản thân chủ hoặc tâm lý viên, hoặc đăng nhập để tiếp tục. Hồ sơ tâm lý viên sẽ được quản trị viên duyệt trước khi hiển thị công khai.</p>
          <div className="booking-perks">
            <div>
              <Lock size={32} color="#A5F3FC" aria-hidden="true" />
              <p>Hồ sơ ẩn danh</p>
            </div>
            <div>
              <Phone size={32} color="#FCD34D" aria-hidden="true" />
              <p>Hỗ trợ khẩn cấp: {EMERGENCY_PHONE}</p>
            </div>
          </div>
        </div>

        <div className="booking-form">
          <h3>{mode === "login" ? "Chào mừng trở lại" : "Tạo tài khoản mới"}</h3>

          <div className="seg">
            <button type="button" aria-pressed={mode === "login"} onClick={() => switchMode("login")} className={mode === "login" ? "active" : ""}>
              <LogIn size={16} /> Đăng nhập
            </button>
            <button type="button" aria-pressed={mode === "register"} onClick={() => switchMode("register")} className={mode === "register" ? "active" : ""}>
              <UserPlus size={16} /> Đăng ký
            </button>
          </div>

          {error && <div className="form-error" role="alert">{error}</div>}

          {mode === "login" ? (
            <form onSubmit={handleLogin}>
              <div className="input-group">
                <label htmlFor="login-email">Email</label>
                <div className="input-wrap">
                  <Mail size={17} />
                  <input id="login-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ban@vidu.vn" />
                </div>
              </div>
              <div className="input-group">
                <label htmlFor="login-password">Mật khẩu</label>
                <div className="input-wrap">
                  <Lock size={17} />
                  <input id="login-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
                </div>
              </div>
              <button type="submit" disabled={submitting} className="btn btn-glow" style={{ width: "100%", fontSize: "1.05rem", padding: "14px" }}>
                {submitting ? "Đang đăng nhập..." : "Đăng nhập"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister}>
              <div className="flex gap-2 mb-4">
                <button type="button" onClick={() => setRegRole("client")} className={`chip flex-1 px-3 py-2 text-sm ${regRole === "client" ? "selected" : ""}`}>Tôi là thân chủ</button>
                <button type="button" onClick={() => setRegRole("counselor")} className={`chip flex-1 px-3 py-2 text-sm ${regRole === "counselor" ? "selected" : ""}`}>Tôi là tâm lý viên</button>
              </div>

              <div className="input-group">
                <label htmlFor="reg-name">Họ và tên</label>
                <input id="reg-name" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nhập họ tên của bạn..." />
              </div>
              <div className="input-group">
                <label htmlFor="reg-email">Email</label>
                <input id="reg-email" type="email" autoComplete="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} placeholder="ban@vidu.vn" />
              </div>
              <div className="input-group">
                <label htmlFor="reg-password">Mật khẩu</label>
                <input id="reg-password" type="password" autoComplete="new-password" value={regPassword} onChange={(e) => setRegPassword(e.target.value)} placeholder="Tối thiểu 6 ký tự" />
              </div>

              {regRole === "client" ? (
                <div className="form-row">
                  <div className="input-group">
                    <label htmlFor="reg-dob">Ngày sinh</label>
                    <input id="reg-dob" type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
                  </div>
                  <div className="input-group">
                    <label htmlFor="reg-phone">Số điện thoại</label>
                    <input id="reg-phone" type="text" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09xx xxx xxx" />
                  </div>
                </div>
              ) : (
                <>
                  <div className="input-group">
                    <label htmlFor="reg-exp">Số năm kinh nghiệm</label>
                    <input id="reg-exp" type="text" value={exp} onChange={(e) => setExp(e.target.value)} placeholder="vd: 5 năm kinh nghiệm" />
                  </div>
                  <div className="input-group">
                    <label>Chuyên môn</label>
                    <div className="flex flex-wrap gap-2">
                      {SPECIALTY_TAGS.map((tag) => (
                        <button type="button" key={tag} onClick={() => toggleSpecialty(tag)} aria-pressed={specialty.includes(tag)} className={`chip px-3 py-1 text-xs ${specialty.includes(tag) ? "selected" : ""}`}>{tag}</button>
                      ))}
                    </div>
                  </div>
                  <div className="input-group">
                    <label htmlFor="reg-bio">Giới thiệu ngắn</label>
                    <textarea id="reg-bio" value={bio} onChange={(e) => setBio(e.target.value)} rows={2} />
                  </div>
                  <div className="form-note">Hồ sơ của bạn sẽ cần quản trị viên duyệt trước khi hiển thị công khai cho thân chủ.</div>
                </>
              )}

              <button type="submit" disabled={submitting} className="btn btn-glow" style={{ width: "100%", fontSize: "1.05rem", padding: "14px" }}>
                {submitting ? "Đang tạo tài khoản..." : "Tạo tài khoản"}
              </button>
            </form>
          )}
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Thanh điều hướng / khung ứng dụng                                       */
/* ---------------------------------------------------------------------- */

const NAV = {
  client: [
    { id: "dashboard", label: "Tổng quan", icon: Home },
    { id: "chat", label: "Sàng lọc & Trò chuyện AI", icon: MessageCircle },
    { id: "appointments", label: "Lịch hẹn", icon: CalendarDays },
    { id: "mood", label: "Nhật ký cảm xúc", icon: HeartPulse },
    { id: "exercises", label: "Bài tập CBT", icon: BookOpen },
  ],
  counselor: [
    { id: "dashboard", label: "Tổng quan", icon: Home },
    { id: "schedule", label: "Lịch làm việc", icon: CalendarDays },
    { id: "clients", label: "Thân chủ", icon: Users },
    { id: "chat", label: "Trò chuyện & Giao bài tập", icon: MessageCircle },
    { id: "notes", label: "Ghi chú ca", icon: NotebookPen },
  ],
  admin: [
    { id: "dashboard", label: "Tổng quan", icon: Home },
    { id: "approvals", label: "Duyệt hồ sơ", icon: UserCheck },
    { id: "users", label: "Người dùng", icon: Users },
    { id: "alerts", label: "Cảnh báo", icon: ShieldAlert },
    { id: "library", label: "Kho bài tập", icon: Library },
    { id: "articles", label: "Bài viết", icon: Newspaper },
    { id: "reports", label: "Thống kê", icon: BarChart3 },
  ],
  supervisor: [
    { id: "dashboard", label: "Tổng quan", icon: Home },
    { id: "supervision", label: "Giám sát trò chuyện", icon: Eye },
    { id: "alerts", label: "Cảnh báo nguy cơ", icon: ShieldAlert },
  ],
};

const ROLE_LABEL = { client: "Thân chủ", counselor: "Tâm lý viên", admin: "Quản trị viên", supervisor: "Giám sát viên" };

function AppNavbar({ session, view, setView, onLogout, badges = {} }) {
  const initial = (session.name || "?").trim().charAt(0).toUpperCase();
  return (
    <nav className="navbar navbar-app" aria-label="Điều hướng chính">
      <Logo />
      <ul className="nav-links app-nav-links">
        {NAV[session.role].map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => setView(item.id)}
              className="nav-link"
              aria-current={view === item.id ? "page" : undefined}
            >
              <item.icon size={17} aria-hidden="true" />
              {item.label}
              {badges[item.id] > 0 && <span className="nav-badge" aria-label={`${badges[item.id]} tin nhắn mới`}>{badges[item.id]}</span>}
            </button>
          </li>
        ))}
      </ul>
      <div className="nav-user">
        <div className="avatar" aria-hidden="true">{initial}</div>
        <div className="nav-user-text">
          <div className="nav-user-name">{session.name}</div>
          <div className="nav-user-role">{ROLE_LABEL[session.role]}</div>
        </div>
        <button type="button" onClick={onLogout} className="btn btn-line btn-sm">
          <LogOut size={16} aria-hidden="true" /> Đăng xuất
        </button>
      </div>
    </nav>
  );
}

/* ---------------------------------------------------------------------- */
/* Client views                                                            */
/* ---------------------------------------------------------------------- */

/* ---------------------------------------------------------------------- */
/* Psychology news                                                          */
/* ---------------------------------------------------------------------- */

const ARTICLE_CATEGORIES = ["Kiến thức tâm lý", "Sức khỏe tinh thần", "Kỹ năng sống", "Nghiên cứu mới", "Chuyện nghề"];

const SAMPLE_ARTICLES = [
  {
    title: "Giấc ngủ và sức khỏe tinh thần: mối quan hệ hai chiều",
    category: "Sức khỏe tinh thần",
    summary: "Thiếu ngủ làm tăng nguy cơ lo âu và trầm cảm, ngược lại căng thẳng kéo dài cũng làm giấc ngủ kém đi.",
    content: "Giấc ngủ giúp não bộ điều hòa cảm xúc, củng cố trí nhớ và phục hồi năng lượng. Khi ngủ không đủ, chúng ta dễ cáu gắt, khó tập trung và phản ứng mạnh hơn với căng thẳng.\n\nNgược lại, lo âu và trầm cảm thường khiến việc đi vào giấc ngủ khó khăn hoặc thức giấc giữa đêm, tạo thành một vòng lặp khó thoát.\n\nMột vài thói quen giúp cải thiện: đi ngủ và thức dậy đúng giờ, hạn chế màn hình và caffeine vào buổi tối, giữ phòng ngủ tối và mát. Nếu mất ngủ kéo dài hơn vài tuần, hãy trao đổi với chuyên gia tâm lý hoặc bác sĩ.",
  },
  {
    title: "Thở chậm 4-6: kỹ thuật thư giãn đơn giản khi lo âu",
    category: "Kỹ năng sống",
    summary: "Chỉ cần vài phút thở chậm, bạn có thể giúp cơ thể thoát khỏi trạng thái căng thẳng.",
    content: "Khi lo âu, nhịp thở thường nhanh và nông, làm cơ thể càng thêm căng. Thở chậm giúp kích hoạt hệ thần kinh đối giao cảm, đưa cơ thể về trạng thái nghỉ.\n\nCách thực hiện: hít vào bằng mũi trong 4 nhịp đếm, thở ra từ từ bằng miệng trong 6 nhịp đếm. Lặp lại khoảng 5 phút, giữ vai thả lỏng.\n\nKỹ thuật này phù hợp để dùng trước buổi thuyết trình, khi khó ngủ hoặc lúc cảm thấy quá tải. Nếu lo âu ảnh hưởng đến sinh hoạt hằng ngày, hãy tìm đến sự hỗ trợ chuyên môn.",
  },
  {
    title: "Liệu pháp nhận thức hành vi (CBT) hoạt động như thế nào?",
    category: "Kiến thức tâm lý",
    summary: "CBT giúp nhận ra mối liên hệ giữa suy nghĩ, cảm xúc và hành vi để thay đổi những mô thức không có lợi.",
    content: "CBT dựa trên ý tưởng rằng cách chúng ta diễn giải sự việc ảnh hưởng đến cảm xúc và hành động. Những suy nghĩ tự động tiêu cực, như \"mình sẽ thất bại\", có thể duy trì lo âu và trầm cảm.\n\nTrong trị liệu, thân chủ và tâm lý viên cùng nhận diện các suy nghĩ này, kiểm chứng bằng bằng chứng thực tế và thử những cách nhìn cân bằng hơn. Bài tập giữa các buổi, như nhật ký cảm xúc, giúp áp dụng kỹ năng vào đời sống.\n\nCBT là một trong những liệu pháp được nghiên cứu nhiều nhất và thường có cấu trúc rõ ràng, số buổi giới hạn.",
  },
];

const formatArticleDate = (ts) => new Date(ts).toLocaleDateString("vi-VN");
const isHttpUrl = (u) => /^https?:\/\//i.test(u ?? "");

function relatedArticles(article, articles, limit = 3) {
  return articles
    .filter((a) => a.id !== article.id && a.published)
    .sort((a, b) => (b.category === article.category) - (a.category === article.category) || b.ts - a.ts)
    .slice(0, limit);
}

function ArticleReader({ article, articles, onSelect, onClose }) {
  const related = relatedArticles(article, articles);
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="news-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label={article.title}>
      <article className="news-modal" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onClose} className="absolute top-4 right-4 text-soft" aria-label="Đóng"><X size={20} /></button>
        <div className="flex items-center gap-2 flex-wrap mb-2">
          <Badge tone="primary">{article.category}</Badge>
          {!article.published && <Badge tone="accent">Bản nháp</Badge>}
          <span className="text-xs text-soft">{formatArticleDate(article.ts)} · {article.authorName}</span>
        </div>
        <h2 className="text-xl font-medium text-ink mb-3">{article.title}</h2>
        <p className="text-soft mb-4">{article.summary}</p>
        <div className="news-body">{article.content}</div>
        {isHttpUrl(article.sourceUrl) && (
          <a href={article.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-primary text-sm inline-block mt-4">Xem nguồn tham khảo</a>
        )}
        {related.length > 0 && (
          <div className="mt-6 pt-4 border-t border-app">
            <div className="font-medium text-ink text-sm mb-2">Bài viết liên quan</div>
            <ul className="space-y-2">
              {related.map((r) => (
                <li key={r.id}>
                  <button type="button" onClick={() => onSelect(r.id)} className="text-left text-sm text-primary flex items-center gap-1">
                    <ChevronRight size={14} /> {r.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </article>
    </div>
  );
}

function NewsSection({ articles, onManage }) {
  const published = articles.filter((a) => a.published);
  const [category, setCategory] = useState("Tất cả");
  const [openId, setOpenId] = useState(null);
  const categories = ["Tất cả", ...new Set(published.map((a) => a.category))];
  const shown = published.filter((a) => category === "Tất cả" || a.category === category).slice(0, 6);
  const opened = published.find((a) => a.id === openId);

  return (
    <div className="bg-surface border border-app rounded-lg p-5">
      <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
        <div className="font-medium text-ink flex items-center gap-2"><Newspaper size={17} /> Tin tức tâm lý học</div>
        {onManage && <button onClick={onManage} className="text-primary text-sm">Quản lý bài viết</button>}
      </div>
      {published.length === 0 ? <EmptyState text="Chưa có bài viết nào." /> : (
        <>
          {categories.length > 2 && (
            <div className="flex gap-2 flex-wrap mb-4">
              {categories.map((c) => (
                <button key={c} onClick={() => setCategory(c)} className={`chip rounded-md px-3 py-1 text-xs ${category === c ? "selected" : ""}`}>{c}</button>
              ))}
            </div>
          )}
          <div className="grid md:grid-cols-2 gap-4">
            {shown.map((a) => (
              <button key={a.id} type="button" className="news-card" onClick={() => setOpenId(a.id)}>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge tone="primary">{a.category}</Badge>
                  <span className="text-xs text-soft">{formatArticleDate(a.ts)}</span>
                </div>
                <div className="font-medium text-ink">{a.title}</div>
                <p className="text-sm text-soft news-clamp">{a.summary}</p>
                <span className="text-primary text-xs flex items-center gap-1">Đọc tiếp <ChevronRight size={13} /></span>
              </button>
            ))}
          </div>
        </>
      )}
      {opened && <ArticleReader article={opened} articles={published} onSelect={setOpenId} onClose={() => setOpenId(null)} />}
    </div>
  );
}

function ArticlesAdminView({ state, actions }) {
  const emptyForm = { title: "", category: ARTICLE_CATEGORIES[0], summary: "", content: "", sourceUrl: "", published: true };
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [previewId, setPreviewId] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const preview = state.articles.find((a) => a.id === previewId);
  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  function reset() { setForm(emptyForm); setEditingId(null); setError(""); }

  function startEdit(a) {
    setEditingId(a.id);
    setForm({ title: a.title, category: a.category, summary: a.summary, content: a.content, sourceUrl: a.sourceUrl ?? "", published: a.published });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submit() {
    if (!form.title.trim() || !form.content.trim()) { setError("Cần nhập tiêu đề và nội dung bài viết."); return; }
    if (form.sourceUrl.trim() && !isHttpUrl(form.sourceUrl.trim())) { setError("Liên kết nguồn phải bắt đầu bằng http:// hoặc https://"); return; }
    setBusy(true);
    try {
      await actions.saveArticle(form, editingId);
      reset();
    } catch (e) {
      setError(`Không lưu được bài viết (${e.code ?? e.message}).`);
    } finally {
      setBusy(false);
    }
  }

  async function run(fn) {
    try { await fn(); } catch (e) { setError(`Thao tác thất bại (${e.code ?? e.message}).`); }
  }

  return (
    <div className="fade-in space-y-6">
      <SectionHeading title="Quản lý bài viết" eyebrow="Viết bài, lưu nháp hoặc đăng ngay lên trang Tổng quan của mọi người dùng" />
      <div className="bg-surface border border-app rounded-lg p-5 space-y-3">
        <div className="font-medium text-ink text-sm">{editingId ? "Chỉnh sửa bài viết" : "Viết bài mới"}</div>
        {error && <div className="form-error" role="alert">{error}</div>}
        <input type="text" value={form.title} onChange={update("title")} placeholder="Tiêu đề" className="w-full rounded-md px-3 py-2 text-sm" />
        <input type="text" list="article-categories" value={form.category} onChange={update("category")} placeholder="Chuyên mục" className="w-full rounded-md px-3 py-2 text-sm" />
        <datalist id="article-categories">{ARTICLE_CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
        <textarea value={form.summary} onChange={update("summary")} rows={2} placeholder="Tóm tắt ngắn (để trống sẽ tự lấy từ nội dung)" className="w-full rounded-md px-3 py-2 text-sm" />
        <textarea value={form.content} onChange={update("content")} rows={10} placeholder="Nội dung bài viết (xuống dòng hai lần để tách đoạn)" className="w-full rounded-md px-3 py-2 text-sm" />
        <input type="url" value={form.sourceUrl} onChange={update("sourceUrl")} placeholder="Liên kết nguồn tham khảo (không bắt buộc)" className="w-full rounded-md px-3 py-2 text-sm" />
        <label className="flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={form.published} onChange={update("published")} /> Đăng ngay (bỏ chọn để lưu bản nháp)
        </label>
        <div className="flex gap-2 flex-wrap">
          <button onClick={submit} disabled={busy} className="btn-primary rounded-md px-4 py-2 text-sm flex items-center gap-1.5">
            <PlusCircle size={15} /> {editingId ? "Cập nhật" : form.published ? "Đăng bài" : "Lưu nháp"}
          </button>
          {editingId && <button onClick={reset} className="chip rounded-md px-4 py-2 text-sm">Hủy chỉnh sửa</button>}
        </div>
      </div>

      <div className="bg-surface border border-app rounded-lg p-5">
        <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
          <div className="font-medium text-ink text-sm">Tất cả bài viết ({state.articles.length})</div>
          {state.articles.length === 0 && (
            <button onClick={() => run(actions.seedSampleArticles)} className="text-primary text-sm">Thêm 3 bài viết mẫu</button>
          )}
        </div>
        {state.articles.length === 0 ? <EmptyState text="Chưa có bài viết nào." /> : (
          <ul className="divide-y divide-app">
            {state.articles.map((a) => (
              <li key={a.id} className="py-3 flex items-center justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <button type="button" onClick={() => setPreviewId(a.id)} className="text-left font-medium text-ink text-sm">{a.title}</button>
                  <div className="flex items-center gap-2 flex-wrap mt-1">
                    <Badge tone={a.published ? "success" : "accent"}>{a.published ? "Đã đăng" : "Bản nháp"}</Badge>
                    <span className="text-xs text-soft">{a.category} · {formatArticleDate(a.ts)}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => run(() => actions.togglePublishArticle(a))} className="chip rounded-md px-3 py-1.5 text-xs">{a.published ? "Gỡ bài" : "Đăng"}</button>
                  <button onClick={() => startEdit(a)} className="chip rounded-md px-3 py-1.5 text-xs flex items-center gap-1"><Pencil size={12} /> Sửa</button>
                  <button onClick={() => { if (window.confirm("Xóa bài viết này?")) run(() => actions.deleteArticle(a.id)); }} className="chip rounded-md px-3 py-1.5 text-xs flex items-center gap-1"><Trash2 size={12} /> Xóa</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      {preview && <ArticleReader article={preview} articles={state.articles} onSelect={setPreviewId} onClose={() => setPreviewId(null)} />}
    </div>
  );
}

function ClientDashboard({ state, session, setView }) {
  const clientId = session.profileId;
  const screeningResult = state.screeningResults[clientId] ?? null;
  const moodLogs = state.moodLogs[clientId] ?? [];
  const exercisesAssigned = state.exercisesAssigned.filter((e) => e.clientId === clientId);
  const appointments = state.appointments.filter((a) => a.clientId === clientId);
  const nextAppt = appointments.find((a) => a.status !== "hoan_thanh" && a.status !== "tu_choi");
  const pendingExercises = exercisesAssigned.filter((e) => e.status !== "done");
  const lastMood = moodLogs[moodLogs.length - 1];

  return (
    <div className="fade-in space-y-6">
      <SectionHeading eyebrow="Chào bạn" title={`Xin chào, ${session.name}`} />

      {!screeningResult && (
        <div className="bg-primary-soft border border-app rounded-lg p-5 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <div className="font-medium text-ink mb-1">Bạn chưa làm bài sàng lọc tâm lý</div>
            <div className="text-sm text-soft">Chỉ mất khoảng 5 phút — nhắn tin với trợ lý AI để làm sàng lọc và nhận gợi ý tâm lý viên phù hợp ngay trong cùng một cuộc trò chuyện.</div>
          </div>
          <button onClick={() => setView("chat")} className="btn-primary rounded-md px-4 py-2 text-sm">Trò chuyện với trợ lý AI</button>
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-4">
        <StatCard label="Mức độ sàng lọc gần nhất" value={screeningResult ? screeningResult.severity.level : "—"} sub={screeningResult ? `Điểm PHQ-9: ${screeningResult.score}/27` : "Chưa thực hiện"} />
        <StatCard label="Cảm xúc gần nhất" value={lastMood ? MOOD_SCALE.find((m) => m.v === lastMood.score)?.label : "—"} sub={lastMood ? `Ghi nhận ${lastMood.date}` : "Chưa có nhật ký"} />
        <StatCard label="Bài tập CBT đang chờ" value={pendingExercises.length} sub={`${exercisesAssigned.length - pendingExercises.length} đã hoàn thành`} />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-surface border border-app rounded-lg p-5">
          <div className="font-medium text-ink mb-3">Lịch hẹn sắp tới</div>
          {nextAppt ? (
            <div className="text-sm">
              <div className="text-ink flex items-center gap-2 flex-wrap">
                <span>{anonCounselorLabel(nextAppt.counselorId)}</span>
                {nextAppt.counselorMatch != null && <Badge tone="accent">Phù hợp {nextAppt.counselorMatch}%</Badge>}
              </div>
              <div className="text-soft">{nextAppt.slot}</div>
              <Badge tone={nextAppt.status === "xac_nhan" ? "success" : "accent"}>
                {nextAppt.status === "cho_xac_nhan" ? "Chờ xác nhận" : nextAppt.status === "xac_nhan" ? "Đã xác nhận" : "Đã từ chối"}
              </Badge>
              {nextAppt.sessionNumber && <div className="text-xs text-primary mt-2">Buổi {nextAppt.sessionNumber}: {nextAppt.sessionTitle}</div>}
            </div>
          ) : <EmptyState text="Chưa có lịch hẹn nào. Tìm tâm lý viên phù hợp để đặt lịch." />}
        </div>
        <div className="bg-surface border border-app rounded-lg p-5">
          <div className="font-medium text-ink mb-3">Bài tập CBT gần đây</div>
          {exercisesAssigned.length ? (
            <ul className="text-sm space-y-2">
              {exercisesAssigned.slice(0, 3).map((e) => {
                const ex = state.exerciseLibrary.find((x) => x.id === e.exerciseId);
                return (
                  <li key={e.id} className="flex items-center justify-between">
                    <span className="text-ink">{ex?.title}</span>
                    <Badge tone={EXERCISE_STATUS_TONE[e.status]}>{EXERCISE_STATUS_LABEL[e.status]}</Badge>
                  </li>
                );
              })}
            </ul>
          ) : <EmptyState text="Tâm lý viên chưa giao bài tập nào." />}
        </div>
      </div>
      <NewsSection articles={state.articles} />
    </div>
  );
}

function rankCounselors(approved, tags) {
  return approved
    .map((c) => {
      const overlap = c.specialty.filter((s) => tags.includes(s)).length;
      const match = Math.min(98, 62 + overlap * 16 + (c.rating - 4.5) * 10);
      return { ...c, match: Math.round(match) };
    })
    .sort((a, b) => b.match - a.match);
}

function CounselorSuggestionList({ state, actions, session, screeningResult }) {
  const clientId = session.profileId;
  const [bookingId, setBookingId] = useState(null);
  const myAppointments = state.appointments.filter((a) => a.clientId === clientId);
  const approved = state.counselors.filter((c) => c.status === "approved");
  const tags = screeningResult?.severity.tags ?? [];
  const ranked = useMemo(() => rankCounselors(approved, tags), [approved, tags]);

  function bookingStateFor(counselorId) {
    if (state.courseCompletions?.[`${clientId}-${counselorId}`]) return "course_done";
    const withThisCounselor = myAppointments.filter((a) => a.counselorId === counselorId);
    if (withThisCounselor.length === 0) return "new";
    if (withThisCounselor.some((a) => a.status === "cho_xac_nhan" || a.status === "xac_nhan")) return "active";
    return "can_book_next";
  }

  function book(counselor, slot) {
    actions.addAppointment(clientId, session.name, counselor, slot);
    setBookingId(null);
  }

  if (ranked.length === 0) {
    return <EmptyState text="Hiện chưa có tâm lý viên nào sẵn sàng nhận thân chủ mới." />;
  }

  return (
    <div className="space-y-3">
      {ranked.slice(0, 3).map((c) => {
        const bState = bookingStateFor(c.id);
        return (
        <div key={c.id} className="bg-surface border border-app rounded-lg p-4">
          <div className="flex justify-between gap-3 flex-wrap">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium text-ink text-sm">{anonCounselorLabel(c.id)}</span>
                <span className="flex items-center gap-1 text-xs text-soft"><Star size={11} className="text-accent" fill="currentColor" /> {c.rating}</span>
              </div>
              <div className="text-xs text-soft mb-1">{c.exp}</div>
              <p className="text-xs text-soft max-w-xs mb-1.5">{c.bio}</p>
              <div className="flex gap-1 flex-wrap">{c.specialty.map((s) => <Badge key={s} tone="primary">{s}</Badge>)}</div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-sm text-accent font-medium mb-1.5">Phù hợp {c.match}%</div>
              {bState === "active" ? (
                <Badge tone="success">Đã đặt lịch</Badge>
              ) : bState === "course_done" ? (
                <Badge tone="primary">Đã hoàn thành liệu trình</Badge>
              ) : (
                <button onClick={() => setBookingId(bookingId === c.id ? null : c.id)} className="btn-primary rounded-md px-3 py-1.5 text-xs">
                  {bState === "can_book_next" ? "Hẹn buổi tiếp theo" : "Đặt lịch"}
                </button>
              )}
            </div>
          </div>
          {bookingId === c.id && (
            <div className="mt-3 pt-3 border-t border-app">
              <div className="text-xs text-soft mb-2">Chọn một khung giờ:</div>
              <div className="flex flex-wrap gap-2">
                {SLOTS.map((s) => (
                  <button key={s} onClick={() => book(c, s)} className="chip rounded-md px-2.5 py-1 text-xs flex items-center gap-1">
                    <Clock size={12} /> {s}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        );
      })}
    </div>
  );
}


function AppointmentsView({ state, actions, session }) {
  const clientId = session.profileId;
  const myAppointments = state.appointments.filter((a) => a.clientId === clientId);
  const statusMap = {
    cho_xac_nhan: { label: "Chờ xác nhận", tone: "accent" },
    xac_nhan: { label: "Đã xác nhận", tone: "success" },
    tu_choi: { label: "Đã từ chối", tone: "danger" },
    hoan_thanh: { label: "Hoàn thành", tone: "primary" },
  };
  const [reviewing, setReviewing] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const screeningResult = state.screeningResults[clientId] ?? null;
  const totalSessions = screeningResult ? sessionPlanFromSeverity(screeningResult.severity.level) : null;
  const completed = myAppointments.filter((a) => a.status === "hoan_thanh").length;

  return (
    <div className="fade-in space-y-4">
      <SectionHeading title="Lịch hẹn của bạn" />
      {totalSessions && (
        <div className="bg-surface border border-app rounded-lg p-5">
          <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
            <div className="font-medium text-ink flex items-center gap-2"><ListChecks size={16} className="text-primary" /> Lộ trình tham vấn của bạn</div>
            <Badge tone={screeningResult.riskFlag ? "danger" : "primary"}>{screeningResult.severity.level}</Badge>
          </div>
          <div className="text-sm text-soft mb-3">Buổi {completed}/{totalSessions} — tâm lý viên đề xuất khoảng {totalSessions} buổi tham vấn (8–12 buổi) dựa trên kết quả sàng lọc của bạn.</div>
          <div className="h-1.5 bg-surface-soft rounded-full overflow-hidden max-w-sm mb-3">
            <div className="h-full bg-primary" style={{ width: `${Math.min(100, (completed / totalSessions) * 100)}%` }} />
          </div>
          {completed < totalSessions && (
            <SessionPlanCard plan={therapySessionContent(completed + 1, totalSessions)} />
          )}
        </div>
      )}
      {myAppointments.length === 0 && <EmptyState text="Bạn chưa có lịch hẹn nào." />}
      {myAppointments.map((a) => (
        <div key={a.id} className="bg-surface border border-app rounded-lg p-5">
          <div className="flex justify-between items-start flex-wrap gap-3">
            <div>
              <div className="font-medium text-ink flex items-center gap-2 flex-wrap">
                <span>{anonCounselorLabel(a.counselorId)}</span>
                {a.counselorMatch != null && <Badge tone="accent">Phù hợp {a.counselorMatch}%</Badge>}
              </div>
              <div className="text-sm text-soft flex items-center gap-1.5 mt-1"><CalendarDays size={14} /> {a.slot}</div>
              {a.sessionNumber && <div className="text-xs text-primary mt-1">Buổi {a.sessionNumber}: {a.sessionTitle}</div>}
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={statusMap[a.status].tone}>{statusMap[a.status].label}</Badge>
              {state.courseCompletions?.[`${clientId}-${a.counselorId}`] && (
                <Badge tone="primary">Đã hoàn thành liệu trình</Badge>
              )}
            </div>
          </div>
          {a.status === "hoan_thanh" && !a.reviewed && (
            <div className="mt-4 pt-4 border-t border-app">
              {reviewing === a.id ? (
                <div className="space-y-3 max-w-sm">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} onClick={() => setRating(n)}>
                        <Star size={20} className={n <= rating ? "text-accent" : "text-soft"} fill={n <= rating ? "currentColor" : "none"} />
                      </button>
                    ))}
                  </div>
                  <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={2} placeholder="Cảm nhận của bạn về buổi tư vấn..." className="w-full rounded-md px-3 py-2 text-sm" />
                  <button onClick={() => { actions.submitReview(a.id, rating, comment); setReviewing(null); setComment(""); }} className="btn-primary rounded-md px-4 py-2 text-sm">Gửi đánh giá</button>
                </div>
              ) : (
                <button onClick={() => setReviewing(a.id)} className="btn-outline rounded-md px-4 py-2 text-sm">Đánh giá buổi tư vấn</button>
              )}
            </div>
          )}
          {a.reviewed && <div className="mt-3 text-sm text-soft">Bạn đã đánh giá {a.rating}/5 sao. Cảm ơn bạn!</div>}
        </div>
      ))}
    </div>
  );
}

function useStickToBottom(dep) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [dep]);
  return ref;
}

function ChatPanel({ threadLabel, messages, onSend, subtitle, viewerRole, readOnly = false, leftSenderLabel, rightSenderLabel }) {
  const [text, setText] = useState("");
  const scrollRef = useStickToBottom(messages.length);
  return (
    <div className="bg-surface border border-app rounded-lg flex flex-col h-[560px]">
      <div className="px-5 py-4 border-b border-app flex items-center justify-between gap-3">
        <div>
          <div className="font-medium text-ink">{threadLabel}</div>
          {subtitle && <div className="text-xs text-soft">{subtitle}</div>}
        </div>
        {readOnly && (
          <span className="flex items-center gap-1.5 text-xs text-soft shrink-0">
            <Eye size={13} /> Chỉ xem
          </span>
        )}
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        {messages.length === 0 && <div className="text-sm text-soft">Chưa có tin nhắn. Hãy bắt đầu cuộc trò chuyện.</div>}
        {messages.map((m, i) => {
          const isAI = m.sender === "ai";
          const mine = !isAI && (readOnly ? m.sender === rightSenderLabel : m.sender === viewerRole);
          return (
            <div key={m.id ?? i} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
              {isAI && <div className="text-[11px] text-accent mb-0.5 px-1 flex items-center gap-1"><Sparkles size={11} /> Trợ lý AI chấm bài</div>}
              {!isAI && readOnly && <div className="text-[11px] text-soft mb-0.5 px-1">{m.sender === leftSenderLabel ? leftSenderLabel : rightSenderLabel}</div>}
              <div className={`max-w-[75%] rounded-lg px-3.5 py-2 text-sm ${isAI ? "bg-accent-soft text-ink" : mine ? "bg-primary text-onprimary" : "bg-surface-soft text-ink"}`}>{m.text}</div>
            </div>
          );
        })}
      </div>
      {readOnly ? (
        <div className="p-3 border-t border-app text-xs text-soft text-center">
          Đây là chế độ giám sát — không thể gửi tin nhắn trong cuộc trò chuyện này.
        </div>
      ) : (
        <div className="p-3 border-t border-app flex gap-2">
          <input type="text" value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && text.trim()) { onSend(text); setText(""); } }}
            placeholder="Nhập tin nhắn..." className="flex-1 rounded-md px-3 py-2 text-sm" />
          <button onClick={() => { if (text.trim()) { onSend(text); setText(""); } }} className="btn-primary rounded-md px-3.5"><Send size={16} /></button>
        </div>
      )}
    </div>
  );
}

function CounselorClientChat({ state, actions, session, clientId, counselorId }) {
  const viewerRole = session.role; 
  const threadId = `${clientId}-${counselorId}`;
  const messages = state.messages[threadId] ?? [];
  const scrollRef = useStickToBottom(messages.length);
  const [text, setText] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [selectedEx, setSelectedEx] = useState(state.exerciseLibrary[0]?.id);
  const [submissionText, setSubmissionText] = useState("");
  
  const clientLabel = anonClientLabel(clientId);
  const counselorLabel = anonCounselorLabel(counselorId);

  const assignments = state.exercisesAssigned.filter((e) => e.clientId === clientId && e.counselorId === counselorId);
  const activeAssignment = [...assignments].reverse().find((e) => e.status !== "done");
  const activeExercise = activeAssignment ? state.exerciseLibrary.find((x) => x.id === activeAssignment.exerciseId) : null;

  
  const upcomingSessionAppt = state.appointments.find(
    (a) => a.clientId === clientId && a.counselorId === counselorId && (a.status === "xac_nhan" || a.status === "cho_xac_nhan")
  );

  function send() {
    if (!text.trim()) return;
    actions.sendMessage(threadId, text, viewerRole);
    setText("");
  }

  function submit() {
    if (!submissionText.trim()) return;
    actions.submitExercise(activeAssignment.id, submissionText);
    setSubmissionText("");
  }

  return (
    <div className="bg-surface border border-app rounded-lg flex flex-col h-[560px]">
      <div className="px-5 py-4 border-b border-app flex items-center justify-between gap-3 flex-wrap">
        <div>
          <div className="font-medium text-ink">{viewerRole === "counselor" ? clientLabel : counselorLabel}</div>
          <div className="text-xs text-soft">{viewerRole === "counselor" ? "Thân chủ (ẩn danh)" : "Tâm lý viên của bạn (ẩn danh)"}</div>
        </div>
        {viewerRole === "counselor" && (
          <button onClick={() => setAssigning((v) => !v)} className="btn-outline rounded-md px-3 py-1.5 text-xs flex items-center gap-1.5">
            <BookOpen size={14} /> Giao bài tập
          </button>
        )}
      </div>

      {upcomingSessionAppt?.sessionNumber && (
        <div className="px-5 py-3 border-b border-app">
          <SessionPlanCard plan={{
            session: upcomingSessionAppt.sessionNumber,
            title: upcomingSessionAppt.sessionTitle,
            content: upcomingSessionAppt.sessionContent,
            modules: upcomingSessionAppt.sessionModules,
          }} />
        </div>
      )}

      {viewerRole === "counselor" && assigning && (
        <div className="px-5 py-3 border-b border-app bg-surface-soft space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {state.exerciseLibrary.map((ex) => (
              <button key={ex.id} onClick={() => setSelectedEx(ex.id)} className={`chip rounded-md px-3 py-1.5 text-xs ${selectedEx === ex.id ? "selected" : ""}`}>{ex.title}</button>
            ))}
          </div>
          <button
            onClick={() => { actions.assignExercise(clientId, selectedEx, counselorId); setAssigning(false); }}
            className="btn-primary rounded-md px-3 py-1.5 text-xs"
          >
            Giao bài tập này cho {clientLabel}
          </button>
        </div>
      )}

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        {messages.length === 0 && <div className="text-sm text-soft">Chưa có tin nhắn. Hãy bắt đầu cuộc trò chuyện.</div>}
        {messages.map((m, i) => {
          const isAI = m.sender === "ai";
          const mine = !isAI && m.sender === viewerRole;
          return (
            <div key={m.id ?? i} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
              {isAI && <div className="text-[11px] text-accent mb-0.5 px-1 flex items-center gap-1"><Sparkles size={11} /> Trợ lý AI chấm bài</div>}
              <div className={`max-w-[75%] rounded-lg px-3.5 py-2 text-sm ${isAI ? "bg-accent-soft text-ink" : mine ? "bg-primary text-onprimary" : "bg-surface-soft text-ink"}`}>{m.text}</div>
            </div>
          );
        })}

        {activeExercise && (
          <div className="bg-primary-soft border border-app rounded-lg p-4 text-sm">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <BookOpen size={15} className="text-primary" />
              <span className="font-medium text-ink">{activeExercise.title}</span>
              <Badge tone={EXERCISE_STATUS_TONE[activeAssignment.status]}>{EXERCISE_STATUS_LABEL[activeAssignment.status]}</Badge>
            </div>
            <div className="text-xs text-soft mb-2">{activeExercise.category} · {activeExercise.duration}</div>
            <p className="text-xs text-soft mb-3">{activeExercise.content}</p>

            {activeAssignment.status === "todo" && viewerRole === "client" && (
              <div className="space-y-2">
                <textarea value={submissionText} onChange={(e) => setSubmissionText(e.target.value)} rows={3}
                  placeholder="Viết bài làm của bạn tại đây..." className="w-full rounded-md px-3 py-2 text-sm" />
                <button onClick={submit} className="btn-primary rounded-md px-4 py-2 text-sm">Nộp bài</button>
              </div>
            )}
            {activeAssignment.status === "todo" && viewerRole === "counselor" && (
              <div className="text-xs text-soft">Đang chờ {clientLabel} làm bài.</div>
            )}
            {activeAssignment.status === "submitted" && (
              <div className="space-y-2">
                <div className="bg-surface rounded-md p-3 text-xs text-ink border border-app">
                  <div className="text-soft mb-1">Bài làm đã nộp:</div>
                  {activeAssignment.submission}
                </div>
                {viewerRole === "counselor" && (
                  <button onClick={() => actions.gradeExerciseWithAI(activeAssignment.id)} className="btn-accent rounded-md px-4 py-2 text-sm flex items-center gap-1.5">
                    <Sparkles size={14} /> Nhờ AI chấm bài
                  </button>
                )}
                {viewerRole === "client" && <div className="text-xs text-soft">Bài làm của bạn đang chờ được chấm.</div>}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="p-3 border-t border-app flex gap-2">
        <input type="text" value={text} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") send(); }}
          placeholder="Nhập tin nhắn..." className="flex-1 rounded-md px-3 py-2 text-sm" />
        <button onClick={send} className="btn-primary rounded-md px-3.5"><Send size={16} /></button>
      </div>
    </div>
  );
}

function AIAssistantThread({ state, actions, session }) {
  const clientId = session.profileId;
  const aiThread = `ai-${clientId}`;
  const screeningResult = state.screeningResults[clientId] ?? null;
  const freeformMessages = state.messages[aiThread] ?? [];

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState(Array(PHQ9_QUESTIONS.length).fill(null));
  const [text, setText] = useState("");

  const inQuiz = !screeningResult;
  const revealCount = inQuiz ? step : PHQ9_QUESTIONS.length;

  function selectAnswer(i) {
    const next = [...answers];
    next[step] = i;
    setAnswers(next);
    if (step < PHQ9_QUESTIONS.length - 1) {
      setStep(step + 1);
      return;
    }
    const finalScore = next.reduce((a, b) => a + (b ?? 0), 0);
    const result = { score: finalScore, severity: severityFromScore(finalScore), riskFlag: (next[8] ?? 0) >= 1, date: "hôm nay" };
    actions.setScreeningResult(clientId, result);
    if (result.riskFlag) actions.addRiskAlert(clientId, session.name);
  }

  function retake() {
    actions.setScreeningResult(clientId, null);
    setAnswers(Array(PHQ9_QUESTIONS.length).fill(null));
    setStep(0);
  }

  function send() {
    if (!text.trim()) return;
    actions.sendMessage(aiThread, text, "client");
    setText("");
  }

  return (
    <div className="bg-surface border border-app rounded-lg flex flex-col h-[560px]">
      <div className="px-5 py-4 border-b border-app">
        <div className="font-medium text-ink flex items-center gap-2"><Sparkles size={16} className="text-accent" /> Trợ lý AI — Sàng lọc &amp; tìm tâm lý viên</div>
        <div className="text-xs text-soft">Hỗ trợ tự động, không thay thế tâm lý viên</div>
      </div>
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        <div className="flex flex-col items-start">
          <div className="max-w-[85%] rounded-lg px-3.5 py-2 text-sm bg-surface-soft text-ink">
            Xin chào {session.name}, mình là trợ lý AI của An Nhiên. Trước tiên mình sẽ hỏi bạn 9 câu ngắn (PHQ-9) về 2 tuần vừa qua để hiểu bạn hơn, sau đó gợi ý tâm lý viên phù hợp ngay tại đây.
          </div>
        </div>

        {answers.slice(0, revealCount).map((a, i) => a !== null && (
          <React.Fragment key={i}>
            <div className="flex flex-col items-start">
              <div className="max-w-[85%] rounded-lg px-3.5 py-2 text-sm bg-surface-soft text-ink">{PHQ9_QUESTIONS[i]}</div>
            </div>
            <div className="flex flex-col items-end">
              <div className="max-w-[75%] rounded-lg px-3.5 py-2 text-sm bg-primary text-onprimary">{PHQ9_OPTIONS[a]}</div>
            </div>
          </React.Fragment>
        ))}

        {inQuiz && (
          <div className="flex flex-col items-start gap-2">
            <div className="max-w-[85%] rounded-lg px-3.5 py-2 text-sm bg-surface-soft text-ink">
              <div className="text-[11px] text-soft mb-1">Câu {step + 1}/{PHQ9_QUESTIONS.length} — Trong 2 tuần qua, bạn có gặp phải:</div>
              {PHQ9_QUESTIONS[step]}
            </div>
            <div className="flex flex-wrap gap-2 max-w-[85%]">
              {PHQ9_OPTIONS.map((opt, i) => (
                <button key={opt} onClick={() => selectAnswer(i)} className="chip rounded-md px-3 py-1.5 text-sm">{opt}</button>
              ))}
            </div>
          </div>
        )}

        {!inQuiz && (
          <>
            <div className="flex flex-col items-start">
              <div className="max-w-[85%] rounded-lg px-3.5 py-2.5 text-sm bg-surface-soft text-ink space-y-2">
                <div>Cảm ơn bạn đã chia sẻ. Dựa trên câu trả lời, mức độ ước tính của bạn là:</div>
                <div className="serif text-2xl text-ink">{screeningResult.severity.level}</div>
                <div className="text-xs text-soft">
                  Điểm PHQ-9: {screeningResult.score}/27 — đây là công cụ sàng lọc, không phải chẩn đoán y khoa.
                  Lộ trình đề xuất: {sessionPlanFromSeverity(screeningResult.severity.level)} buổi.
                </div>
                <div className="flex gap-1.5 flex-wrap">{screeningResult.severity.tags.map((t) => <Badge key={t} tone="primary">{t}</Badge>)}</div>
              </div>
            </div>

            {screeningResult.riskFlag && <CrisisBanner />}

            <div className="flex flex-col items-start w-full">
              <div className="max-w-[95%] w-full rounded-lg px-3.5 py-3 text-sm bg-surface-soft text-ink">
                <div className="mb-3">Dựa trên kết quả, đây là những tâm lý viên phù hợp với bạn:</div>
                <CounselorSuggestionList state={state} actions={actions} session={session} screeningResult={screeningResult} />
              </div>
            </div>

            <div className="flex justify-start">
              <button onClick={retake} className="btn-ghost text-xs px-2 py-1">Làm lại bài sàng lọc</button>
            </div>

            {freeformMessages.map((m, i) => (
              <div key={i} className={`flex flex-col ${m.sender === "client" ? "items-end" : "items-start"}`}>
                <div className={`max-w-[75%] rounded-lg px-3.5 py-2 text-sm ${m.sender === "client" ? "bg-primary text-onprimary" : "bg-surface-soft text-ink"}`}>{m.text}</div>
              </div>
            ))}
          </>
        )}
      </div>
      {!inQuiz && (
        <div className="p-3 border-t border-app flex gap-2">
          <input type="text" value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") send(); }}
            placeholder="Trò chuyện thêm với trợ lý AI..." className="flex-1 rounded-md px-3 py-2 text-sm" />
          <button onClick={send} className="btn-primary rounded-md px-3.5"><Send size={16} /></button>
        </div>
      )}
    </div>
  );
}

function ClientChatView({ state, actions, session }) {
  const clientId = session.profileId;
  const bookedCounselors = useMemo(() => {
    const ids = new Set(state.appointments.filter((a) => a.clientId === clientId).map((a) => a.counselorId));
    Object.keys(state.messages).forEach((tid) => {
      if (tid.startsWith(`${clientId}-`)) ids.add(tid.slice(clientId.length + 1));
    });
    return [...ids].map((id) => state.counselors.find((c) => c.id === id) ?? { id });
  }, [state.appointments, state.counselors, state.messages, clientId]);

  const aiThread = `ai-${clientId}`;
  const [thread, setThread] = useState(aiThread);
  const tabs = [{ id: aiThread, label: "Trợ lý AI" }, ...bookedCounselors.map((c) => ({ id: `${clientId}-${c.id}`, label: anonCounselorLabel(c.id) }))];

  return (
    <div className="fade-in space-y-4">
      <SectionHeading title="Sàng lọc & Trò chuyện AI" eyebrow="Nhắn tin với trợ lý AI, làm sàng lọc và nhận gợi ý tâm lý viên ngay tại đây" />
      <div className="flex gap-2 flex-wrap">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setThread(t.id)} className={`chip rounded-md px-3 py-1.5 text-sm ${thread === t.id ? "selected" : ""}`}>{t.label}</button>
        ))}
      </div>
      {thread === aiThread ? (
        <AIAssistantThread state={state} actions={actions} session={session} />
      ) : (
        <CounselorClientChat state={state} actions={actions} session={session}
          clientId={clientId}
          counselorId={bookedCounselors.find((c) => `${clientId}-${c.id}` === thread)?.id} />
      )}
    </div>
  );
}


function MoodJournalView({ state, actions, session }) {
  const clientId = session.profileId;
  const moodLogs = state.moodLogs[clientId] ?? [];
  const [score, setScore] = useState(3);
  const [note, setNote] = useState("");
  return (
    <div className="fade-in space-y-6">
      <SectionHeading title="Nhật ký cảm xúc" />
      <div className="bg-surface border border-app rounded-lg p-5">
        <div className="text-sm text-soft mb-3">Hôm nay bạn cảm thấy thế nào?</div>
        <div className="flex gap-2 flex-wrap mb-4">
          {MOOD_SCALE.map((m) => (
            <button key={m.v} onClick={() => setScore(m.v)} className={`chip rounded-md px-3.5 py-2 text-sm ${score === m.v ? "selected" : ""}`}>{m.label}</button>
          ))}
        </div>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Ghi chú thêm (không bắt buộc)" className="w-full rounded-md px-3 py-2 text-sm mb-3" />
        <button onClick={() => { actions.addMoodLog(clientId, score, note); setNote(""); }} className="btn-primary rounded-md px-4 py-2 text-sm">Lưu nhật ký</button>
      </div>

      <div className="bg-surface border border-app rounded-lg p-5">
        <div className="font-medium text-ink mb-4">Xu hướng cảm xúc</div>
        {moodLogs.length === 0 ? <EmptyState text="Chưa có dữ liệu để hiển thị." /> : (
          <div style={{ width: "100%", height: 220 }}>
            <ResponsiveContainer>
              <LineChart data={moodLogs}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: "var(--ink-soft)" }} />
                <YAxis domain={[1, 5]} tick={{ fontSize: 12, fill: "var(--ink-soft)" }} />
                <Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", fontSize: 13 }} />
                <Line type="monotone" dataKey="score" stroke="var(--primary)" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="bg-surface border border-app rounded-lg p-5">
        <div className="font-medium text-ink mb-3">Lịch sử</div>
        {moodLogs.length === 0 ? <EmptyState text="Chưa có nhật ký nào." /> : (
          <ul className="text-sm divide-y divide-app">
            {[...moodLogs].reverse().map((m) => (
              <li key={m.id} className="py-2.5 flex justify-between">
                <span className="text-soft">{m.date}</span>
                <span className="text-ink">{MOOD_SCALE.find((s) => s.v === m.score)?.label}{m.note ? ` — ${m.note}` : ""}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function ExercisesClientView({ state, actions, session }) {
  const clientId = session.profileId;
  const assigned = state.exercisesAssigned.filter((e) => e.clientId === clientId);
  const [openId, setOpenId] = useState(null);
  return (
    <div className="fade-in space-y-4">
      <SectionHeading title="Bài tập CBT được giao" />
      {assigned.length === 0 && <EmptyState text="Tâm lý viên chưa giao bài tập nào cho bạn." />}
      {assigned.map((a) => {
        const ex = state.exerciseLibrary.find((x) => x.id === a.exerciseId);
        if (!ex) return null;
        return (
          <div key={a.id} className="bg-surface border border-app rounded-lg p-5">
            <div className="flex justify-between items-start gap-3 flex-wrap">
              <div>
                <div className="font-medium text-ink">{ex.title}</div>
                <div className="text-xs text-soft mt-1">{ex.category} · {ex.duration}</div>
              </div>
              <Badge tone={EXERCISE_STATUS_TONE[a.status]}>{EXERCISE_STATUS_LABEL[a.status]}</Badge>
            </div>
            <button onClick={() => setOpenId(openId === a.id ? null : a.id)} className="text-sm text-primary mt-3">
              {openId === a.id ? "Ẩn chi tiết" : "Xem chi tiết"}
            </button>
            {openId === a.id && (
              <div className="mt-3 pt-3 border-t border-app text-sm text-soft space-y-3">
                <p>{ex.content}</p>
                {a.status === "todo" && (
                  <div className="text-xs text-soft">Bạn có thể nộp bài làm trực tiếp trong khung trò chuyện với tâm lý viên.</div>
                )}
                {a.status === "submitted" && (
                  <div className="text-xs text-soft">Bài làm của bạn đã được gửi và đang chờ tâm lý viên nhờ AI chấm trong khung trò chuyện.</div>
                )}
                {a.status === "done" && a.aiGrade && (
                  <div className="bg-accent-soft rounded-md p-3 text-xs text-ink">
                    <div className="font-medium mb-1">Nhận xét AI: {a.aiGrade.score}/10</div>
                    {a.aiGrade.feedback}
                  </div>
                )}
                {a.status !== "done" && <button onClick={() => actions.completeExercise(a.id)} className="btn-outline rounded-md px-4 py-2 text-sm">Đánh dấu hoàn thành thủ công</button>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Counselor views                                                         */
/* ---------------------------------------------------------------------- */

function useCounselorClients(state, counselorId) {
  return useMemo(() => {
    const ids = [...new Set(state.appointments.filter((a) => a.counselorId === counselorId).map((a) => a.clientId))];
    return ids.map((id) => state.clients.find((c) => c.id === id)).filter(Boolean);
  }, [state.appointments, state.clients, counselorId]);
}

function CounselorDashboard({ state, session, setView }) {
  const counselorId = session.profileId;
  const myProfile = state.counselors.find((c) => c.id === counselorId);
  const myAppts = state.appointments.filter((a) => a.counselorId === counselorId);
  const pending = myAppts.filter((a) => a.status === "cho_xac_nhan");
  const myClients = useCounselorClients(state, counselorId);
  const myClientIds = new Set(myClients.map((c) => c.id));
  const myAlerts = state.riskAlerts.filter((a) => a.status === "moi" && myClientIds.has(a.clientId));

  return (
    <div className="fade-in space-y-6">
      <SectionHeading title="Tổng quan" eyebrow="Xin chào" />
      {myProfile?.status === "pending" && (
        <div className="bg-accent-soft border border-app rounded-lg p-4 text-sm text-ink">
          Hồ sơ của bạn đang chờ quản trị viên duyệt. Bạn sẽ chưa hiển thị trong danh sách gợi ý cho thân chủ cho đến khi được duyệt.
        </div>
      )}
      <div className="grid md:grid-cols-3 gap-4">
        <StatCard label="Lịch hẹn" value={myAppts.length} />
        <StatCard label="Yêu cầu chờ duyệt" value={pending.length} />
        <StatCard label="Cảnh báo nguy cơ mới" value={myAlerts.length} />
      </div>
      {myAlerts.length > 0 && (
        <div className="bg-danger-soft border border-app rounded-lg p-5">
          <div className="flex items-center gap-2 font-medium text-ink mb-2"><ShieldAlert size={17} className="text-danger" /> Có cảnh báo nguy cơ cần chú ý</div>
          <p className="text-sm text-soft mb-3">Một thân chủ của bạn vừa có kết quả sàng lọc cho thấy dấu hiệu nguy cơ cao. Vui lòng liên hệ sớm nhất có thể.</p>
          <button onClick={() => setView("clients")} className="btn-primary rounded-md px-4 py-2 text-sm">Xem hồ sơ thân chủ</button>
        </div>
      )}
      <div className="bg-surface border border-app rounded-lg p-5">
        <div className="font-medium text-ink mb-3">Yêu cầu đặt lịch chờ xác nhận</div>
        {pending.length === 0 ? <EmptyState text="Không có yêu cầu nào đang chờ." /> : (
          <ul className="text-sm divide-y divide-app">
            {pending.map((a) => (
              <li key={a.id} className="py-2.5 flex justify-between">
                <span>{anonClientLabel(a.clientId)} · {a.slot}</span>
                <Badge tone="accent">Chờ xác nhận</Badge>
              </li>
            ))}
          </ul>
        )}
      </div>
      <NewsSection articles={state.articles} />
    </div>
  );
}

function ScheduleView({ state, actions, session }) {
  const counselorId = session.profileId;
  const myAppts = state.appointments.filter((a) => a.counselorId === counselorId);
  const statusMap = {
    cho_xac_nhan: { label: "Chờ xác nhận", tone: "accent" },
    xac_nhan: { label: "Đã xác nhận", tone: "success" },
    tu_choi: { label: "Đã từ chối", tone: "danger" },
    hoan_thanh: { label: "Hoàn thành", tone: "primary" },
  };

  const grouped = useMemo(() => {
    const map = new Map();
    myAppts.forEach((a) => {
      if (!map.has(a.clientId)) map.set(a.clientId, []);
      map.get(a.clientId).push(a);
    });
    return [...map.entries()];
  }, [myAppts]);

  return (
    <div className="fade-in space-y-8">
      <SectionHeading title="Lịch làm việc" eyebrow="Mỗi lộ trình tham vấn kéo dài 8–12 buổi tuỳ tình trạng thân chủ" />
      {myAppts.length === 0 && <EmptyState text="Chưa có lịch hẹn nào." />}
      {grouped.map(([clientId, appts]) => {
        const result = state.screeningResults[clientId] ?? null;
        const totalSessions = result ? sessionPlanFromSeverity(result.severity.level) : null;
        const completed = appts.filter((a) => a.status === "hoan_thanh").length;
        const courseKey = `${clientId}-${counselorId}`;
        const courseDone = !!state.courseCompletions?.[courseKey];
        const canCompleteCourse = appts.some((a) => a.status === "xac_nhan" || a.status === "hoan_thanh");
        return (
          <div key={clientId} className="space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="font-medium text-ink flex items-center gap-2">
                <ListChecks size={16} className="text-primary" /> {anonClientLabel(clientId)}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {totalSessions ? (
                  <div className="flex items-center gap-2 text-sm text-soft">
                    <Badge tone={result.riskFlag ? "danger" : "primary"}>{result.severity.level}</Badge>
                    <span>Buổi {completed}/{totalSessions} theo lộ trình tham vấn</span>
                  </div>
                ) : (
                  <span className="text-xs text-soft">Thân chủ chưa có kết quả sàng lọc để xác định số buổi</span>
                )}
                {courseDone ? (
                  <Badge tone="primary">Đã hoàn thành liệu trình</Badge>
                ) : canCompleteCourse ? (
                  <button
                    onClick={() => {
                      if (window.confirm("Đánh dấu hoàn thành toàn bộ liệu trình với thân chủ này? Thân chủ sẽ không đặt thêm buổi mới với bạn trong lộ trình này nữa.")) {
                        actions.completeCourse(clientId, counselorId);
                      }
                    }}
                    className="btn-accent rounded-md px-3 py-1.5 text-xs flex items-center gap-1"
                  >
                    <ListChecks size={14} /> Hoàn thành liệu trình
                  </button>
                ) : null}
              </div>
            </div>
            {totalSessions && (
              <div className="h-1.5 bg-surface-soft rounded-full overflow-hidden max-w-sm">
                <div className="h-full bg-primary" style={{ width: `${Math.min(100, (completed / totalSessions) * 100)}%` }} />
              </div>
            )}
            {totalSessions && !courseDone && completed < totalSessions && (
              <SessionPlanCard plan={therapySessionContent(completed + 1, totalSessions)} />
            )}
            <div className="space-y-3">
              {appts.map((a) => (
                <div key={a.id} className="bg-surface border border-app rounded-lg p-5 flex justify-between items-center flex-wrap gap-3">
                  <div>
                    <div className="text-sm text-soft flex items-center gap-1.5"><CalendarDays size={14} /> {a.slot}</div>
                    {a.sessionNumber && <div className="text-xs text-primary mt-1">Buổi {a.sessionNumber}: {a.sessionTitle}</div>}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={statusMap[a.status].tone}>{statusMap[a.status].label}</Badge>
                    {a.status === "cho_xac_nhan" && (
                      <>
                        <button onClick={() => actions.updateAppointmentStatus(a.id, "xac_nhan")} className="btn-primary rounded-md px-3 py-1.5 text-sm flex items-center gap-1"><Check size={14} /> Xác nhận</button>
                        <button onClick={() => actions.updateAppointmentStatus(a.id, "tu_choi")} className="btn-outline rounded-md px-3 py-1.5 text-sm flex items-center gap-1"><X size={14} /> Từ chối</button>
                      </>
                    )}
                    {a.status === "xac_nhan" && (
                      <button onClick={() => actions.updateAppointmentStatus(a.id, "hoan_thanh")} className="btn-outline rounded-md px-3 py-1.5 text-sm">
                        Hoàn thành buổi này
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {totalSessions && !courseDone && appts.length < totalSessions && (
                <div className="text-xs text-soft px-1">
                  Còn {totalSessions - appts.length} buổi cần lên lịch thêm để hoàn tất lộ trình {totalSessions} buổi.
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ClientsView({ state, session }) {
  const counselorId = session.profileId;
  const myClients = useCounselorClients(state, counselorId);
  return (
    <div className="fade-in space-y-4">
      <SectionHeading title="Thân chủ của tôi" />
      {myClients.length === 0 ? <EmptyState text="Chưa có thân chủ nào đặt lịch với bạn." /> : myClients.map((client) => {
        const result = state.screeningResults[client.id] ?? null;
        const moodLogs = state.moodLogs[client.id] ?? [];
        const myApptsForClient = state.appointments.filter((a) => a.counselorId === counselorId && a.clientId === client.id);
        const apptCount = myApptsForClient.length;
        const completed = myApptsForClient.filter((a) => a.status === "hoan_thanh").length;
        const totalSessions = result ? sessionPlanFromSeverity(result.severity.level) : null;
        return (
          <div key={client.id} className="bg-surface border border-app rounded-lg p-5 space-y-4">
            <div>
              <div className="font-medium text-ink flex items-center gap-2 flex-wrap">
                {anonClientLabel(client.id)}
                {state.courseCompletions?.[`${client.id}-${counselorId}`] && (
                  <Badge tone="primary">Đã hoàn thành liệu trình</Badge>
                )}
              </div>
              <div className="text-sm text-soft">
                {apptCount} lịch hẹn{totalSessions ? ` · Buổi ${completed}/${totalSessions} theo lộ trình tham vấn` : ""}
              </div>
            </div>
            {result ? (
              <div className="text-sm">
                <div className="text-soft mb-1">Kết quả sàng lọc gần nhất</div>
                <div className="flex items-center gap-2">
                  <Badge tone={result.riskFlag ? "danger" : "primary"}>{result.severity.level}</Badge>
                  <span className="text-soft">Điểm PHQ-9: {result.score}/27</span>
                </div>
                <div className="text-soft mt-2">Lộ trình đề xuất: {totalSessions} buổi tham vấn (8–12 buổi tuỳ mức độ)</div>
                {result.riskFlag && <div className="mt-3 flex items-center gap-2 text-danger text-sm"><ShieldAlert size={15} /> Có dấu hiệu nguy cơ — ưu tiên liên hệ sớm.</div>}
              </div>
            ) : <div className="text-sm text-soft">Thân chủ chưa hoàn thành sàng lọc.</div>}
            {moodLogs.length > 0 && (
              <div>
                <div className="text-soft text-sm mb-2">Xu hướng cảm xúc</div>
                <div style={{ width: "100%", height: 140 }}>
                  <ResponsiveContainer>
                    <LineChart data={moodLogs}>
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: "var(--ink-soft)" }} />
                      <YAxis domain={[1, 5]} hide />
                      <Line type="monotone" dataKey="score" stroke="var(--primary)" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function CounselorChatView({ state, actions, session }) {
  const counselorId = session.profileId;
  const myClients = useCounselorClients(state, counselorId);
  const clientIds = useMemo(() => {
    const ids = new Set(myClients.map((c) => c.id));
    Object.keys(state.messages).forEach((tid) => {
      if (!tid.startsWith("ai-") && tid.endsWith(`-${counselorId}`)) ids.add(tid.slice(0, tid.length - counselorId.length - 1));
    });
    return [...ids];
  }, [myClients, state.messages, counselorId]);
  const [selected, setSelected] = useState(null);
  const activeClientId = clientIds.includes(selected) ? selected : clientIds[0];

  return (
    <div className="fade-in space-y-4">
      <SectionHeading title="Trò chuyện & Giao bài tập CBT" eyebrow="Nhắn tin với thân chủ, giao bài tập và nhờ AI chấm bài ngay tại đây" />
      {clientIds.length === 0 ? <EmptyState text="Chưa có thân chủ nào để trò chuyện." /> : (
        <>
          <div className="flex gap-2 flex-wrap">
            {clientIds.map((id) => (
              <button key={id} onClick={() => setSelected(id)} className={`chip rounded-md px-3 py-1.5 text-sm ${activeClientId === id ? "selected" : ""}`}>{anonClientLabel(id)}</button>
            ))}
          </div>
          <CounselorClientChat state={state} actions={actions} session={session}
            clientId={activeClientId} counselorId={counselorId} />
        </>
      )}
    </div>
  );
}

function CaseNotesView({ state, actions, session }) {
  const counselorId = session.profileId;
  const myClients = useCounselorClients(state, counselorId);
  const [clientId, setClientId] = useState(myClients[0]?.id ?? null);
  const activeClientId = clientId ?? myClients[0]?.id;
  const [text, setText] = useState("");
  const myNotes = state.caseNotes.filter((n) => n.counselorId === counselorId);

  return (
    <div className="fade-in space-y-5 max-w-xl">
      <SectionHeading title="Ghi chú ca tư vấn" />
      {myClients.length === 0 ? <EmptyState text="Chưa có thân chủ nào." /> : (
        <div className="bg-surface border border-app rounded-lg p-5 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {myClients.map((c) => (
              <button key={c.id} onClick={() => setClientId(c.id)} className={`chip rounded-md px-3 py-1.5 text-sm ${activeClientId === c.id ? "selected" : ""}`}>{anonClientLabel(c.id)}</button>
            ))}
          </div>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} placeholder="Nội dung ghi chú cho buổi tư vấn..." className="w-full rounded-md px-3 py-2 text-sm" />
          <button
            onClick={() => {
              if (text.trim()) {
                const client = myClients.find((c) => c.id === activeClientId);
                actions.addCaseNote(activeClientId, client?.name, counselorId, text);
                setText("");
              }
            }}
            className="btn-primary rounded-md px-4 py-2 text-sm"
          >
            Lưu ghi chú
          </button>
        </div>
      )}
      <div className="space-y-3">
        {myNotes.length === 0 && <EmptyState text="Chưa có ghi chú nào." />}
        {[...myNotes].reverse().map((n) => (
          <div key={n.id} className="bg-surface border border-app rounded-lg p-4 text-sm">
            <div className="text-xs text-soft mb-1">{anonClientLabel(n.clientId)} · {n.date}</div>
            <div className="text-ink">{n.text}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Admin views                                                             */
/* ---------------------------------------------------------------------- */

function AdminDashboard({ state, setView }) {
  const pending = state.counselors.filter((c) => c.status === "pending").length;
  const alerts = state.riskAlerts.filter((a) => a.status === "moi").length;
  return (
    <div className="fade-in space-y-6">
      <SectionHeading title="Tổng quan hệ thống" />
      <div className="grid md:grid-cols-4 gap-4">
        <StatCard label="Thân chủ đã đăng ký" value={state.clients.length} />
        <StatCard label="Tâm lý viên đã duyệt" value={state.counselors.filter((c) => c.status === "approved").length} />
        <StatCard label="Hồ sơ chờ duyệt" value={pending} />
        <StatCard label="Cảnh báo đang mở" value={alerts} />
      </div>
      {alerts > 0 && (
        <div className="bg-danger-soft border border-app rounded-lg p-5 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2 text-ink font-medium"><ShieldAlert size={17} className="text-danger" /> Có {alerts} cảnh báo nguy cơ chưa xử lý</div>
          <button onClick={() => setView("alerts")} className="btn-primary rounded-md px-4 py-2 text-sm">Xem cảnh báo</button>
        </div>
      )}
      <div className="bg-surface border border-app rounded-lg p-5">
        <div className="font-medium text-ink mb-4">Lịch hẹn theo trạng thái</div>
        <div style={{ width: "100%", height: 220 }}>
          <ResponsiveContainer>
            <BarChart data={[
              { name: "Chờ xác nhận", value: state.appointments.filter((a) => a.status === "cho_xac_nhan").length },
              { name: "Đã xác nhận", value: state.appointments.filter((a) => a.status === "xac_nhan").length },
              { name: "Hoàn thành", value: state.appointments.filter((a) => a.status === "hoan_thanh").length },
              { name: "Từ chối", value: state.appointments.filter((a) => a.status === "tu_choi").length },
            ]}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "var(--ink-soft)" }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "var(--ink-soft)" }} />
              <Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", fontSize: 13 }} />
              <Bar dataKey="value" fill="var(--primary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <NewsSection articles={state.articles} onManage={() => setView("articles")} />
    </div>
  );
}

function ApprovalsView({ state, actions }) {
  const pending = state.counselors.filter((c) => c.status === "pending");
  return (
    <div className="fade-in space-y-4">
      <SectionHeading title="Duyệt hồ sơ tâm lý viên" />
      {pending.length === 0 && <EmptyState text="Không có hồ sơ nào đang chờ duyệt." />}
      {pending.map((c) => (
        <div key={c.id} className="bg-surface border border-app rounded-lg p-5 flex justify-between items-start flex-wrap gap-3">
          <div>
            <div className="font-medium text-ink">{c.name}</div>
            <div className="text-xs text-soft mb-2">{c.email} · {c.exp}</div>
            <p className="text-sm text-soft max-w-md mb-2">{c.bio}</p>
            <div className="flex gap-1.5 flex-wrap">{c.specialty.map((s) => <Badge key={s} tone="primary">{s}</Badge>)}</div>
          </div>
          <div className="flex gap-2 shrink-0">
            <button onClick={() => actions.setCounselorStatus(c.id, "approved")} className="btn-primary rounded-md px-3.5 py-2 text-sm flex items-center gap-1.5"><Check size={14} /> Duyệt</button>
            <button onClick={() => actions.setCounselorStatus(c.id, "rejected")} className="btn-outline rounded-md px-3.5 py-2 text-sm flex items-center gap-1.5"><X size={14} /> Từ chối</button>
          </div>
        </div>
      ))}
    </div>
  );
}

function UsersView({ state, actions }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const [svName, setSvName] = useState("");
  const [svEmail, setSvEmail] = useState("");
  const [svPassword, setSvPassword] = useState("");
  const [svError, setSvError] = useState("");

  async function submit() {
    if (!name.trim() || !email.trim() || !password.trim()) { setError("Vui lòng điền đầy đủ thông tin."); return; }
    setError("");
    try {
      await actions.addAdminAccount(name.trim(), email.trim(), password);
      setName(""); setEmail(""); setPassword("");
    } catch (err) {
      setError(firebaseAuthErrorToVi(err));
    }
  }

  async function submitSupervisor() {
    if (!svName.trim() || !svEmail.trim() || !svPassword.trim()) { setSvError("Vui lòng điền đầy đủ thông tin."); return; }
    setSvError("");
    try {
      await actions.addSupervisorAccount(svName.trim(), svEmail.trim(), svPassword);
      setSvName(""); setSvEmail(""); setSvPassword("");
    } catch (err) {
      setSvError(firebaseAuthErrorToVi(err));
    }
  }

  return (
    <div className="fade-in space-y-6">
      <SectionHeading title="Người dùng hệ thống" />

      <div>
        <div className="text-sm text-soft mb-2">Tâm lý viên</div>
        <div className="bg-surface border border-app rounded-lg divide-y divide-app">
          {state.counselors.map((c) => (
            <div key={c.id} className="px-5 py-3 flex justify-between items-center text-sm">
              <div>
                <div className="text-ink">{c.name}</div>
                <div className="text-xs text-soft">{c.email}</div>
              </div>
              <Badge tone={c.status === "approved" ? "success" : c.status === "pending" ? "accent" : "danger"}>
                {c.status === "approved" ? "Đã duyệt" : c.status === "pending" ? "Chờ duyệt" : "Từ chối"}
              </Badge>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="text-sm text-soft mb-2">Thân chủ</div>
        <div className="bg-surface border border-app rounded-lg divide-y divide-app">
          {state.clients.length === 0 && <div className="px-5 py-3 text-sm text-soft">Chưa có thân chủ nào đăng ký.</div>}
          {state.clients.map((c) => (
            <div key={c.id} className="px-5 py-3 flex justify-between items-center text-sm">
              <div>
                <div className="text-ink">{c.name}</div>
                <div className="text-xs text-soft">{c.email}</div>
              </div>
              <Badge tone="success">Đang hoạt động</Badge>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="text-sm text-soft mb-2">Tài khoản quản trị</div>
        <div className="bg-surface border border-app rounded-lg divide-y divide-app mb-3">
          {state.accounts.filter((a) => a.role === "admin").map((a) => (
            <div key={a.id} className="px-5 py-3 flex justify-between items-center text-sm">
              <span className="text-ink">{a.name}</span>
              <span className="text-xs text-soft">{a.email}</span>
            </div>
          ))}
        </div>
        <div className="bg-surface border border-app rounded-lg p-5 space-y-3 max-w-sm">
          <div className="text-sm font-medium text-ink">Thêm quản trị viên mới</div>
          {error && <div className="bg-danger-soft text-danger text-sm rounded-md px-3 py-2">{error}</div>}
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Họ và tên" className="w-full rounded-md px-3 py-2 text-sm" />
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full rounded-md px-3 py-2 text-sm" />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mật khẩu" className="w-full rounded-md px-3 py-2 text-sm" />
          <button onClick={submit} className="btn-primary rounded-md px-4 py-2 text-sm flex items-center gap-1.5"><PlusCircle size={15} /> Tạo tài khoản</button>
        </div>
      </div>

      <div>
        <div className="text-sm text-soft mb-2">Giám sát viên</div>
        <div className="bg-surface border border-app rounded-lg divide-y divide-app mb-3">
          {state.accounts.filter((a) => a.role === "supervisor").length === 0 && (
            <div className="px-5 py-3 text-sm text-soft">Chưa có giám sát viên nào.</div>
          )}
          {state.accounts.filter((a) => a.role === "supervisor").map((a) => (
            <div key={a.id} className="px-5 py-3 flex justify-between items-center text-sm">
              <span className="text-ink">{a.name}</span>
              <span className="text-xs text-soft">{a.email}</span>
            </div>
          ))}
        </div>
        <div className="bg-surface border border-app rounded-lg p-5 space-y-3 max-w-sm">
          <div className="text-sm font-medium text-ink">Thêm giám sát viên mới</div>
          <div className="text-xs text-soft">Giám sát viên có thể xem (chỉ đọc) các cuộc trò chuyện giữa thân chủ và tâm lý viên để đảm bảo chất lượng ca tư vấn.</div>
          {svError && <div className="bg-danger-soft text-danger text-sm rounded-md px-3 py-2">{svError}</div>}
          <input type="text" value={svName} onChange={(e) => setSvName(e.target.value)} placeholder="Họ và tên" className="w-full rounded-md px-3 py-2 text-sm" />
          <input type="email" value={svEmail} onChange={(e) => setSvEmail(e.target.value)} placeholder="Email" className="w-full rounded-md px-3 py-2 text-sm" />
          <input type="password" value={svPassword} onChange={(e) => setSvPassword(e.target.value)} placeholder="Mật khẩu" className="w-full rounded-md px-3 py-2 text-sm" />
          <button onClick={submitSupervisor} className="btn-primary rounded-md px-4 py-2 text-sm flex items-center gap-1.5"><PlusCircle size={15} /> Tạo tài khoản</button>
        </div>
      </div>
    </div>
  );
}

function AlertsView({ state, actions }) {
  return (
    <div className="fade-in space-y-4">
      <SectionHeading title="Cảnh báo nguy cơ" />
      {state.riskAlerts.length === 0 && <EmptyState text="Không có cảnh báo nào." />}
      {state.riskAlerts.map((a) => (
        <div key={a.id} className="bg-surface border border-app rounded-lg p-5 flex justify-between items-center flex-wrap gap-3">
          <div>
            <div className="flex items-center gap-2 font-medium text-ink"><ShieldAlert size={16} className="text-danger" /> {a.clientName}</div>
            <div className="text-xs text-soft mt-1">Nguồn: {a.source} · Phát hiện: {a.detectedAt}</div>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="danger">Mức {a.severity}</Badge>
            {a.status === "moi" ? <button onClick={() => actions.resolveAlert(a.id)} className="btn-outline rounded-md px-3.5 py-2 text-sm">Đánh dấu đã xử lý</button> : <Badge tone="success">Đã xử lý</Badge>}
          </div>
        </div>
      ))}
    </div>
  );
}

function LibraryView({ state, actions }) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [content, setContent] = useState("");
  return (
    <div className="fade-in space-y-6">
      <SectionHeading title="Kho bài tập CBT" />
      <div className="bg-surface border border-app rounded-lg p-5 space-y-3">
        <div className="font-medium text-ink text-sm mb-1">Thêm bài tập mới</div>
        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tên bài tập" className="w-full rounded-md px-3 py-2 text-sm" />
        <input type="text" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Chủ đề (vd: Thư giãn)" className="w-full rounded-md px-3 py-2 text-sm" />
        <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={2} placeholder="Nội dung hướng dẫn" className="w-full rounded-md px-3 py-2 text-sm" />
        <button onClick={() => { if (title && content) { actions.addExercise(title, category || "Khác", content); setTitle(""); setCategory(""); setContent(""); } }} className="btn-primary rounded-md px-4 py-2 text-sm flex items-center gap-1.5">
          <PlusCircle size={15} /> Thêm vào kho
        </button>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        {state.exerciseLibrary.map((ex) => (
          <div key={ex.id} className="bg-surface border border-app rounded-lg p-4">
            <div className="font-medium text-ink text-sm">{ex.title}</div>
            <div className="text-xs text-soft mb-2">{ex.category} · {ex.duration}</div>
            <p className="text-sm text-soft">{ex.content}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReportsView({ state }) {
  const allMoodLogs = Object.values(state.moodLogs).flat();
  return (
    <div className="fade-in space-y-6">
      <SectionHeading title="Thống kê" />
      <div className="grid md:grid-cols-3 gap-4">
        <StatCard label="Đánh giá trung bình" value={state.reviews.length ? (state.reviews.reduce((a, r) => a + r.rating, 0) / state.reviews.length).toFixed(1) : "—"} sub={`${state.reviews.length} lượt đánh giá`} />
        <StatCard label="Bài tập trong kho" value={state.exerciseLibrary.length} />
        <StatCard label="Ghi chú ca đã lưu" value={state.caseNotes.length} />
      </div>
      <div className="bg-surface border border-app rounded-lg p-5">
        <div className="font-medium text-ink mb-4">Số lượt ghi nhật ký cảm xúc theo thân chủ</div>
        {state.clients.length === 0 ? <EmptyState text="Chưa có dữ liệu." /> : (
          <div style={{ width: "100%", height: 220 }}>
            <ResponsiveContainer>
              <BarChart data={state.clients.map((c) => ({ name: c.name, value: (state.moodLogs[c.id] ?? []).length }))}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "var(--ink-soft)" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "var(--ink-soft)" }} />
                <Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", fontSize: 13 }} />
                <Bar dataKey="value" fill="var(--accent)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
      <div className="text-xs text-soft">{allMoodLogs.length} lượt ghi nhật ký cảm xúc trên toàn hệ thống.</div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Supervisor views                                                        */
/* ---------------------------------------------------------------------- */

function useSupervisionThreads(state) {
  return useMemo(() => {
    const map = new Map();
    state.appointments.forEach((a) => {
      const threadId = `${a.clientId}-${a.counselorId}`;
      if (!map.has(threadId)) {
        map.set(threadId, { threadId, clientId: a.clientId, clientName: a.clientName, counselorId: a.counselorId, counselorName: a.counselorName });
      }
    });
    return [...map.values()];
  }, [state.appointments]);
}

function SupervisorDashboard({ state, setView }) {
  const threads = useSupervisionThreads(state);
  const alerts = state.riskAlerts.filter((a) => a.status === "moi").length;
  return (
    <div className="fade-in space-y-6">
      <SectionHeading title="Tổng quan giám sát" eyebrow="Xin chào" />
      <div className="grid md:grid-cols-3 gap-4">
        <StatCard label="Ca đang theo dõi" value={threads.length} sub="Cặp thân chủ – tâm lý viên" />
        <StatCard label="Cảnh báo nguy cơ mới" value={alerts} />
        <StatCard label="Ghi chú giám sát đã lưu" value={state.supervisionNotes.length} />
      </div>
      {alerts > 0 && (
        <div className="bg-danger-soft border border-app rounded-lg p-5 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2 text-ink font-medium"><ShieldAlert size={17} className="text-danger" /> Có {alerts} cảnh báo nguy cơ chưa xử lý</div>
          <button onClick={() => setView("alerts")} className="btn-primary rounded-md px-4 py-2 text-sm">Xem cảnh báo</button>
        </div>
      )}
      <div className="bg-surface border border-app rounded-lg p-5">
        <div className="font-medium text-ink mb-3">Các ca tư vấn đang diễn ra</div>
        {threads.length === 0 ? <EmptyState text="Chưa có cuộc trò chuyện nào giữa thân chủ và tâm lý viên." /> : (
          <ul className="text-sm divide-y divide-app">
            {threads.map((t) => (
              <li key={t.threadId} className="py-2.5 flex justify-between items-center">
                <span>{t.clientName} ↔ {t.counselorName}</span>
                <button onClick={() => setView("supervision")} className="text-primary text-xs flex items-center gap-1"><Eye size={13} /> Xem trò chuyện</button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <NewsSection articles={state.articles} />
    </div>
  );
}

function SupervisionView({ state, actions, session }) {
  const threads = useSupervisionThreads(state);
  const [selected, setSelected] = useState(threads[0]?.threadId ?? null);
  const [note, setNote] = useState("");
  const active = threads.find((t) => t.threadId === selected) ?? threads[0];
  const threadNotes = state.supervisionNotes.filter((n) => n.threadId === active?.threadId);

  if (threads.length === 0) {
    return (
      <div className="fade-in space-y-4">
        <SectionHeading title="Giám sát trò chuyện" eyebrow="Theo dõi các cuộc trò chuyện giữa thân chủ và tâm lý viên" />
        <EmptyState text="Chưa có cuộc trò chuyện nào giữa thân chủ và tâm lý viên để giám sát." />
      </div>
    );
  }

  return (
    <div className="fade-in space-y-4">
      <SectionHeading title="Giám sát trò chuyện" eyebrow="Theo dõi các cuộc trò chuyện giữa thân chủ và tâm lý viên (chỉ xem)" />
      <div className="flex gap-2 flex-wrap">
        {threads.map((t) => (
          <button key={t.threadId} onClick={() => setSelected(t.threadId)} className={`chip rounded-md px-3 py-1.5 text-sm ${active?.threadId === t.threadId ? "selected" : ""}`}>
            {t.clientName} ↔ {t.counselorName}
          </button>
        ))}
      </div>
      {active && (
        <div className="grid lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2">
            <ChatPanel
              threadLabel={`${active.clientName} ↔ ${active.counselorName}`}
              subtitle="Cuộc trò chuyện giữa thân chủ và tâm lý viên"
              messages={state.messages[`${active.clientId}-${active.counselorId}`] ?? []}
              readOnly
              leftSenderLabel="client"
              rightSenderLabel="counselor"
            />
          </div>
          <div className="bg-surface border border-app rounded-lg p-5 space-y-3 h-fit">
            <div className="font-medium text-ink text-sm">Ghi chú giám sát cho ca này</div>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3}
              placeholder="Nhận xét về chất lượng buổi trò chuyện, rủi ro cần lưu ý, gợi ý cải thiện..."
              className="w-full rounded-md px-3 py-2 text-sm" />
            <button
              onClick={() => {
                if (note.trim()) {
                  actions.addSupervisionNote(active.threadId, active.clientName, active.counselorName, session.profileId, note);
                  setNote("");
                }
              }}
              className="btn-primary rounded-md px-4 py-2 text-sm w-full"
            >
              Lưu ghi chú giám sát
            </button>
            <div className="space-y-2 pt-3 border-t border-app">
              {threadNotes.length === 0 ? (
                <div className="text-sm text-soft">Chưa có ghi chú giám sát cho ca này.</div>
              ) : [...threadNotes].reverse().map((n) => (
                <div key={n.id} className="text-sm">
                  <div className="text-xs text-soft mb-0.5">{n.date}</div>
                  <div className="text-ink">{n.text}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Root app                                                                 */
/* ---------------------------------------------------------------------- */

export default function App() {
  const [authLoading, setAuthLoading] = useState(true); 
  const [dataLoaded, setDataLoaded] = useState(false); 
  const [session, setSession] = useState(null); 
  const [view, setView] = useState("dashboard");

  const [accounts, setAccounts] = useState([]); 
  const [clients, setClients] = useState(INITIAL_CLIENTS);
  const [counselors, setCounselors] = useState(INITIAL_COUNSELORS);
  const [exerciseLibrary, setExerciseLibrary] = useState(INITIAL_EXERCISES);
  const [screeningResults, setScreeningResults] = useState({});
  const [appointments, setAppointments] = useState([]);
  const [moodLogs, setMoodLogs] = useState(INITIAL_MOOD_LOGS);
  const [exercisesAssigned, setExercisesAssigned] = useState([]);
  const [legacyMessages, setLegacyMessages] = useState({}); 
  const [liveMessages, setLiveMessages] = useState([]);      
  const [syncError, setSyncError] = useState(null); 
  const [msgsLoaded, setMsgsLoaded] = useState(false);
  const [articles, setArticles] = useState([]);
  const [seenOther, setSeenOther] = useState(0); 
  const remoteRef = useRef({}); 
  const [riskAlerts, setRiskAlerts] = useState([]);
  const [caseNotes, setCaseNotes] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [supervisionNotes, setSupervisionNotes] = useState([]);
  const [courseCompletions, setCourseCompletions] = useState({});

  const messages = useMemo(() => {
    const map = {};
    Object.entries(legacyMessages).forEach(([tid, list]) => { map[tid] = [...list]; });
    liveMessages.forEach((m) => {
      if (!map[m.threadId]) map[m.threadId] = [];
      map[m.threadId].push(m);
    });
    return map;
  }, [legacyMessages, liveMessages]);

  const state = { accounts, clients, counselors, exerciseLibrary, screeningResults, appointments, moodLogs, exercisesAssigned, messages, articles, riskAlerts, caseNotes, reviews, supervisionNotes, courseCompletions };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) { setSession(null); setAuthLoading(false); return; }
      try {
        let userSnap = await getDoc(doc(db, USERS_COLLECTION, user.uid));
        for (let i = 0; i < 6 && !userSnap.exists(); i++) {
          await new Promise((r) => setTimeout(r, 500));
          userSnap = await getDoc(doc(db, USERS_COLLECTION, user.uid));
        }
        if (userSnap.exists()) {
          setSession({ uid: user.uid, ...userSnap.data() });
          setView("dashboard");
        } else {
          await signOut(auth);
          setSession(null);
        }
      } catch (e) {
        setSession(null);
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const sharedSetters = {
    clients: setClients, counselors: setCounselors, exerciseLibrary: setExerciseLibrary,
    screeningResults: setScreeningResults, appointments: setAppointments, moodLogs: setMoodLogs,
    exercisesAssigned: setExercisesAssigned, riskAlerts: setRiskAlerts, caseNotes: setCaseNotes,
    reviews: setReviews, supervisionNotes: setSupervisionNotes, courseCompletions: setCourseCompletions,
  };
  const sharedDefaults = {
    clients: [], counselors: [], exerciseLibrary: INITIAL_EXERCISES, screeningResults: {},
    appointments: [], moodLogs: {}, exercisesAssigned: [], riskAlerts: [], caseNotes: [],
    reviews: [], supervisionNotes: [], courseCompletions: {},
  };

  useEffect(() => {
    if (!session) { setDataLoaded(false); remoteRef.current = {}; return; }
    const unsub = onSnapshot(APP_DATA_DOC, { includeMetadataChanges: true }, (snap) => {
      if (snap.metadata.hasPendingWrites) return;
      if (snap.metadata.fromCache && !snap.exists()) return; // chờ bản thật từ server
      if (snap.exists()) {
        const d = snap.data();
        if (d.messages) setLegacyMessages((prev) => (Object.keys(prev).length ? prev : d.messages));
        Object.keys(sharedSetters).forEach((key) => {
          const incoming = d[key] ?? sharedDefaults[key];
          const json = JSON.stringify(incoming);
          if (json !== remoteRef.current[key]) {
            remoteRef.current[key] = json;
            sharedSetters[key](incoming);
          }
        });
      }
      setDataLoaded(true);
    }, (err) => {
      console.error("Không nghe được dữ liệu realtime:", err);
      setSyncError(`Không đọc được dữ liệu chung (${err.code ?? err.message}). Kiểm tra Firestore Rules cho appData/shared.`);
      setDataLoaded(true);
    });
    return () => unsub();
  }, [session?.uid]);

  useEffect(() => {
    if (!dataLoaded || !session) return;
    const current = { clients, counselors, exerciseLibrary, screeningResults, appointments, moodLogs, exercisesAssigned, riskAlerts, caseNotes, reviews, supervisionNotes, courseCompletions };
    const changed = {};
    Object.keys(current).forEach((key) => {
      const json = JSON.stringify(current[key]);
      if (json !== remoteRef.current[key]) {
        changed[key] = current[key];
        remoteRef.current[key] = json;
      }
    });
    const keys = Object.keys(changed);
    if (keys.length === 0) return;
    setDoc(APP_DATA_DOC, changed, { merge: true }).catch((e) => {
      console.error("Lưu dữ liệu thất bại:", e);
      keys.forEach((k) => { remoteRef.current[k] = undefined; }); 
    });
  }, [dataLoaded, session, clients, counselors, exerciseLibrary, screeningResults, appointments, moodLogs, exercisesAssigned, riskAlerts, caseNotes, reviews, supervisionNotes, courseCompletions]);

  useEffect(() => {
    setMsgsLoaded(false);
    if (!session) { setLiveMessages([]); return; }
    const col = collection(db, MESSAGES_COLLECTION);
    let q = null;
    if (session.role === "client") q = query(col, where("clientId", "==", session.profileId));
    else if (session.role === "counselor") q = query(col, where("counselorId", "==", session.profileId));
    else if (session.role === "supervisor") q = col;
    if (!q) { setLiveMessages([]); return; }

    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => {
        const x = d.data({ serverTimestamps: "estimate" });
        return { id: d.id, threadId: x.threadId, sender: x.sender, text: x.text, ts: x.createdAt?.toMillis?.() ?? Date.now() };
      });
      list.sort((a, b) => a.ts - b.ts || a.id.localeCompare(b.id));
      setLiveMessages(list);
      setMsgsLoaded(true);
      setSyncError(null);
    }, (err) => {
      console.error("Không nghe được tin nhắn realtime:", err);
      setSyncError(`Không nhận được tin nhắn realtime (${err.code ?? err.message}). Hãy publish Firestore Rules có phần "messages".`);
    });
    return () => unsub();
  }, [session?.uid, session?.role, session?.profileId]);

  useEffect(() => {
    if (!session) { setArticles([]); return; }
    const col = collection(db, ARTICLES_COLLECTION);
    const q = session.role === "admin" ? col : query(col, where("published", "==", true));
    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => {
        const x = d.data({ serverTimestamps: "estimate" });
        return {
          id: d.id, title: x.title, category: x.category, summary: x.summary, content: x.content,
          sourceUrl: x.sourceUrl ?? "", published: !!x.published, authorName: x.authorName ?? "Ban biên tập",
          ts: (x.publishedAt ?? x.createdAt)?.toMillis?.() ?? Date.now(),
        };
      });
      list.sort((a, b) => b.ts - a.ts);
      setArticles(list);
    }, (err) => {
      console.error("Articles listener failed:", err);
      setSyncError(`Không đọc được bài viết (${err.code ?? err.message}). Hãy publish Firestore Rules có phần "articles".`);
    });
    return () => unsub();
  }, [session?.uid, session?.role]);

  const otherRole = session?.role === "client" ? "counselor" : session?.role === "counselor" ? "client" : null;
  const otherTotal = useMemo(() => {
    if (!otherRole) return 0;
    return Object.entries(messages).reduce(
      (n, [tid, list]) => (tid.startsWith("ai-") ? n : n + list.filter((m) => m.sender === otherRole).length), 0);
  }, [messages, otherRole]);

  useEffect(() => {
    if (!session) return;
    try { setSeenOther(Number(localStorage.getItem(`chatSeen:${session.uid}`)) || 0); } catch (e) { setSeenOther(0); }
  }, [session?.uid]);

  useEffect(() => {
    if (!session || !msgsLoaded || view !== "chat") return;
    setSeenOther(otherTotal);
    try { localStorage.setItem(`chatSeen:${session.uid}`, String(otherTotal)); } catch (e) { /* bỏ qua */ }
  }, [session?.uid, msgsLoaded, view, otherTotal]);

  const unreadChat = msgsLoaded && view !== "chat" ? Math.max(0, otherTotal - seenOther) : 0;

  useEffect(() => {
    if (session?.role !== "admin") { setAccounts([]); return; }
    const unsub = onSnapshot(collection(db, USERS_COLLECTION), (snap) => {
      setAccounts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [session?.role]);

  const pushMessage = (threadId, sender, text, clientId, counselorId) =>
    addDoc(collection(db, MESSAGES_COLLECTION), {
      threadId, clientId, counselorId: counselorId ?? null, sender, text,
      senderUid: auth.currentUser?.uid ?? null,
      createdAt: serverTimestamp(),
    }).catch((e) => console.error("Gửi tin nhắn thất bại:", e));

  const splitThread = (threadId) => {
    if (threadId.startsWith("ai-")) return { clientId: threadId.slice(3), counselorId: null };
    if (session.role === "client") return { clientId: session.profileId, counselorId: threadId.slice(session.profileId.length + 1) };
    if (session.role === "counselor") return { clientId: threadId.slice(0, threadId.length - session.profileId.length - 1), counselorId: session.profileId };
    return { clientId: null, counselorId: null };
  };

  const actions = {
    setScreeningResult: (clientId, result) => setScreeningResults((s) => ({ ...s, [clientId]: result })),
    addRiskAlert: (clientId, clientName) => setRiskAlerts((r) => [...r, { id: r.length + 1, clientId, clientName, severity: "cao", status: "moi", source: "Sàng lọc AI", detectedAt: "hôm nay" }]),
    addAppointment: (clientId, clientName, counselor, slot) => {
      const result = screeningResults[clientId] ?? null;
      const totalSessions = result ? sessionPlanFromSeverity(result.severity.level) : 8;
      const existingCount = appointments.filter((a) => a.clientId === clientId && a.counselorId === counselor.id).length;
      const sessionNumber = Math.min(existingCount + 1, totalSessions);
      const plan = therapySessionContent(sessionNumber, totalSessions);
      setAppointments((a) => [...a, {
        id: a.length + 1, clientId, clientName, counselorId: counselor.id, counselorName: counselor.name,
        counselorMatch: counselor.match ?? null, slot, status: "cho_xac_nhan", reviewed: false,
        sessionNumber, sessionTitle: plan.title, sessionContent: plan.content, sessionModules: plan.modules,
      }]);
    },
    updateAppointmentStatus: (id, status) => setAppointments((appts) => appts.map((a) => a.id === id ? { ...a, status } : a)),
    completeCourse: (clientId, counselorId) => {
      setAppointments((appts) => appts.map((a) =>
        (a.clientId === clientId && a.counselorId === counselorId && a.status === "xac_nhan")
          ? { ...a, status: "hoan_thanh" }
          : a
      ));
      setCourseCompletions((cc) => ({ ...cc, [`${clientId}-${counselorId}`]: true }));
    },
    submitReview: (id, rating, comment) => {
      setAppointments((appts) => appts.map((a) => a.id === id ? { ...a, reviewed: true, rating } : a));
      setReviews((r) => [...r, { id: r.length + 1, appointmentId: id, rating, comment }]);
    },
    addMoodLog: (clientId, score, note) => setMoodLogs((m) => ({ ...m, [clientId]: [...(m[clientId] ?? []), { id: (m[clientId]?.length ?? 0) + 1, date: "hôm nay", score, note }] })),
    completeExercise: (id) => setExercisesAssigned((e) => e.map((x) => x.id === id ? { ...x, status: "done" } : x)),
    assignExercise: (clientId, exerciseId, counselorId) => {
      setExercisesAssigned((e) => [...e, { id: e.length + 1, clientId, exerciseId, counselorId, status: "todo" }]);
      const ex = exerciseLibrary.find((x) => x.id === exerciseId);
      const threadId = `${clientId}-${counselorId}`;
      pushMessage(threadId, "counselor", `📘 Đã giao bài tập: "${ex?.title ?? ""}" (${ex?.category ?? ""} · ${ex?.duration ?? ""}). Hãy làm và gửi bài làm ngay trong khung bên dưới nhé.`, clientId, counselorId);
    },
    submitExercise: (id, submissionText) => {
      const target = exercisesAssigned.find((x) => x.id === id);
      setExercisesAssigned((e) => e.map((x) => x.id === id ? { ...x, status: "submitted", submission: submissionText } : x));
      if (target) {
        const threadId = `${target.clientId}-${target.counselorId}`;
        pushMessage(threadId, "client", `📝 Đã nộp bài làm: ${submissionText}`, target.clientId, target.counselorId);
      }
    },
    gradeExerciseWithAI: (id) => {
      const target = exercisesAssigned.find((x) => x.id === id);
      if (!target) return;
      const ex = exerciseLibrary.find((x) => x.id === target.exerciseId) ?? { title: "", category: "" };
      const { score, feedback } = gradeSubmission(ex, target.submission ?? "");
      setExercisesAssigned((e) => e.map((x) => x.id === id ? { ...x, status: "done", aiGrade: { score, feedback } } : x));
      const threadId = `${target.clientId}-${target.counselorId}`;
      pushMessage(threadId, "ai", `Nhận xét cho bài "${ex.title}": ${feedback} (Điểm tham khảo: ${score}/10 — chỉ mang tính gợi ý, tâm lý viên sẽ đánh giá thêm khi trao đổi trực tiếp.)`, target.clientId, target.counselorId);
    },
    sendMessage: (threadId, text, senderRole) => {
      const { clientId, counselorId } = splitThread(threadId);
      pushMessage(threadId, senderRole, text, clientId, counselorId);
      if (threadId.startsWith("ai-")) {
        setTimeout(() => pushMessage(threadId, "ai", aiReplyTo(text), clientId, null), 500);
      }
    },
    addCaseNote: (clientId, clientName, counselorId, text) => setCaseNotes((n) => [...n, { id: n.length + 1, clientId, clientName, counselorId, text, date: "hôm nay" }]),
    setCounselorStatus: (id, status) => setCounselors((cs) => cs.map((c) => c.id === id ? { ...c, status } : c)),
    resolveAlert: (id) => setRiskAlerts((r) => r.map((a) => a.id === id ? { ...a, status: "resolved" } : a)),
    addExercise: (title, category, content) => setExerciseLibrary((lib) => [...lib, { id: `ex${lib.length + 1}`, title, category, duration: "10 phút", content }]),

    login: async (email, password) => {
      await signInWithEmailAndPassword(auth, email, password);
    },
    logout: async () => {
      await signOut(auth);
    },
    saveArticle: async (form, id) => {
      const content = form.content.trim();
      const data = {
        title: form.title.trim(), category: form.category.trim() || "Khác",
        summary: form.summary.trim() || content.slice(0, 160), content,
        sourceUrl: form.sourceUrl.trim(), published: !!form.published, updatedAt: serverTimestamp(),
      };
      if (id) {
        const prev = state.articles.find((a) => a.id === id);
        if (data.published && !prev?.published) data.publishedAt = serverTimestamp();
        await updateDoc(doc(db, ARTICLES_COLLECTION, id), data);
        return;
      }
      await addDoc(collection(db, ARTICLES_COLLECTION), {
        ...data, authorName: session.name, authorUid: auth.currentUser.uid,
        createdAt: serverTimestamp(), publishedAt: data.published ? serverTimestamp() : null,
      });
    },
    togglePublishArticle: (article) => updateDoc(doc(db, ARTICLES_COLLECTION, article.id), {
      published: !article.published,
      ...(article.published ? {} : { publishedAt: serverTimestamp() }),
    }),
    deleteArticle: (id) => deleteDoc(doc(db, ARTICLES_COLLECTION, id)),
    seedSampleArticles: () => Promise.all(SAMPLE_ARTICLES.map((a) => addDoc(collection(db, ARTICLES_COLLECTION), {
      ...a, sourceUrl: "", published: true, authorName: session.name, authorUid: auth.currentUser.uid,
      createdAt: serverTimestamp(), publishedAt: serverTimestamp(), updatedAt: serverTimestamp(),
    }))),
    registerClient: async ({ name, email, password, dob, phone }) => {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      const uid = cred.user.uid;
      const clientProfile = { id: uid, name, email, dob, phone };
      const account = { email, role: "client", profileId: uid, name };
      await setDoc(doc(db, USERS_COLLECTION, uid), account);
      await setDoc(APP_DATA_DOC, { clients: arrayUnion(clientProfile) }, { merge: true });
    },
    registerCounselor: async ({ name, email, password, exp, bio, specialty }) => {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      const uid = cred.user.uid;
      const counselorProfile = { id: uid, name, email, specialty: specialty.length ? specialty : ["Chưa cập nhật"], exp: exp || "Chưa cập nhật", rating: 5, bio: bio || "", status: "pending" };
      const account = { email, role: "counselor", profileId: uid, name };
      await setDoc(doc(db, USERS_COLLECTION, uid), account);
      await setDoc(APP_DATA_DOC, { counselors: arrayUnion(counselorProfile) }, { merge: true });
    },
    addAdminAccount: async (name, email, password) => {
      const uid = await createAuthUserWithoutSignIn(email, password);
      await setDoc(doc(db, USERS_COLLECTION, uid), { email, role: "admin", profileId: null, name });
    },
    addSupervisorAccount: async (name, email, password) => {
      const uid = await createAuthUserWithoutSignIn(email, password);
      await setDoc(doc(db, USERS_COLLECTION, uid), { email, role: "supervisor", profileId: null, name });
    },
    addSupervisionNote: (threadId, clientName, counselorName, supervisorId, text) =>
      setSupervisionNotes((n) => [...n, { id: n.length + 1, threadId, clientName, counselorName, supervisorId, text, date: "hôm nay" }]),
  };

  if (authLoading || (session && !dataLoaded)) return <LoadingScreen />;

  if (!session) {
    return (
      <AuthScreen
        onLogin={actions.login}
        onRegisterClient={actions.registerClient}
        onRegisterCounselor={actions.registerCounselor}
      />
    );
  }

  function renderView() {
    const role = session.role;
    if (role === "client") {
      if (view === "dashboard") return <ClientDashboard state={state} session={session} setView={setView} />;
      if (view === "appointments") return <AppointmentsView state={state} actions={actions} session={session} />;
      if (view === "chat") return <ClientChatView state={state} actions={actions} session={session} />;
      if (view === "mood") return <MoodJournalView state={state} actions={actions} session={session} />;
      if (view === "exercises") return <ExercisesClientView state={state} actions={actions} session={session} />;
    }
    if (role === "counselor") {
      if (view === "dashboard") return <CounselorDashboard state={state} session={session} setView={setView} />;
      if (view === "schedule") return <ScheduleView state={state} actions={actions} session={session} />;
      if (view === "clients") return <ClientsView state={state} session={session} />;
      if (view === "chat") return <CounselorChatView state={state} actions={actions} session={session} />;
      if (view === "notes") return <CaseNotesView state={state} actions={actions} session={session} />;
    }
    if (role === "admin") {
      if (view === "dashboard") return <AdminDashboard state={state} setView={setView} />;
      if (view === "approvals") return <ApprovalsView state={state} actions={actions} />;
      if (view === "users") return <UsersView state={state} actions={actions} />;
      if (view === "alerts") return <AlertsView state={state} actions={actions} />;
      if (view === "library") return <LibraryView state={state} actions={actions} />;
      if (view === "articles") return <ArticlesAdminView state={state} actions={actions} />;
      if (view === "reports") return <ReportsView state={state} />;
    }
    if (role === "supervisor") {
      if (view === "dashboard") return <SupervisorDashboard state={state} setView={setView} />;
      if (view === "supervision") return <SupervisionView state={state} actions={actions} session={session} />;
      if (view === "alerts") return <AlertsView state={state} actions={actions} />;
    }
    return null;
  }

  return (
    <div className="an-nhien min-h-screen flex flex-col">
      <ThemeStyles />
      <TopBar />
      <AppNavbar session={session} view={view} setView={setView} onLogout={actions.logout} badges={{ chat: unreadChat }} />
      {syncError && (
        <div role="alert" className="bg-danger-soft text-danger text-sm px-4 py-2 text-center">{syncError}</div>
      )}
      <main className="app-main flex-1">{renderView()}</main>
      <SiteFooter />
    </div>
  );
}
