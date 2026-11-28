import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  BookOpen, CheckCircle2, XCircle, Clock, Award, BarChart3,
  ShieldCheck, Users, Plus, Pencil, Trash2, Download, Upload, Search,
  ChevronLeft, ChevronRight, RotateCcw, AlertTriangle, Check, Copy,
  GraduationCap, Layers, FileSpreadsheet, Menu, X, Eye,
  Sparkles, Filter, ClipboardCheck, ArrowRight, Play, HelpCircle,
  Lock, LogOut, UserCheck, KeyRound, Cloud, Globe, TrendingUp, UserPlus
} from 'lucide-react';
import {
  ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip
} from 'recharts';

// ============================================================================
// DATA MODEL (Supabase / PostgreSQL + localStorage gibrid arxitektura)
// ============================================================================
export type Difficulty = 'easy' | 'medium' | 'hard';
export type QuestionCategory = 'theory' | 'terms' | 'code_analysis' | 'bug_finding' | 'practical';
export type QuestionType = 'mcq' | 'open';
export type UserRole = 'student' | 'mentor';

export interface UserAccount {
  id: string;
  fullName: string;
  username: string;
  passwordHash: string;
  role: UserRole;
  groupName?: string;
  createdAt: string;
}

export interface Topic {
  id: string;
  order: number;
  chapter?: string;
  title: string;
  shortTitle: string;
  description: string;
  technologies: string[];
}

export interface Question {
  id: string;
  topicId: string;
  sourceTopicId?: string;
  type: QuestionType;
  difficulty: Difficulty;
  category: QuestionCategory;
  text: string;
  code?: string;
  options?: { A: string; B: string; C: string; D: string };
  correctOption?: 'A' | 'B' | 'C' | 'D';
  acceptedAnswers?: string[];
  requiresMentorReview?: boolean;
  explanation: string;
  codeExplanation?: string;
}

export interface QuestionResult {
  questionId: string;
  userAnswer: string;
  status: 'correct' | 'wrong' | 'unanswered' | 'pending_review';
  score: number;
  mentorReviewed?: boolean;
}

export interface Attempt {
  id: string;
  studentId: string;
  studentName: string;
  studentGroup?: string;
  topicId: string;
  topicTitle: string;
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
  totalQuestions: number;
  score: number;
  percentage: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  pendingReviewCount: number;
  isProvisional: boolean;
  isRetryMode?: boolean;
  results: QuestionResult[];
}

export interface CloudConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  enabled: boolean;
}

// Lightweight deterministic hash for local demo accounts (Supabase Auth / bcrypt is used in production)
function simpleHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `h_${(h >>> 0).toString(16)}`;
}

// ============================================================================
// DEFAULT ACCOUNTS (O‘quvchilar va Mentor uchun alohida kirish ma’lumotlari)
// ============================================================================
const INITIAL_USERS: UserAccount[] = [
  {
    id: 'mentor-1',
    fullName: 'Bosh Mentor (8-sinf IT)',
    username: 'mentor',
    passwordHash: simpleHash('mentor2026'),
    role: 'mentor',
    createdAt: '2026-09-01T09:00:00.000Z'
  },
  {
    id: 'student-1',
    fullName: 'Azizbek Karimov',
    username: 'azizbek',
    passwordHash: simpleHash('123456'),
    role: 'student',
    groupName: '8-A sinf',
    createdAt: '2026-09-02T09:00:00.000Z'
  },
  {
    id: 'student-2',
    fullName: 'Madina Rahimova',
    username: 'madina',
    passwordHash: simpleHash('123456'),
    role: 'student',
    groupName: '8-A sinf',
    createdAt: '2026-09-02T09:15:00.000Z'
  },
  {
    id: 'student-3',
    fullName: 'Javohir Tursunov',
    username: 'javohir',
    passwordHash: simpleHash('123456'),
    role: 'student',
    groupName: '8-B sinf',
    createdAt: '2026-09-02T09:30:00.000Z'
  }
];

// ============================================================================
// INITIAL TOPICS (9 ta mavzu)
// ============================================================================
const INITIAL_TOPICS: Topic[] = [
  {
    "id": "topic-1",
    "order": 1,
    "chapter": "I bob. Kompyuter savodxonligi asoslari",
    "title": "1-MAVZU. Zamonaviy kompyuterlar va ularning arxitekturasi",
    "shortTitle": "Kompyuter arxitekturasi",
    "description": "Zamonaviy kompyuter turlari, Fon Neyman arxitekturasi, protsessor, RAM, saqlash va kiritish-chiqarish qurilmalari.",
    "technologies": [
      "Zamonaviy kompyuterlarning turlari va vazifalari",
      "Kompyuter arxitekturasi va asosiy qurilmalari",
      "Protsessor, tezkor xotira va saqlash qurilmalari",
      "Kiritish va chiqarish qurilmalari",
      "Kompyuterning ishlash tamoyili va texnik ko‘rsatkichlari"
    ]
  },
  {
    "id": "topic-2",
    "order": 2,
    "chapter": "I bob. Kompyuter savodxonligi asoslari",
    "title": "2-MAVZU. Operatsion tizimlar va Windows muhitida ishlash",
    "shortTitle": "Operatsion tizimlar va Windows",
    "description": "Operatsion tizim tushunchasi, Windows, Linux, macOS, Android, iOS, ish stoli, sozlamalar va dasturlarni boshqarish.",
    "technologies": [
      "Operatsion tizim tushunchasi va vazifalari",
      "Windows, Linux, macOS, Android, iOS",
      "Windows ish stoli, Start menyusi va oynalar",
      "Windows sozlamalari va boshqaruv paneli",
      "Dasturlarni ishga tushirish, o‘rnatish va o‘chirish"
    ]
  },
  {
    "id": "topic-3",
    "order": 3,
    "chapter": "I bob. Kompyuter savodxonligi asoslari",
    "title": "3-MAVZU. Axborot o‘lchov birliklari, fayl turlari va tezkor tugmalar",
    "shortTitle": "O‘lchov birliklari va Hot keys",
    "description": "Bit, bayt, KB, MB, GB, TB, fayl kengaytmalari, Windows da fayl va papkalar bilan ishlash hamda Hot keys.",
    "technologies": [
      "Axborot o‘lchov birliklari: bit, bayt, KB, MB, GB, TB",
      "Fayl tushunchasi, fayl turlari va kengaytmalari",
      "Windowsda fayl va papkalar yaratish, nomlash va tartiblash",
      "Nusxalash, ko‘chirish, o‘chirish va qayta tiklash",
      "Tezkor tugmalar: Ctrl+C, Ctrl+V, Ctrl+X, Ctrl+Z, Delete, F2"
    ]
  },
  {
    "id": "topic-4",
    "order": 4,
    "chapter": "I bob. Kompyuter savodxonligi asoslari",
    "title": "4-MAVZU. Kompyuterning asosiy va qo‘shimcha qurilmalari",
    "shortTitle": "Asosiy va qo‘shimcha qurilmalar",
    "description": "Tizim bloki, monitor, klaviatura, sichqoncha, ichki qismlar, printer, skaner, proyektor va xavfsiz foydalanish.",
    "technologies": [
      "Asosiy qurilmalar: tizim bloki, monitor, klaviatura, sichqoncha",
      "Ichki qismlar: protsessor, RAM, ona plata, HDD/SSD",
      "Qo‘shimcha qurilmalar: printer, skaner, proyektor, veb-kamera, kolonka",
      "Kiritish, chiqarish va saqlash qurilmalarining vazifalari",
      "Qurilmalarni ulash va xavfsiz foydalanish"
    ]
  },
  {
    "id": "topic-5",
    "order": 5,
    "chapter": "I bob. Kompyuter savodxonligi asoslari",
    "title": "5-MAVZU. Internet, brauzerlar va elektron pochta bilan ishlash",
    "shortTitle": "Internet, brauzer va E-mail",
    "description": "Internet xizmatlari, Chrome, Edge, Firefox, Safari, samarali qidiruv, elektron pochta va xavfsiz muloqot.",
    "technologies": [
      "Internet tushunchasi va uning asosiy xizmatlari",
      "Brauzerlar: Chrome, Edge, Firefox, Safari",
      "Qidiruv tizimlaridan samarali foydalanish",
      "Elektron pochta yaratish, xat yozish va fayl biriktirish",
      "Internet va elektron pochtadan xavfsiz foydalanish"
    ]
  },
  {
    "id": "topic-6",
    "order": 6,
    "chapter": "I bob. Kompyuter savodxonligi asoslari",
    "title": "6-MAVZU. Kompyuter xavfsizligi va antivirus dasturlari",
    "shortTitle": "Kompyuter xavfsizligi va antivirus",
    "description": "Zararli dasturlar (virus, trojan, spyware, ransomware), antiviruslar, kuchli parol, 2FA va xavfsizlik qoidalari.",
    "technologies": [
      "Kompyuter xavfsizligi tushunchasi va asosiy qoidalari",
      "Zararli dasturlar: virus, trojan, spyware, ransomware",
      "Antivirus dasturlari va ularning vazifalari",
      "Parol, 2FA va shaxsiy ma’lumotlarni himoya qilish",
      "Fleshka, internet va elektron pochtadan xavfsiz foydalanish"
    ]
  },
  {
    "id": "topic-7",
    "order": 7,
    "chapter": "II bob. Zamonaviy IT yo‘nalishlari va raqamli infratuzilma",
    "title": "7-MAVZU. Klaviaturada tez va to‘g‘ri yozish ko‘nikmalari",
    "shortTitle": "Touch typing va klaviatura",
    "description": "Klaviatura tugmalari guruhlari, to‘g‘ri o‘tirish, 10 barmoqda yozish (Touch typing), WPM va tezkor tahrirlash.",
    "technologies": [
      "Klaviatura tuzilishi va tugmalar guruhlari",
      "To‘g‘ri o‘tirish holati va barmoqlar joylashuvi",
      "Touch typing usuli va 10 barmoqda yozish texnikasi",
      "Yozish tezligi va aniqligini oshirish mashqlari",
      "Matn terishda tezkor tugmalar va xatolarni tuzatish"
    ]
  },
  {
    "id": "topic-8",
    "order": 8,
    "chapter": "II bob. Zamonaviy IT yo‘nalishlari va raqamli infratuzilma",
    "title": "8-MAVZU. Raqamli savodxonlik va raqamli madaniyat",
    "shortTitle": "Raqamli savodxonlik va madaniyat",
    "description": "Netiket, raqamli iz, kiberbulling va plagiatdan saqlanish, feyk ma’lumotlarni aniqlash (fact-checking).",
    "technologies": [
      "Raqamli savodxonlik tushunchasi va asosiy ko‘nikmalar",
      "Raqamli madaniyat va internetda muloqot odobi (Netiket)",
      "Raqamli iz, shaxsiy ma’lumotlar va onlayn mas’uliyat",
      "Ishonchli axborotni aniqlash va feyk ma’lumotlardan saqlanish",
      "Raqamli texnologiyalardan ta’lim va hayotda samarali foydalanish"
    ]
  },
  {
    "id": "topic-9",
    "order": 9,
    "chapter": "II bob. Zamonaviy IT yo‘nalishlari va raqamli infratuzilma",
    "title": "9-MAVZU. Raqamli transformatsiya tushunchasi",
    "shortTitle": "Raqamli transformatsiya",
    "description": "Ta’lim, biznes va davlat xizmatlarida raqamlashtirish, my.gov.uz, ERI, avtomatlashtirish va samaradorlik.",
    "technologies": [
      "Raqamli transformatsiya tushunchasi va mohiyati",
      "Ta’lim, biznes va davlat xizmatlaridagi o‘rni",
      "Onlayn xizmatlar, avtomatlashtirish va elektron hujjat aylanishi",
      "Afzalliklari: tezkorlik, qulaylik, samaradorlik",
      "Raqamli transformatsiya jarayonida xavfsizlik va moslashuvchanlik"
    ]
  },
  {
    "id": "topic-10",
    "order": 10,
    "chapter": "II bob. Zamonaviy IT yo‘nalishlari va raqamli infratuzilma",
    "title": "10-MAVZU. Internet qanday ishlaydi? IP, hosting, domen, DNS, HTTP/HTTPS",
    "shortTitle": "IP, domen, DNS, HTTP/HTTPS",
    "description": "Internet ma’lumot almashinuvi, IP-manzil, domen, hosting, DNS tizimi, brauzer ishlashi hamda HTTP/HTTPS.",
    "technologies": [
      "Internet tushunchasi va ma’lumot almashish jarayoni",
      "IP-manzil, domen nomi va hosting tushunchalari",
      "DNS vazifasi va domenni IP-manzilga bog‘lash",
      "Brauzer va veb-sahifani ochish bosqichlari",
      "HTTP va HTTPS protokollari hamda xavfsiz ulanish"
    ]
  },
  {
    "id": "topic-11",
    "order": 11,
    "chapter": "II bob. Zamonaviy IT yo‘nalishlari va raqamli infratuzilma",
    "title": "11-MAVZU. Bulutli xizmatlar va onlayn hamkorlik vositalari",
    "shortTitle": "Bulutli xizmatlar va hamkorlik",
    "description": "Google Drive, OneDrive, Dropbox, Google Docs/Sheets/Slides, Microsoft 365, ruxsatlar va Trello/Tasks.",
    "technologies": [
      "Bulutli xizmatlar tushunchasi va afzalliklari",
      "Google Drive, OneDrive, Dropbox bulutli xotiralari",
      "Onlayn hujjatlar: Google Docs, Sheets, Slides va Microsoft 365",
      "Fayllarni yuklash, ulashish va ruxsatlarni boshqarish",
      "Hamkorlik vositalari: Microsoft To Do, Google Tasks, Trello"
    ]
  },
  {
    "id": "topic-12",
    "order": 12,
    "chapter": "II bob. Zamonaviy IT yo‘nalishlari va raqamli infratuzilma",
    "title": "12-MAVZU. Git va GitHub bilan tanishuv",
    "shortTitle": "Git va GitHub asoslari",
    "description": "Version Control, repository, commit, branch, README.md, GitHub hamda asosiy Git buyruqlari.",
    "technologies": [
      "Git va GitHub tushunchasi, Version Control tizimi",
      "Repository, commit, branch va README fayllari",
      "GitHub akkaunt yaratish va loyihani joylash",
      "Git buyruqlari: init, add, commit, status, log, clone, push, pull"
    ]
  },
  {
    "id": "topic-13",
    "order": 13,
    "chapter": "II bob. Zamonaviy IT yo‘nalishlari va raqamli infratuzilma",
    "title": "13-MAVZU. Zamonaviy IT yo‘nalishlari: Web, Mobile, Data Science, AI, DevOps, Cybersecurity",
    "shortTitle": "Zamonaviy IT yo‘nalishlari",
    "description": "Web va Mobile dasturlash, Data Science, Sun’iy intellekt (AI/ML), DevOps va Cybersecurity kasblari.",
    "technologies": [
      "Web va Mobile dasturlash yo‘nalishlari",
      "Data Science va ma’lumotlar bilan ishlash asoslari",
      "Sun’iy intellekt va Machine Learning tushunchalari",
      "DevOps, server va bulutli infratuzilma asoslari",
      "Cybersecurity va axborot xavfsizligi yo‘nalishi"
    ]
  },
  {
    "id": "topic-14",
    "order": 14,
    "chapter": "II bob. Zamonaviy IT yo‘nalishlari va raqamli infratuzilma",
    "title": "14-MAVZU. Kiberxavfsizlik va shaxsiy ma’lumotlarni himoya qilish asoslari",
    "shortTitle": "Kiberxavfsizlik asoslari",
    "description": "Kiberxavfsizlik tahdidlari, shaxsiy ma’lumotlar maxfiyligi, 2FA, phishing, ijtimoiy muhandislikdan himoya.",
    "technologies": [
      "Kiberxavfsizlik tushunchasi va asosiy xavf turlari",
      "Shaxsiy ma’lumotlar, raqamli iz va maxfiylik",
      "Kuchli parol yaratish, 2FA va akkaunt xavfsizligi",
      "Phishing, zararli havolalar va ijtimoiy muhandislikdan saqlanish",
      "Qurilma, internet va bulutli xizmatlardan xavfsiz foydalanish"
    ]
  },
  {
    "id": "topic-15",
    "order": 15,
    "chapter": "III bob. Algoritmlash, Flowgorithm va dasturlash asoslari",
    "title": "15-MAVZU. Algoritm tushunchasi va algoritmik fikrlash",
    "shortTitle": "Algoritm va algoritmik fikrlash",
    "description": "Algoritm ta’rifi, kundalik misollar, aniqlik, ketma-ketlik, natijaviylik xossalari va dekompozitsiya.",
    "technologies": [
      "Algoritm tushunchasi, vazifasi va kundalik misollar",
      "Asosiy xossalar: aniqlik, ketma-ketlik, natijaviylik",
      "Algoritmik fikrlash va masalani bosqichlarga ajratish"
    ]
  },
  {
    "id": "topic-16",
    "order": 16,
    "chapter": "III bob. Algoritmlash, Flowgorithm va dasturlash asoslari",
    "title": "16-MAVZU. Flowgorithm interfeysi va blok-sxema elementlari",
    "shortTitle": "Flowgorithm va blok-sxema",
    "description": "Flowgorithm oynasi, Start, End, Input, Output, Process, Decision bloklari, ishga tushirish va xato tuzatish.",
    "technologies": [
      "Flowgorithm dasturi interfeysi va ishchi oynasi",
      "Blok-sxema elementlari: Start, End, Input, Output, Process, Decision",
      "Bloklarni joylashtirish, ulash va ketma-ketlik qurish",
      "Oddiy algoritm yaratish, ishga tushirish va tekshirish",
      "Blok-sxemadagi xatolarni aniqlash va tuzatish"
    ]
  },
  {
    "id": "topic-17",
    "order": 17,
    "chapter": "III bob. Algoritmlash, Flowgorithm va dasturlash asoslari",
    "title": "17-MAVZU. Flowgorithm orqali dasturlash tushunchalari: dastur, buyruq, kod va mantiq",
    "shortTitle": "Dastur, buyruq, kod va mantiq",
    "description": "Dastur, buyruq, kod va algoritm bog‘liqligi, IPO mantig‘i (kiritish, qayta ishlash, chiqarish) va tahlil.",
    "technologies": [
      "Dastur tushunchasi va uning vazifasi",
      "Buyruq, kod va algoritm o‘rtasidagi bog‘liqlik",
      "Dastur mantiqi: kiritish, qayta ishlash va natija chiqarish",
      "Flowgorithmda dastur mantig‘ini blok-sxema orqali ifodalash",
      "Oddiy dastur namunalarini yaratish va tahlil qilish"
    ]
  },
  {
    "id": "topic-18",
    "order": 18,
    "chapter": "III bob. Algoritmlash, Flowgorithm va dasturlash asoslari",
    "title": "18-MAVZU. Flowgorithmda o‘zgaruvchilar va ma’lumot turlari",
    "shortTitle": "O‘zgaruvchilar va turlar",
    "description": "O‘zgaruvchi tushunchasi, Integer, Real, String, Boolean turlari, Declare, Input va oddiy hisoblashlar.",
    "technologies": [
      "O‘zgaruvchi tushunchasi va dasturdagi vazifasi",
      "Ma’lumot turlari: Integer, Real, String, Boolean",
      "O‘zgaruvchi yaratish (Declare) va qiymat berish (Assign)",
      "Input bloki orqali ma’lumot kiritish va saqlash",
      "O‘zgaruvchilar bilan oddiy hisoblash amallari"
    ]
  },
  {
    "id": "topic-19",
    "order": 19,
    "chapter": "III bob. Algoritmlash, Flowgorithm va dasturlash asoslari",
    "title": "19-MAVZU. Flowgorithmda chiziqli algoritmlar yaratish",
    "shortTitle": "Chiziqli algoritmlar",
    "description": "Chiziqli algoritm, Input/Process/Output, arifmetik amallar, yuza, perimetr, foiz va o‘rtacha qiymat hisoblash.",
    "technologies": [
      "Chiziqli algoritm tushunchasi va bajarilish ketma-ketligi",
      "Input, Process va Output bloklari bilan ishlash",
      "Yig‘indi, ayirma, ko‘paytma, bo‘linma hisoblash",
      "Formula asosida hisoblash: yuza, perimetr, foiz, o‘rtacha qiymat",
      "Algoritmni ishga tushirish, tekshirish va xatolarni tuzatish"
    ]
  },
  {
    "id": "topic-20",
    "order": 20,
    "chapter": "III bob. Algoritmlash, Flowgorithm va dasturlash asoslari",
    "title": "20-MAVZU. Flowgorithmda tarmoqlanuvchi algoritmlar va shartlar",
    "shortTitle": "Tarmoqlanuvchi algoritmlar",
    "description": "Decision bloki, taqqoslash operatorlari (>, <, >=, <=, ==, !=), If/Else masalalari va AND/OR/NOT.",
    "technologies": [
      "Tarmoqlanuvchi algoritm va shartli bajarilish",
      "Flowgorithmda Decision (If) bloki bilan ishlash",
      "Taqqoslash operatorlari: >, <, >=, <=, ==, !=",
      "If/Else masalalari: juft-toq, musbat-manfiy, baholash",
      "Murakkab shartlar va mantiqiy operatorlar: AND, OR, NOT"
    ]
  },
  {
    "id": "topic-21",
    "order": 21,
    "chapter": "III bob. Algoritmlash, Flowgorithm va dasturlash asoslari",
    "title": "21-MAVZU. Flowgorithmda takrorlanuvchi algoritmlar va sikllar",
    "shortTitle": "Sikllar (For va While)",
    "description": "Takrorlanuvchi algoritm, For va While sikllari, 1 dan N gacha sonlar, yig‘indi, ko‘paytma va hisoblagich nazorati.",
    "technologies": [
      "Takrorlanuvchi algoritm va sikl tushunchasi",
      "Flowgorithmda For, While va Do sikl bloklari",
      "For va While sikllari mantiqini tushunish",
      "Masalalar: 1 dan N gacha sonlar, yig‘indi, ko‘paytma",
      "Sikllarda shart, hisoblagich va xatolarni tekshirish"
    ]
  }
];

const INITIAL_QUESTIONS: Question[] = [
  {
    "id": "ks1-q1",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Kompyuterning barcha hisoblash va mantiqiy amallarini bajaruvchi asosiy qurilma qaysi?",
    "options": {
      "A": "Qattiq disk (HDD)",
      "B": "Markaziy protsessor (CPU)",
      "C": "Tarmoq adapteri",
      "D": "Ovoz kartasi"
    },
    "correctOption": "B",
    "explanation": "Markaziy protsessor (CPU) dastur buyruqlarini o‘qiydi, hisoblash va mantiqiy amallarni bajaradi hamda boshqa qurilmalarni boshqaradi."
  },
  {
    "id": "ks1-q2",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Tezkor xotira (RAM) ning doimiy xotiradan (SSD/HDD) asosiy farqi nimada?",
    "options": {
      "A": "RAM ga yangi ma’lumot yozib bo‘lmaydi, faqat o‘qiladi",
      "B": "RAM faqat video va rasmlarni saqlash uchun ishlatiladi",
      "C": "RAM kompyuter tashqarisiga USB orqali ulanadi",
      "D": "Elektr o‘chganda RAM dagi ma’lumotlar o‘chib ketadi"
    },
    "correctOption": "D",
    "explanation": "RAM energiyaga bog‘liq (vaqtinchalik) xotira bo‘lib, elektr ta’minoti uzilganda undagi barcha ma’lumotlar tozalanadi."
  },
  {
    "id": "ks1-q3",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Katta ilmiy hisob-kitoblar va ob-havo prognozi uchun ishlatiladigan eng qudratli kompyuter turi qaysi?",
    "options": {
      "A": "Planshet",
      "B": "Superkompyuter",
      "C": "Ultrabuk",
      "D": "Monoblok"
    },
    "correctOption": "B",
    "explanation": "Superkompyuterlar soniyasiga kvadrillionlab amallarni bajara oladi va ilmiy tadqiqotlarda qo‘llaniladi."
  },
  {
    "id": "ks1-q4",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Fon Neyman arxitekturasiga ko‘ra, kompyuterda dastur va ma’lumotlar qayerda saqlanadi?",
    "options": {
      "A": "Yagona umumiy xotirada",
      "B": "Faqat monitor keshida",
      "C": "Faqat klaviatura mikrosxemasida",
      "D": "Alohida tashqi printerda"
    },
    "correctOption": "A",
    "explanation": "Fon Neyman arxitekturasining asosiy tamoyili — dastur buyruqlari va ma’lumotlar bitta umumiy xotirada saqlanadi."
  },
  {
    "id": "ks1-q5",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Quyidagilardan qaysi biri ma’lumotni kompyuterga kiritish qurilmasi hisoblanadi?",
    "options": {
      "A": "Printer",
      "B": "Monitor",
      "C": "Kolonka",
      "D": "Skaner"
    },
    "correctOption": "D",
    "explanation": "Skaner qog‘ozdagi rasm va matnlarni raqamli ko‘rinishda kompyuterga kiritadi; monitor, printer va kolonka chiqarish qurilmalaridir."
  },
  {
    "id": "ks1-q6",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Protsessorning takt chastotasi qaysi o‘lchov birligida o‘lchanadi?",
    "options": {
      "A": "Gigagerts (GHz)",
      "B": "Piksel (px)",
      "C": "Gigabayt (GB)",
      "D": "Vatt (W)"
    },
    "correctOption": "A",
    "explanation": "Takt chastotasi protsessorning bir soniyada bajaradigan sikllar sonini bildiradi va GHz (gigagerts) da o‘lchanadi."
  },
  {
    "id": "ks1-q7",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "SSD xotira qurilmasining an’anaviy HDD ga nisbatan asosiy ustunligi nimada?",
    "options": {
      "A": "Elektr tokisiz ham ekranni yoqa olishi",
      "B": "Faqat CD/DVD disklarni o‘qiy olishi",
      "C": "Ichida aylanuvchi magnit disklari ko‘pligi",
      "D": "Harakatlanuvchi qismlarsiz juda tez ishlashi"
    },
    "correctOption": "D",
    "explanation": "SSD flesh-xotira asosida ishlaydi, unda aylanuvchi disk yo‘q, shuning uchun tezroq, jim va zarbaga chidamli."
  },
  {
    "id": "ks1-q8",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "easy",
    "category": "practical",
    "text": "Safarda va darslarda o‘zi bilan olib yurish uchun qaysi kompyuter turi eng qulay?",
    "options": {
      "A": "Superkompyuter",
      "B": "Server stoykasi",
      "C": "Noutbuk",
      "D": "Statsionar tizim bloki"
    },
    "correctOption": "C",
    "explanation": "Noutbuk yengil, batareyali va ixcham bo‘lgani uchun safar hamda dars jarayonida olib yurishga qulay."
  },
  {
    "id": "ks1-q9",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi kompyuter texnik tavsifini tahlil qiling: RAM hajmi qanchaga teng?",
    "code": "CPU: Intel Core i5-12400 (6 yadro, 4.4 GHz)\nRAM: 16 GB DDR4 3200 MHz\nStorage: 512 GB NVMe SSD\nGPU: RTX 3060 12 GB",
    "options": {
      "A": "12 GB",
      "B": "6 GB",
      "C": "512 GB",
      "D": "16 GB"
    },
    "correctOption": "D",
    "explanation": "Tavsifda RAM: 16 GB DDR4 ko‘rsatilgan; 512 GB — SSD xotira, 12 GB — videokarta xotirasi.",
    "codeExplanation": "RAM satri tezkor xotira hajmi va turini (16 GB DDR4) bildiradi."
  },
  {
    "id": "ks1-q10",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Yuqoridagi tavsifga o‘xshash quyidagi ma’lumotda protsessor nechta yadroga ega?",
    "code": "Model: AMD Ryzen 7 5800H\nCores / Threads: 8 / 16\nBase Clock: 3.2 GHz\nSSD: 1 TB",
    "options": {
      "A": "7 ta yadro",
      "B": "16 ta yadro",
      "C": "32 ta yadro",
      "D": "8 ta yadro"
    },
    "correctOption": "D",
    "explanation": "Cores / Threads: 8 / 16 yozuvi 8 ta fizik yadro va 16 ta mantiqiy oqim (thread) borligini bildiradi.",
    "codeExplanation": "Birinchi raqam (8) fizik yadrolar, ikkinchisi (16) oqimlar sonidir."
  },
  {
    "id": "ks1-q11",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Kompyuterning ma’lumotni qayta ishlash zanjiri (IPO modeli) qaysi tartibda bajariladi?",
    "code": "[1-bosqich] -> [2-bosqich] -> [3-bosqich]\nKlaviatura  ->   CPU/RAM   ->   Monitor",
    "options": {
      "A": "Kiritish -> Chiqarish -> Qayta ishlash",
      "B": "Chiqarish -> Saqlash -> Kiritish",
      "C": "Kiritish -> Qayta ishlash -> Chiqarish",
      "D": "Qayta ishlash -> Kiritish -> Chiqarish"
    },
    "correctOption": "C",
    "explanation": "IPO (Input-Process-Output) tamoyiliga ko‘ra, avval ma’lumot kiritiladi, keyin protsessorda qayta ishlanadi va ekranga chiqariladi.",
    "codeExplanation": "Klaviatura (Input), CPU/RAM (Process), Monitor (Output)."
  },
  {
    "id": "ks1-q12",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi qurilmalar guruhlash jadvalida qaysi qator noto‘g‘ri yozilgan?",
    "code": "1) Kiritish: Klaviatura, Sichqoncha, Mikrofon\n2) Chiqarish: Monitor, Printer, Proyektor\n3) Saqlash: SSD, HDD, Fleshka\n4) Kiritish: Kolonka, Quloqchin",
    "options": {
      "A": "1-qator noto‘g‘ri",
      "B": "3-qator noto‘g‘ri",
      "C": "4-qator noto‘g‘ri",
      "D": "2-qator noto‘g‘ri"
    },
    "correctOption": "C",
    "explanation": "Kolonka va quloqchin ovozni foydalanuvchiga uzatadigan chiqarish qurilmalari bo‘lib, kiritish qurilmasi emas.",
    "codeExplanation": "Ovoz kiritish qurilmasi — mikrofon, chiqarish qurilmalari esa kolonka va quloqchindir."
  },
  {
    "id": "ks1-q13",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi ta’riflar ichidan texnik jihatdan xato bo‘lganini toping.",
    "code": "A) BIOS/UEFI doimiy xotirada (ROM) saqlanadi.\nB) RAM hajmi oshsa ko‘p dasturni birga ochish yengillashadi.\nC) HDD ichida aylanuvchi magnit plastinalar mavjud.\nD) Protsessor qizib ketmasligi uchun SSD dan foydalaniladi.",
    "options": {
      "A": "D bandi xato",
      "B": "B bandi xato",
      "C": "A bandi xato",
      "D": "C bandi xato"
    },
    "correctOption": "A",
    "explanation": "Protsessorni sovutish uchun SSD emas, balki radiator va kuler (sovutish tizimi) ishlatiladi.",
    "codeExplanation": "SSD — ma’lumot saqlash qurilmasi, sovutish tizimi emas."
  },
  {
    "id": "ks1-q14",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "medium",
    "category": "terms",
    "text": "Protsessor ichidagi eng tezkor, kichik hajmli oraliq xotira nima deb ataladi?",
    "options": {
      "A": "Kesh xotira (Cache)",
      "B": "Flesh-karta (SD)",
      "C": "Optik disk (DVD)",
      "D": "Tashqi xotira (HDD)"
    },
    "correctOption": "A",
    "explanation": "Kesh xotira (L1, L2, L3) protsessorda joylashib, tez-tez kerak bo‘ladigan ma’lumotlarni RAM dan ham tezroq yetkazib beradi."
  },
  {
    "id": "ks1-q15",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi ikki kompyuter solishtirilganda qaysi biri 3D grafika va video montajda tezroq ishlaydi?",
    "code": "Kompyuter 1: Core i3, 8 GB RAM, 256 GB HDD, Integratsiyalashgan GPU\nKompyuter 2: Core i7, 16 GB RAM, 512 GB SSD, Diskret GPU 8 GB",
    "options": {
      "A": "Ikkalasi bir xil tezlikda ishlaydi",
      "B": "Kompyuter 1 tezroq ishlaydi",
      "C": "Kompyuter 2 tezroq ishlaydi",
      "D": "Ikkalasi ham video ocholmaydi"
    },
    "correctOption": "C",
    "explanation": "Kompyuter 2 kuchliroq protsessor (Core i7), ikki baravar ko‘p RAM, tezkor SSD va alohida 8 GB diskret videokartaga ega.",
    "codeExplanation": "Video montaj va 3D uchun kuchli CPU, yetarli RAM va diskret GPU hal qiluvchi rol o‘ynaydi."
  },
  {
    "id": "ks1-q16",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Kompyuter yoqilganda operatsion tizimni yuklashdan oldin qurilmalarni tekshiruvchi (POST) dastur qayerdan ishga tushadi?",
    "code": "Quvvat tugmasi -> [ ??? ] -> Qurilmalar testi -> Windows yuklanishi",
    "options": {
      "A": "Sichqoncha xotirasidan",
      "B": "BIOS / UEFI mikrosxemasidan",
      "C": "Printer drayveridan",
      "D": "Microsoft Word dasturidan"
    },
    "correctOption": "B",
    "explanation": "Kompyuter yoqilganda ona platadagi BIOS/UEFI qurilmalarni tekshiradi (POST) va keyin operatsion tizimni SSD/HDD dan yuklaydi.",
    "codeExplanation": "POST — Power-On Self-Test jarayoni."
  },
  {
    "id": "ks1-q17",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi: 'Kompyuterimda 1 TB SSD bor, demak bir vaqtda 50 ta og‘ir o‘yin ochsam ham qotmaydi' dedi. Bu fikrdagi xato nimada?",
    "code": "Xotira: 1 TB SSD (doimiy)\nRAM: 4 GB (tezkor)",
    "options": {
      "A": "O‘yinlar faqat printer xotirasida ochiladi",
      "B": "Ko‘p dasturni birga ochish uchun RAM va CPU ham yetarli bo‘lishi kerak",
      "C": "1 TB SSD ga birorta ham o‘yin sig‘maydi",
      "D": "SSD faqat matnli fayllar uchun ishlatiladi"
    },
    "correctOption": "B",
    "explanation": "SSD fayllarni saqlash hajmini beradi, ammo ochiq dasturlarning qotmasdan ishlashi uchun tezkor xotira (RAM), CPU va GPU kuchi kerak.",
    "codeExplanation": "4 GB RAM og‘ir dasturlarni bir vaqtda ochish uchun kamlik qiladi."
  },
  {
    "id": "ks1-q18",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Maktab veb-sayti va elektron kundalik tizimi 24 soat uzluksiz ishlashi uchun qaysi turdagi kompyuter ishlatiladi?",
    "options": {
      "A": "Elektron kitob",
      "B": "O‘yin konsoli",
      "C": "Oddiy kalkulyator",
      "D": "Server kompyuteri"
    },
    "correctOption": "D",
    "explanation": "Serverlar ko‘p foydalanuvchilarning so‘rovlariga kunu tun uzluksiz xizmat ko‘rsatish uchun mo‘ljallangan."
  },
  {
    "id": "ks1-q19",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Kompyuter juda sekin yonayotgan bo‘lsa (2–3 daqiqa), qaysi qurilmani almashtirish eng katta tezlanish beradi?",
    "options": {
      "A": "Klaviaturaga chiroq qo‘yish",
      "B": "Eski HDD ni zamonaviy SSD ga almashtirish",
      "C": "Sichqonchani yangisiga almashtirish",
      "D": "Monitor rangini o‘zgartirish"
    },
    "correctOption": "B",
    "explanation": "Operatsion tizimni HDD dan SSD ga o‘tkazish kompyuterning yonish va dastur ochish tezligini bir necha barobar oshiradi."
  },
  {
    "id": "ks1-q20",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "medium",
    "category": "theory",
    "text": "Grafik protsessor (GPU) kompyuterda asosan qaysi vazifani bajaradi?",
    "options": {
      "A": "Klaviatura tugmalarini tarjima qiladi",
      "B": "Matnlarni qog‘ozga chop etadi",
      "C": "Internet tezligini o‘lchab turadi",
      "D": "Tasvir, video va 3D grafikani qayta ishlaydi"
    },
    "correctOption": "D",
    "explanation": "GPU (Graphics Processing Unit) tasvirlar, 3D grafika, video montaj va sun’iy intellekt hisob-kitoblarini tez qayta ishlaydi."
  },
  {
    "id": "ks1-q21",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi xotira turlarini ishlash tezligi bo‘yicha ENG TEZIDAN ENG SEKINIGA qarab to‘g‘ri tartiblang.",
    "code": "1) HDD\n2) RAM\n3) CPU Cache (L1)\n4) SSD",
    "options": {
      "A": "4 -> 3 -> 2 -> 1",
      "B": "2 -> 3 -> 1 -> 4",
      "C": "3 -> 2 -> 4 -> 1",
      "D": "1 -> 4 -> 2 -> 3"
    },
    "correctOption": "C",
    "explanation": "Eng tez xotira protsessor keshi (L1), keyin RAM, undan so‘ng SSD va eng sekini mexanik HDD dir.",
    "codeExplanation": "Xotira iyerarxiyasi: Registrlar -> Cache -> RAM -> SSD -> HDD."
  },
  {
    "id": "ks1-q22",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Protsessorning ALU (Arifmetik-mantiqiy qurilma) va CU (Boshqaruv qurilmasi) vazifalari qaysi javobda to‘g‘ri ko‘rsatilgan?",
    "code": "CPU = [ CU ] + [ ALU ] + [ Registrlar ]",
    "options": {
      "A": "ALU hisoblaydi va taqqoslaydi, CU buyruqlarni boshqaradi",
      "B": "Ikkalasi ham faqat internetga ulanishni boshqaradi",
      "C": "ALU fayl saqlaydi, CU rasm chizadi",
      "D": "CU hisoblaydi, ALU ekranga chiqaradi"
    },
    "correctOption": "A",
    "explanation": "ALU barcha arifmetik (+, -, *, /) va mantiqiy (>, <, =) amallarni, CU (Control Unit) esa buyruqlar bajarilish tartibini boshqaradi.",
    "codeExplanation": "Registrlar esa CPU ichidagi eng tezkor kichik xotira katakchalaridir."
  },
  {
    "id": "ks1-q23",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "hard",
    "category": "bug_finding",
    "text": "Quyidagi kompyuter yig‘ish ro‘yxatida qaysi mos kelmaslik (xato) mavjud?",
    "code": "Ona plata: DDR5 qo‘llab-quvvatlaydi\nRAM: 16 GB DDR4 moduli\nSSD: 512 GB NVMe",
    "options": {
      "A": "NVMe SSD ona plataga ulanmaydi",
      "B": "DDR5 ona platasiga RAM umuman kerak emas",
      "C": "DDR4 RAM moduli DDR5 ona platasiga tushmaydi",
      "D": "16 GB RAM 512 GB SSD bilan ishlamaydi"
    },
    "correctOption": "C",
    "explanation": "DDR4 va DDR5 modullarining ulanish tirqishlari va elektr xususiyatlari turlicha, shuning uchun DDR5 plataga faqat DDR5 RAM o‘rnatiladi.",
    "codeExplanation": "Kompyuter yig‘ishda ona plata soketi va RAM avlodi (DDR4/DDR5) mos bo‘lishi shart."
  },
  {
    "id": "ks1-q24",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Sensorli ekran (Touchscreen) qaysi qurilmalar toifasiga kiradi?",
    "options": {
      "A": "Ham kiritish, ham chiqarish qurilmasiga",
      "B": "Faqat doimiy saqlash qurilmasiga",
      "C": "Faqat chiqarish qurilmasiga",
      "D": "Faqat hisoblash qurilmasiga"
    },
    "correctOption": "A",
    "explanation": "Sensorli ekran tasvirni ko‘rsatadi (chiqarish) va barmoq tegishini buyruq sifatida qabul qiladi (kiritish)."
  },
  {
    "id": "ks1-q25",
    "topicId": "topic-1",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Kompyuterda bir vaqtning o‘zida 20 ta brauzer oynasi va og‘ir dastur ochilganda RAM to‘lib qolsa, operatsion tizim nimadan foydalanadi?",
    "options": {
      "A": "Klaviatura ichidagi buferdan",
      "B": "Diskdagi virtual xotiradan (Pagefile / Swap)",
      "C": "Printer ichidagi qog‘oz xotirasidan",
      "D": "Monitor piksel xotirasidan"
    },
    "correctOption": "B",
    "explanation": "RAM to‘lib qolganda operatsion tizim kam ishlatilayotgan ma’lumotlarni SSD/HDD dagi virtual xotiraga vaqtincha ko‘chiradi."
  },
  {
    "id": "ks1-q26",
    "topicId": "topic-1",
    "type": "open",
    "difficulty": "easy",
    "category": "terms",
    "text": "Markaziy protsessorning inglizcha 3 harfli qisqartmasini yozing.",
    "acceptedAnswers": [
      "CPU",
      "cpu"
    ],
    "requiresMentorReview": false,
    "explanation": "CPU — Central Processing Unit (Markaziy protsessor)."
  },
  {
    "id": "ks1-q27",
    "topicId": "topic-1",
    "type": "open",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi kompyuter qismlari qisqartmalaridan tezkor xotirani bildiruvchi 3 harfli qisqartmani yozing.",
    "code": "Komponentlar: CPU, RAM, HDD, GPU",
    "acceptedAnswers": [
      "RAM",
      "ram"
    ],
    "requiresMentorReview": false,
    "explanation": "RAM (Random Access Memory) — kompyuterning tezkor xotirasi.",
    "codeExplanation": "CPU — protsessor, HDD — qattiq disk, GPU — videokarta."
  },
  {
    "id": "ks1-q28",
    "topicId": "topic-1",
    "type": "open",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi ro‘yxatda faqat chiqarish qurilmalari qolishi uchun qaysi bitta ortiqcha qurilmani olib tashlash kerak?",
    "code": "Chiqarish qurilmalari: Monitor, Printer, Mikrofon, Proyektor",
    "acceptedAnswers": [
      "Mikrofon",
      "mikrofon"
    ],
    "requiresMentorReview": false,
    "explanation": "Mikrofon ovoz kiritish qurilmasi bo‘lib, chiqarish qurilmalari qatoriga kirmaydi.",
    "codeExplanation": "Monitor, printer va proyektor ma’lumotni tashqariga chiqaradi."
  },
  {
    "id": "ks1-q29",
    "topicId": "topic-1",
    "type": "open",
    "difficulty": "medium",
    "category": "theory",
    "text": "RAM (tezkor xotira) va SSD (doimiy xotira) o‘rtasidagi asosiy farqni qisqacha tushuntiring.",
    "acceptedAnswers": [
      "ram vaqtinchalik elektr ochsa ochadi ssd doimiy saqlaydi",
      "ram vaqtinchalik ssd doimiy"
    ],
    "requiresMentorReview": true,
    "explanation": "RAM ochiq dasturlarni tez bajarish uchun vaqtinchalik xotira bo‘lib, elektr o‘chganda tozalanadi; SSD esa fayl va dasturlarni elektr o‘chganda ham doimiy saqlaydi."
  },
  {
    "id": "ks1-q30",
    "topicId": "topic-1",
    "type": "open",
    "difficulty": "hard",
    "category": "practical",
    "text": "Elektr tokisiz ham ma’lumotni doimiy saqlaydigan, harakatlanuvchi qismlarsiz tezkor xotira qurilmasining 3 harfli qisqartmasini yozing.",
    "acceptedAnswers": [
      "SSD",
      "ssd"
    ],
    "requiresMentorReview": false,
    "explanation": "SSD (Solid State Drive) — qattiq jismli tezkor doimiy xotira qurilmasi."
  },
  {
    "id": "ks2-q1",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Operatsion tizim (OT) kompyuterda qaysi asosiy vazifani bajaradi?",
    "options": {
      "A": "Qurilmalar, dasturlar va foydalanuvchi o‘rtasida aloqani boshqaradi",
      "B": "Faqat matnli hujjatlarni rangli qilib chop etadi",
      "C": "Faqat internetdagi videolarni yuklab beradi",
      "D": "Kompyuterning elektr kuchlanishini ishlab chiqaradi"
    },
    "correctOption": "A",
    "explanation": "Operatsion tizim kompyuter resurslarini (CPU, RAM, disk) boshqaradi va foydalanuvchi uchun qulay interfeys yaratadi."
  },
  {
    "id": "ks2-q2",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Quyidagilardan qaysi biri mobil qurilmalar (smartfonlar) uchun mo‘ljallangan operatsion tizim?",
    "options": {
      "A": "Google Chrome",
      "B": "Adobe Photoshop",
      "C": "Android",
      "D": "Microsoft Word"
    },
    "correctOption": "C",
    "explanation": "Android va iOS smartfon hamda planshetlar uchun eng keng tarqalgan mobil operatsion tizimlardir."
  },
  {
    "id": "ks2-q3",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Apple kompaniyasining MacBook va iMac kompyuterlarida qaysi operatsion tizim ishlaydi?",
    "options": {
      "A": "Android",
      "B": "Ubuntu",
      "C": "macOS",
      "D": "Windows"
    },
    "correctOption": "C",
    "explanation": "Apple kompyuterlarida macOS, iPhone telefonlarida esa iOS operatsion tizimi o‘rnatilgan bo‘ladi."
  },
  {
    "id": "ks2-q4",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Windows ekranining pastki qismida joylashgan, ochiq dasturlar va soatni ko‘rsatuvchi panel qanday ataladi?",
    "options": {
      "A": "Fayl menejeri",
      "B": "Boshqaruv paneli",
      "C": "Qidiruv satri",
      "D": "Vazifalar paneli (Taskbar)"
    },
    "correctOption": "D",
    "explanation": "Vazifalar paneli (Taskbar) Start tugmasi, ochiq oynalar, til ko‘rsatkichi va tizim soatini o‘z ichiga oladi."
  },
  {
    "id": "ks2-q5",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Ochiq kodli (Open Source) va bepul tarqatiladigan mashhur operatsion tizim qaysi?",
    "options": {
      "A": "macOS",
      "B": "Linux",
      "C": "Windows 11",
      "D": "iOS"
    },
    "correctOption": "B",
    "explanation": "Linux ochiq kodli operatsion tizim bo‘lib, Ubuntu, Fedora, Debian kabi ko‘plab bepul turlariga ega."
  },
  {
    "id": "ks2-q6",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Windows da oynaning yuqori o‘ng burchagidagi 'X' tugmasi qaysi amalni bajaradi?",
    "options": {
      "A": "Oynani yopadi",
      "B": "Oynani kichraytirib panelga tushiradi",
      "C": "Oynani butun ekranga yoyadi",
      "D": "Kompyuterni o‘chiradi"
    },
    "correctOption": "A",
    "explanation": "Yuqori o‘ng burchakda: '—' yig‘ish (Minimize), '□' kattalashtirish (Maximize), 'X' esa oynani yopish (Close) tugmasidir."
  },
  {
    "id": "ks2-q7",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Windows da dasturni to‘g‘ri o‘chirish (Uninstall) uchun qayerdan foydalanish kerak?",
    "options": {
      "A": "Kompyuterni elektrdan uzib qo‘yish orqali",
      "B": "Faqat fon rasmini o‘zgartirish orqali",
      "C": "Ish stolidagi yorliqni savatchaga tashlash orqali",
      "D": "Sozlamalar -> Ilovalar (yoki Boshqaruv paneli)"
    },
    "correctOption": "D",
    "explanation": "Yorliqni (shortcut) o‘chirish dasturni o‘chirmaydi; to‘liq o‘chirish uchun Sozlamalar -> Ilovalar -> O‘chirish amali bajariladi."
  },
  {
    "id": "ks2-q8",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "easy",
    "category": "practical",
    "text": "Windows da kompyuter ekran yorug‘ligi, Wi-Fi va tilini o‘zgartirish uchun qayerga kiriladi?",
    "options": {
      "A": "Paint rasm chizish dasturiga",
      "B": "Savat (Recycle Bin) papkasiga",
      "C": "Kalkulyator ilovasiga",
      "D": "Sozlamalar (Settings) bo‘limiga"
    },
    "correctOption": "D",
    "explanation": "Windows Settings (Win + I) tizimning barcha asosiy sozlamalarini (tarmoq, ekran, til, ilovalar) boshqarish markazidir."
  },
  {
    "id": "ks2-q9",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi Windows tezkor tugmalaridan qaysi biri Sozlamalar (Settings) oynasini darhol ochadi?",
    "code": "1) Win + E  -> Fayl tadqiqotchisi (Explorer)\n2) Win + I  -> ???\n3) Win + L  -> Ekranni qulflash\n4) Win + D  -> Ish stolini ko‘rsatish",
    "options": {
      "A": "Vazifalar menejerini",
      "B": "Sozlamalar (Settings) oynasini",
      "C": "Kompyuterni qayta yuklashni",
      "D": "Brauzer tarixini"
    },
    "correctOption": "B",
    "explanation": "Win + I tugmalar birikmasi Windows Sozlamalar (Settings) oynasini tezkor ochadi.",
    "codeExplanation": "Win + E — Explorer, Win + L — Lock (qulflash), Win + D — Desktop."
  },
  {
    "id": "ks2-q10",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi vaziyatda qotib qolgan dasturni majburiy yopish uchun qaysi tizim oynasi ochiladi?",
    "code": "Tugmalar: Ctrl + Shift + Esc\nOyna: Protsessor, RAM bandligi va ochiq dasturlar ro‘yxati",
    "options": {
      "A": "Buyruqlar satri (Command Prompt)",
      "B": "Vazifalar menejeri (Task Manager)",
      "C": "Fayl tadqiqotchisi (File Explorer)",
      "D": "Boshqaruv paneli (Control Panel)"
    },
    "correctOption": "B",
    "explanation": "Ctrl + Shift + Esc to‘g‘ridan-to‘g‘ri Vazifalar menejerini (Task Manager) ochib, qotgan dasturni 'End task' bilan yopish imkonini beradi.",
    "codeExplanation": "Task Manager da CPU va RAM yuklamasini ham real vaqtda kuzatish mumkin."
  },
  {
    "id": "ks2-q11",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi operatsion tizimlar jadvalida 'Mobil OT' ustuniga qaysi juftlik to‘g‘ri keladi?",
    "code": "Kompyuter OT: Windows, macOS, Linux\nMobil OT:     [ ??? ]",
    "options": {
      "A": "Chrome va Firefox",
      "B": "Excel va PowerPoint",
      "C": "Android va iOS",
      "D": "Windows 10 va Ubuntu"
    },
    "correctOption": "C",
    "explanation": "Android va iOS mobil telefon hamda planshetlar uchun yaratilgan operatsion tizimlardir.",
    "codeExplanation": "Chrome va Firefox brauzerlar, Excel va PowerPoint esa ofis dasturlaridir."
  },
  {
    "id": "ks2-q12",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi kompyuterdan katta o‘yinni o‘chirish uchun ish stolidagi yorliqni (shortcut) o‘chirib tashladi. Bu usuldagi xato nima?",
    "code": "Amal: Desktop -> O‘yin yorlig‘i -> Delete\nNatija: Diskdagi bo‘sh joy o‘zgarmadi!",
    "options": {
      "A": "Faqat yorliq o‘chgan, dasturning asosiy fayllari diskda qolgan",
      "B": "Yorliq o‘chsa Windows ham o‘chib ketadi",
      "C": "Delete tugmasi ish stolida umuman ishlamaydi",
      "D": "O‘yinni o‘chirish uchun internetni o‘chirish shart"
    },
    "correctOption": "A",
    "explanation": "Yorliq (shortcut) faqat dasturga olib boruvchi havola; dasturni to‘liq o‘chirish uchun Sozlamalar -> Ilovalar -> Uninstall ishlatiladi.",
    "codeExplanation": "Yorliq belgisining pastki chap burchagida kichik strelka bo‘ladi."
  },
  {
    "id": "ks2-q13",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi Windows ga dastur o‘rnatish bosqichlarida qaysi qadam xavfli xato hisoblanadi?",
    "code": "1) Dasturni rasmiy saytdan yuklab olish\n2) Antivirus bilan tekshirish\n3) Noma’lum saytdan 'Crack' faylini yuklab o‘rnatish\n4) O‘rnatish ustasi (Wizard) ko‘rsatmalarini o‘qib tasdiqlash",
    "options": {
      "A": "2-qadam xavfli",
      "B": "3-qadam xavfli",
      "C": "4-qadam xavfli",
      "D": "1-qadam xavfli"
    },
    "correctOption": "B",
    "explanation": "Noma’lum saytlardan 'Crack' yoki buzilgan dasturlarni o‘rnatish kompyuterga virus va trojan yuqtirishning eng keng tarqalgan sababidir.",
    "codeExplanation": "Dasturlarni faqat rasmiy sayt yoki Microsoft Store dan o‘rnatish xavfsiz."
  },
  {
    "id": "ks2-q14",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "medium",
    "category": "terms",
    "text": "Windows operatsion tizimida yangi ulangan printer yoki videokarta to‘g‘ri ishlashi uchun qaysi maxsus dastur kerak bo‘ladi?",
    "options": {
      "A": "Brauzer",
      "B": "Arxivator",
      "C": "Musiqa pleyeri",
      "D": "Drayver (Driver)"
    },
    "correctOption": "D",
    "explanation": "Drayver — operatsion tizimga aniq bir apparat qurilmasini (printer, videokarta, ovoz kartasi) tanish va boshqarish imkonini beruvchi dastur."
  },
  {
    "id": "ks2-q15",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi tugmalar birikmasi ochiq oynalar o‘rtasida tez almashish uchun ishlatiladi. Qaysi biri to‘g‘ri?",
    "code": "Ochiq dasturlar: [Chrome] [Word] [Flowgorithm]\nMaqsad: Sichqonchasiz boshqa oynaga o‘tish",
    "options": {
      "A": "Shift + Del",
      "B": "Alt + Tab",
      "C": "Ctrl + S",
      "D": "Alt + F4"
    },
    "correctOption": "B",
    "explanation": "Alt + Tab barcha ochiq dasturlar ro‘yxatini ko‘rsatib, ular o‘rtasida tezkor almashish imkonini beradi.",
    "codeExplanation": "Alt + F4 faol oynani yopadi, Ctrl + S esa hujjatni saqlaydi."
  },
  {
    "id": "ks2-q16",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi Windows fayl kengaytmasiga ega fayl odatda nima vazifani bajaradi?",
    "code": "Fayl nomi: setup_chrome.exe",
    "options": {
      "A": "Faqat matnli ma’lumot saqlovchi fayl",
      "B": "Rasmli slayd taqdimoti fayli",
      "C": "Dasturni o‘rnatuvchi yoki ishga tushiruvchi fayl",
      "D": "Ovozli musiqa yozuvi fayli"
    },
    "correctOption": "C",
    "explanation": ".exe (executable) Windows da bajariladigan dastur yoki o‘rnatuvchi (installer) fayl kengaytmasidir.",
    "codeExplanation": "Noma’lum manbadan kelgan .exe fayllarni ishga tushirish xavfli bo‘lishi mumkin."
  },
  {
    "id": "ks2-q17",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Kompyuterni ishni tugatgach to‘g‘ridan-to‘g‘ri rozetkadan sug‘urib o‘chirish qanday muammoga olib kelishi mumkin?",
    "code": "Noto‘g‘ri amal: Rozetkani sug‘urish (Shut down qilmasdan)",
    "options": {
      "A": "Monitor o‘lchami kichrayib qolishi",
      "B": "Ochiq fayllar buzilishi va operatsion tizim xato berishi",
      "C": "Klaviatura tili o‘zgarib qolishi",
      "D": "Kompyuterning operativ xotirasi ko‘payib ketishi"
    },
    "correctOption": "B",
    "explanation": "To‘satdan elektr uzilganda diskka yozilayotgan fayllar va tizim fayllari shikastlanishi mumkin; har doim Start -> Shut down orqali o‘chirish kerak.",
    "codeExplanation": "Shut down barcha ochiq jarayonlarni xavfsiz yopib diskni saqlaydi."
  },
  {
    "id": "ks2-q18",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Kompyuterni vaqtincha tark etayotganda ochiq dasturlarni yopmasdan begonalardan himoyalash uchun qaysi tugmalar bosiladi?",
    "options": {
      "A": "F5 (Yangilash)",
      "B": "Alt + F4 (Yopish)",
      "C": "Win + L (Ekranni qulflash)",
      "D": "Ctrl + A (Hammasini belgilash)"
    },
    "correctOption": "C",
    "explanation": "Win + L ekranni darhol qulflaydi va qayta kirishda parol so‘raydi, ochiq hujjatlar esa saqlanib qoladi."
  },
  {
    "id": "ks2-q19",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Windows da bir vaqtda ikkita oynani (masalan, brauzer va Word) ekranning chap va o‘ng yarmiga joylashtirish qaysi tugmalar bilan qulay?",
    "options": {
      "A": "Ctrl + B",
      "B": "Shift + Space",
      "C": "Win + Chap/O‘ng strelka",
      "D": "Tab + Enter"
    },
    "correctOption": "C",
    "explanation": "Windows Snap funksiyasi (Win + Chap/O‘ng strelka) oynalarni ekran yarmiga aniq joylashtirib, ikki hujjat bilan birga ishlashni osonlashtiradi."
  },
  {
    "id": "ks2-q20",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "medium",
    "category": "theory",
    "text": "Windows da 'Uyqu' (Sleep) rejimi 'O‘chirish' (Shut down) dan nimasi bilan farq qiladi?",
    "options": {
      "A": "Ochiq dasturlar RAM da qoladi va kompyuter tez uyg‘onadi",
      "B": "Operatsion tizim qayta o‘rnatiladi",
      "C": "Barcha dasturlar yopilib fayllar o‘chib ketadi",
      "D": "Kompyuter internetdan abadiy uziladi"
    },
    "correctOption": "A",
    "explanation": "Sleep rejimida kompyuter kam quvvat sarflaydi, ochiq hujjatlar RAM da saqlanadi va klaviatura bosilganda bir necha soniyada ishga qaytadi."
  },
  {
    "id": "ks2-q21",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi Task Manager ko‘rsatkichlarida kompyuter sekinlashishiga qaysi resurs sabab bo‘lmoqda?",
    "code": "CPU: 14%\nMemory (RAM): 97%\nDisk: 5%\nNetwork: 1%",
    "options": {
      "A": "Protsessor 100% band bo‘lib qolgan",
      "B": "Internet tarmog‘i to‘lib ketgan",
      "C": "Qattiq disk ishdan chiqqan",
      "D": "Tezkor xotira (RAM) deyarli to‘lib qolgan"
    },
    "correctOption": "D",
    "explanation": "Memory (RAM) 97% band bo‘lgani uchun tizim sekinlashadi; ortiqcha dastur va brauzer oynalarini yopish kerak.",
    "codeExplanation": "CPU (14%) va Disk (5%) normal yuklamada ishlamoqda."
  },
  {
    "id": "ks2-q22",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi ikkita Windows boshqaruv vositasi haqida qaysi fikr to‘g‘ri?",
    "code": "1) Settings (Sozlamalar)\n2) Control Panel (Boshqaruv paneli)",
    "options": {
      "A": "Ikkalasi ham faqat internet ulanganda ishlaydi",
      "B": "Control Panel Windows 10/11 da umuman mavjud emas",
      "C": "Settings faqat o‘yinlar, Control Panel faqat musiqa uchun",
      "D": "Settings zamonaviy asosiy interfeys, Control Panel esa klassik chuqur sozlamalar"
    },
    "correctOption": "D",
    "explanation": "Windows 10/11 da ko‘pchilik sozlamalar zamonaviy Settings ga ko‘chirilgan, lekin ba’zi chuqur tizim sozlamalari Control Panel da ham saqlangan.",
    "codeExplanation": "Ikkalasi ham tizimni boshqarish uchun oflayn ishlaydi."
  },
  {
    "id": "ks2-q23",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "hard",
    "category": "bug_finding",
    "text": "Kompyuter yoqilganda avtomatik ravishda 15 ta keraksiz dastur ochilib, yonishni sekinlashtirmoqda. Buni qayerdan to‘g‘rilash kerak?",
    "code": "Muammo: Windows yonishi bilan Telegram, Steam, Skype va boshqa dasturlar ochilmoqda",
    "options": {
      "A": "Task Manager -> Startup apps bo‘limidan keraksizlarini Disable qilish",
      "B": "Barcha dasturlarning ish stolidagi yorliqlarini o‘chirish",
      "C": "Monitor kabellarini qayta ulash",
      "D": "Soat va sanani orqaga qaytarish"
    },
    "correctOption": "A",
    "explanation": "Startup apps (Avto-ishga tushish) bo‘limidan keraksiz dasturlarni o‘chirib qo‘yish Windows ning tez yonishini ta’minlaydi.",
    "codeExplanation": "Disable qilish dasturni o‘chirmaydi, faqat avtomatik ochilishini to‘xtatadi."
  },
  {
    "id": "ks2-q24",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Windows da faqat oddiy o‘quvchi hisobi (Standard User) bilan Administrator hisobi o‘rtasidagi asosiy farq nima?",
    "options": {
      "A": "Standard User kompyuterni umuman yoqa olmaydi",
      "B": "Administrator internetdan foydalana olmaydi",
      "C": "Standard User klaviaturadan matn tera olmaydi",
      "D": "Administrator tizim sozlamalarini o‘zgartira va dastur o‘rnata oladi"
    },
    "correctOption": "D",
    "explanation": "Xavfsizlik uchun o‘quvchilarga Standard User huquqi beriladi, tizim darajasidagi dastur o‘rnatish esa Administrator parolini talab qiladi."
  },
  {
    "id": "ks2-q25",
    "topicId": "topic-2",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Serverlar va bulutli kompyuterlarning katta qismida nega Linux operatsion tizimi keng qo‘llaniladi?",
    "options": {
      "A": "Bepul, barqaror, xavfsiz va kam resurs sarflagani uchun",
      "B": "Unda faqat bitta dastur ishlagani uchun",
      "C": "Faqat mobil telefonlarda o‘rnatilgani uchun",
      "D": "Unda internet umuman ishlamagani uchun"
    },
    "correctOption": "A",
    "explanation": "Linux ochiq kodli, yuqori barqarorlikka ega va serverlarda litsenziya to‘lovisiz ishlagani uchun eng ommabop server OT hisoblanadi."
  },
  {
    "id": "ks2-q26",
    "topicId": "topic-2",
    "type": "open",
    "difficulty": "easy",
    "category": "terms",
    "text": "Microsoft kompaniyasi tomonidan yaratilgan eng mashhur kompyuter operatsion tizimi nomini yozing.",
    "acceptedAnswers": [
      "Windows",
      "windows"
    ],
    "requiresMentorReview": false,
    "explanation": "Microsoft Windows dunyodagi shaxsiy kompyuterlarda eng keng tarqalgan operatsion tizimdir."
  },
  {
    "id": "ks2-q27",
    "topicId": "topic-2",
    "type": "open",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Windows da faol oynani yopish uchun ishlatiladigan tezkor tugmalar birikmasini yozing (masalan: Ctrl+C).",
    "code": "Maqsad: Joriy ochiq dastur oynasini tezkor yopish",
    "acceptedAnswers": [
      "Alt+F4",
      "alt+f4",
      "Alt + F4",
      "alt + f4"
    ],
    "requiresMentorReview": false,
    "explanation": "Alt + F4 joriy faol oynani yopadi, ish stolida bosilganda esa Windows ni o‘chirish oynasini ochadi.",
    "codeExplanation": "Alt va F4 tugmalari birgalikda bosiladi."
  },
  {
    "id": "ks2-q28",
    "topicId": "topic-2",
    "type": "open",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi operatsion tizimlar ro‘yxatidan operatsion tizim BO‘LMAGAN bitta dastur nomini yozing.",
    "code": "Ro‘yxat: Windows, Linux, Photoshop, macOS, Android",
    "acceptedAnswers": [
      "Photoshop",
      "photoshop"
    ],
    "requiresMentorReview": false,
    "explanation": "Photoshop — grafik tahrirlovchi amaliy dastur, operatsion tizim emas.",
    "codeExplanation": "Windows, Linux, macOS va Android operatsion tizimlardir."
  },
  {
    "id": "ks2-q29",
    "topicId": "topic-2",
    "type": "open",
    "difficulty": "medium",
    "category": "theory",
    "text": "Operatsion tizimning asosiy vazifasini qisqacha o‘z so‘zingiz bilan tushuntiring.",
    "acceptedAnswers": [
      "qurilmalar va dasturlarni boshqaradi foydalanuvchi bilan aloqa yaratadi"
    ],
    "requiresMentorReview": true,
    "explanation": "Operatsion tizim kompyuter qurilmalari (CPU, xotira, disk) va dasturlar ishini boshqaradi hamda foydalanuvchi uchun qulay ish muhitini ta’minlaydi."
  },
  {
    "id": "ks2-q30",
    "topicId": "topic-2",
    "type": "open",
    "difficulty": "hard",
    "category": "practical",
    "text": "Windows da Vazifalar menejerini (Task Manager) to‘g‘ridan-to‘g‘ri ochadigan 3 ta tugma birikmasini yozing.",
    "acceptedAnswers": [
      "Ctrl+Shift+Esc",
      "ctrl+shift+esc",
      "Ctrl + Shift + Esc"
    ],
    "requiresMentorReview": false,
    "explanation": "Ctrl + Shift + Esc birikmasi to‘g‘ridan-to‘g‘ri Task Manager oynasini ochadi."
  },
  {
    "id": "ks3-q1",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Axborotning eng kichik o‘lchov birligi nima deb ataladi?",
    "options": {
      "A": "Bayt",
      "B": "Megabayt",
      "C": "Kilobayt",
      "D": "Bit"
    },
    "correctOption": "D",
    "explanation": "Bit (0 yoki 1 qiymatni qabul qiluvchi birlik) axborotning eng kichik o‘lchov birligidir."
  },
  {
    "id": "ks3-q2",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "1 bayt nechta bitga teng?",
    "options": {
      "A": "4 bit",
      "B": "16 bit",
      "C": "1024 bit",
      "D": "8 bit"
    },
    "correctOption": "D",
    "explanation": "1 bayt aynan 8 bitdan iborat bo‘lib, odatda bitta oddiy belgini (harf yoki raqamni) kodlash uchun ishlatiladi."
  },
  {
    "id": "ks3-q3",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Quyidagi fayl kengaytmalaridan qaysi biri rasm (tasvir) faylini bildiradi?",
    "options": {
      "A": ".jpg",
      "B": ".docx",
      "C": ".mp3",
      "D": ".xlsx"
    },
    "correctOption": "A",
    "explanation": ".jpg, .png va .gif tasvir (rasm) fayllari; .mp3 — audio, .docx — Word hujjati, .xlsx — Excel jadvalidir."
  },
  {
    "id": "ks3-q4",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Windows da fayl yoki papkadan nusxa olish (Copy) uchun qaysi tezkor tugma ishlatiladi?",
    "options": {
      "A": "Ctrl + V",
      "B": "Ctrl + X",
      "C": "Ctrl + C",
      "D": "Ctrl + Z"
    },
    "correctOption": "C",
    "explanation": "Ctrl + C nusxa oladi, Ctrl + X qirqib oladi (ko‘chirish), Ctrl + V joylaydi, Ctrl + Z esa oxirgi amalni bekor qiladi."
  },
  {
    "id": "ks3-q5",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Fayl kengaytmasi (masalan, .pdf, .mp4) operatsion tizimga nimani bildiradi?",
    "options": {
      "A": "Faylning turi va uni qaysi dasturda ochish kerakligini",
      "B": "Foydalanuvchining internet parolini",
      "C": "Faylning qaysi sanada o‘chirilishini",
      "D": "Kompyuterning protsessor tezligini"
    },
    "correctOption": "A",
    "explanation": "Kengaytma nuqtadan keyin yoziladi va fayl formatini (matn, rasm, video, audio, arxiv) aniqlab beradi."
  },
  {
    "id": "ks3-q6",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Windows da belgilangan fayl yoki papkaning nomini o‘zgartirish (Rename) uchun qaysi funksional tugma bosiladi?",
    "options": {
      "A": "F12",
      "B": "F5",
      "C": "F1",
      "D": "F2"
    },
    "correctOption": "D",
    "explanation": "F2 tugmasi belgilangan fayl yoki papkaning nomini tezkor tahrirlash rejimini ochadi."
  },
  {
    "id": "ks3-q7",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Oddiy Delete tugmasi bilan o‘chirilgan fayl qayerga tushadi?",
    "options": {
      "A": "Savatga (Recycle Bin) va u yerdan tiklash mumkin",
      "B": "Avtomatik printerdan chiqariladi",
      "C": "Darhol internetga yuklanadi",
      "D": "Boshqa kompyuterga ko‘chib o‘tadi"
    },
    "correctOption": "A",
    "explanation": "Oddiy Delete faylni Savatga (Recycle Bin) yuboradi; u yerda 'Restore' bosib qayta tiklash mumkin."
  },
  {
    "id": "ks3-q8",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "easy",
    "category": "practical",
    "text": "Tasodifan o‘chirilgan yoki ko‘chirilgan faylni darhol ortga qaytarish uchun qaysi tugmalar bosiladi?",
    "options": {
      "A": "Ctrl + F",
      "B": "Ctrl + Z",
      "C": "Ctrl + N",
      "D": "Ctrl + P"
    },
    "correctOption": "B",
    "explanation": "Ctrl + Z (Undo) oxirgi bajarilgan amalni (masalan, tasodifiy ko‘chirish yoki nom o‘zgartirishni) bekor qiladi."
  },
  {
    "id": "ks3-q9",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi axborot o‘lchov birliklari o‘sish tartibida qaysi javobda to‘g‘ri berilgan?",
    "code": "Birliklar: GB, KB, Bit, TB, MB, Bayt",
    "options": {
      "A": "TB -> GB -> MB -> KB -> Bayt -> Bit",
      "B": "Bit -> Bayt -> KB -> MB -> GB -> TB",
      "C": "Bayt -> Bit -> KB -> GB -> MB -> TB",
      "D": "Bit -> KB -> Bayt -> MB -> TB -> GB"
    },
    "correctOption": "B",
    "explanation": "1 Bayt = 8 Bit; 1 KB = 1024 Bayt; 1 MB = 1024 KB; 1 GB = 1024 MB; 1 TB = 1024 GB.",
    "codeExplanation": "Har bir keyingi yirik birlik oldingisidan 1024 marta katta (Baytdan boshlab)."
  },
  {
    "id": "ks3-q10",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi hisoblash natijasi nechaga teng?",
    "code": "2 KB = ? Bayt\n(1 KB = 1024 Bayt)",
    "options": {
      "A": "4096 bayt",
      "B": "2000 bayt",
      "C": "1024 bayt",
      "D": "2048 bayt"
    },
    "correctOption": "D",
    "explanation": "2 * 1024 = 2048 bayt.",
    "codeExplanation": "Ikkilik sanoq tizimi asosida 1 KB = 2^10 = 1024 bayt."
  },
  {
    "id": "ks3-q11",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi fayllar ro‘yxatida nechta VIDEO fayl mavjud?",
    "code": "1) dars_1.mp4\n2) referat.docx\n3) rasm.png\n4) kino.avi\n5) qoshiq.mp3\n6) rolik.mkv",
    "options": {
      "A": "3 ta",
      "B": "2 ta",
      "C": "1 ta",
      "D": "4 ta"
    },
    "correctOption": "A",
    "explanation": ".mp4, .avi va .mkv — video fayl formatlari (jami 3 ta). .mp3 audio, .png rasm, .docx matn hujjatidir.",
    "codeExplanation": "Video formatlar: mp4, avi, mkv, mov, webm."
  },
  {
    "id": "ks3-q12",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Windows da quyidagi fayl nomlaridan qaysi biri TAQIQLANGAN belgi sababli saqlanmaydi?",
    "code": "A) hisobot_2026.docx\nB) 8-sinf dars.pdf\nC) natija:yakuniy.txt\nD) loyiha (1).pptx",
    "options": {
      "A": "D varianti",
      "B": "B varianti",
      "C": "C varianti",
      "D": "A varianti"
    },
    "correctOption": "C",
    "explanation": "Windows fayl va papka nomlarida \\ / : * ? \" < > | belgilarini ishlatish taqiqlangan; C da ikki nuqta (:) bor.",
    "codeExplanation": "Pastki chiziq (_), tire (-) va qavslar () dan foydalanishga ruxsat beriladi."
  },
  {
    "id": "ks3-q13",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi faylni boshqa papkaga ko‘chirmoqchi (eski joyida qolmasin) edi, lekin Ctrl+C va Ctrl+V bosdi. Natijada nima bo‘ldi?",
    "code": "Maqsad: Ko‘chirish (Move)\nBajarildi: Ctrl + C -> Ctrl + V",
    "options": {
      "A": "Fayl butunlay o‘chib ketdi",
      "B": "Fayl nusxalandi, eski joyida ham qolib ketdi (Ctrl+X kerak edi)",
      "C": "Fayl arxivga aylanib qoldi",
      "D": "Fayl nomi raqamga o‘zgarib qoldi"
    },
    "correctOption": "B",
    "explanation": "Ctrl + C nusxa oladi (ikkala joyda qoladi); ko‘chirish (Move) uchun Ctrl + X (Cut) va Ctrl + V (Paste) ishlatiladi.",
    "codeExplanation": "Cut + Paste faylni asl joyidan olib yangi papkaga o‘tkazadi."
  },
  {
    "id": "ks3-q14",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "medium",
    "category": "terms",
    "text": ".zip va .rar kengaytmali fayllar qaysi turdagi fayllarga kiradi?",
    "options": {
      "A": "Tizim shriftlariga",
      "B": "Ovozli yozuvlarga",
      "C": "Siqilgan arxiv fayllariga",
      "D": "Elektron jadvallarga"
    },
    "correctOption": "C",
    "explanation": ".zip va .rar bir nechta fayl va papkalarni bitta faylga jamlab hajmini kichraytiruvchi arxiv formatlaridir."
  },
  {
    "id": "ks3-q15",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "4 GB hajmli fleshkaga har biri 512 MB bo‘lgan nechta video fayl sig‘adi (1 GB = 1024 MB)?",
    "code": "Fleshka: 4 GB\n1 ta video: 512 MB",
    "options": {
      "A": "16 ta",
      "B": "2 ta",
      "C": "4 ta",
      "D": "8 ta"
    },
    "correctOption": "D",
    "explanation": "4 GB = 4 * 1024 = 4096 MB. 4096 / 512 = 8 ta video fayl.",
    "codeExplanation": "1 GB ga 2 ta 512 MB lik fayl sig‘adi, demak 4 GB ga 4 * 2 = 8 ta."
  },
  {
    "id": "ks3-q16",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi to‘liq fayl manzilidan (Path) papka nomini va fayl nomini aniqlang.",
    "code": "D:\\8-sinf\\Informatika\\test_1.pdf",
    "options": {
      "A": "Disk E, papka 8-sinf, fayl Informatika",
      "B": "Disk D, papka pdf, fayl 8-sinf",
      "C": "Disk C, papka test_1, fayl Informatika.pdf",
      "D": "Disk D, papka Informatika, fayl test_1.pdf"
    },
    "correctOption": "D",
    "explanation": "Fayl D diskidagi '8-sinf' papkasi ichidagi 'Informatika' papkasida joylashgan, nomi 'test_1.pdf'.",
    "codeExplanation": "Windows da papka darajalari teskari qiya chiziq (\\) bilan ajratiladi."
  },
  {
    "id": "ks3-q17",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi bitta papka ichida ikkita bir xil nomli va bir xil kengaytmali 'dars.docx' faylini saqlamoqchi bo‘ldi. Nima sodir bo‘ladi?",
    "code": "Papka: D:\\Hujjatlar\\\nMavjud: dars.docx\nYangi:  dars.docx",
    "options": {
      "A": "Windows bir xil nomli faylni almashtirish yoki nomini o‘zgartirishni so‘raydi",
      "B": "Ikkalasi ham bir xil nom bilan yonma-yon saqlanadi",
      "C": "Ikkala fayl avtomatik birlashib video bo‘lib qoladi",
      "D": "Kompyuter darhol o‘chib qoladi"
    },
    "correctOption": "A",
    "explanation": "Bitta papka ichida aynan bir xil nom va kengaytmali ikkita fayl bo‘lishi mumkin emas; Windows almashtirish (Replace) yoki qayta nomlashni taklif qiladi.",
    "codeExplanation": "Boshqa papkada yoki boshqa kengaytmada (dars.pdf) saqlash mumkin."
  },
  {
    "id": "ks3-q18",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Windows File Explorer da yangi papka yaratishning eng tezkor tugmalar birikmasi qaysi?",
    "options": {
      "A": "Win + R",
      "B": "Alt + Enter",
      "C": "Ctrl + Shift + N",
      "D": "Ctrl + Alt + Delete"
    },
    "correctOption": "C",
    "explanation": "Ctrl + Shift + N joriy ochiq papka ichida darhol 'New folder' yaratadi."
  },
  {
    "id": "ks3-q19",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Faylni Savatga (Recycle Bin) tushirmasdan, darhol va butunlay o‘chirish qaysi tugmalar bilan bajariladi?",
    "options": {
      "A": "Tab + Delete",
      "B": "Alt + Delete",
      "C": "Ctrl + Delete",
      "D": "Shift + Delete"
    },
    "correctOption": "D",
    "explanation": "Shift + Delete faylni Savatni chetlab o‘tib butunlay o‘chiradi, shuning uchun uni ehtiyotkorlik bilan ishlatish kerak."
  },
  {
    "id": "ks3-q20",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "medium",
    "category": "theory",
    "text": "Fayllarni papka ichida eng yangi yaratilganidan eng eskisiga qarab ko‘rish uchun qaysi tartiblash (Sort by) tanlanadi?",
    "options": {
      "A": "Turi bo‘yicha (Type)",
      "B": "Sana bo‘yicha (Date modified)",
      "C": "Hajm bo‘yicha (Size)",
      "D": "Nom bo‘yicha (Name)"
    },
    "correctOption": "B",
    "explanation": "Date modified bo‘yicha kamayish tartibida saralash eng oxirgi o‘zgartirilgan fayllarni eng yuqoriga chiqaradi."
  },
  {
    "id": "ks3-q21",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "ASCII kodlashda 1 ta belgi 1 bayt joy oladi. 'INFORMATIKA' so‘zi (11 ta harf) nechta BIT joy egallaydi?",
    "code": "So‘z: INFORMATIKA (11 belgi)\n1 belgi = 1 bayt = 8 bit",
    "options": {
      "A": "11 bit",
      "B": "88 bit",
      "C": "110 bit",
      "D": "44 bit"
    },
    "correctOption": "B",
    "explanation": "11 belgi * 8 bit = 88 bit.",
    "codeExplanation": "11 baytni bitga aylantirish uchun 8 ga ko‘paytiriladi."
  },
  {
    "id": "ks3-q22",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "0.5 GB necha MB ga teng (1 GB = 1024 MB)?",
    "code": "0.5 GB = ? MB",
    "options": {
      "A": "1024 MB",
      "B": "500 MB",
      "C": "512 MB",
      "D": "256 MB"
    },
    "correctOption": "C",
    "explanation": "0.5 * 1024 = 512 MB.",
    "codeExplanation": "Yarim gigabayt aynan 512 megabaytga teng."
  },
  {
    "id": "ks3-q23",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "hard",
    "category": "bug_finding",
    "text": "O‘quvchi 'rasm.jpg' faylining nomini qo‘lda 'rasm.mp3' qilib o‘zgartirdi. Fayl musiqaga aylanib qoladimi?",
    "code": "F2 -> rasm.jpg  ==>  rasm.mp3",
    "options": {
      "A": "Yo‘q, ichki mazmuni rasm bo‘lib qoladi va musiqa pleyerida ochilmaydi",
      "B": "Yo‘q, lekin fayl Word hujjatiga aylanadi",
      "C": "Ha, fayl hajmi 10 barobar kamayadi",
      "D": "Ha, Windows rasmni avtomatik qo‘shiqqa aylantiradi"
    },
    "correctOption": "A",
    "explanation": "Kengaytmani shunchaki qayta nomlash faylning ichki formatini o‘zgartirmaydi; haqiqiy format o‘zgartirish uchun konvertor kerak.",
    "codeExplanation": "Noto‘g‘ri kengaytma qo‘yilsa, tegishli dastur faylni o‘qiy olmay xato beradi."
  },
  {
    "id": "ks3-q24",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Papka ichidan ketma-ket bo‘lmagan 3 ta alohida faylni (masalan, 1-chi, 4-chi va 7-chi) birga belgilash uchun qaysi tugmani bosib turish kerak?",
    "options": {
      "A": "Alt tugmasini",
      "B": "Shift tugmasini",
      "C": "Ctrl tugmasini",
      "D": "Esc tugmasini"
    },
    "correctOption": "C",
    "explanation": "Ctrl tugmasini bosib turib har bir kerakli faylni alohida tanlash mumkin; Shift esa ketma-ket oraliqni belgilaydi."
  },
  {
    "id": "ks3-q25",
    "topicId": "topic-3",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "2 TB hajmli tashqi qattiq disk nechta GB ga teng?",
    "options": {
      "A": "4096 GB",
      "B": "2048 GB",
      "C": "1024 GB",
      "D": "512 GB"
    },
    "correctOption": "B",
    "explanation": "1 TB = 1024 GB, demak 2 TB = 2 * 1024 = 2048 GB."
  },
  {
    "id": "ks3-q26",
    "topicId": "topic-3",
    "type": "open",
    "difficulty": "easy",
    "category": "terms",
    "text": "1 Kilobayt (KB) nechta baytga teng? Faqat sonni yozing.",
    "acceptedAnswers": [
      "1024"
    ],
    "requiresMentorReview": false,
    "explanation": "1 KB = 1024 bayt."
  },
  {
    "id": "ks3-q27",
    "topicId": "topic-3",
    "type": "open",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi tezkor tugmalar ro‘yxatida 'Joylashtirish (Paste)' amalini bajaruvchi birikmani yozing.",
    "code": "Ctrl+C (Nusxalash), Ctrl+X (Qirqish), ??? (Joylashtirish)",
    "acceptedAnswers": [
      "Ctrl+V",
      "ctrl+v",
      "Ctrl + V",
      "ctrl + v"
    ],
    "requiresMentorReview": false,
    "explanation": "Ctrl + V buferdagi nusxalangan yoki qirqilgan faylni yangi joyga joylashtiradi.",
    "codeExplanation": "Copy -> Ctrl+C, Cut -> Ctrl+X, Paste -> Ctrl+V."
  },
  {
    "id": "ks3-q28",
    "topicId": "topic-3",
    "type": "open",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi fayl nomidagi Windows tomonidan TAQIQLANGAN bitta belgini yozing.",
    "code": "Fayl nomi: dars_jadvali?.docx",
    "acceptedAnswers": [
      "?"
    ],
    "requiresMentorReview": false,
    "explanation": "So‘roq belgisi (?) Windows da fayl nomida ishlatilishi mumkin bo‘lmagan belgilardan biridir.",
    "codeExplanation": "Taqiqlangan belgilar: \\ / : * ? \" < > |"
  },
  {
    "id": "ks3-q29",
    "topicId": "topic-3",
    "type": "open",
    "difficulty": "medium",
    "category": "theory",
    "text": "Ctrl + C (nusxalash) va Ctrl + X (ko‘chirish/qirqish) amallari o‘rtasidagi farqni qisqacha yozing.",
    "acceptedAnswers": [
      "ctrl c nusxa oladi eski joyda qoladi ctrl x kochiradi eski joydan ketadi"
    ],
    "requiresMentorReview": true,
    "explanation": "Ctrl + C faylning nusxasini oladi va asl fayl eski joyida qoladi; Ctrl + X esa faylni eski joyidan qirqib yangi manzilga ko‘chiradi."
  },
  {
    "id": "ks3-q30",
    "topicId": "topic-3",
    "type": "open",
    "difficulty": "hard",
    "category": "practical",
    "text": "3 bayt nechta bitga teng? Faqat sonni yozing.",
    "acceptedAnswers": [
      "24"
    ],
    "requiresMentorReview": false,
    "explanation": "1 bayt = 8 bit, demak 3 * 8 = 24 bit."
  },
  {
    "id": "ks4-q1",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Shaxsiy kompyuterning 4 ta asosiy qurilmasi qaysi javobda to‘liq ko‘rsatilgan?",
    "options": {
      "A": "Fleshka, veb-kamera, mikrofon, quloqchin",
      "B": "Router, modem, televizor, printer",
      "C": "Printer, skaner, proyektor, kolonka",
      "D": "Tizim bloki, monitor, klaviatura, sichqoncha"
    },
    "correctOption": "D",
    "explanation": "Tizim bloki, monitor, klaviatura va sichqoncha shaxsiy kompyuterning asosiy majmuasini tashkil etadi."
  },
  {
    "id": "ks4-q2",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Tizim bloki ichidagi barcha qismlarni (CPU, RAM, SSD) o‘zaro bog‘lab turuvchi asosiy plata nima deb ataladi?",
    "options": {
      "A": "Ovoz kartasi",
      "B": "Sovutish kuleri",
      "C": "Ona plata (Motherboard)",
      "D": "Quvvat bloki"
    },
    "correctOption": "C",
    "explanation": "Ona plata (Motherboard) kompyuterning barcha ichki va tashqi qurilmalarini yagona tizimga birlashtiradi."
  },
  {
    "id": "ks4-q3",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Elektron hujjat va rasmlarni qog‘ozga chop etuvchi qo‘shimcha qurilma qaysi?",
    "options": {
      "A": "Printer",
      "B": "Mikrofon",
      "C": "Skaner",
      "D": "Veb-kamera"
    },
    "correctOption": "A",
    "explanation": "Printer kompyuterdagi matn va tasvirlarni qog‘ozga chiqarish qurilmasidir."
  },
  {
    "id": "ks4-q4",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Sinfxona devoriga yoki katta ekranga kompyuter tasvirini kattalashtirib tushiruvchi qurilma qaysi?",
    "options": {
      "A": "Skaner",
      "B": "Proyektor",
      "C": "Plotter",
      "D": "Modem"
    },
    "correctOption": "B",
    "explanation": "Proyektor taqdimot va dars materiallarini katta ekranga chiqarib beruvchi qurilmadir."
  },
  {
    "id": "ks4-q5",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Onlayn dars va video qo‘ng‘iroqlarda tasvirni uzatish uchun qaysi qo‘shimcha qurilma kerak?",
    "options": {
      "A": "Kolonka",
      "B": "Qattiq disk",
      "C": "Printer",
      "D": "Veb-kamera"
    },
    "correctOption": "D",
    "explanation": "Veb-kamera jonli video tasvirni kompyuterga kirituvchi qurilmadir."
  },
  {
    "id": "ks4-q6",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Tizim blokidagi barcha ichki qismlarni kerakli elektr toki bilan ta’minlovchi qism qaysi?",
    "options": {
      "A": "Optik disk (DVD)",
      "B": "Tezkor xotira (RAM)",
      "C": "Videokarta (GPU)",
      "D": "Quvvat bloki (PSU)"
    },
    "correctOption": "D",
    "explanation": "Quvvat bloki (Power Supply Unit) tarmoqdan keladigan 220V tokni ona plata va boshqa qismlarga mos kuchlanishga aylantiradi."
  },
  {
    "id": "ks4-q7",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Zamonaviy fleshka, sichqoncha va klaviaturalarni kompyuterga ulashda eng ko‘p ishlatiladigan port qaysi?",
    "options": {
      "A": "LPT porti",
      "B": "USB porti",
      "C": "VGA porti",
      "D": "PS/2 porti"
    },
    "correctOption": "B",
    "explanation": "USB (Universal Serial Bus) ko‘pchilik tashqi qurilmalarni tez va qulay ulash uchun standart interfeysdir."
  },
  {
    "id": "ks4-q8",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "easy",
    "category": "practical",
    "text": "Fleshkani kompyuterdan sug‘urib olishdan oldin qaysi xavfsiz amalni bajarish tavsiya etiladi?",
    "options": {
      "A": "Klaviaturani tizim blokidan uzish",
      "B": "'Safely Remove Hardware' (Xavfsiz chiqarish) tugmasini bosish",
      "C": "Fayl nusxalanayotgan paytda tez sug‘urib olish",
      "D": "Kompyuter monitorini o‘chirib qo‘yish"
    },
    "correctOption": "B",
    "explanation": "Xavfsiz chiqarish barcha yozish jarayonlari tugaganini kafolatlab, fleshkadagi fayllar buzilishining oldini oladi."
  },
  {
    "id": "ks4-q9",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi portlar va ulanadigan qurilmalar mosligida qaysi juftlik to‘g‘ri?",
    "code": "1) HDMI  -> Monitor / Proyektor\n2) RJ-45 -> Internet kabeli (LAN)\n3) 3.5mm -> Quloqchin / Kolonka\n4) USB-C -> Zamonaviy qurilmalar va zaryadlash",
    "options": {
      "A": "1, 2, 3 va 4-juftliklarning barchasi mos",
      "B": "Faqat 2-juftlik to‘g‘ri",
      "C": "Faqat 1-juftlik to‘g‘ri",
      "D": "Faqat 3-juftlik to‘g‘ri"
    },
    "correctOption": "A",
    "explanation": "HDMI video/audio, RJ-45 tarmoq kabeli, 3.5mm audio, USB-C esa universal ma’lumot va quvvat portidir.",
    "codeExplanation": "Har bir port o‘ziga xos shaklga ega bo‘lib, noto‘g‘ri joyga ulashning oldini oladi."
  },
  {
    "id": "ks4-q10",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi ko‘p funksiyali qurilma (MFU / 3-in-1) qaysi uchta vazifani bajaradi?",
    "code": "Qurilma: HP LaserJet MFP (3-in-1)",
    "options": {
      "A": "O‘yin o‘ynash, kod yozish va fayl siqish",
      "B": "Ovoz yozish, video montaj va internet tarqatish",
      "C": "Chop etish, skanerlash va nusxa ko‘chirish",
      "D": "Hisoblash, sovutish va elektr saqlash"
    },
    "correctOption": "C",
    "explanation": "MFP (Multi-Function Printer) bitta korpusda printer, skaner va kserokopiya vazifalarini birlashtiradi.",
    "codeExplanation": "Ofis va maktablarda joyni tejash uchun keng qo‘llaniladi."
  },
  {
    "id": "ks4-q11",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi ikkita printer turi o‘rtasidagi asosiy farq nimada?",
    "code": "1) Lazerli printer (Toner)\n2) Siyohli printer (Kartrij)",
    "options": {
      "A": "Siyohli printer elektrsiz ishlaydi",
      "B": "Lazerli printer quruq kukun (toner), siyohli esa suyuq siyoh ishlatadi",
      "C": "Lazerli printer faqat rasm, siyohli esa faqat matn chiqaradi",
      "D": "Lazerli printer qog‘ozsiz chop etadi"
    },
    "correctOption": "B",
    "explanation": "Lazerli printerlar tez va tejamkor (quruq toner bilan), siyohli printerlar esa rangli fotolarni sifatli chiqarishda qulay.",
    "codeExplanation": "Siyohli printer uzoq ishlatilmasa siyohi qurib qolishi mumkin."
  },
  {
    "id": "ks4-q12",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi monitorni tizim blokiga uladi, lekin ekranda 'No Signal' yozuvi chiqmoqda. Qaysi tekshiruv eng birinchi qilinishi kerak?",
    "code": "Holat: Tizim bloki yongan, Monitor yongan -> 'No Signal'",
    "options": {
      "A": "Kolonka ovozini balandlatish",
      "B": "Printer qog‘ozini almashtirish",
      "C": "Klaviaturani boshqa USB portga o‘tkazish",
      "D": "HDMI/VGA kabeli videokarta portiga to‘g‘ri ulanganini tekshirish"
    },
    "correctOption": "D",
    "explanation": "'No Signal' monitor tizim blokidan tasvir signali olmayotganini bildiradi; HDMI/VGA/DisplayPort kabeli va ulanish joyi tekshiriladi.",
    "codeExplanation": "Diskret videokarta bor kompyuterda kabel ona plataga emas, videokartaga ulanishi shart."
  },
  {
    "id": "ks4-q13",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi kompyuterdan foydalanish xavfsizlik qoidalaridan qaysi biri NOTO‘G‘RI yozilgan?",
    "code": "1) Kompyuter yonida suyuqlik (suv, choy) saqlamaslik\n2) Tizim bloki shamollatish teshiklarini yopmaslik\n3) Tizim bloki yoqilgan holda ichki qismlarini qo‘l bilan almashtirish\n4) Elektr kuchlanishidan himoya uchun UPS/stabilizator ishlatish",
    "options": {
      "A": "3-qoida noto‘g‘ri",
      "B": "4-qoida noto‘g‘ri",
      "C": "1-qoida noto‘g‘ri",
      "D": "2-qoida noto‘g‘ri"
    },
    "correctOption": "A",
    "explanation": "Ichki qismlarni (RAM, SSD, GPU) faqat kompyuter to‘liq o‘chirilgan va elektrdan uzilgan holda almashtirish shart.",
    "codeExplanation": "Yoqilgan holatda qisqa tutashuv va elektr toki urishi xavfi bor."
  },
  {
    "id": "ks4-q14",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "medium",
    "category": "terms",
    "text": "Elektr tokining to‘satdan o‘chib qolishidan kompyuterni himoyalovchi zaxira batareyali qurilma nima deb ataladi?",
    "options": {
      "A": "Wi-Fi Router",
      "B": "HDD Box",
      "C": "UPS (Uzluksiz quvvat manbai)",
      "D": "USB Hub"
    },
    "correctOption": "C",
    "explanation": "UPS (Uninterruptible Power Supply) elektr o‘chganda kompyuterni 5–15 daqiqa ushlab turib, hujjatlarni saqlab xavfsiz o‘chirishga imkon beradi."
  },
  {
    "id": "ks4-q15",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi monitor ko‘rsatkichlarida '1920x1080' nimani bildiradi?",
    "code": "Monitor: 24 inch, IPS, 1920x1080 (Full HD), 75 Hz",
    "options": {
      "A": "Monitor ishlab chiqarilgan yili",
      "B": "Ekranning piksellardagi aniqligi (Resolution)",
      "C": "Monitorning elektr sarfi",
      "D": "Monitorning gramm hisobidagi og‘irligi"
    },
    "correctOption": "B",
    "explanation": "1920x1080 (Full HD) gorizontaliga 1920 ta, vertikaliga 1080 ta piksel borligini bildiradi; 75 Hz esa yangilanish chastotasi.",
    "codeExplanation": "Piksellar soni qancha ko‘p bo‘lsa, tasvir shuncha tiniq ko‘rinadi."
  },
  {
    "id": "ks4-q16",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi USB turlaridan qaysi biri ma’lumotni eng yuqori tezlikda uzatadi?",
    "code": "USB 2.0 (qora port)  -> 480 Mbps\nUSB 3.0 (ko‘k port)  -> 5 Gbps\nUSB 3.2 / USB-C      -> 10–20 Gbps",
    "options": {
      "A": "Hammasi bir xil tezlikda",
      "B": "USB 2.0",
      "C": "USB 3.0",
      "D": "USB 3.2 / USB-C"
    },
    "correctOption": "D",
    "explanation": "USB 3.2 / USB-C 10–20 Gbps gacha tezlik berib, USB 2.0 dan o‘nlab marta tezroq ma’lumot uzatadi.",
    "codeExplanation": "Ko‘k rangli portlar odatda USB 3.0 ekanligini bildiradi."
  },
  {
    "id": "ks4-q17",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Noutbukni yumshoq yostiq yoki ko‘rpa ustiga qo‘yib uzoq ishlash qanday texnik muammoga sabab bo‘ladi?",
    "code": "Holat: Noutbuk yumshoq yostiq ustida -> Ventilyator shovqini oshdi",
    "options": {
      "A": "Batareya hajmi ikki barobar oshadi",
      "B": "Wi-Fi signali butunlay yo‘qoladi",
      "C": "Pastki sovutish teshiklari yopilib, protsessor qizib ketadi",
      "D": "Ekran ranglari qora-oq bo‘lib qoladi"
    },
    "correctOption": "C",
    "explanation": "Noutbuk ostidagi havo kirish teshiklari yopilib qolsa, issiqlik chiqa olmaydi va qizish (overheating) tufayli kompyuter sekinlashadi yoki o‘chadi.",
    "codeExplanation": "Noutbukni doim qattiq va tekis yuzada ishlatish kerak."
  },
  {
    "id": "ks4-q18",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Katta hajmli arxitektura chizmalari va A1 formatdagi plakatlarni chop etish uchun qaysi qurilma ishlatiladi?",
    "options": {
      "A": "Skaner",
      "B": "Veb-kamera",
      "C": "Mikrofon",
      "D": "Plotter"
    },
    "correctOption": "D",
    "explanation": "Plotter katta formatli chizmalar, xaritalar va bannerlarni yuqori aniqlikda chop etuvchi maxsus qurilmadir."
  },
  {
    "id": "ks4-q19",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Simsiz (Bluetooth) sichqoncha va quloqchinni noutbukka ulash uchun nima yoqilgan bo‘lishi kerak?",
    "options": {
      "A": "Bluetooth moduli",
      "B": "Klaviatura Caps Lock",
      "C": "Printer navbati",
      "D": "Samolyot rejimi"
    },
    "correctOption": "A",
    "explanation": "Bluetooth qurilmalari qisqa masofada simsiz ulanish uchun kompyuterning Bluetooth moduli yoqilgan va juftlangan (Paired) bo‘lishi kerak."
  },
  {
    "id": "ks4-q20",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "medium",
    "category": "theory",
    "text": "Sichqonchaning DPI (Dots Per Inch) ko‘rsatkichi nimani anglatadi?",
    "options": {
      "A": "Sichqoncha tugmalari sonini",
      "B": "Batareya og‘irligini",
      "C": "Kursorning harakat sezgirligi va aniqligini",
      "D": "Sichqoncha simining uzunligini"
    },
    "correctOption": "C",
    "explanation": "DPI qancha yuqori bo‘lsa, sichqonchani ozgina siljitganda kursor ekranda shuncha tez va aniq harakatlanadi."
  },
  {
    "id": "ks4-q21",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi ikkita tasvir kabelidan qaysi biri ham yuqori sifatli video, ham OVOZ signalini bitta simda uzata oladi?",
    "code": "1) VGA (ko‘k, 15 pinli analog)\n2) HDMI (raqamli)",
    "options": {
      "A": "Ikkalasi ham faqat ovoz uzatadi",
      "B": "Faqat VGA",
      "C": "HDMI",
      "D": "Hech biri video uzatmaydi"
    },
    "correctOption": "C",
    "explanation": "VGA eski analog standart bo‘lib faqat video uzatadi; HDMI esa raqamli bo‘lib bitta kabelda ham Full HD/4K video, ham ovoz uzatadi.",
    "codeExplanation": "Zamonaviy proyektor va monitorlarda HDMI yoki DisplayPort ishlatiladi."
  },
  {
    "id": "ks4-q22",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi tizim bloki qismlaridan qaysi biri ichida ma’lumot SAQLANMAYDI?",
    "code": "1) NVMe SSD\n2) DDR4 RAM\n3) BIOS ROM\n4) Quvvat bloki (PSU)",
    "options": {
      "A": "DDR4 RAM",
      "B": "Quvvat bloki (PSU)",
      "C": "BIOS ROM",
      "D": "NVMe SSD"
    },
    "correctOption": "B",
    "explanation": "Quvvat bloki (PSU) faqat elektr energiyasini taqsimlaydi, unda ma’lumot saqlovchi xotira yo‘q.",
    "codeExplanation": "SSD, RAM va ROM har xil turdagi xotira qurilmalaridir."
  },
  {
    "id": "ks4-q23",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "hard",
    "category": "bug_finding",
    "text": "Yangi printer USB orqali ulandi, lekin Word da 'Chop etish' bosilganda printer ro‘yxatda ko‘rinmayapti. Eng ehtimoliy sabab nima?",
    "code": "Holat: Printer yoqilgan, USB ulangan -> Ro‘yxatda yo‘q",
    "options": {
      "A": "Printer drayveri o‘rnatilmagan yoki USB kabeli bo‘sh ulangan",
      "B": "Monitor yorug‘ligi juda past",
      "C": "Kompyuterda o‘yin o‘rnatilmagan",
      "D": "Sichqoncha batareyasi tugagan"
    },
    "correctOption": "A",
    "explanation": "Operatsion tizim printerni tanishi uchun uning rasmiy drayveri o‘rnatilgan va USB/tarmoq aloqasi soz bo‘lishi shart.",
    "codeExplanation": "Settings -> Bluetooth & devices -> Printers & scanners orqali tekshiriladi."
  },
  {
    "id": "ks4-q24",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Grafik dizaynerlar kompyuterda qo‘l bilan aniq rasm chizish uchun qaysi maxsus kiritish qurilmasidan foydalanadi?",
    "options": {
      "A": "Grafik planshet va stilus (pen)",
      "B": "Tarmoq kommutatori",
      "C": "Lazerli printer",
      "D": "Optik disk yurituvchi"
    },
    "correctOption": "A",
    "explanation": "Grafik planshet stilus bosim kuchini sezib, qog‘ozdagidek aniq raqamli chizish imkonini beradi."
  },
  {
    "id": "ks4-q25",
    "topicId": "topic-4",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Kompyuter bilan uzoq ishlaganda ko‘zni charchatmaslik uchun monitor ko‘zdan qancha masofada turishi tavsiya etiladi?",
    "options": {
      "A": "5 sm",
      "B": "10–15 sm",
      "C": "2–3 metr",
      "D": "50–70 sm (taxminan bir qo‘l uzunligi)"
    },
    "correctOption": "D",
    "explanation": "Ergonomika qoidasiga ko‘ra, monitor ko‘zdan 50–70 sm uzoqlikda va yuqori qismi ko‘z darajasida bo‘lishi kerak."
  },
  {
    "id": "ks4-q26",
    "topicId": "topic-4",
    "type": "open",
    "difficulty": "easy",
    "category": "terms",
    "text": "Qog‘ozdagi hujjat yoki fotosuratni raqamli ko‘rinishda kompyuterga o‘tkazuvchi qurilma nomini yozing.",
    "acceptedAnswers": [
      "Skaner",
      "skaner",
      "Scanner",
      "scanner"
    ],
    "requiresMentorReview": false,
    "explanation": "Skaner bosma matn va rasmlarni raqamli fayl ko‘rinishida kompyuterga kiritadi."
  },
  {
    "id": "ks4-q27",
    "topicId": "topic-4",
    "type": "open",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi portlardan monitor va proyektorga video hamda ovozni birga uzatuvchi 4 harfli port nomini yozing.",
    "code": "Portlar: USB, HDMI, RJ-45, VGA",
    "acceptedAnswers": [
      "HDMI",
      "hdmi"
    ],
    "requiresMentorReview": false,
    "explanation": "HDMI (High-Definition Multimedia Interface) yuqori sifatli tasvir va ovozni bitta kabelda uzatadi.",
    "codeExplanation": "VGA faqat video, RJ-45 esa internet kabeli uchundir."
  },
  {
    "id": "ks4-q28",
    "topicId": "topic-4",
    "type": "open",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi tizim bloki ichki qismlari ro‘yxatidan TASHQI qurilma bo‘lgan bitta so‘zni topib yozing.",
    "code": "Ichki qismlar: Protsessor, Ona plata, Proyektor, RAM, SSD",
    "acceptedAnswers": [
      "Proyektor",
      "proyektor"
    ],
    "requiresMentorReview": false,
    "explanation": "Proyektor tizim bloki ichida emas, balki unga tashqaridan ulanadigan qo‘shimcha chiqarish qurilmasidir.",
    "codeExplanation": "Protsessor, ona plata, RAM va SSD tizim bloki ichida joylashadi."
  },
  {
    "id": "ks4-q29",
    "topicId": "topic-4",
    "type": "open",
    "difficulty": "medium",
    "category": "theory",
    "text": "Ona plata (Motherboard) kompyuterda qanday vazifani bajarishini qisqacha tushuntiring.",
    "acceptedAnswers": [
      "barcha ichki va tashqi qurilmalarni ozaro boglaydi va malumot almashishini taminlaydi"
    ],
    "requiresMentorReview": true,
    "explanation": "Ona plata protsessor, RAM, xotira qurilmalari va tashqi portlarni yagona elektron tizimga birlashtirib, ular o‘rtasida ma’lumot va quvvat almashinuvini ta’minlaydi."
  },
  {
    "id": "ks4-q30",
    "topicId": "topic-4",
    "type": "open",
    "difficulty": "hard",
    "category": "practical",
    "text": "Elektr toki to‘satdan o‘chganda kompyuterni vaqtincha ishlatib turuvchi uzluksiz quvvat manbaining 3 harfli qisqartmasini yozing.",
    "acceptedAnswers": [
      "UPS",
      "ups"
    ],
    "requiresMentorReview": false,
    "explanation": "UPS (Uninterruptible Power Supply) elektr uzilganda kompyuterni zaxira akkumulyator bilan ta’minlaydi."
  },
  {
    "id": "ks5-q1",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Internetda veb-sahifalarni ochish va ko‘rish uchun qaysi maxsus dastur ishlatiladi?",
    "options": {
      "A": "Veb-brauzer",
      "B": "Grafik tahrirlovchi",
      "C": "Kalkulyator",
      "D": "Arxivator"
    },
    "correctOption": "A",
    "explanation": "Google Chrome, Microsoft Edge, Mozilla Firefox va Safari veb-sahifalarni ochish uchun ishlatiladigan brauzerlardir."
  },
  {
    "id": "ks5-q2",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Elektron pochta (E-mail) manzilida foydalanuvchi nomi va domen nomini qaysi belgi ajratib turadi?",
    "options": {
      "A": "@ belgisi",
      "B": "$ belgisi",
      "C": "% belgisi",
      "D": "# belgisi"
    },
    "correctOption": "A",
    "explanation": "Har bir elektron pochta manzili foydalanuvchi@domen.uz (masalan, aziz@gmail.com) ko‘rinishida bo‘ladi."
  },
  {
    "id": "ks5-q3",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Apple qurilmalari (iPhone, MacBook) da standart o‘rnatilgan veb-brauzer nomi nima?",
    "options": {
      "A": "Opera",
      "B": "Edge",
      "C": "Firefox",
      "D": "Safari"
    },
    "correctOption": "D",
    "explanation": "Safari Apple tomonidan yaratilgan standart brauzer; Edge Microsoft Windows da standart keladi."
  },
  {
    "id": "ks5-q4",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Elektron pochta xatiga hujjat yoki rasm qo‘shib yuborish tugmasi odatda qaysi belgi bilan ko‘rsatiladi?",
    "options": {
      "A": "Soat belgisi",
      "B": "Qaychi belgisi",
      "C": "Skrepka (Attach) belgisi",
      "D": "Lupa belgisi"
    },
    "correctOption": "C",
    "explanation": "Skrepka belgisi (Attach file) xatga rasm, PDF yoki Word fayllarini biriktirish imkonini beradi."
  },
  {
    "id": "ks5-q5",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Internetda kerakli axborotni kalit so‘zlar orqali topib beruvchi xizmat nima deb ataladi?",
    "options": {
      "A": "Qidiruv tizimi (masalan, Google)",
      "B": "Audio pleyer",
      "C": "Matn muharriri",
      "D": "Antivirus dasturi"
    },
    "correctOption": "A",
    "explanation": "Google, Bing, Yandex kabi qidiruv tizimlari milliardlab veb-sahifalar ichidan kerakli ma’lumotni soniyalar ichida topadi."
  },
  {
    "id": "ks5-q6",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Elektron pochtada noma’lum va keraksiz reklama xatlari tushadigan papka qanday ataladi?",
    "options": {
      "A": "Starred",
      "B": "Drafts",
      "C": "Spam",
      "D": "Sent"
    },
    "correctOption": "C",
    "explanation": "Spam papkasida keraksiz reklamalar va shubhali xatlar ajratib saqlanadi; Drafts da esa yuborilmagan qoralamalar turadi."
  },
  {
    "id": "ks5-q7",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Brauzerda tez-tez kiradigan foydali saytlarni saqlab qo‘yish funksiyasi nima deb ataladi?",
    "options": {
      "A": "Xatcho‘plar (Bookmarks)",
      "B": "Yuklanmalar (Downloads)",
      "C": "Kesh (Cache)",
      "D": "Tarix (History)"
    },
    "correctOption": "A",
    "explanation": "Bookmarks (Ctrl + D) yordamida muhim saytlarni saqlab, keyin bir bosishda ochish mumkin."
  },
  {
    "id": "ks5-q8",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "easy",
    "category": "practical",
    "text": "Elektron pochtada yozib boshlangan, lekin hali yuborilmagan xat qaysi papkada avtomatik saqlanadi?",
    "options": {
      "A": "Savat (Trash)",
      "B": "Yuborilganlar (Sent)",
      "C": "Spam",
      "D": "Qoralamalar (Drafts)"
    },
    "correctOption": "D",
    "explanation": "Tugallanmagan xatlar Qoralamalar (Drafts) bo‘limida saqlanadi va keyinroq davom ettirilishi mumkin."
  },
  {
    "id": "ks5-q9",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi Google qidiruv so‘rovi qaysi turdagi fayllarni topib beradi?",
    "code": "\"kompyuter arxitekturasi\" filetype:pdf",
    "options": {
      "A": "Faqat MP4 video darsliklarni",
      "B": "Aynan shu ibora qatnashgan PDF hujjatlarni",
      "C": "Faqat rasmlarni (PNG/JPG)",
      "D": "Faqat Excel jadvallarini"
    },
    "correctOption": "B",
    "explanation": "Qo‘shtirnoq aniq ibora mosligini, filetype:pdf esa faqat PDF formatidagi fayllarni izlashni bildiradi.",
    "codeExplanation": "Qidiruv operatorlari kerakli hujjatni ancha tez va aniq topishga yordam beradi."
  },
  {
    "id": "ks5-q10",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi elektron pochta maydonlaridan 'Subject' (Mavzu) maydoniga nima yoziladi?",
    "code": "To:      ustoz@maktab.uz\nSubject: [ ??? ]\nBody:    Assalomu alaykum! 8-A sinf vazifasini yubordim.",
    "options": {
      "A": "Yuboruvchining elektron pochta paroli",
      "B": "Qabul qiluvchining uy manzili",
      "C": "Biriktirilgan faylning hajmi",
      "D": "Xatning qisqacha mavzusi (masalan, 'Uy vazifasi')"
    },
    "correctOption": "D",
    "explanation": "Subject maydoniga xatning asosiy mazmunini 3–5 so‘zda ifodalovchi qisqa sarlavha yoziladi.",
    "codeExplanation": "To — qabul qiluvchi manzili, Body — xatning asosiy matni."
  },
  {
    "id": "ks5-q11",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi brauzer tezkor tugmalaridan qaysi biri yangi tab (varaq) ochadi?",
    "code": "Ctrl + T  -> ???\nCtrl + W  -> Joriy tabni yopish\nCtrl + H  -> Kirish tarixini ochish",
    "options": {
      "A": "Sahifa matnini kattalashtiradi",
      "B": "Yangi tab (varaq) ochadi",
      "C": "Sahifani qog‘ozga chop etadi",
      "D": "Brauzerni butunlay yopadi"
    },
    "correctOption": "B",
    "explanation": "Ctrl + T yangi tab ochadi, Ctrl + W uni yopadi, Ctrl + Shift + T esa yopilgan tabni qayta tiklaydi.",
    "codeExplanation": "Brauzer hotkeys ishlash tezligini sezilarli oshiradi."
  },
  {
    "id": "ks5-q12",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi elektron pochta manzillaridan qaysi biri NOTO‘G‘RI formatda yozilgan?",
    "code": "A) dilshod.bekov@gmail.com\nB) info_8a@mail.uz\nC) madina gmail.com\nD) ustoz2026@yandex.ru",
    "options": {
      "A": "C varianti noto‘g‘ri",
      "B": "A varianti noto‘g‘ri",
      "C": "D varianti noto‘g‘ri",
      "D": "B varianti noto‘g‘ri"
    },
    "correctOption": "A",
    "explanation": "Elektron pochta manzilida albatta @ belgisi bo‘lishi va bo‘sh joy (probel) qatnashmasligi shart.",
    "codeExplanation": "madina gmail.com da @ yo‘q va bo‘sh joy bor."
  },
  {
    "id": "ks5-q13",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Noma’lum manzildan: 'Siz 10 000$ yutdingiz, hoziroq parolingizni yuboring va ushbu .exe faylni oching!' degan xat keldi. Qanday yo‘l tutish xato bo‘ladi?",
    "code": "From: prize-win999@unknown-site.xyz\nAttachment: bonus_priz.exe",
    "options": {
      "A": "Havolaga kirmaslik va parolni bermaslik",
      "B": "Ilova qilingan bonus_priz.exe faylini yuklab ochish",
      "C": "Ota-ona yoki ustozga ko‘rsatish",
      "D": "Xatni o‘chirib, Spam deb belgilash"
    },
    "correctOption": "B",
    "explanation": "Noma’lum xatlardagi .exe fayllarni ochish va parol yuborish xavfli — bu firibgarlik (phishing) va virus tarqatish usulidir.",
    "codeExplanation": "Haqiqiy tashkilotlar hech qachon elektron pochta orqali parol so‘ramaydi."
  },
  {
    "id": "ks5-q14",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "medium",
    "category": "terms",
    "text": "Brauzerda 'Inkognito' (Maxfiy rejim) oynasining asosiy vazifasi nima?",
    "options": {
      "A": "Pullik saytlarni bepul ochib berish",
      "B": "Internet tezligini 10 barobar oshirish",
      "C": "Barcha viruslarni avtomatik tozalash",
      "D": "Kompyuterda kirish tarixi va cookie fayllarni saqlamaslik"
    },
    "correctOption": "D",
    "explanation": "Inkognito rejimi oyna yopilgach mahalliy brauzer tarixi, cookie va kiritilgan shakl ma’lumotlarini saqlab qolmaydi."
  },
  {
    "id": "ks5-q15",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi qidiruv operatori qaysi sayt ichidan ma’lumot qidiradi?",
    "code": "site:uzedu.uz 8-sinf informatika",
    "options": {
      "A": "Faqat PDF fayllarni qidiradi",
      "B": "uzedu.uz saytini natijalardan chiqarib tashlaydi",
      "C": "Faqat uzedu.uz sayti ichidan qidiradi",
      "D": "Faqat rasmlarni qidiradi"
    },
    "correctOption": "C",
    "explanation": "site:domen operatori qidiruvni faqat ko‘rsatilgan aniq veb-sayt doirasida olib boradi.",
    "codeExplanation": "Biror saytni chiqarib tashlash uchun esa -site:domen ishlatiladi."
  },
  {
    "id": "ks5-q16",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi elektron pochta maydonlarida 'CC' va 'BCC' nimani bildiradi?",
    "code": "To:  director@maktab.uz\nCC:  ustoz@maktab.uz\nBCC: nazoratchi@maktab.uz",
    "options": {
      "A": "CC — yashirin nusxa, BCC — asosiy qabul qiluvchi",
      "B": "CC — ochiq nusxa, BCC — boshqalarga ko‘rinmaydigan yashirin nusxa",
      "C": "Ikkalasi ham faqat Spam uchun ishlatiladi",
      "D": "CC — fayl hajmi, BCC — xat shrifti"
    },
    "correctOption": "B",
    "explanation": "CC (Carbon Copy) da nusxa olganlar hammaga ko‘rinadi; BCC (Blind Carbon Copy) dagi manzillar esa boshqa qabul qiluvchilardan yashirin qoladi.",
    "codeExplanation": "Ko‘p odamga xat yuborganda ularning emailini oshkor qilmaslik uchun BCC ishlatiladi."
  },
  {
    "id": "ks5-q17",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi maktab kompyuterida Gmail hisobiga kirdi va ishni tugatgach 'Chiqish' (Sign out) tugmasini bosmasdan brauzerni yopib ketdi. Qanday xavf bor?",
    "code": "Holat: Umumiy maktab kompyuteri -> Gmail -> Sign out qilinmadi",
    "options": {
      "A": "Keyingi o‘quvchi uning shaxsiy pochtasiga kirib olishi mumkin",
      "B": "Hech qanday xavf yo‘q",
      "C": "Gmail hisobi avtomatik o‘chib ketadi",
      "D": "Kompyuter internetdan uzilib qoladi"
    },
    "correctOption": "A",
    "explanation": "Umumiy kompyuterlarda sessiya saqlanib qoladi; shuning uchun doim Sign out qilish yoki Inkognito rejimidan foydalanish kerak.",
    "codeExplanation": "Begona kompyuterda 'Parolni eslab qolish' tugmasini ham hech qachon bosmaslik lozim."
  },
  {
    "id": "ks5-q18",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Brauzerda ochiq veb-sahifa ichidan aniq bir so‘zni tez topish uchun qaysi tugmalar bosiladi?",
    "options": {
      "A": "Ctrl + B",
      "B": "Win + L",
      "C": "Alt + F4",
      "D": "Ctrl + F"
    },
    "correctOption": "D",
    "explanation": "Ctrl + F (Find) joriy sahifa ichida qidiruv oynasini ochib, kerakli so‘zni darhol belgilab ko‘rsatadi."
  },
  {
    "id": "ks5-q19",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Gmail orqali 100 MB hajmli katta videoni yuborishga urinsangiz (chegara 25 MB), eng to‘g‘ri yechim nima?",
    "options": {
      "A": "Fayl nomini .txt ga o‘zgartirish",
      "B": "Brauzerni qayta o‘rnatish",
      "C": "Videoni Google Drive ga yuklab, xatda uning havolasini yuborish",
      "D": "Xat mavzusini kattaroq harflarda yozish"
    },
    "correctOption": "C",
    "explanation": "Gmail biriktirma chegarasi 25 MB; undan katta fayllar Google Drive orqali avtomatik havola shaklida ulashiladi."
  },
  {
    "id": "ks5-q20",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "medium",
    "category": "theory",
    "text": "Brauzerda sahifa manzili yonidagi qulf belgisi (va https://) nimani bildiradi?",
    "options": {
      "A": "Saytda matn nusxalab bo‘lmasligini",
      "B": "Ulanish shifrlangan va ma’lumotlar himoyalanganini",
      "C": "Internet tezligi past ekanligini",
      "D": "Sayt faqat pullik obunachilar uchun ekanligini"
    },
    "correctOption": "B",
    "explanation": "HTTPS (SSL/TLS) brauzer va server o‘rtasida uzatilayotgan ma’lumotlarni shifrlab xavfsiz uzatadi."
  },
  {
    "id": "ks5-q21",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi qidiruv so‘rovida '-o‘yin' qismi nima vazifa bajaradi?",
    "code": "python dasturlash -o‘yin",
    "options": {
      "A": "Faqat 'o‘yin' so‘zi bor sahifalarni qoldiradi",
      "B": "Faqat PDF fayllarni qidiradi",
      "C": "Natijalardan 'o‘yin' so‘zi qatnashgan sahifalarni chiqarib tashlaydi",
      "D": "Qidiruvni to‘xtatib qo‘yadi"
    },
    "correctOption": "C",
    "explanation": "So‘z oldidagi minus (-) belgisi keraksiz mavzudagi natijalarni qidiruvdan istisno qiladi.",
    "codeExplanation": "Masalan, 'python -ilon' faqat dasturlash tili haqidagi sahifalarni chiqaradi."
  },
  {
    "id": "ks5-q22",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Elektron pochtada 'Reply' va 'Reply All' tugmalari o‘rtasidagi farq nimada?",
    "code": "Xat: To: sinf@maktab.uz | CC: ustoz@maktab.uz, ota-ona@maktab.uz",
    "options": {
      "A": "Reply All faqat fayl yuboradi, Reply esa faqat matn",
      "B": "Reply xatni o‘chiradi, Reply All saqlaydi",
      "C": "Reply faqat yuboruvchiga, Reply All esa xatdagi hammaga javob yuboradi",
      "D": "Ikkalasi ham bir xil amal bajaradi"
    },
    "correctOption": "C",
    "explanation": "Reply faqat xat egasiga javob qaytaradi; Reply All esa To va CC dagi barcha ishtirokchilarga javob yuboradi.",
    "codeExplanation": "Shaxsiy javob yozganda tasodifan Reply All bosib yubormaslik muhim."
  },
  {
    "id": "ks5-q23",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "hard",
    "category": "bug_finding",
    "text": "Brauzerda biror sayt eski ko‘rinishda qotib qolib, yangilangan ma’lumotni ko‘rsatmayapti. Buni tuzatish uchun nima qilish kerak?",
    "code": "Holat: Sayt yangilangan, lekin brauzer eski keshni ko‘rsatmoqda",
    "options": {
      "A": "Kompyuterning sichqonchasini almashtirish",
      "B": "Ctrl + Shift + R (keshni chetlab qayta yuklash) yoki keshni tozalash",
      "C": "Yangi elektron pochta ochish",
      "D": "Monitor simini sug‘urib ulash"
    },
    "correctOption": "B",
    "explanation": "Ctrl + Shift + R (Hard Refresh) brauzer keshini chetlab o‘tib, sahifaning eng yangi nusxasini serverdan qayta yuklaydi.",
    "codeExplanation": "Oddiy F5 ba’zan eski keshlangan fayllardan foydalanishi mumkin."
  },
  {
    "id": "ks5-q24",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Brauzerda tasodifan yopib qo‘yilgan oxirgi tabni (varaqni) darhol qayta ochish uchun qaysi tugmalar bosiladi?",
    "options": {
      "A": "Shift + F5",
      "B": "Ctrl + Shift + N",
      "C": "Ctrl + Alt + Delete",
      "D": "Ctrl + Shift + T"
    },
    "correctOption": "D",
    "explanation": "Ctrl + Shift + T oxirgi yopilgan tabni (va bir necha marta bosilsa undan oldingilarini ham) qayta tiklaydi."
  },
  {
    "id": "ks5-q25",
    "topicId": "topic-5",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Veb-brauzer kengaytmalari (Extensions) ni o‘rnatishda qaysi qoida eng muhim?",
    "options": {
      "A": "Topilgan barcha kengaytmalarni birdaniga o‘rnatish",
      "B": "Antivirusni o‘chirib keyin o‘rnatish",
      "C": "Kengaytmalarga bank kartasi parolini berish",
      "D": "Faqat rasmiy do‘kondan (Chrome Web Store) va ishonchli mualliflardan olish"
    },
    "correctOption": "D",
    "explanation": "Noma’lum brauzer kengaytmalari kiritilgan parollar va kirish tarixini o‘g‘irlashi mumkin, shuning uchun faqat rasmiy va zarur kengaytmalar o‘rnatiladi."
  },
  {
    "id": "ks5-q26",
    "topicId": "topic-5",
    "type": "open",
    "difficulty": "easy",
    "category": "terms",
    "text": "Elektron pochta manzilida foydalanuvchi nomi va domenni ajratib turuvchi belgini yozing.",
    "acceptedAnswers": [
      "@"
    ],
    "requiresMentorReview": false,
    "explanation": "Elektron pochta manzilida @ (kuchukcha / at) belgisi majburiy hisoblanadi."
  },
  {
    "id": "ks5-q27",
    "topicId": "topic-5",
    "type": "open",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Brauzerda ochiq sahifa ichidan kerakli so‘zni qidirish tezkor tugmalar birikmasini yozing.",
    "code": "Maqsad: Veb-sahifa matni ichidan 'algoritm' so‘zini topish",
    "acceptedAnswers": [
      "Ctrl+F",
      "ctrl+f",
      "Ctrl + F",
      "ctrl + f"
    ],
    "requiresMentorReview": false,
    "explanation": "Ctrl + F joriy sahifada matn qidiruv oynasini ochadi.",
    "codeExplanation": "F — Find (topish) so‘zidan olingan."
  },
  {
    "id": "ks5-q28",
    "topicId": "topic-5",
    "type": "open",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi ro‘yxatdan veb-brauzer BO‘LMAGAN bitta dastur nomini yozing.",
    "code": "Ro‘yxat: Chrome, Firefox, Excel, Safari, Edge",
    "acceptedAnswers": [
      "Excel",
      "excel"
    ],
    "requiresMentorReview": false,
    "explanation": "Excel elektron jadval dasturi bo‘lib, veb-brauzer emas.",
    "codeExplanation": "Chrome, Firefox, Safari va Edge — zamonaviy brauzerlar."
  },
  {
    "id": "ks5-q29",
    "topicId": "topic-5",
    "type": "open",
    "difficulty": "medium",
    "category": "theory",
    "text": "Brauzerning Inkognito (maxfiy) rejimi qachon va nima uchun foydali ekanligini qisqacha yozing.",
    "acceptedAnswers": [
      "begona kompyuterda kirish tarixi va parol saqlanmasligi uchun"
    ],
    "requiresMentorReview": true,
    "explanation": "Inkognito rejimi maktab yoki umumiy kompyuterda kirish tarixi, cookie va hisob ma’lumotlari saqlanib qolmasligi uchun foydalidir."
  },
  {
    "id": "ks5-q30",
    "topicId": "topic-5",
    "type": "open",
    "difficulty": "hard",
    "category": "practical",
    "text": "Google qidiruvida faqat PDF formatidagi fayllarni izlash uchun qo‘llaniladigan operatorni yozing (masalan: ...:pdf).",
    "acceptedAnswers": [
      "filetype:pdf",
      "filetype: pdf"
    ],
    "requiresMentorReview": false,
    "explanation": "filetype:pdf operatori qidiruv natijalarini faqat PDF hujjatlar bilan cheklaydi."
  },
  {
    "id": "ks6-q1",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Kompyuter xavfsizligining asosiy maqsadi nimadan iborat?",
    "options": {
      "A": "Kompyuter ekranini doim qorong‘i qilib qo‘yish",
      "B": "Internetdan butunlay voz kechib yashash",
      "C": "Barcha fayllarni har kuni o‘chirib tashlash",
      "D": "Ma’lumotlar va qurilmani zararli dastur hamda ruxsatsiz kirishdan himoyalash"
    },
    "correctOption": "D",
    "explanation": "Kompyuter xavfsizligi shaxsiy ma’lumotlar, tizim fayllari va hisoblarni tahdidlardan asrashga qaratilgan."
  },
  {
    "id": "ks6-q2",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Antivirus dasturining asosiy vazifasi qaysi?",
    "options": {
      "A": "Zararli dasturlarni aniqlash, bloklash va zararsizlantirish",
      "B": "Matnli hujjatlarni tarjima qilib berish",
      "C": "Monitor piksellarini ko‘paytirib berish",
      "D": "O‘yinlarning grafikasini yaxshilash"
    },
    "correctOption": "A",
    "explanation": "Antivirus tizimni skanerlaydi, shubhali fayllarni karantinga oladi va viruslarni yo‘q qiladi."
  },
  {
    "id": "ks6-q3",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Foydali dastur yoki o‘yin niqobi ostida kompyuterga yashirincha kiradigan zararli dastur turi nima?",
    "options": {
      "A": "Arxivator",
      "B": "Brauzer",
      "C": "Trojan",
      "D": "Drayver"
    },
    "correctOption": "C",
    "explanation": "Trojan (Troya oti) foydali dastur ko‘rinishida o‘zini yashiradi, ishga tushirilgach esa kompyuterga zarar yetkazadi yoki ma’lumot o‘g‘irlaydi."
  },
  {
    "id": "ks6-q4",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Kompyuterdagi fayllarni shifrlab qo‘yib, ularni ochish evaziga pul (tovon) talab qiluvchi zararli dastur qaysi?",
    "options": {
      "A": "Spyware",
      "B": "Ransomware (Tovon dasturi)",
      "C": "Adware",
      "D": "Firewall"
    },
    "correctOption": "B",
    "explanation": "Ransomware hujjat va rasmlarni shifrlab qulflaydi va pul to‘lashni talab qiladi."
  },
  {
    "id": "ks6-q5",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Spyware (josus dastur) kompyuterda nima qiladi?",
    "options": {
      "A": "Eski fayllarni chiroyli tartiblab beradi",
      "B": "Foydalanuvchining harakatlari va parollarini yashirincha kuzatadi",
      "C": "Elektr energiyasini tejab beradi",
      "D": "Protsessor tezligini ikki barobar oshiradi"
    },
    "correctOption": "B",
    "explanation": "Spyware foydalanuvchi sezmagan holda terilgan tugmalar, parollar va shaxsiy ma’lumotlarni begonalarga uzatadi."
  },
  {
    "id": "ks6-q6",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "2FA (Ikki bosqichli autentifikatsiya) tizimda qanday qo‘shimcha himoya beradi?",
    "options": {
      "A": "Har kuni login nomini avtomatik o‘zgartiradi",
      "B": "Hisobga parolsiz kirish imkonini beradi",
      "C": "Parol o‘rniga faqat ismni kiritishga ruxsat beradi",
      "D": "Paroldan tashqari telefon/ilova orqali tasdiqlash kodini so‘raydi"
    },
    "correctOption": "D",
    "explanation": "2FA da kimdir parolingizni bilib qolgan taqdirda ham telefoningizga keladigan bir martalik kodsiz hisobingizga kira olmaydi."
  },
  {
    "id": "ks6-q7",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Windows 10 va Windows 11 tizimlarida oldindan o‘rnatilgan rasmiy antivirus qanday nomlanadi?",
    "options": {
      "A": "Windows Defender (Microsoft Defender)",
      "B": "Notepad",
      "C": "Microsoft Excel",
      "D": "Windows Paint"
    },
    "correctOption": "A",
    "explanation": "Microsoft Defender Windows tarkibida bepul keladi va real vaqt rejimida asosiy himoyani ta’minlaydi."
  },
  {
    "id": "ks6-q8",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "easy",
    "category": "practical",
    "text": "Begona fleshkani kompyuterga ulaganda birinchi navbatda qaysi xavfsizlik amalini bajarish kerak?",
    "options": {
      "A": "Ichidagi barcha .exe fayllarni darhol ochib ko‘rish",
      "B": "Fleshkani antivirus bilan tekshirish (Scan)",
      "C": "Antivirusni vaqtincha o‘chirib qo‘yish",
      "D": "Fleshkadagi fayllarni tizim papkasiga nusxalash"
    },
    "correctOption": "B",
    "explanation": "Fleshkalar virus tarqalishining keng tarqalgan yo‘lidir; ochishdan oldin antivirus bilan tekshirish zarur."
  },
  {
    "id": "ks6-q9",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi 4 ta paroldan qaysi biri ENG KUCHLI va xavfsiz hisoblanadi?",
    "code": "A) 12345678\nB) azizbek2012\nC) Qwerty123\nD) K9#mP2!vR8$xL",
    "options": {
      "A": "A varianti",
      "B": "B varianti",
      "C": "D varianti",
      "D": "C varianti"
    },
    "correctOption": "C",
    "explanation": "Kuchli parol kamida 12 ta belgidan iborat bo‘lib, katta-kichik harflar, raqamlar va maxsus belgilarni o‘z ichiga oladi.",
    "codeExplanation": "Ism, tug‘ilgan yil va 12345678 kabi parollar bir necha soniyada buziladi."
  },
  {
    "id": "ks6-q10",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi zararli dasturlar va ta’riflar mosligida qaysi qator TO‘G‘RI?",
    "code": "1) Virus      -> Boshqa fayllarga yopishib ko‘payadi\n2) Ransomware -> Fayllarni shifrlab pul talab qiladi\n3) Spyware    -> Ma’lumotlarni yashirincha kuzatadi",
    "options": {
      "A": "Faqat 3-qator to‘g‘ri",
      "B": "1, 2 va 3-qatorlarning barchasi to‘g‘ri",
      "C": "Faqat 1-qator to‘g‘ri",
      "D": "Faqat 2-qator to‘g‘ri"
    },
    "correctOption": "B",
    "explanation": "Uchala zararli dastur turi ham o‘zining aniq xususiyati bilan to‘g‘ri tavsiflangan.",
    "codeExplanation": "Har bir tahdid turini bilish undan to‘g‘ri himoyalanishga yordam beradi."
  },
  {
    "id": "ks6-q11",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi antivirus holati nimani anglatadi?",
    "code": "Holat: 'document_crack.exe' -> Karantin (Quarantine) ga olindi",
    "options": {
      "A": "Kompyuterning butun diski tozalandi",
      "B": "Fayl barcha do‘stlarga yuborildi",
      "C": "Fayl xavfsiz deb topilib ishga tushirildi",
      "D": "Shubhali fayl izolyatsiya qilindi, tizimga zarar yetkaza olmaydi"
    },
    "correctOption": "D",
    "explanation": "Karantin zararli faylni xavfsiz qafasga olib, uning ishlashi va tarqalishini to‘xtatadi.",
    "codeExplanation": "Agar fayl xato bilan tushgan bo‘lsa tiklash, zararli bo‘lsa butunlay o‘chirish mumkin."
  },
  {
    "id": "ks6-q12",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi xavfsizlik odatlaridan qaysi biri JIDDIY XATO hisoblanadi?",
    "code": "1) Har bir sayt uchun alohida parol ishlatish\n2) Barcha hisoblar (Gmail, Telegram, Instagram) uchun bitta parol qo‘yish\n3) Windows va antivirusni muntazam yangilab turish\n4) Muhim fayllarning zaxira nusxasini (Backup) olish",
    "options": {
      "A": "3-odat xato",
      "B": "1-odat xato",
      "C": "4-odat xato",
      "D": "2-odat xato"
    },
    "correctOption": "D",
    "explanation": "Hamma saytda bitta parol ishlatilsa, bitta sayt buzilganda jinoyatchilar qolgan barcha hisoblaringizga ham kirib oladi.",
    "codeExplanation": "Har bir muhim hisob uchun noyob parol va 2FA qo‘llash kerak."
  },
  {
    "id": "ks6-q13",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi elektron pochtada 'invoice.pdf.exe' nomli fayl oldi. Bu fayl nomi nimasi bilan shubhali?",
    "code": "Fayl: invoice.pdf.exe",
    "options": {
      "A": "Ikki kengaytmali (.pdf.exe) — aslida PDF emas, zararli bajariluvchi dastur",
      "B": "PDF fayllar pochtada yuborilmaydi",
      "C": "Fayl nomida inglizcha harflar ishlatilgan",
      "D": "Fayl nomi juda qisqa yozilgan"
    },
    "correctOption": "A",
    "explanation": "Firibgarlar .exe faylni .pdf ko‘rinishida yashirish uchun ikki kengaytma (.pdf.exe) dan foydalanishadi.",
    "codeExplanation": "Windows da fayl kengaytmalarini ko‘rsatib qo‘yish bunday aldovlarni darhol sezishga yordam beradi."
  },
  {
    "id": "ks6-q14",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "medium",
    "category": "terms",
    "text": "Kompyuterga tarmoq orqali kelayotgan ruxsatsiz ulanishlarni to‘suvchi himoya devori qanday ataladi?",
    "options": {
      "A": "Firewall (Brandmauer)",
      "B": "Keylogger",
      "C": "Cookie",
      "D": "Spam"
    },
    "correctOption": "A",
    "explanation": "Firewall kiruvchi va chiquvchi tarmoq trafikini nazorat qilib, shubhali ulanishlarni bloklaydi."
  },
  {
    "id": "ks6-q15",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi belgilardan qaysi biri kompyuterga virus tushganidan darak berishi mumkin?",
    "code": "1) Kompyuter keskin sekinlashishi va qizishi\n2) O‘z-o‘zidan reklama oynalari ochilaverishi\n3) Fayllarning noma’lum kengaytmaga o‘zgarib qolishi",
    "options": {
      "A": "Hech biri virus belgisi emas",
      "B": "Faqat 2-belgi",
      "C": "Faqat 1-belgi",
      "D": "1, 2 va 3-belgilarning barchasi"
    },
    "correctOption": "D",
    "explanation": "Kutilmagan sekinlashish, reklama oynalari (Adware) va fayllarning shifrlanishi zararli dastur belgilaridir.",
    "codeExplanation": "Bunday holatda darhol internetni uzib, antivirus bilan to‘liq skanerlash kerak."
  },
  {
    "id": "ks6-q16",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi ikki veb-manzildan qaysi biri soxta (phishing) saytga o‘xshaydi?",
    "code": "1) https://accounts.google.com\n2) http://accounts-google-login.free-site.xyz",
    "options": {
      "A": "2-manzil soxta",
      "B": "Ikkalasi ham bir xil domen",
      "C": "Ikkalasi ham Google rasmiy sayti",
      "D": "1-manzil soxta"
    },
    "correctOption": "A",
    "explanation": "2-manzilning asosiy domeni free-site.xyz bo‘lib, google.com ga aloqasi yo‘q va HTTP orqali ishlamoqda.",
    "codeExplanation": "Parol kiritishdan oldin doim asosiy domen nomini diqqat bilan tekshirish kerak."
  },
  {
    "id": "ks6-q17",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi antivirus bazasini 2 yildan beri yangilamagan. Nega bu xavfli?",
    "code": "Antivirus bazasi: 2024-yil (Eskirgan)",
    "options": {
      "A": "Kompyuter soati orqaga qolib ketadi",
      "B": "Antivirus 2 yildan keyin ekran rangini o‘zgartiradi",
      "C": "Klaviatura tugmalari ishlamay qoladi",
      "D": "Eski baza yangi paydo bo‘lgan viruslarni taniy olmaydi"
    },
    "correctOption": "D",
    "explanation": "Har kuni minglab yangi zararli dasturlar yaratiladi; antivirus signatura bazasi muntazam yangilanib turishi shart.",
    "codeExplanation": "Yangilanmagan antivirus yangi tahdidlarni o‘tkazib yuboradi."
  },
  {
    "id": "ks6-q18",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Ransomware hujumidan keyin muhim hujjatlarni yo‘qotmaslikning eng ishonchli chorasi qaysi?",
    "options": {
      "A": "Fayl nomlarini qisqartirib yozish",
      "B": "Sichqonchani tezroq harakatlantirish",
      "C": "Muhim fayllarning muntazam zaxira nusxasini (Backup) olish",
      "D": "Monitor yorug‘ligini pasaytirib qo‘yish"
    },
    "correctOption": "C",
    "explanation": "Bulutda yoki alohida tashqi diskda saqlangan zaxira nusxa (Backup) fayllarni tovon to‘lamasdan tiklash imkonini beradi."
  },
  {
    "id": "ks6-q19",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Ochiq, parolsiz kafe Wi-Fi tarmog‘iga ulanganda qaysi amalni bajarmaslik tavsiya etiladi?",
    "options": {
      "A": "Ob-havo ma’lumotini ko‘rish",
      "B": "Maktab dars jadvalini o‘qish",
      "C": "Bank ilovasiga kirish va maxfiy parollar kiritish",
      "D": "Vikipediyadan maqola o‘qish"
    },
    "correctOption": "C",
    "explanation": "Ochiq jamoat Wi-Fi tarmoqlarida trafikni tinglash xavfi bor, shuning uchun moliyaviy va maxfiy amallarni bajarmaslik kerak."
  },
  {
    "id": "ks6-q20",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "medium",
    "category": "theory",
    "text": "Kompyuterga bir vaqtning o‘zida 2 ta turli antivirus (masalan, Kaspersky va Avast) o‘rnatish nega tavsiya etilmaydi?",
    "options": {
      "A": "Internet tezligi ikki barobar oshib ketadi",
      "B": "Ular bir-biri bilan ziddiyatga kirib kompyuterni sekinlashtiradi",
      "C": "Bitta antivirus ikkinchisini avtomatik Word ga aylantiradi",
      "D": "Ikki antivirus monitorni o‘chirib qo‘yadi"
    },
    "correctOption": "B",
    "explanation": "Ikki antivirus real vaqtda bir xil fayllarni tekshirib o‘zaro to‘qnashadi va tizim resurslarini haddan tashqari band qiladi."
  },
  {
    "id": "ks6-q21",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi 3-2-1 zaxiralash (Backup) qoidasi nimani anglatadi?",
    "code": "3 nusxa ma’lumot | 2 xil saqlash vositasi | 1 nusxa uzoqda (bulutda)",
    "options": {
      "A": "Parol uzunligi 3-2-1 bo‘lishi kerakligini",
      "B": "Kompyuterni 3 soniyada o‘chirish qoidasini",
      "C": "Ma’lumotlarni yo‘qotmaslik uchun ishonchli zaxira strategiyasini",
      "D": "Antivirusni 3 kunda bir o‘chirishni"
    },
    "correctOption": "C",
    "explanation": "3-2-1 qoidasi: muhim faylning 3 ta nusxasi, kamida 2 xil muhitda (masalan, SSD va fleshka) va 1 tasi bulutda saqlanishi kerak.",
    "codeExplanation": "Bu qoida disk buzilsa ham, ransomware tushsa ham ma’lumotni saqlab qoladi."
  },
  {
    "id": "ks6-q22",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Keylogger dasturi qaysi zararli dasturlar sinfiga kiradi va u nima qiladi?",
    "code": "Foydalanuvchi klaviaturada yozdi: mySecretPass99\nKeylogger logi: [m][y][S][e][c][r][e][t][P][a][s][s][9][9]",
    "options": {
      "A": "Arxivator turi — matnni siqib beradi",
      "B": "Spyware turi — klaviaturada bosilgan barcha tugmalarni yozib oladi",
      "C": "Antivirus turi — parollarni avtomatik yaratadi",
      "D": "O‘yin turi — tez yozishni o‘rgatadi"
    },
    "correctOption": "B",
    "explanation": "Keylogger foydalanuvchi klaviaturada tergan barcha belgilarni (parollar, xabarlar) yashirincha qayd etib boradi.",
    "codeExplanation": "Bu turdagi josus dasturlardan antivirus va 2FA himoya qiladi."
  },
  {
    "id": "ks6-q23",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "hard",
    "category": "bug_finding",
    "text": "Telegram orqali do‘stingiz akkauntidan (buzilgan bo‘lishi mumkin): 'Mana bu rasmda sen chiqibsan, ko‘r: foto.apk' degan fayl keldi. Nima uchun uni ochmaslik kerak?",
    "code": "Yuborilgan fayl: foto.apk (Android ilova o‘rnatuvchisi)",
    "options": {
      "A": "Rasm hajmi juda katta bo‘lgani uchun",
      "B": "Telegram da rasm yuborib bo‘lmaydi",
      "C": ".apk fayllar faqat iPhone da ochiladi",
      "D": ".apk rasm emas, Android zararli dastur o‘rnatuvchisi bo‘lishi mumkin"
    },
    "correctOption": "D",
    "explanation": "Rasmlar .jpg/.png bo‘ladi; .apk esa Android dastur faylidir — firibgarlar shu yo‘l bilan telefonni qo‘lga oluvchi trojan tarqatishadi.",
    "codeExplanation": "Do‘stingizdan qo‘ng‘iroq qilib so‘ramasdan noma’lum .apk/.exe fayllarni hech qachon ochmang."
  },
  {
    "id": "ks6-q24",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Ko‘p saytlar uchun turli murakkab parollarni xavfsiz eslab qolishda qaysi vosita eng qulay?",
    "options": {
      "A": "Ish stolida parollar.txt fayli ochib qo‘yish",
      "B": "Barcha saytda '123456' parolini qo‘yish",
      "C": "Parol menejeri (masalan, Bitwarden, KeePass)",
      "D": "Parolni qog‘ozga yozib monitor chetiga yopishtirish"
    },
    "correctOption": "C",
    "explanation": "Parol menejerlari barcha parollarni kuchli shifrlangan bazada saqlaydi va faqat bitta asosiy parolni eslab qolish kifoya."
  },
  {
    "id": "ks6-q25",
    "topicId": "topic-6",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Kompyuter tarmoq chuvalchangi (Worm) oddiy kompyuter virusidan nimasi bilan farq qiladi?",
    "options": {
      "A": "Foydalanuvchi aralashuvisiz tarmoq orqali mustaqil tarqala oladi",
      "B": "Faqat CD disk orqali tarqaladi",
      "C": "Hech qanday zarar yetkazmaydi",
      "D": "Faqat qog‘oz printerlarga yuqadi"
    },
    "correctOption": "A",
    "explanation": "Oddiy virus boshqa faylga yopishib foydalanuvchi ochganda tarqaladi; Worm esa tarmoq zaifliklaridan foydalanib o‘zi mustaqil tarqaladi."
  },
  {
    "id": "ks6-q26",
    "topicId": "topic-6",
    "type": "open",
    "difficulty": "easy",
    "category": "terms",
    "text": "Ikki bosqichli autentifikatsiyaning 3 belgili qisqartmasini yozing.",
    "acceptedAnswers": [
      "2FA",
      "2fa"
    ],
    "requiresMentorReview": false,
    "explanation": "2FA — Two-Factor Authentication (Ikki bosqichli autentifikatsiya)."
  },
  {
    "id": "ks6-q27",
    "topicId": "topic-6",
    "type": "open",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi zararli dasturlardan fayllarni shifrlab tovon (pul) talab qiluvchi dastur nomini inglizcha yozing.",
    "code": "Turlar: Trojan, Spyware, Ransomware, Adware",
    "acceptedAnswers": [
      "Ransomware",
      "ransomware"
    ],
    "requiresMentorReview": false,
    "explanation": "Ransomware (ransom — tovon) kompyuterdagi fayllarni shifrlab pul talab qiladi.",
    "codeExplanation": "Trojan — niqoblangan dastur, Spyware — josus dastur."
  },
  {
    "id": "ks6-q28",
    "topicId": "topic-6",
    "type": "open",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi 2 ta paroldan qaysi biri ZAIF (xavfli) parol ekanligini yozing.",
    "code": "1) 20122012\n2) Tr9!kL#4mP8@",
    "acceptedAnswers": [
      "20122012",
      "1"
    ],
    "requiresMentorReview": false,
    "explanation": "20122012 faqat raqamlardan iborat takroriy va qisqa parol bo‘lib, juda oson buziladi.",
    "codeExplanation": "Tr9!kL#4mP8@ esa kuchli aralash paroldir."
  },
  {
    "id": "ks6-q29",
    "topicId": "topic-6",
    "type": "open",
    "difficulty": "medium",
    "category": "theory",
    "text": "2FA (ikki bosqichli autentifikatsiya) hisobingizni qanday himoya qilishini qisqacha tushuntiring.",
    "acceptedAnswers": [
      "paroldan tashqari telefonga keladigan tasdiqlash kodi soraladi"
    ],
    "requiresMentorReview": true,
    "explanation": "2FA paroldan tashqari qo‘shimcha tasdiqlash (SMS yoki autentifikator ilovasi kodi) talab qiladi, shuning uchun parol o‘g‘irlansa ham begona odam kira olmaydi."
  },
  {
    "id": "ks6-q30",
    "topicId": "topic-6",
    "type": "open",
    "difficulty": "hard",
    "category": "practical",
    "text": "Tarmoq orqali kelayotgan ruxsatsiz ulanishlarni to‘suvchi himoya devorining inglizcha nomini yozing.",
    "acceptedAnswers": [
      "Firewall",
      "firewall"
    ],
    "requiresMentorReview": false,
    "explanation": "Firewall (tarmoq ekrani) tizimni ruxsatsiz tarmoq hujumlaridan himoya qiladi."
  },
  {
    "id": "ks7-q1",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Touch typing (ko‘rmasdan yozish) usulining asosiy mohiyati nimada?",
    "options": {
      "A": "Klaviaturaga qaramasdan 10 barmoq yordamida tez va to‘g‘ri yozish",
      "B": "Faqat bitta ko‘rsatkich barmoq bilan sekin yozish",
      "C": "Faqat sensorli ekranda ovoz orqali yozish",
      "D": "Har bir so‘zni sichqoncha bilan terish"
    },
    "correctOption": "A",
    "explanation": "Touch typing mushak xotirasi asosida klaviaturaga qaramasdan 10 barmoqda tez va xatosiz matn terish texnikasidir."
  },
  {
    "id": "ks7-q2",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Standart ingliz/lotin klaviaturasining asosiy harf qatori (Home Row) qaysi tugmalardan iborat?",
    "options": {
      "A": "Z X C V va B N M ,",
      "B": "A S D F va J K L ;",
      "C": "Q W E R va U I O P",
      "D": "1 2 3 4 va 7 8 9 0"
    },
    "correctOption": "B",
    "explanation": "10 barmoq texnikasida chap qo‘l barmoqlari A S D F, o‘ng qo‘l barmoqlari esa J K L ; tugmalarida turadi."
  },
  {
    "id": "ks7-q3",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Klaviaturada ko‘rmasdan barmoqlarni to‘g‘ri qo‘yish uchun qaysi ikki harfda maxsus bo‘rtma chiziqcha bor?",
    "options": {
      "A": "F va J tugmalarida",
      "B": "Q va P tugmalarida",
      "C": "A va Z tugmalarida",
      "D": "G va H tugmalarida"
    },
    "correctOption": "A",
    "explanation": "F (chap ko‘rsatkich barmoq) va J (o‘ng ko‘rsatkich barmoq) tugmalarida barmoq bilan seziladigan kichik bo‘rtma bor."
  },
  {
    "id": "ks7-q4",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Yozish tezligini o‘lchaydigan WPM qisqartmasi nimani anglatadi?",
    "options": {
      "A": "Daqiqasiga yozilgan so‘zlar soni (Words Per Minute)",
      "B": "Matndagi xatolar foizi",
      "C": "Klaviatura og‘irligi",
      "D": "Soatiga bosilgan tugmalar soni"
    },
    "correctOption": "A",
    "explanation": "WPM (Words Per Minute) bir daqiqada nechta so‘z terilganini ko‘rsatuvchi xalqaro o‘lchov birligidir."
  },
  {
    "id": "ks7-q5",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Space (bo‘sh joy) tugmasini 10 barmoq texnikasida qaysi barmoqlar bilan bosish to‘g‘ri?",
    "options": {
      "A": "Nomdor barmoqlar bilan",
      "B": "Bosh barmoqlar bilan",
      "C": "O‘rta barmoqlar bilan",
      "D": "Jimjiloq barmoqlar bilan"
    },
    "correctOption": "B",
    "explanation": "Space tugmasi har doim chap yoki o‘ng bosh barmoq bilan bosiladi."
  },
  {
    "id": "ks7-q6",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Kursorning CHAP tomonidagi belgini o‘chiruvchi tugma qaysi?",
    "options": {
      "A": "Tab",
      "B": "Delete",
      "C": "Backspace",
      "D": "Insert"
    },
    "correctOption": "C",
    "explanation": "Backspace kursorning chap tomonidagi belgini, Delete esa kursorning o‘ng tomonidagi belgini o‘chiradi."
  },
  {
    "id": "ks7-q7",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Klaviaturada bitta bosh harf (katta harf) yozish uchun qaysi tugma harf bilan birga bosiladi?",
    "options": {
      "A": "Ctrl",
      "B": "Alt",
      "C": "Esc",
      "D": "Shift"
    },
    "correctOption": "D",
    "explanation": "Bitta katta harf yoki yuqori belgi yozish uchun Shift bosib turiladi; uzluksiz katta harflar uchun esa Caps Lock yoqiladi."
  },
  {
    "id": "ks7-q8",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "easy",
    "category": "practical",
    "text": "Klaviaturada matn yozayotganda ko‘z qayerga qarab turishi kerak?",
    "options": {
      "A": "Yon tomonga",
      "B": "Sichqonchaga",
      "C": "Monitorga (ekranga)",
      "D": "Doim pastga, tugmalarga"
    },
    "correctOption": "C",
    "explanation": "Ekranga qarab yozish xatolarni darhol ko‘rish, bo‘yinni charchatmaslik va tezlikni oshirish imkonini beradi."
  },
  {
    "id": "ks7-q9",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi matnda kursor '|' belgisida turibdi. Backspace 1 marta bosilsa qaysi harf o‘chadi?",
    "code": "Matn: KOMP|YUTER",
    "options": {
      "A": "R harfi o‘chadi",
      "B": "P harfi o‘chadi",
      "C": "K harfi o‘chadi",
      "D": "Y harfi o‘chadi"
    },
    "correctOption": "B",
    "explanation": "Backspace kursorning chap tomonidagi harfni ('P') o‘chiradi; Delete bosilsa o‘ngdagi 'Y' o‘chardi.",
    "codeExplanation": "Natijada 'KOM|YUTER' hosil bo‘ladi."
  },
  {
    "id": "ks7-q10",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi matnda kursor '|' belgisida turibdi. Delete 1 marta bosilsa qaysi so‘z hosil bo‘ladi?",
    "code": "Matn: DASTU|RLASH",
    "options": {
      "A": "ASTURLASH",
      "B": "DASTRLASH",
      "C": "DASTULASH",
      "D": "DASTURLAS"
    },
    "correctOption": "C",
    "explanation": "Delete kursorning o‘ng tomonidagi 'R' harfini o‘chiradi va 'DASTULASH' qoladi.",
    "codeExplanation": "Delete -> o‘ngdagi belgi, Backspace -> chapdagi belgi."
  },
  {
    "id": "ks7-q11",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi klaviatura tugmalari guruhlaridan F1–F12 qaysi guruhga kiradi?",
    "code": "1) Harf-raqam tugmalari (A–Z, 0–9)\n2) F1 – F12 tugmalari\n3) Yo‘nalish tugmalari (strelkalar)\n4) Raqamli blok (NumPad)",
    "options": {
      "A": "Funksional tugmalar guruhiga",
      "B": "Faqat raqamli blok guruhiga",
      "C": "Faqat tinish belgilari guruhiga",
      "D": "Faqat til almashtirish guruhiga"
    },
    "correctOption": "A",
    "explanation": "F1 dan F12 gacha bo‘lgan tugmalar funksional tugmalar bo‘lib, har bir dasturda maxsus buyruqlarni bajaradi.",
    "codeExplanation": "Masalan, F1 — yordam, F2 — nom o‘zgartirish, F5 — yangilash."
  },
  {
    "id": "ks7-q12",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi NumPad (o‘ng tarafdagi raqamli blok) da raqam yozmoqchi, lekin raqamlar o‘rniga kursor harakatlanmoqda. Sababi nima?",
    "code": "Holat: NumPad tugmalari raqam yozmayapti",
    "options": {
      "A": "Monitor kichrayib qolgan",
      "B": "Shift tugmasi sinib qolgan",
      "C": "Num Lock tugmasi o‘chiq turibdi",
      "D": "Caps Lock yoqib qo‘yilgan"
    },
    "correctOption": "C",
    "explanation": "Num Lock o‘chiq bo‘lsa, o‘ng raqamli blok strelka (yo‘nalish) vazifasini bajaradi; raqam yozish uchun Num Lock yoqilishi kerak.",
    "codeExplanation": "Num Lock yoqilganda klaviaturadagi tegishli chiroqcha yonadi."
  },
  {
    "id": "ks7-q13",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi to‘g‘ri o‘tirish (ergonomika) qoidalaridan qaysi biri NOTO‘G‘RI?",
    "code": "1) Orqa (bel) tik holda stul suyanchig‘iga tayanadi\n2) Oyoqlar polga to‘liq tegib turadi\n3) Bilaklar keskin bukilib stol qirrasiga qattiq bosilib turadi\n4) Tirsaklar taxminan 90 daraja burchakda bo‘ladi",
    "options": {
      "A": "3-qoida noto‘g‘ri",
      "B": "2-qoida noto‘g‘ri",
      "C": "4-qoida noto‘g‘ri",
      "D": "1-qoida noto‘g‘ri"
    },
    "correctOption": "A",
    "explanation": "Bilaklar erkin va tekis holatda bo‘lishi kerak; ularni stol qirrasiga qattiq bosib bukish tez charchash va og‘riqqa olib keladi.",
    "codeExplanation": "To‘g‘ri o‘tirish sog‘liq va yozish tezligi uchun juda muhim."
  },
  {
    "id": "ks7-q14",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "medium",
    "category": "terms",
    "text": "Yozish mashqlarida 'Accuracy' (Aniqlik) ko‘rsatkichi nimani bildiradi?",
    "options": {
      "A": "Bir daqiqada bosilgan tugmalar sonini",
      "B": "Mashq davom etgan daqiqalar sonini",
      "C": "Klaviaturadagi jami tugmalar sonini",
      "D": "To‘g‘ri bosilgan tugmalarning umumiy tugmalarga nisbatan foizini"
    },
    "correctOption": "D",
    "explanation": "Avval yuqori aniqlik (95–100% xatosiz yozish) shakllantiriladi, shundan keyin tezlik (WPM) tabiiy ravishda oshib boradi."
  },
  {
    "id": "ks7-q15",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi tezkor tugma matn yozishda bitta harfni emas, butun SO‘ZNI chapdan o‘chiradi. Qaysi biri?",
    "code": "Matn: Salom dunyo|\n1 marta bosilganda: Salom |",
    "options": {
      "A": "Alt + Tab",
      "B": "Ctrl + S",
      "C": "Shift + Space",
      "D": "Ctrl + Backspace"
    },
    "correctOption": "D",
    "explanation": "Ctrl + Backspace kursorning chap tomonidagi butun so‘zni bir zarbada o‘chiradi.",
    "codeExplanation": "Xuddi shunday, Ctrl + Delete o‘ng tomondagi butun so‘zni o‘chiradi."
  },
  {
    "id": "ks7-q16",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi 10 barmoq taqsimotida chap qo‘lning ko‘rsatkich barmog‘i (F) qaysi qo‘shimcha harflarga ham mas’ul?",
    "code": "Chap qo‘l: [A-jimjiloq] [S-nomdor] [D-o‘rta] [F-ko‘rsatkich]",
    "options": {
      "A": "P, L, M harflariga",
      "B": "O‘ng tarafdagi NumPad ga",
      "C": "R, T, F, G, V, B harflariga",
      "D": "Enter va Backspace tugmalariga"
    },
    "correctOption": "C",
    "explanation": "Chap ko‘rsatkich barmoq F ustida turib, uning atrofidagi R, T, G, V, B va 4, 5 tugmalarini bosadi.",
    "codeExplanation": "O‘ng ko‘rsatkich barmoq esa J ustida turib Y, U, H, N, M va 6, 7 ni bosadi."
  },
  {
    "id": "ks7-q17",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi bitta katta harf yozish uchun har safar Caps Lock ni yoqib, harf yozib, yana o‘chirmoqda. Bu usulning kamchiligi nima?",
    "code": "Amal: Caps Lock -> 'A' -> Caps Lock -> 'zizbek'",
    "options": {
      "A": "Caps Lock katta harf yoza olmaydi",
      "B": "Caps Lock kompyuterni sekinlashtiradi",
      "C": "Shift faqat raqamlar uchun ishlaydi",
      "D": "Ortiqcha tugma bosilib yozish tezligi pasayadi (Shift ishlatish kerak)"
    },
    "correctOption": "D",
    "explanation": "Bitta bosh harf uchun qarama-qarshi qo‘l jimjilog‘i bilan Shift ni bosish ancha tezroq va professional usuldir.",
    "codeExplanation": "Masalan, chap qo‘ldagi 'A' ni katta yozish uchun o‘ng Shift bosiladi."
  },
  {
    "id": "ks7-q18",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Matn muharririda kursor turgan qatorning eng boshiga va eng oxiriga darhol o‘tish tugmalari qaysilar?",
    "options": {
      "A": "Tab va Esc",
      "B": "Home va End",
      "C": "Insert va Pause",
      "D": "F1 va F12"
    },
    "correctOption": "B",
    "explanation": "Home tugmasi kursorni joriy qator boshiga, End esa qator oxiriga bir zumda o‘tkazadi."
  },
  {
    "id": "ks7-q19",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Matn terishda klaviatura tilini (O‘zbek / Ingliz / Rus) tez almashtirish uchun Windows da qaysi birikma ishlatiladi?",
    "options": {
      "A": "Win + Space (yoki Alt + Shift)",
      "B": "Ctrl + P",
      "C": "F5",
      "D": "Ctrl + X"
    },
    "correctOption": "A",
    "explanation": "Win + Space yoki Alt + Shift o‘rnatilgan klaviatura tillari o‘rtasida tezkor almashish imkonini beradi."
  },
  {
    "id": "ks7-q20",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "medium",
    "category": "theory",
    "text": "10 barmoqda yozishni o‘rganishda dastlabki bosqichda nimaga ko‘proq e’tibor berish kerak?",
    "options": {
      "A": "Doim klaviaturaga qarab yozishga",
      "B": "Tezlikdan oldin to‘g‘ri barmoq joylashuvi va aniqlikka",
      "C": "Xato bo‘lsa ham faqat eng yuqori tezlikka",
      "D": "Faqat 2 ta barmoqda mashq qilishga"
    },
    "correctOption": "B",
    "explanation": "To‘g‘ri barmoq joylashuvi va yuqori aniqlik (95%+) o‘zlashtirilsa, tezlik o‘z-o‘zidan barqaror oshib boradi."
  },
  {
    "id": "ks7-q21",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Matn muharririda quyidagi tugmalar birikmasi qanday amalni bajaradi?",
    "code": "1) Ctrl + A\n2) Ctrl + Shift + O‘ng strelka",
    "options": {
      "A": "1 — sahifa qo‘shadi, 2 — rang o‘zgartiradi",
      "B": "1 — matnni o‘chiradi, 2 — hujjatni yopadi",
      "C": "Ikkalasi ham matnni chop etadi",
      "D": "1 — butun matnni, 2 — keyingi so‘zni belgilaydi"
    },
    "correctOption": "D",
    "explanation": "Ctrl + A butun matnni belgilaydi; Ctrl + Shift + Strelka esa so‘zma-so‘z aniq belgilash imkonini beradi.",
    "codeExplanation": "Sichqonchasiz tahrirlashda bu birikmalar juda katta vaqt tejaydi."
  },
  {
    "id": "ks7-q22",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "O‘quvchi 2 daqiqada 90 ta so‘z yozdi. Uning o‘rtacha yozish tezligi (WPM) nechaga teng?",
    "code": "So‘zlar soni: 90\nVaqt: 2 daqiqa",
    "options": {
      "A": "30 WPM",
      "B": "90 WPM",
      "C": "45 WPM",
      "D": "180 WPM"
    },
    "correctOption": "C",
    "explanation": "WPM = So‘zlar soni / Daqiqalar = 90 / 2 = 45 WPM.",
    "codeExplanation": "8-sinf o‘quvchisi uchun 35–45 WPM juda yaxshi natija hisoblanadi."
  },
  {
    "id": "ks7-q23",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "hard",
    "category": "bug_finding",
    "text": "Matn muharririda o‘quvchi jumla o‘rtasiga yangi so‘z yozsa, o‘ng tomondagi eski harflar o‘chib ustidan yozilib ketmoqda. Sababi nima?",
    "code": "Holat: 'Salom dunyo' o‘rtasiga yozilganda eski harflar o‘chmoqda",
    "options": {
      "A": "Scroll Lock yoqilib qolgan",
      "B": "Insert (Overtype) rejimi tasodifan yoqilib qolgan",
      "C": "Num Lock o‘chib qolgan",
      "D": "Caps Lock yoqilib qolgan"
    },
    "correctOption": "B",
    "explanation": "Insert tugmasi bosilganda ba’zi muharrirlarda ustidan yozish (Overtype) rejimi yoqiladi; yana bir marta Insert bosish uni tuzatadi.",
    "codeExplanation": "Oddiy rejimda yangi harflar eski matnni o‘ngga suradi."
  },
  {
    "id": "ks7-q24",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "O‘ng qo‘l hududidagi 'L' harfini katta ('L') qilib yozish uchun 10 barmoq qoidasiga ko‘ra qaysi Shift tugmasini bosish to‘g‘ri?",
    "options": {
      "A": "O‘ng Shift (o‘ng jimjiloq bilan)",
      "B": "Ikkala Shift ni birdaniga",
      "C": "Caps Lock bilan",
      "D": "Chap Shift (chap jimjiloq bilan)"
    },
    "correctOption": "D",
    "explanation": "Touch typing qoidasiga ko‘ra, o‘ng qo‘l harfi uchun chap Shift, chap qo‘l harfi uchun esa o‘ng Shift bosiladi."
  },
  {
    "id": "ks7-q25",
    "topicId": "topic-7",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Klaviaturada '@' belgisini (inglizcha joylashuvda) yozish uchun qaysi tugmalar birga bosiladi?",
    "options": {
      "A": "Alt + 2",
      "B": "Ctrl + 2",
      "C": "Shift + 3",
      "D": "Shift + 2"
    },
    "correctOption": "D",
    "explanation": "Inglizcha QWERTY joylashuvida 2 tugmasining yuqori belgisi '@' bo‘lib, u Shift + 2 bilan yoziladi."
  },
  {
    "id": "ks7-q26",
    "topicId": "topic-7",
    "type": "open",
    "difficulty": "easy",
    "category": "terms",
    "text": "Klaviaturada ko‘rsatkich barmoqlar joylashadigan, ustida bo‘rtma chiziqchasi bor ikkita harfni yozing (masalan: A, B).",
    "acceptedAnswers": [
      "F, J",
      "f, j",
      "F J",
      "f j",
      "F va J",
      "f va j"
    ],
    "requiresMentorReview": false,
    "explanation": "F (chap ko‘rsatkich) va J (o‘ng ko‘rsatkich) tugmalarida seziladigan bo‘rtma mavjud."
  },
  {
    "id": "ks7-q27",
    "topicId": "topic-7",
    "type": "open",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Matn yozishda barcha matnni birdaniga belgilash uchun ishlatiladigan tezkor tugma birikmasini yozing.",
    "code": "Maqsad: Hujjatdagi hamma matnni belgilash (Select All)",
    "acceptedAnswers": [
      "Ctrl+A",
      "ctrl+a",
      "Ctrl + A",
      "ctrl + a"
    ],
    "requiresMentorReview": false,
    "explanation": "Ctrl + A (Select All) butun hujjatdagi matnni belgilaydi.",
    "codeExplanation": "A — All (barchasi) so‘zidan olingan."
  },
  {
    "id": "ks7-q28",
    "topicId": "topic-7",
    "type": "open",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Kursorning CHAP tomonidagi noto‘g‘ri harfni o‘chirish uchun qaysi tugma bosiladi? Nomini inglizcha yozing.",
    "code": "Matn: INFORMAAT|IKA -> ortiqcha 'A' ni o‘chirish",
    "acceptedAnswers": [
      "Backspace",
      "backspace"
    ],
    "requiresMentorReview": false,
    "explanation": "Backspace kursorning chap tomonidagi belgini o‘chiradi.",
    "codeExplanation": "O‘ngdagi belgi uchun Delete ishlatiladi."
  },
  {
    "id": "ks7-q29",
    "topicId": "topic-7",
    "type": "open",
    "difficulty": "medium",
    "category": "theory",
    "text": "10 barmoq (Touch typing) usulini o‘rganish o‘quvchiga qanday asosiy foydalar berishini qisqacha yozing.",
    "acceptedAnswers": [
      "tez va xatosiz yozish vaqt tejash klaviaturaga qaramaslik"
    ],
    "requiresMentorReview": true,
    "explanation": "Touch typing matn va kodni tez hamda xatosiz yozishga, vaqtni tejashga, bo‘yin va ko‘z zo‘riqishini kamaytirishga yordam beradi."
  },
  {
    "id": "ks7-q30",
    "topicId": "topic-7",
    "type": "open",
    "difficulty": "hard",
    "category": "practical",
    "text": "Matn muharririda butun so‘zni chap tomondan bir marta bosishda o‘chiruvchi tugmalar birikmasini yozing.",
    "acceptedAnswers": [
      "Ctrl+Backspace",
      "ctrl+backspace",
      "Ctrl + Backspace"
    ],
    "requiresMentorReview": false,
    "explanation": "Ctrl + Backspace kursorning chap tarafidagi butun so‘zni darhol o‘chiradi."
  },
  {
    "id": "ks8-q1",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Raqamli savodxonlik (Digital Literacy) tushunchasi nimani anglatadi?",
    "options": {
      "A": "Faqat ijtimoiy tarmoqlarda video tomosha qilishni",
      "B": "Kompyuterni elektr tarmog‘iga ulay olishni",
      "C": "Raqamli texnologiyalardan xavfsiz, samarali va ongli foydalanish ko‘nikmasini",
      "D": "Faqat kompyuter o‘yinlarini yuqori darajada o‘ynashni"
    },
    "correctOption": "C",
    "explanation": "Raqamli savodxonlik axborotni topish, tanqidiy baholash, yaratish, xavfsiz muloqot qilish va texnologiyalardan unumli foydalanishni o‘z ichiga oladi."
  },
  {
    "id": "ks8-q2",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Internetda muloqot qilish odobi va axloq qoidalari qanday ataladi?",
    "options": {
      "A": "Algoritm",
      "B": "Arxitektura",
      "C": "Hosting",
      "D": "Netiket (Raqamli madaniyat)"
    },
    "correctOption": "D",
    "explanation": "Netiket (Network + Etiquette) internetda hurmat, xushmuomalalik va mas’uliyat bilan muloqot qilish qoidalaridir."
  },
  {
    "id": "ks8-q3",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Insonning internetdagi barcha harakatlari (izohlar, rasmlar, qidiruvlar) qoldiradigan ma’lumotlar to‘plami nima deb ataladi?",
    "options": {
      "A": "Fayl kengaytmasi",
      "B": "Kesh xotira",
      "C": "Raqamli iz (Digital Footprint)",
      "D": "Operatsion tizim"
    },
    "correctOption": "C",
    "explanation": "Raqamli iz — internetda joylashtirgan postlar, izohlar, layklar va tashriflar natijasida qoladigan uzoq muddatli ma’lumotlar izidir."
  },
  {
    "id": "ks8-q4",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Odamlar diqqatini tortish yoki aldash maqsadida ataylab tarqatiladigan yolg‘on xabarlar qanday ataladi?",
    "options": {
      "A": "Drayver",
      "B": "Kursor",
      "C": "Backup",
      "D": "Feyk (Fake news)"
    },
    "correctOption": "D",
    "explanation": "Feyk xabarlar haqiqatga to‘g‘ri kelmaydigan, tekshirilmagan yoki ataylab buzib ko‘rsatilgan yolg‘on axborotlardir."
  },
  {
    "id": "ks8-q5",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Chat va elektron xatlarda butun matnni KATTA HARFLARDA (CAPS LOCK bilan) yozish netiketda qanday qabul qilinadi?",
    "options": {
      "A": "Baqirish yoki qo‘pol ohang sifatida",
      "B": "Eng chiroyli hurmat belgisi sifatida",
      "C": "Matnni tezroq yuborish usuli sifatida",
      "D": "Xatoni avtomatik tuzatish sifatida"
    },
    "correctOption": "A",
    "explanation": "Onlayn muloqotda HAMMA SO‘ZNI KATTA HARFDA yozish baqirish ma’nosini beradi va netiketga zid hisoblanadi."
  },
  {
    "id": "ks8-q6",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Internetda birovni haqorat qilish, masxara qilish yoki qo‘rqitish holati nima deb ataladi?",
    "options": {
      "A": "Fact-checking",
      "B": "Touch typing",
      "C": "Kiberbulling (Cyberbullying)",
      "D": "Cloud storage"
    },
    "correctOption": "C",
    "explanation": "Kiberbulling — raqamli vositalar orqali boshqa shaxsga ruhiy zarar yetkazish bo‘lib, qonun va axloqqa ziddir."
  },
  {
    "id": "ks8-q7",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Boshqa muallifning matni yoki loyihasini manbasini ko‘rsatmasdan o‘ziniki qilib taqdim etish nima deyiladi?",
    "options": {
      "A": "Arxivlash",
      "B": "Shifrlash",
      "C": "Plagiat (ko‘chirmachilik)",
      "D": "Sertifikatlash"
    },
    "correctOption": "C",
    "explanation": "Plagiat mualliflik huquqini buzish hisoblanadi; boshqa manbadan foydalanganda albatta muallif va manbani ko‘rsatish kerak."
  },
  {
    "id": "ks8-q8",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "easy",
    "category": "practical",
    "text": "Ijtimoiy tarmoqlarda qaysi ma’lumotlarni hamma uchun ochiq (Public) qilib joylashtirmaslik kerak?",
    "options": {
      "A": "Uy manzili, pasport/guvohnoma rasmi va bank kartasi raqami",
      "B": "Ochiq maktab tadbiri e’loni",
      "C": "Tabiat manzarasi surati",
      "D": "Sevimli kitob nomi va fan qiziqishlari"
    },
    "correctOption": "A",
    "explanation": "Shaxsiy maxfiy ma’lumotlarni ochiq ulashish firibgarlar uchun xavfli imkoniyat yaratadi."
  },
  {
    "id": "ks8-q9",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi xabar matnini tahlil qiling: unda qaysi FEYK xabar belgilari mavjud?",
    "code": "Xabar: \"SHOSHILINCH! Ertaga butun internet o‘chiriladi! Bu xabarni 10 ta do‘stingizga yubormasangiz hisobingiz yopiladi!\" (Manba ko‘rsatilmagan)",
    "options": {
      "A": "Sana va muallif aniq ko‘rsatilgani",
      "B": "Vahima uyg‘otish, zudlik bilan tarqatishga undash va rasmiy manba yo‘qligi",
      "C": "Ilmiy tadqiqot natijalari keltirilgani",
      "D": "Rasmiy davlat saytiga havola berilgani"
    },
    "correctOption": "B",
    "explanation": "Vahima, '10 kishiga yuboring' chaqirig‘i va manbasizlik — feyk xabarlarning eng tipik belgilaridir.",
    "codeExplanation": "Bunday xabarlarni tarqatishdan oldin rasmiy manbalardan tekshirish (fact-checking) shart."
  },
  {
    "id": "ks8-q10",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi axborotni tekshirish (Fact-checking) bosqichlaridan qaysi biri eng to‘g‘ri tartibda?",
    "code": "1) Manbani tekshirish (kim yozgan?)\n2) Boshqa 2–3 ishonchli rasmiy manbadan solishtirish\n3) Sana va kontekstni aniqlash\n4) Keyin xulosa chiqarish",
    "options": {
      "A": "Sana eski bo‘lsa ham yangi deb ulashish mumkin",
      "B": "Faqat sarlavhani o‘qib darhol tarqatish kerak",
      "C": "Manbani tekshirish shart emas, rasm bo‘lsa kifoya",
      "D": "Bu 4 bosqich ishonchli axborotni aniqlashning to‘g‘ri usulidir"
    },
    "correctOption": "D",
    "explanation": "Manba, muqobil tasdiq va sanani tekshirish yolg‘on axborotga aldanib qolishning oldini oladi.",
    "codeExplanation": "Ko‘pincha eski videolar yangi voqea sifatida tarqatiladi."
  },
  {
    "id": "ks8-q11",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi ikki turdagi raqamli iz o‘rtasidagi farq nimada?",
    "code": "Faol raqamli iz:  O‘zingiz joylagan postlar, izohlar, rasmlar\nPassiv raqamli iz: Saytlar avtomatik yig‘adigan IP, cookie, qidiruv tarixi",
    "options": {
      "A": "Faol iz faqat telefonda, passiv iz faqat printerda bo‘ladi",
      "B": "Faol izni o‘zingiz ongli yaratasiz, passiv iz avtomatik yig‘iladi",
      "C": "Passiv izni foydalanuvchi qo‘lda yozib chiqadi",
      "D": "Faol iz hech qachon boshqalarga ko‘rinmaydi"
    },
    "correctOption": "B",
    "explanation": "Faol raqamli iz — foydalanuvchi ataylab ulashgan kontent; passiv iz — brauzer va saytlar fonda yig‘adigan texnik ma’lumotlardir.",
    "codeExplanation": "Ikkala iz ham onlayn obro‘ va maxfiylikka ta’sir qiladi."
  },
  {
    "id": "ks8-q12",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi sinf guruhida ustozga tungi soat 02:30 da: 'Assalom, ertaga dars bormi tez javob bering!!!' deb yozdi. Bu yerda qaysi netiket qoidasi buzilgan?",
    "code": "Vaqt: 02:30 | Matn: 'tez javob bering!!!'",
    "options": {
      "A": "Sinf guruhida savol berish taqiqlangan",
      "B": "Muloqot vaqti hurmat qilinmagan va talabchan ohang ishlatilgan",
      "C": "Salom berish noto‘g‘ri bo‘lgan",
      "D": "Xabar o‘zbek tilida yozilgan"
    },
    "correctOption": "B",
    "explanation": "Netiketga ko‘ra, ish va o‘qishdan tashqari tungi vaqtlarda bezovta qilmaslik va muloyim ohangda yozish kerak.",
    "codeExplanation": "Ko‘p undov belgilari (!!!) ham keskin ohangni bildiradi."
  },
  {
    "id": "ks8-q13",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi referat tayyorlashda Vikipediyadan 5 sahifa matnni aynan ko‘chirib, muallif sifatida faqat o‘z ismini yozdi. Qaysi xatoga yo‘l qo‘yildi?",
    "code": "Hujjat: 100% ko‘chirilgan matn, manba ko‘rsatilmagan",
    "options": {
      "A": "Plagiatga yo‘l qo‘yilgan va manba ko‘rsatilmagan",
      "B": "Referat 5 sahifadan kam bo‘lishi shart",
      "C": "Matnni rangli shriftda yozmagan",
      "D": "Vikipediyadan umuman ma’lumot o‘qib bo‘lmaydi"
    },
    "correctOption": "A",
    "explanation": "Axborotni o‘qib tushunib, o‘z so‘zi bilan tahlil qilib yozish va foydalanilgan manbalar ro‘yxatini ko‘rsatish ilmiy halollik talabidir.",
    "codeExplanation": "Plagiat akademik va raqamli madaniyatga zid."
  },
  {
    "id": "ks8-q14",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "medium",
    "category": "terms",
    "text": "Odamlar e’tiborini tortib havolani bosishga majbur qiluvchi bo‘rttirilgan, shov-shuvli sarlavha nima deyiladi?",
    "options": {
      "A": "Klikbeyt (Clickbait)",
      "B": "Podkast",
      "C": "Drayver",
      "D": "Arxiv"
    },
    "correctOption": "A",
    "explanation": "Klikbeyt ('Ishonmaysiz! 5 daqiqada boyib keting!') foydalanuvchini chalg‘itib ko‘rishlar sonini oshirish usulidir."
  },
  {
    "id": "ks8-q15",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi ikki manbadan qaysi biri ilmiy yoki o‘quv loyihasi uchun ishonchliroq?",
    "code": "1) Rasmiy universitet sayti (.edu) yoki ilmiy ensiklopediya\n2) Anonim foydalanuvchining manbasiz Telegram izohi",
    "options": {
      "A": "Ikkalasi teng darajada ishonchli",
      "B": "Ikkalasidan ham foydalanib bo‘lmaydi",
      "C": "2-manba ishonchliroq",
      "D": "1-manba ishonchliroq"
    },
    "correctOption": "D",
    "explanation": "Rasmiy ta’lim muassasalari (.edu, .gov.uz) va ekspertlar tekshirgan ilmiy manbalar anonim izohlardan ancha ishonchlidir.",
    "codeExplanation": "Manba obro‘si va ekspert tekshiruvi axborot sifatini belgilaydi."
  },
  {
    "id": "ks8-q16",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi holatda do‘stingizning ruxsatisiz uning noqulay rasmini guruhga joylashtirish qaysi prinsipni buzadi?",
    "code": "Holat: Do‘stining ruxsatisiz rasmini ommaviy kanalga joylash",
    "options": {
      "A": "Fayl formatlash qoidalarini",
      "B": "Shaxsiy daxlsizlik va raqamli axloq qoidalarini",
      "C": "Internet tezligi standartlarini",
      "D": "Klaviatura ergonomikasini"
    },
    "correctOption": "B",
    "explanation": "Boshqa insonning surati yoki shaxsiy ma’lumotini uning roziligisiz tarqatish raqamli madaniyat va shaxsiy huquqlarni buzadi.",
    "codeExplanation": "Har bir insonning shaxsiy hayot daxlsizligi hurmat qilinishi shart."
  },
  {
    "id": "ks8-q17",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi: 'Internetda yozgan izohimni 1 kundan keyin o‘chirsam, u butunlay yo‘qoladi va hech kim ko‘ra olmaydi' deb o‘ylamoqda. Bu fikrdagi xato nima?",
    "code": "Fikr: O‘chirilgan post butunlay izsiz yo‘qoladi",
    "options": {
      "A": "Internetda postlarni umuman o‘chirish tugmasi yo‘q",
      "B": "O‘chirilgan post hamma kompyuterga printerdan chiqadi",
      "C": "Kimdir skrinshot olgan yoki sayt keshida saqlanib qolgan bo‘lishi mumkin",
      "D": "Post o‘chirilsa telefon ham o‘chib qoladi"
    },
    "correctOption": "C",
    "explanation": "Internetga bir marta joylangan ma’lumot skrinshot, arxiv yoki ulashishlar orqali abadiy qolib ketishi mumkin — shuning uchun avval o‘ylab, keyin joylash kerak.",
    "codeExplanation": "Raqamli izni to‘liq o‘chirish deyarli imkonsiz."
  },
  {
    "id": "ks8-q18",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Agar internetda kiberbulling (haqorat yoki tahdid) ga duch kelsangiz, eng to‘g‘ri birinchi qadamlar qaysi?",
    "options": {
      "A": "Uy manzilini yuborib uchrashuvga chaqirish",
      "B": "Javob qaytarmaslik, dalil uchun skrinshot olish, bloklash va kattalarga xabar berish",
      "C": "Undan ham qo‘polroq so‘zlar bilan urishib ketish",
      "D": "Barcha parollarini o‘sha odamga yuborish"
    },
    "correctOption": "B",
    "explanation": "Kiberbullingda tajovuzkorni bloklash, dalillarni saqlash va ota-ona yoki o‘qituvchiga murojaat qilish eng xavfsiz yo‘ldir."
  },
  {
    "id": "ks8-q19",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Ta’limda raqamli texnologiyalardan samarali foydalanishga qaysi misol mos keladi?",
    "options": {
      "A": "Vazifani tekshirmasdan begona saytdan ko‘chirib topshirish",
      "B": "Dars paytida tinimsiz qisqa ko‘ngilochar videolar ko‘rish",
      "C": "Kechasi soat 3 gacha kompyuter o‘ynash",
      "D": "Onlayn kurslar, elektron lug‘atlar va interaktiv testlar orqali bilim olish"
    },
    "correctOption": "D",
    "explanation": "Raqamli texnologiyalar o‘qish, til o‘rganish, dasturlash va tadqiqot qilish uchun kuchli vositadir."
  },
  {
    "id": "ks8-q20",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "medium",
    "category": "theory",
    "text": "Mualliflik huquqini buzmasdan bepul foydalanish mumkin bo‘lgan rasm va materiallar qaysi litsenziya ostida beriladi?",
    "options": {
      "A": "Top Secret",
      "B": "Malware License",
      "C": "Closed Key",
      "D": "Creative Commons (CC)"
    },
    "correctOption": "D",
    "explanation": "Creative Commons (CC) litsenziyasi muallif shartlariga (masalan, ismini ko‘rsatishga) rioya qilgan holda asardan qonuniy foydalanishga ruxsat beradi."
  },
  {
    "id": "ks8-q21",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Sun’iy intellekt (AI) yordamida yaratilgan soxta video va ovoz yozuvlari (masalan, mashhur shaxs aytmagan gapni aytgandek ko‘rsatish) nima deb ataladi?",
    "code": "Texnologiya: AI yuz va ovozni soxtalashtirish",
    "options": {
      "A": "Deepfake",
      "B": "Firewall",
      "C": "Spreadsheet",
      "D": "Bookmark"
    },
    "correctOption": "A",
    "explanation": "Deepfake sun’iy intellekt orqali inson yuzi va ovozini haqiqiydek soxtalashtiradi; shuning uchun shov-shuvli videolarni ham rasmiy manbadan tekshirish zarur.",
    "codeExplanation": "Deepfake zamonaviy dezinformatsiya tahdidlaridan biridir."
  },
  {
    "id": "ks8-q22",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi 'Raqamli farovonlik' (Digital Wellbeing) rejasidan qaysi band sog‘liq uchun eng foydali?",
    "code": "20-20-20 qoidasi: Har 20 daqiqada -> 20 fut (6 metr) uzoqqa -> 20 soniya qarash",
    "options": {
      "A": "Ko‘z mushaklarini dam oldirib ko‘rish qobiliyatini asraydi",
      "B": "Klaviatura tezligini 20 WPM ga tushiradi",
      "C": "Kompyuter batareyasini 20 soatga uzaytiradi",
      "D": "Internet tezligini 20% ga oshiradi"
    },
    "correctOption": "A",
    "explanation": "20-20-20 qoidasi ekran qarshisida uzoq ishlaganda ko‘z quruqlashishi va charchashining oldini oladi.",
    "codeExplanation": "Har 45–60 daqiqada turib yengil harakat qilish ham foydalidir."
  },
  {
    "id": "ks8-q23",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "hard",
    "category": "bug_finding",
    "text": "Bitta rasm haqiqatan bugungi voqeaga tegishlimi yoki 5 yil oldingi boshqa davlatdagi rasmmi — buni qanday tekshirish mumkin?",
    "code": "Vaziyat: Shubhali yangilikdagi rasmning asl manbasini topish",
    "options": {
      "A": "Rasmni printerdan chiqarib ko‘rish orqali",
      "B": "Rasm nomini o‘zgartirish orqali",
      "C": "Teskari rasm qidiruvi (Google Lens / Reverse Image Search) orqali",
      "D": "Rasmni qora-oq rangga o‘tkazib ko‘rish orqali"
    },
    "correctOption": "C",
    "explanation": "Google Lens yoki teskari rasm qidiruvi ushbu surat internetda birinchi marta qachon va qaysi voqeada e’lon qilinganini ko‘rsatib beradi.",
    "codeExplanation": "Bu jurnalistlar va fact-checkerlar ishlatadigan eng samarali usuldir."
  },
  {
    "id": "ks8-q24",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Ijtimoiy tarmoqlar tavsiya algoritmlari foydalanuvchiga faqat o‘zi yoqtirgan bir xil fikrlarni ko‘rsatib qo‘yishi qanday ataladi?",
    "options": {
      "A": "Bulutli xotira",
      "B": "Filtr pufakchasi (Filter Bubble)",
      "C": "Ochiq kod",
      "D": "Raqamli imzo"
    },
    "correctOption": "B",
    "explanation": "Filter Bubble tufayli inson turli nuqtai nazarlarni ko‘rmay qolishi mumkin; shuning uchun turli ishonchli manbalarni solishtirish muhim."
  },
  {
    "id": "ks8-q25",
    "topicId": "topic-8",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Kelajakda universitet yoki ishga kirishda ijobiy raqamli iz (Digital Footprint) qoldirish uchun nima qilish ma’qul?",
    "options": {
      "A": "Birovlarning ishini ko‘chirib joylashtirish",
      "B": "Tekshirilmagan feyk xabarlarni tarqatish",
      "C": "Begona postlar ostida qo‘pol izohlar qoldirish",
      "D": "Foydali loyihalar, o‘quv yutuqlari va madaniyatli muloqot bilan faol bo‘lish"
    },
    "correctOption": "D",
    "explanation": "Ish beruvchilar va ta’lim muassasalari ko‘pincha nomzodning ochiq raqamli profilini ko‘rib chiqadilar."
  },
  {
    "id": "ks8-q26",
    "topicId": "topic-8",
    "type": "open",
    "difficulty": "easy",
    "category": "terms",
    "text": "Internetda ataylab tarqatiladigan yolg‘on xabarlar qisqacha qanday 4 harfli so‘z bilan ataladi?",
    "acceptedAnswers": [
      "Feyk",
      "feyk",
      "Fake",
      "fake"
    ],
    "requiresMentorReview": false,
    "explanation": "Feyk (Fake news) — tekshirilmagan yoki ataylab to‘qib chiqarilgan yolg‘on xabar."
  },
  {
    "id": "ks8-q27",
    "topicId": "topic-8",
    "type": "open",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Internetda muloqot qilish odob-axloq qoidalarining qisqa nomini yozing (Network + Etiquette).",
    "code": "Network + Etiquette = ???",
    "acceptedAnswers": [
      "Netiket",
      "netiket",
      "Netiquette",
      "netiquette"
    ],
    "requiresMentorReview": false,
    "explanation": "Netiket — internetda hurmat va madaniyat bilan muloqot qilish qoidalari majmuidir.",
    "codeExplanation": "Ushbu atama inglizcha network va etiquette so‘zlaridan olingan."
  },
  {
    "id": "ks8-q28",
    "topicId": "topic-8",
    "type": "open",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Birovning tayyor matnini manbasini ko‘rsatmasdan o‘ziniki qilib topshirish qanday ataladi?",
    "code": "Xato: Muallifni ko‘rsatmasdan to‘liq ko‘chirish",
    "acceptedAnswers": [
      "Plagiat",
      "plagiat"
    ],
    "requiresMentorReview": false,
    "explanation": "Plagiat — boshqa muallifning ijodiy yoki ilmiy ishini ruxsatsiz o‘zlashtirishdir.",
    "codeExplanation": "Har qanday iqtibosda asl manba ko‘rsatilishi shart."
  },
  {
    "id": "ks8-q29",
    "topicId": "topic-8",
    "type": "open",
    "difficulty": "medium",
    "category": "theory",
    "text": "Raqamli iz (Digital Footprint) nima ekanligini va nima uchun unga ehtiyotkor bo‘lish kerakligini qisqacha yozing.",
    "acceptedAnswers": [
      "internetdagi barcha harakatlar izi uzoq vaqt saqlanib qoladi"
    ],
    "requiresMentorReview": true,
    "explanation": "Raqamli iz — internetda qoldirgan post, izoh, surat va tashriflarimiz tarixi bo‘lib, u uzoq vaqt saqlanib qoladi va obro‘imizga ta’sir ko‘rsatadi."
  },
  {
    "id": "ks8-q30",
    "topicId": "topic-8",
    "type": "open",
    "difficulty": "hard",
    "category": "practical",
    "text": "Sun’iy intellekt yordamida inson yuzi va ovozini soxtalashtiruvchi video texnologiyasining inglizcha nomini yozing.",
    "acceptedAnswers": [
      "Deepfake",
      "deepfake"
    ],
    "requiresMentorReview": false,
    "explanation": "Deepfake sun’iy intellekt asosida soxta video va audio yaratish texnologiyasidir."
  },
  {
    "id": "ks9-q1",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Raqamli transformatsiya (Digital Transformation) deganda nima tushuniladi?",
    "options": {
      "A": "Faqat bitta eski kompyuterni yangisiga almashtirish",
      "B": "Qog‘oz kitoblarning hammasini yo‘q qilib tashlash",
      "C": "Ish va xizmat jarayonlarini raqamli texnologiyalar asosida tubdan yangilash",
      "D": "Kompyuter monitorini kattaroq ekranga almashtirish"
    },
    "correctOption": "C",
    "explanation": "Raqamli transformatsiya — ta’lim, biznes va davlat xizmatlarini zamonaviy raqamli tizimlar orqali tez, qulay va samarali shaklga o‘tkazishdir."
  },
  {
    "id": "ks9-q2",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Elektron hujjat aylanishi qog‘oz hujjat aylanishidan qaysi asosiy afzalligi bilan ajralib turadi?",
    "options": {
      "A": "Faqat pochta orqali 1 haftada yetib borishi",
      "B": "Hujjatni faqat bitta odam o‘qiy olishi",
      "C": "Tezkor almashish, qog‘oz tejash va oson qidiruv imkoniyati",
      "D": "Har bir sahifani qo‘lda qayta yozish zarurati"
    },
    "correctOption": "C",
    "explanation": "Elektron hujjatlar soniyalar ichida yuboriladi, arxivda oson topiladi va qog‘oz hamda vaqt xarajatlarini keskin kamaytiradi."
  },
  {
    "id": "ks9-q3",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "O‘zbekistonda fuqarolarga masofadan davlat xizmatlarini ko‘rsatuvchi Yagona interaktiv davlat xizmatlari portali qaysi?",
    "options": {
      "A": "my.gov.uz",
      "B": "youtube.com",
      "C": "wikipedia.org",
      "D": "github.com"
    },
    "correctOption": "A",
    "explanation": "my.gov.uz (YaIDXP) orqali ma’lumotnomalar olish, ariza topshirish va to‘lovlarni uyidan chiqmasdan bajarish mumkin."
  },
  {
    "id": "ks9-q4",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Inson aralashuvisiz takroriy ishlarni dasturlar yordamida bajarish jarayoni nima deb ataladi?",
    "options": {
      "A": "Formatlash",
      "B": "Chop etish",
      "C": "Skanerlash",
      "D": "Avtomatlashtirish"
    },
    "correctOption": "D",
    "explanation": "Avtomatlashtirish hisob-kitob, bildirishnoma yuborish va hisobot tayyorlash kabi takroriy amallarni tez hamda xatosiz bajaradi."
  },
  {
    "id": "ks9-q5",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Ta’lim sohasidagi raqamli transformatsiyaga qaysi tizim eng aniq misol bo‘ladi?",
    "options": {
      "A": "Elektron kundalik, onlayn test va masofaviy ta’lim platformalari",
      "B": "Sinfxona bo‘r va qora doskasi",
      "C": "Maktab qo‘ng‘irog‘i",
      "D": "Qog‘oz daftar va ruchka"
    },
    "correctOption": "A",
    "explanation": "Elektron kundalik (eMaktab), onlayn kurslar va avtomatik test tizimlari ta’limni shaffof va qulay qiladi."
  },
  {
    "id": "ks9-q6",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Elektron hujjatga qonuniy kuch beruvchi va shaxsni tasdiqlovchi raqamli vosita nima deb ataladi?",
    "options": {
      "A": "Ekran skrinshoti",
      "B": "Elektron raqamli imzo (ERI)",
      "C": "Brauzer xatcho‘pi",
      "D": "Fayl kengaytmasi"
    },
    "correctOption": "B",
    "explanation": "ERI (Elektron raqamli imzo) qog‘ozdagi qo‘l imzosi bilan teng huquqiy kuchga ega bo‘lib, hujjat haqiqiyligini tasdiqlaydi."
  },
  {
    "id": "ks9-q7",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Raqamli transformatsiyaning uchta asosiy afzalligi qaysi javobda to‘g‘ri ko‘rsatilgan?",
    "options": {
      "A": "Tezkorlik, qulaylik va samaradorlik",
      "B": "Sekinlik, murakkablik va qimmatlik",
      "C": "Qog‘ozbozlik, navbat va kechikish",
      "D": "Faqat oflayn ishlash, qo‘lda yozish va kutish"
    },
    "correctOption": "A",
    "explanation": "Raqamlashtirish xizmat ko‘rsatish vaqtini qisqartiradi, masofadan qulaylik beradi va xatolarni kamaytirib samaradorlikni oshiradi."
  },
  {
    "id": "ks9-q8",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "easy",
    "category": "practical",
    "text": "Bankka borib navbat kutmasdan kommunal to‘lovlarni telefondan to‘lash qaysi sohadagi raqamli xizmatga misol?",
    "options": {
      "A": "Onlayn to‘lovlar va mobil banking (FinTech)",
      "B": "Grafik dizayn",
      "C": "Video montaj",
      "D": "3D modellashtirish"
    },
    "correctOption": "A",
    "explanation": "Payme, Click, Uzum Bank kabi mobil ilovalar moliya sohasidagi raqamli transformatsiyaning yorqin namunasidir."
  },
  {
    "id": "ks9-q9",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi taqqoslash jadvalida 'Raqamli jarayon' ning ustunligi nimada ko‘rinmoqda?",
    "code": "An’anaviy usul: Idoraga borish -> Navbat (2 soat) -> Qog‘oz ariza -> 5 kun kutish\nRaqamli usul:   my.gov.uz -> Onlayn ariza (3 daqiqa) -> Elektron ma’lumotnoma (QR-kodli)",
    "options": {
      "A": "Raqamli usulda ko‘proq qog‘oz sarflanadi",
      "B": "Vaqt tejaladi, navbat yo‘qoladi va hujjat QR-kod bilan tekshiriladi",
      "C": "An’anaviy usul 100 barobar tezroq ishlaydi",
      "D": "QR-kodli hujjat hech qayerda o‘tmaydi"
    },
    "correctOption": "B",
    "explanation": "Elektron davlat xizmatlari vaqt va transport xarajatini tejaydi, QR-kod esa hujjatning haqiqiyligini soniyada tekshirish imkonini beradi.",
    "codeExplanation": "QR-kod orqali hujjat soxtalashtirilmaganligi darhol aniqlanadi."
  },
  {
    "id": "ks9-q10",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi 3 ta tushunchani oddiydan murakkabga qarab to‘g‘ri tahlil qiling.",
    "code": "1) Raqamlashtirish (Digitization): Qog‘ozni skanerlab PDF qilish\n2) Raqamli jarayon (Digitalization): Elektron jurnalda baho qo‘yish\n3) Raqamli transformatsiya: Butun maktab tizimini aqlli platformaga o‘tkazish",
    "options": {
      "A": "Uchala tushuncha mutlaqo bir xil ma’noga ega",
      "B": "Transformatsiya faqat printer sotib olishdan iborat",
      "C": "Transformatsiya eng keng qamrovli tizimli o‘zgarishdir",
      "D": "Qog‘ozni skanerlash to‘liq raqamli transformatsiya hisoblanadi"
    },
    "correctOption": "C",
    "explanation": "Oddiy skanerlash (digitization) faqat formatni o‘zgartiradi; raqamli transformatsiya esa butun tashkilot ishlash madaniyati va biznes jarayonini yangilaydi.",
    "codeExplanation": "Bosqichlar: Digitization -> Digitalization -> Digital Transformation."
  },
  {
    "id": "ks9-q11",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Elektron tijorat (E-commerce) do‘konida quyidagi qaysi bosqich avtomatlashtirilgan?",
    "code": "Mijoz savatga qo‘shdi -> Onlayn to‘lov -> Avto-chek (SMS/Email) -> Kuryer buyurtmasi",
    "options": {
      "A": "Faqat do‘kon devorini bo‘yash",
      "B": "Hech bir bosqich avtomatlashtirilmagan",
      "C": "Mahsulotni qo‘lda qog‘oz daftarga yozib chiqish",
      "D": "To‘lov qabul qilish, chek yuborish va buyurtmani rasmiylashtirish"
    },
    "correctOption": "D",
    "explanation": "E-commerce tizimlari to‘lov, hisob-kitob, ombor qoldig‘i va yetkazib berish holatini avtomatik boshqaradi.",
    "codeExplanation": "Bu biznesga bir vaqtda minglab mijozlarga xizmat ko‘rsatish imkonini beradi."
  },
  {
    "id": "ks9-q12",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Korxona barcha qog‘oz hujjatlarini raqamli bazaga o‘tkazdi, lekin xodimlarni o‘qitmadi va kiberxavfsizlikni yo‘lga qo‘ymadi. Qanday xavf yuzaga keladi?",
    "code": "Holat: Yangi IT tizim bor | Xodimlar o‘qitilmagan | Parollar zaif",
    "options": {
      "A": "Kompyuterlar o‘z-o‘zidan qog‘ozga aylanib qoladi",
      "B": "Tizimdan noto‘g‘ri foydalanish va ma’lumotlar sizib chiqish xavfi",
      "C": "Hech qanday muammo bo‘lmaydi, dastur hammasini o‘zi hal qiladi",
      "D": "Internet tezligi keskin oshib ketadi"
    },
    "correctOption": "B",
    "explanation": "Raqamli transformatsiya faqat texnologiya emas — xodimlar malakasini oshirish va axborot xavfsizligini ta’minlash ham majburiydir.",
    "codeExplanation": "Inson omili va xavfsizlik e’tiborsiz qolsa, raqamli tizim samarasi pasayadi."
  },
  {
    "id": "ks9-q13",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi fikrlardan qaysi biri raqamli transformatsiya haqida NOTO‘G‘RI tushuncha?",
    "code": "1) Raqamli transformatsiya insonlarning vaqtini tejaydi\n2) U davlat xizmatlarida shaffoflikni oshiradi\n3) Raqamli tizimga o‘tgach endi xavfsizlik va zaxira nusxa shart emas\n4) U doimiy o‘rganish va moslashuvchanlikni talab qiladi",
    "options": {
      "A": "3-fikr noto‘g‘ri",
      "B": "2-fikr noto‘g‘ri",
      "C": "1-fikr noto‘g‘ri",
      "D": "4-fikr noto‘g‘ri"
    },
    "correctOption": "A",
    "explanation": "Raqamli tizimlarga o‘tilgan sari kiberxavfsizlik va zaxira nusxalar (Backup) ahamiyati yanada ortadi, kamaymaydi.",
    "codeExplanation": "Ma’lumotlarni himoyalash raqamli transformatsiyaning ajralmas qismidir."
  },
  {
    "id": "ks9-q14",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "medium",
    "category": "terms",
    "text": "Davlat va fuqarolar o‘rtasidagi barcha xizmatlarni internet orqali amalga oshiruvchi tizim qanday ataladi?",
    "options": {
      "A": "Antivirus bazasi",
      "B": "Elektron hukumat (E-Government)",
      "C": "Lokal tarmoq (LAN)",
      "D": "Operatsion tizim"
    },
    "correctOption": "B",
    "explanation": "Elektron hukumat davlat idoralari faoliyatini raqamlashtirib, fuqarolar va biznesga tez hamda shaffof xizmat ko‘rsatadi."
  },
  {
    "id": "ks9-q15",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Tibbiyot sohasida elektron tibbiy karta joriy etilganda qanday asosiy qulaylik yaratiladi?",
    "code": "Bemor ID -> Elektron baza -> Tahlillar, retseptlar va tashxislar tarixi",
    "options": {
      "A": "Dorilar internet kabeli orqali yetkaziladi",
      "B": "Bemor hech qachon kasal bo‘lmaydi",
      "C": "Shifokorlarga ehtiyoj butunlay yo‘qoladi",
      "D": "Shifokor bemorning kasallik tarixini istalgan klinikada tez ko‘ra oladi"
    },
    "correctOption": "D",
    "explanation": "Elektron tibbiy karta qog‘oz daftarcha yo‘qolishining oldini oladi va shifokorga aniq tashxis qo‘yishda yordam beradi.",
    "codeExplanation": "Bunda bemor ma’lumotlarining maxfiyligi qat’iy himoyalanadi."
  },
  {
    "id": "ks9-q16",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Sinfda 30 ta o‘quvchining testini qog‘ozda tekshirishga 45 daqiqa, onlayn platformada avtomatik tekshirishga esa 1 soniya ketadi. Bu qaysi ko‘rsatkichni bildiradi?",
    "code": "Qog‘oz test: 45 daqiqa | Onlayn test: 1 soniya + avtomatik diagramma",
    "options": {
      "A": "O‘qituvchi natijalarni ko‘ra olmasligini",
      "B": "Test sifatining pasayishini",
      "C": "Onlayn testda savollar bo‘lmasligini",
      "D": "Avtomatlashtirish orqali samaradorlik va tezkorlik oshishini"
    },
    "correctOption": "D",
    "explanation": "Avtomatik baholash o‘qituvchi vaqtini tejaydi va darhol xatolar statistikasini chiqarib beradi.",
    "codeExplanation": "O‘qituvchi tejagan vaqtini o‘quvchilarning zaif mavzularini tushuntirishga sarflaydi."
  },
  {
    "id": "ks9-q17",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Elektron hujjatni QR-kod orqali tekshirayotganda shubhali notanish sayt ochilib qoldi. Nimani tekshirish kerak?",
    "code": "Kutilgan domen: repo.gov.uz\nOchilgan domen: repo-gov-free.xyz",
    "options": {
      "A": "QR-kod rangini o‘zgartirish kerak",
      "B": "Domen rasmiy .gov.uz emas, hujjat soxta bo‘lishi mumkin",
      "C": "Bu normal holat, hamma domenlar bir xil",
      "D": "Telefon kamerasini yuvish kerak"
    },
    "correctOption": "B",
    "explanation": "Rasmiy elektron hujjatlarning QR-kodi faqat haqiqiy davlat domeniga (.gov.uz) yo‘naltirishi shart.",
    "codeExplanation": "Soxta domen orqali qalbaki ma’lumotnoma ko‘rsatishga urinish mumkin."
  },
  {
    "id": "ks9-q18",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Raqamli transformatsiya davrida zamonaviy mutaxassis uchun eng muhim shaxsiy sifat qaysi?",
    "options": {
      "A": "Faqat bitta eski dasturni bilib qolish",
      "B": "Kompyutersiz ishlashni talab qilish",
      "C": "Yangiliklarni butunlay rad etish",
      "D": "Yangi texnologiyalarga tez moslashuvchanlik va doimiy o‘rganish"
    },
    "correctOption": "D",
    "explanation": "Texnologiyalar tez yangilanayotgani sababli moslashuvchanlik (adaptability) va umrbod ta’lim hal qiluvchi ahamiyatga ega."
  },
  {
    "id": "ks9-q19",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Onlayn taksi chaqirish ilovalari (masalan, Yandex Go) qaysi sohaning raqamli transformatsiyasidir?",
    "options": {
      "A": "Konchilik sanoati",
      "B": "Kutubxonachilik",
      "C": "Transport va logistika xizmatlari",
      "D": "Qishloq xo‘jaligi"
    },
    "correctOption": "C",
    "explanation": "GPS xarita, narxni oldindan hisoblash va naqdsiz to‘lov transport xizmatlarini butunlay yangi bosqichga olib chiqdi."
  },
  {
    "id": "ks9-q20",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "medium",
    "category": "theory",
    "text": "Raqamli tengsizlik (Digital Divide) tushunchasi nimani anglatadi?",
    "options": {
      "A": "Kompyuter monitorlarining o‘lcham farqini",
      "B": "Ikki fayl hajmi o‘rtasidagi ayirmani",
      "C": "Turli hudud va odamlarning internet hamda texnologiyalarga kirish imkoniyatidagi farqni",
      "D": "Matematikadagi bo‘lish amalini"
    },
    "correctOption": "C",
    "explanation": "Raqamli tengsizlikni kamaytirish uchun chekka hududlarga yuqori tezlikli internet va IT ta’lim olib kirilmoqda."
  },
  {
    "id": "ks9-q21",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi biznes jarayonida 'CRM tizimi' qaysi vazifani avtomatlashtiradi?",
    "code": "O‘quv markazi CRM: Yangi so‘rovlar -> Guruhga biriktirish -> To‘lov eslatmasi -> Davomat",
    "options": {
      "A": "Faqat sinfxona haroratini boshqarish",
      "B": "Fayllarni ZIP arxivga siqish",
      "C": "Kompyuter antivirusini yangilash",
      "D": "Mijozlar (o‘quvchilar) bilan munosabatlar, davomat va to‘lovlarni boshqarish"
    },
    "correctOption": "D",
    "explanation": "CRM (Customer Relationship Management) tashkilotlarga mijozlar bazasi, murojaatlar va xizmat sifatini tizimli boshqarish imkonini beradi.",
    "codeExplanation": "Ko‘plab o‘quv markazlari va kompaniyalar CRM orqali samaradorlikni oshiradi."
  },
  {
    "id": "ks9-q22",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "IoT (Internet of Things — Buyumlar interneti) ning aqlli uydagi qo‘llanilishiga qaysi misol mos keladi?",
    "code": "Telefon ilovasi <-> Internet <-> Aqlli termostat / Kamera / Chiroq",
    "options": {
      "A": "Oflayn kalkulyatorda qo‘shish bajarish",
      "B": "Uy harorati va yoritishni telefondan masofadan boshqarish",
      "C": "Oddiy mexanik qulfni kalit bilan ochish",
      "D": "Qog‘oz kitobni javonga qo‘yish"
    },
    "correctOption": "B",
    "explanation": "IoT datchik va maishiy qurilmalarni internetga ulab, ularni avtomatik yoki masofadan boshqarish imkonini beradi.",
    "codeExplanation": "Aqlli shahar (Smart City) va aqlli qishloq xo‘jaligi ham IoT ga tayanadi."
  },
  {
    "id": "ks9-q23",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "hard",
    "category": "bug_finding",
    "text": "Kompaniya onlayn do‘kon ochdi, lekin sayt mobil telefonlarda ochilganda tugmalar bosilmayapti va matnlar ekrandan chiqib ketmoqda. Qaysi muhim talab unutilgan?",
    "code": "Foydalanuvchilarning 80% i smartfondan kirmoqda -> Sayt moslashmagan",
    "options": {
      "A": "Serverda printer ulanmagan",
      "B": "Mahsulotlar narxi yozilmagan",
      "C": "Saytda juda kam reklama qo‘yilgan",
      "D": "Mobil moslashuvchan dizayn (Responsive Design) qilinmagan"
    },
    "correctOption": "D",
    "explanation": "Zamonaviy raqamli xizmatlar barcha ekran o‘lchamlariga (smartfon, planshet, kompyuter) qulay moslashishi shart.",
    "codeExplanation": "Aks holda mijozlarning aksariyati xizmatdan foydalana olmaydi."
  },
  {
    "id": "ks9-q24",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Tashkilot raqamli transformatsiyada ma’lumotlarga asoslangan qaror (Data-driven decision) qabul qilish uchun nimadan foydalanadi?",
    "options": {
      "A": "Tizim yig‘gan statistika, grafik va analitik hisobotlardan",
      "B": "Hech qanday ma’lumotsiz qaror chiqarishdan",
      "C": "Eski qog‘oz mish-mishlardan",
      "D": "Faqat taxmin va tasodifiy tanlovdan"
    },
    "correctOption": "A",
    "explanation": "Raqamli tizimlar aniq statistikani yig‘adi, bu esa rahbar va mentorlarga muammolarni aniq ko‘rib to‘g‘ri qaror chiqarish imkonini beradi."
  },
  {
    "id": "ks9-q25",
    "topicId": "topic-9",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "O‘zbekistonda barcha davlat axborot tizimlariga yagona login orqali kirishni ta’minlovchi identifikatsiya tizimi qaysi?",
    "options": {
      "A": "Steam ID",
      "B": "Wi-Fi ID",
      "C": "OneID (id.egov.uz)",
      "D": "GitHub ID"
    },
    "correctOption": "C",
    "explanation": "OneID fuqarolarga bitta yagona hisob orqali my.gov.uz va boshqa davlat elektron xizmatlariga xavfsiz kirish imkonini beradi."
  },
  {
    "id": "ks9-q26",
    "topicId": "topic-9",
    "type": "open",
    "difficulty": "easy",
    "category": "terms",
    "text": "Elektron raqamli imzoning o‘zbekcha 3 harfli qisqartmasini yozing.",
    "acceptedAnswers": [
      "ERI",
      "eri"
    ],
    "requiresMentorReview": false,
    "explanation": "ERI — Elektron raqamli imzo."
  },
  {
    "id": "ks9-q27",
    "topicId": "topic-9",
    "type": "open",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "O‘zbekistonning Yagona interaktiv davlat xizmatlari portali domen nomini yozing.",
    "code": "Portal: Yagona interaktiv davlat xizmatlari (___.___.__)",
    "acceptedAnswers": [
      "my.gov.uz",
      "https://my.gov.uz"
    ],
    "requiresMentorReview": false,
    "explanation": "my.gov.uz — O‘zbekiston fuqarolari uchun asosiy onlayn davlat xizmatlari portali.",
    "codeExplanation": ".gov.uz davlat tashkilotlari domen zonasidir."
  },
  {
    "id": "ks9-q28",
    "topicId": "topic-9",
    "type": "open",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi ro‘yxatdan raqamli xizmatga MISOL BO‘LMAYDIGAN bitta so‘z birikmasini yozing.",
    "code": "Ro‘yxat: Elektron kundalik, Mobil banking, Qog‘oz ariza, Onlayn test",
    "acceptedAnswers": [
      "Qog‘oz ariza",
      "qog'oz ariza",
      "qogoz ariza",
      "Qog'oz ariza"
    ],
    "requiresMentorReview": false,
    "explanation": "Qog‘oz ariza an’anaviy oflayn hujjat bo‘lib, raqamli xizmat emas.",
    "codeExplanation": "Qolgan uchtasi raqamli transformatsiya mahsulidir."
  },
  {
    "id": "ks9-q29",
    "topicId": "topic-9",
    "type": "open",
    "difficulty": "medium",
    "category": "theory",
    "text": "Raqamli transformatsiyaning kundalik hayot yoki ta’limdagi 2 ta foydasini qisqacha yozing.",
    "acceptedAnswers": [
      "vaqt tejaydi qulay tezkor qogoz kamayadi masofadan oqish"
    ],
    "requiresMentorReview": true,
    "explanation": "Raqamli transformatsiya vaqtni tejaydi, masofadan xizmat olish qulayligini beradi, qog‘oz sarfini kamaytiradi va jarayonlarni shaffof qiladi."
  },
  {
    "id": "ks9-q30",
    "topicId": "topic-9",
    "type": "open",
    "difficulty": "hard",
    "category": "practical",
    "text": "Buyumlar internetining (Internet of Things) 3 harfli inglizcha qisqartmasini yozing.",
    "acceptedAnswers": [
      "IoT",
      "iot",
      "IOT"
    ],
    "requiresMentorReview": false,
    "explanation": "IoT — Internet of Things (tarmoqqa ulangan aqlli qurilmalar tizimi)."
  },
  {
    "id": "ks10-q1",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Internet tarmog‘ida har bir ulangan qurilmani aniqlab beruvchi noyob raqamli manzil nima deb ataladi?",
    "options": {
      "A": "Fayl kengaytmasi",
      "B": "Kursor",
      "C": "Parol",
      "D": "IP-manzil"
    },
    "correctOption": "D",
    "explanation": "IP-manzil (masalan, 192.168.1.1) tarmoqdagi har bir qurilma va serverning unikal manzilidir."
  },
  {
    "id": "ks10-q2",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Veb-sayt fayllarini 24 soat internetda saqlab, foydalanuvchilarga ochib beruvchi server xizmati nima deyiladi?",
    "options": {
      "A": "Antivirus",
      "B": "Arxivator",
      "C": "Hosting",
      "D": "Skaner"
    },
    "correctOption": "C",
    "explanation": "Hosting (masalan, Netlify, Vercel, VPS) veb-sayt kodlari va fayllari joylashtiriladigan doimiy ishlaydigan server maydonidir."
  },
  {
    "id": "ks10-q3",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Odamlar eslab qolishi oson bo‘lgan sayt nomi (masalan, google.com yoki uzedu.uz) qanday ataladi?",
    "options": {
      "A": "Kesh fayli",
      "B": "Cookie",
      "C": "MAC-manzil",
      "D": "Domen nomi"
    },
    "correctOption": "D",
    "explanation": "Domen nomi murakkab raqamli IP-manzil o‘rniga odam o‘qishi qulay matnli nomdan foydalanish imkonini beradi."
  },
  {
    "id": "ks10-q4",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Domen nomini (masalan, google.com) unga mos IP-manzilga aylantirib beruvchi tizim nima?",
    "options": {
      "A": "DNS (Domain Name System)",
      "B": "PDF (Portable Document Format)",
      "C": "USB (Universal Serial Bus)",
      "D": "RAM (Random Access Memory)"
    },
    "correctOption": "A",
    "explanation": "DNS internetning telefon kitobi kabi ishlaydi: domen nomini qabul qilib, mos serverning IP-manzilini qaytaradi."
  },
  {
    "id": "ks10-q5",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "HTTPS protokolining oddiy HTTP dan asosiy farqi nimada?",
    "options": {
      "A": "HTTPS faqat kompyuterda, HTTP faqat telefonda ishlaydi",
      "B": "HTTPS ma’lumotlarni shifrlab xavfsiz uzatadi",
      "C": "HTTPS internetsiz ham saytlarni ochadi",
      "D": "HTTP faqat rasmlarni, HTTPS faqat matnni ochadi"
    },
    "correctOption": "B",
    "explanation": "HTTPS oxiridagi 'S' (Secure) SSL/TLS shifrlashni bildiradi — parol va ma’lumotlar yo‘lda begonalardan himoyalanadi."
  },
  {
    "id": "ks10-q6",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "O‘zbekiston Respublikasining milliy yuqori darajali domen zonasi qaysi?",
    "options": {
      "A": ".org",
      "B": ".uz",
      "C": ".net",
      "D": ".com"
    },
    "correctOption": "B",
    "explanation": ".uz — O‘zbekistonning milliy domen zonasi; .com tijorat, .org tashkilotlar uchun xalqaro domenlardir."
  },
  {
    "id": "ks10-q7",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Brauzer serverdan veb-sahifa fayllarini (HTML, CSS, JS) olgach nima qiladi?",
    "options": {
      "A": "Barcha fayllarni qog‘ozga chop etadi",
      "B": "Kompyuterni qayta ishga tushiradi",
      "C": "Ularni o‘qib, foydalanuvchiga chiroyli veb-sahifa sifatida chizib ko‘rsatadi",
      "D": "Ularni darhol savatchaga tashlaydi"
    },
    "correctOption": "C",
    "explanation": "Brauzer serverdan kelgan HTML (tuzilma), CSS (dizayn) va JavaScript (interaktivlik) kodlarini tahlil qilib ekranda ko‘rsatadi."
  },
  {
    "id": "ks10-q8",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "easy",
    "category": "practical",
    "text": "Sayt yaratib uni butun dunyo ko‘ra olishi uchun kamida qaysi ikki narsa kerak bo‘ladi?",
    "options": {
      "A": "Kolonka va mikrofon",
      "B": "Hosting (server) va domen nomi (manzil)",
      "C": "Printer va skaner",
      "D": "Fleshka va quloqchin"
    },
    "correctOption": "B",
    "explanation": "Sayt fayllari hostingga joylanadi, foydalanuvchilar kirishi uchun esa unga domen nomi (masalan, mening-saytim.uz) bog‘lanadi."
  },
  {
    "id": "ks10-q9",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi veb-sahifa ochilish zanjirida 2-bosqichda qaysi tizim ishlaydi?",
    "code": "1) Foydalanuvchi 'maktab.uz' ni yozdi\n2) [ ??? ] 'maktab.uz' -> 185.74.5.12 ga aylantirdi\n3) Brauzer 185.74.5.12 serveriga HTTPS so‘rov yubordi\n4) Server HTML/CSS/JS qaytardi",
    "options": {
      "A": "DNS serveri",
      "B": "Klaviatura drayveri",
      "C": "Antivirus dasturi",
      "D": "Printer navbati"
    },
    "correctOption": "A",
    "explanation": "Brauzer avval DNS serveridan domenning IP-manzilini so‘raydi, shundan keyingina to‘g‘ri hosting serveriga ulanadi.",
    "codeExplanation": "DNS bo‘lmasa foydalanuvchilar har bir saytning raqamli IP-manzilini yodlashiga to‘g‘ri kelardi."
  },
  {
    "id": "ks10-q10",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi URL manzilining qismlari qaysi javobda to‘g‘ri ajratilgan?",
    "code": "https://academy.uzedu.uz/darslar/8-sinf",
    "options": {
      "A": "Protokol: uz | Domen: darslar | Yo‘l: https",
      "B": "Protokol: /darslar | Domen: https | Yo‘l: academy.uzedu.uz",
      "C": "Protokol: 8-sinf | Domen: https | Yo‘l: .uz",
      "D": "Protokol: https | Domen: academy.uzedu.uz | Yo‘l: /darslar/8-sinf"
    },
    "correctOption": "D",
    "explanation": "URL tuzilmasi: protokol (https://) + domen/subdomen (academy.uzedu.uz) + sahifa yo‘li (/darslar/8-sinf).",
    "codeExplanation": "academy — uzedu.uz ning subdomeni hisoblanadi."
  },
  {
    "id": "ks10-q11",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi IPv4 manzillaridan qaysi biri TO‘G‘RI formatda yozilgan?",
    "code": "A) 192.168.1.25\nB) 999.500.1.0\nC) 192.168.1\nD) 192.168.abc.1",
    "options": {
      "A": "A varianti to‘g‘ri",
      "B": "D varianti to‘g‘ri",
      "C": "C varianti to‘g‘ri",
      "D": "B varianti to‘g‘ri"
    },
    "correctOption": "A",
    "explanation": "IPv4 manzili nuqta bilan ajratilgan 4 ta sondan iborat bo‘lib, har bir son 0 dan 255 gacha oraliqda bo‘lishi shart.",
    "codeExplanation": "999 va 500 255 dan katta, C da faqat 3 ta son bor, D da harflar qatnashgan."
  },
  {
    "id": "ks10-q12",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Foydalanuvchi saytga kirganda '404 Not Found' sahifasi chiqdi. Bu nimani anglatadi?",
    "code": "URL: https://example.uz/mavjud-bolmagan-sahifa\nJavob: HTTP 404 Not Found",
    "options": {
      "A": "Kompyuterning interneti butunlay uzilgan",
      "B": "Serverda elektr toki o‘chib qolgan",
      "C": "So‘ralgan sahifa yoki manzil serverda topilmadi",
      "D": "Foydalanuvchi paroli noto‘g‘ri kiritilgan"
    },
    "correctOption": "C",
    "explanation": "404 Not Found — server ishlayapti, lekin URL da ko‘rsatilgan aniq sahifa mavjud emas (manzil xato yozilgan yoki o‘chirilgan).",
    "codeExplanation": "200 OK — muvaffaqiyatli, 404 — topilmadi, 500 — server ichki xatosi."
  },
  {
    "id": "ks10-q13",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Sayt ochilganda brauzer manzil satrida 'Not Secure' (Xavfsiz emas) yozuvi chiqmoqda. Sababi nima?",
    "code": "Manzil: http://mening-saytim.uz (SSL sertifikati yo‘q)",
    "options": {
      "A": "Brauzerda qorong‘i mavzu yoqilgan",
      "B": "Domen nomi .uz bilan tugagan",
      "C": "Saytda rasm juda ko‘p joylashtirilgan",
      "D": "Sayt HTTPS o‘rniga shifrlanmagan HTTP orqali ishlamoqda"
    },
    "correctOption": "D",
    "explanation": "SSL/TLS sertifikati bo‘lmagan HTTP saytlar trafikni ochiq uzatadi, shuning uchun brauzer 'Not Secure' deb ogohlantiradi.",
    "codeExplanation": "Zamonaviy hostinglar (masalan, Netlify) bepul SSL sertifikatini avtomatik o‘rnatadi."
  },
  {
    "id": "ks10-q14",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "medium",
    "category": "terms",
    "text": "Foydalanuvchiga internetga ulanish xizmatini taqdim etuvchi kompaniya (masalan, Uztelecom, Sarkor, Beeline) qanday ataladi?",
    "options": {
      "A": "Qidiruv tizimi",
      "B": "Internet provayder (ISP)",
      "C": "Operatsion tizim",
      "D": "Veb-brauzer"
    },
    "correctOption": "B",
    "explanation": "ISP (Internet Service Provider) uy va maktablarni global internet tarmog‘iga ulab beruvchi tashkilotdir."
  },
  {
    "id": "ks10-q15",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi HTTP status kodlari va ma’nolari mosligida qaysi biri to‘g‘ri?",
    "code": "200 -> OK (Muvaffaqiyatli)\n404 -> Not Found (Topilmadi)\n500 -> Internal Server Error (Server xatosi)",
    "options": {
      "A": "404 muvaffaqiyatli yuklanishni bildiradi",
      "B": "500 internet tezlashganini bildiradi",
      "C": "Uchala kod ham to‘g‘ri izohlangan",
      "D": "200 xato kodini bildiradi"
    },
    "correctOption": "C",
    "explanation": "2xx muvaffaqiyat, 4xx mijoz/manzil xatosi, 5xx esa server tomonidagi nosozlikni bildiradi.",
    "codeExplanation": "HTTP status kodlari brauzer va server muloqotining muhim qismidir."
  },
  {
    "id": "ks10-q16",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Internetda katta fayl (masalan, video) serverdan foydalanuvchiga qanday shaklda yetib boradi?",
    "code": "Fayl -> [Paket 1] [Paket 2] [Paket 3] ... -> Internet -> Yig‘iladi -> Tayyor fayl",
    "options": {
      "A": "Butun fayl bo‘linmasdan bitta ulkan blokda uzatiladi",
      "B": "Faqat 1 ta sim orqali bir vaqtda 1 kishiga uzatiladi",
      "C": "Fayl avval qog‘ozga chop etilib keyin skanerlanadi",
      "D": "Kichik ma’lumot paketlariga bo‘linib uzatiladi va qabul qiluvchida yig‘iladi"
    },
    "correctOption": "D",
    "explanation": "TCP/IP protokoli ma’lumotlarni kichik paketlarga bo‘lib eng qulay yo‘llardan yuboradi va manzilda qayta tartiblab yig‘adi.",
    "codeExplanation": "Agar bitta paket yo‘qolsa, TCP faqat o‘sha paketni qayta so‘rab oladi."
  },
  {
    "id": "ks10-q17",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Sinfda internet kabeli ulangan, lekin sayt nomi (`google.com`) yozilganda 'DNS_PROBE_FINISHED_NXDOMAIN' xatosi chiqmoqda. Bu nima bilan bog‘liq?",
    "code": "Xato: DNS_PROBE_FINISHED_NXDOMAIN",
    "options": {
      "A": "Monitor yorug‘ligi kamaytirilgan",
      "B": "Domen nomi noto‘g‘ri yozilgan yoki DNS serveri domenni topa olmadi",
      "C": "Kompyuterning ovoz kartasi o‘chirilgan",
      "D": "Klaviatura tili ruschaga o‘tib qolgan"
    },
    "correctOption": "B",
    "explanation": "NXDOMAIN (Non-Existent Domain) kiritilgan domen mavjud emasligini yoki DNS sozlamasida nosozlik borligini bildiradi.",
    "codeExplanation": "Avval domen imlosini, keyin internet/DNS ulanishini tekshirish kerak."
  },
  {
    "id": "ks10-q18",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Maktab sayti uchun uy manzili va uyning o‘zini qaysi o‘xshatish bilan tushunish eng oson?",
    "options": {
      "A": "Ikkalasi ham bir xil narsa",
      "B": "Domen — uyning o‘zi, Hosting — telefon raqami",
      "C": "Domen — uy manzili, Hosting — uyning o‘zi (binosi)",
      "D": "Domen — elektr toki, Hosting — klaviatura"
    },
    "correctOption": "C",
    "explanation": "Domen odamlar topib keladigan manzil, hosting esa sayt fayllari joylashadigan haqiqiy maydon (uy) dir."
  },
  {
    "id": "ks10-q19",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Internet tezligini o‘lchashda '50 Mbps' ko‘rsatkichi nimani bildiradi?",
    "options": {
      "A": "Internet narxi 50 ming so‘m ekanligini",
      "B": "Soniyasiga 50 gigabayt fayl saqlashni",
      "C": "Soniyasiga 50 megabit ma’lumot uzatish tezligini",
      "D": "Routerda 50 ta antenna borligini"
    },
    "correctOption": "C",
    "explanation": "Mbps (Megabits per second) internet kanalining o‘tkazuvchanlik tezligini bildiradi (1 bayt = 8 bit bo‘lgani uchun 50 Mbps ≈ 6.25 MB/s)."
  },
  {
    "id": "ks10-q20",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "medium",
    "category": "theory",
    "text": "Klient-Server (Mijoz-Server) arxitekturasida 'Mijoz' (Client) rolini nima bajaradi?",
    "options": {
      "A": "Foydalanuvchi brauzeri yoki mobil ilovasi",
      "B": "Internet provayder kabeli",
      "C": "DNS ma’lumotlar bazasi",
      "D": "Ma’lumotlar markazidagi hosting serveri"
    },
    "correctOption": "A",
    "explanation": "Mijoz (brauzer/ilova) so‘rov yuboradi, Server esa bu so‘rovni qayta ishlab javob (sahifa yoki ma’lumot) qaytaradi."
  },
  {
    "id": "ks10-q21",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi ikki IP-manzil avlodidan qaysi biri yangi va trillionlab qurilmalarni manzillash uchun yaratilgan?",
    "code": "1) 192.168.0.15\n2) 2001:0db8:85a3:0000:0000:8a2e:0370:7334",
    "options": {
      "A": "Ikkalasi ham IPv4",
      "B": "1-manzil (IPv4)",
      "C": "Ikkalasi ham domen nomi",
      "D": "2-manzil (IPv6)"
    },
    "correctOption": "D",
    "explanation": "IPv4 (32-bit) manzillari tugab borayotgani sababli 128-bitli ulkan imkoniyatga ega IPv6 joriy etilgan.",
    "codeExplanation": "IPv6 o‘n oltilik sanoq tizimi va ikki nuqta (:) bilan yoziladi."
  },
  {
    "id": "ks10-q22",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "HTTP va HTTPS protokollarining standart tarmoq portlari qaysi javobda to‘g‘ri ko‘rsatilgan?",
    "code": "HTTP  -> Port ?\nHTTPS -> Port ?",
    "options": {
      "A": "HTTP: 100, HTTPS: 200",
      "B": "HTTP: 80, HTTPS: 443",
      "C": "HTTP: 5432, HTTPS: 3306",
      "D": "HTTP: 21, HTTPS: 22"
    },
    "correctOption": "B",
    "explanation": "Veb-serverlar sukut bo‘yicha shifrlanmagan HTTP uchun 80-port, xavfsiz HTTPS uchun esa 443-portdan foydalanadi.",
    "codeExplanation": "5432 PostgreSQL, 22 esa SSH portidir."
  },
  {
    "id": "ks10-q23",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "hard",
    "category": "bug_finding",
    "text": "Dasturchi yangi domen sotib oldi va Netlify ga saytni joyladi, lekin domen yozilganda sayt hali ochilmayapti. Qaysi bog‘lash qadami qolib ketgan?",
    "code": "Domen: mening-loyiham.uz (sotib olingan)\nHosting: Netlify (deploy qilingan)\nMuammo: Domen hostingga ulanmagan",
    "options": {
      "A": "Domen DNS sozlamalarida (A / CNAME yozuvi) hosting serverini ko‘rsatish",
      "B": "Kompyuter klaviaturasini almashtirish",
      "C": "Sayt rangini o‘zgartirish",
      "D": "HTML fayl nomini word.docx qilish"
    },
    "correctOption": "A",
    "explanation": "Domen nomi hostingga ishora qilishi uchun DNS yozuvlari (A record yoki CNAME) sozlanishi shart.",
    "codeExplanation": "DNS o‘zgarishlari butun dunyo bo‘ylab tarqalishi bir necha daqiqadan bir necha soatgacha davom etishi mumkin."
  },
  {
    "id": "ks10-q24",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Kompyuteringiz bilan biror server (masalan, google.com) o‘rtasida aloqa bor-yo‘qligini va kechikish vaqtini terminalda qaysi buyruq tekshiradi?",
    "options": {
      "A": "copy google.com",
      "B": "del google.com",
      "C": "mkdir google.com",
      "D": "ping google.com"
    },
    "correctOption": "D",
    "explanation": "ping buyrug‘i serverga kichik paketlar yuborib, aloqa mavjudligi va javob vaqtini (ms) ko‘rsatadi."
  },
  {
    "id": "ks10-q25",
    "topicId": "topic-10",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Butun dunyo foydalanuvchilari uchun sayt tez ochilishi maqsadida uning nusxalarini turli mamlakatlardagi serverlarda saqlovchi tarmoq nima deyiladi?",
    "options": {
      "A": "CDN (Content Delivery Network)",
      "B": "BIOS",
      "C": "SQL",
      "D": "USB"
    },
    "correctOption": "A",
    "explanation": "CDN (masalan, Cloudflare, Netlify Edge) foydalanuvchiga geografik jihatdan eng yaqin serverdan saytni tezkor uzatadi."
  },
  {
    "id": "ks10-q26",
    "topicId": "topic-10",
    "type": "open",
    "difficulty": "easy",
    "category": "terms",
    "text": "Domen nomini IP-manzilga aylantirib beruvchi tizimning 3 harfli qisqartmasini yozing.",
    "acceptedAnswers": [
      "DNS",
      "dns"
    ],
    "requiresMentorReview": false,
    "explanation": "DNS — Domain Name System."
  },
  {
    "id": "ks10-q27",
    "topicId": "topic-10",
    "type": "open",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi ikkita protokoldan ma’lumotlarni shifrlab xavfsiz uzatuvchisini yozing.",
    "code": "Protokollar: HTTP vs HTTPS",
    "acceptedAnswers": [
      "HTTPS",
      "https"
    ],
    "requiresMentorReview": false,
    "explanation": "HTTPS (HyperText Transfer Protocol Secure) SSL/TLS orqali xavfsiz shifrlangan aloqani ta’minlaydi.",
    "codeExplanation": "Zamonaviy barcha saytlar HTTPS da ishlashi zarur."
  },
  {
    "id": "ks10-q28",
    "topicId": "topic-10",
    "type": "open",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Veb-sahifa serverda topilmaganda qaytariladigan 3 xonali HTTP status kodini yozing.",
    "code": "HTTP ___ Not Found",
    "acceptedAnswers": [
      "404"
    ],
    "requiresMentorReview": false,
    "explanation": "404 Not Found — so‘ralgan sahifa topilmaganligini bildiruvchi HTTP kodi.",
    "codeExplanation": "200 esa sahifa muvaffaqiyatli topilganini bildiradi."
  },
  {
    "id": "ks10-q29",
    "topicId": "topic-10",
    "type": "open",
    "difficulty": "medium",
    "category": "theory",
    "text": "Domen va Hosting o‘rtasidagi farqni qisqacha tushuntiring.",
    "acceptedAnswers": [
      "domen sayt nomi manzili hosting sayt fayllari saqlanadigan server"
    ],
    "requiresMentorReview": true,
    "explanation": "Domen — saytning internetdagi nomi/manzili (masalan, maktab.uz); Hosting — sayt fayllari doimiy saqlanadigan va ishlaydigan server joyidir."
  },
  {
    "id": "ks10-q30",
    "topicId": "topic-10",
    "type": "open",
    "difficulty": "hard",
    "category": "practical",
    "text": "HTTPS protokolining standart tarmoq port raqamini yozing.",
    "acceptedAnswers": [
      "443"
    ],
    "requiresMentorReview": false,
    "explanation": "HTTPS 443-portda, oddiy HTTP esa 80-portda ishlaydi."
  },
  {
    "id": "ks11-q1",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Bulutli xizmatlar (Cloud Services) ning asosiy qulayligi nimada?",
    "options": {
      "A": "Fayllar avtomatik qog‘ozga chop etiladi",
      "B": "Fayllar faqat bitta fleshkada saqlanadi",
      "C": "Fayl va dasturlarga internet orqali istalgan qurilmadan kirish mumkin",
      "D": "Kompyuter internetsiz ham boshqalar bilan real vaqtda yozishadi"
    },
    "correctOption": "C",
    "explanation": "Bulutli xizmatlarda ma’lumotlar masofaviy serverlarda saqlanadi, shuning uchun ularga telefon, planshet yoki kompyuterdan kirish mumkin."
  },
  {
    "id": "ks11-q2",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Quyidagilardan qaysi biri mashhur bulutli fayl saqlash xizmati hisoblanadi?",
    "options": {
      "A": "Kalkulyator",
      "B": "Notepad",
      "C": "Windows Paint",
      "D": "Google Drive"
    },
    "correctOption": "D",
    "explanation": "Google Drive, Microsoft OneDrive va Dropbox eng mashhur bulutli fayl saqlash xizmatlaridir."
  },
  {
    "id": "ks11-q3",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Google Workspace da elektron jadvallar (Excel o‘rnida) bilan onlayn ishlash vositasi qaysi?",
    "options": {
      "A": "Google Docs",
      "B": "Google Slides",
      "C": "Google Keep",
      "D": "Google Sheets"
    },
    "correctOption": "D",
    "explanation": "Google Docs — matn hujjati, Google Sheets — elektron jadval, Google Slides — taqdimot yaratish vositasidir."
  },
  {
    "id": "ks11-q4",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Microsoft kompaniyasining bulutli fayl saqlash xizmati qanday nomlanadi?",
    "options": {
      "A": "iCloud",
      "B": "OneDrive",
      "C": "Mega",
      "D": "Google Drive"
    },
    "correctOption": "B",
    "explanation": "OneDrive Microsoft 365 va Windows bilan uzviy bog‘langan bulutli saqlash xizmatidir."
  },
  {
    "id": "ks11-q5",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Google Docs da bir nechta o‘quvchi bitta hujjatni bir vaqtning o‘zida tahrirlay oladimi?",
    "options": {
      "A": "Yo‘q, buning uchun fleshka kerak",
      "B": "Ha, real vaqtda birgalikda tahrirlash va izoh qoldirish mumkin",
      "C": "Ha, lekin faqat 1 ta so‘z yozish mumkin",
      "D": "Yo‘q, faqat 1 kishi ochishi mumkin"
    },
    "correctOption": "B",
    "explanation": "Onlayn hujjatlarning asosiy ustunligi — jamoaviy real vaqtda hamkorlik va avtomatik saqlashdir."
  },
  {
    "id": "ks11-q6",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Jamoaviy loyihalarda vazifalarni 'Bajariladi / Jarayonda / Tayyor' ustunli doskalarda boshqarish vositasi qaysi?",
    "options": {
      "A": "WinRAR",
      "B": "Paint",
      "C": "Trello",
      "D": "VLC Player"
    },
    "correctOption": "C",
    "explanation": "Trello Kanban doskalari orqali jamoaviy vazifalarni rejalashtirish va kuzatish uchun mashhur vositadir."
  },
  {
    "id": "ks11-q7",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Google Drive da hujjat ulashayotganda 'Viewer' (Ko‘ruvchi) ruxsati nimani beradi?",
    "options": {
      "A": "Fayl egasini almashtirib qo‘yish",
      "B": "Hujjat matnini xohlagancha tahrirlash",
      "C": "Hujjatni butunlay o‘chirib tashlash",
      "D": "Faqat ko‘rish va o‘qish, lekin o‘zgartira olmaslik"
    },
    "correctOption": "D",
    "explanation": "Google Drive da 3 ta asosiy ruxsat bor: Viewer (faqat ko‘rish), Commenter (izoh qoldirish), Editor (to‘liq tahrirlash)."
  },
  {
    "id": "ks11-q8",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "easy",
    "category": "practical",
    "text": "Shaxsiy kundalik vazifalar va uy ishlarini ro‘yxat qilib eslatma qo‘yish uchun qaysi vositalar qulay?",
    "options": {
      "A": "Microsoft To Do yoki Google Tasks",
      "B": "Adobe Premiere",
      "C": "BIOS Setup",
      "D": "Task Manager"
    },
    "correctOption": "A",
    "explanation": "Microsoft To Do va Google Tasks vazifalar ro‘yxatini tuzish, muddat (deadline) belgilash va telefon bilan sinxronlash uchun qulay."
  },
  {
    "id": "ks11-q9",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi Google Drive ulashish sozlamasida havolani olgan har qanday odam nima qila oladi?",
    "code": "General access: Anyone with the link\nRole:           Commenter",
    "options": {
      "A": "Hujjatni umuman ocha olmaydi",
      "B": "Hujjatni o‘qishi va izoh/taklif qoldirishi mumkin, asl matnni o‘zgartira olmaydi",
      "C": "Faqat o‘qishi mumkin, izoh ham yozolmaydi",
      "D": "Hujjatni to‘liq o‘chirib tashlashi mumkin"
    },
    "correctOption": "B",
    "explanation": "Commenter roli hujjatni o‘qish va yon tomonda fikr-mulohaza (Comment) qoldirish imkonini beradi.",
    "codeExplanation": "Matnni bevosita o‘zgartirish uchun Editor roli kerak."
  },
  {
    "id": "ks11-q10",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi ofis vositalari juftliklaridan qaysi biri TO‘G‘RI moslashtirilgan?",
    "code": "1) Word       <-> Google Docs\n2) Excel      <-> Google Sheets\n3) PowerPoint <-> Google Slides",
    "options": {
      "A": "Faqat 3-juftlik to‘g‘ri",
      "B": "Faqat 1-juftlik to‘g‘ri",
      "C": "Uchala juftlik ham to‘g‘ri",
      "D": "Faqat 2-juftlik to‘g‘ri"
    },
    "correctOption": "C",
    "explanation": "Microsoft 365 (Word, Excel, PowerPoint) ning Google Workspace dagi muqobillari mos ravishda Docs, Sheets va Slides dir.",
    "codeExplanation": "Ularning fayllarini bir-biriga eksport/import qilish mumkin."
  },
  {
    "id": "ks11-q11",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi Trello Kanban doskasida vazifalar qaysi yo‘nalishda harakatlanadi?",
    "code": "[ To Do (Rejada) ] -> [ Doing (Jarayonda) ] -> [ Done (Bajarildi) ]",
    "options": {
      "A": "Faqat bitta ustun ishlatiladi",
      "B": "Kartochkalar hech qachon ko‘chirilmaydi",
      "C": "Chapdan o‘ngga: rejalashtirilgandan bajarilganga qarab",
      "D": "O‘ngdan chapga: bajarilgandan bekor qilinganga"
    },
    "correctOption": "C",
    "explanation": "Kanban metodologiyasida har bir vazifa kartochkasi ish boshlanganda Doing ga, tugaganda Done ustuniga suriladi.",
    "codeExplanation": "Bu butun jamoaga loyiha holatini bir qarashda ko‘rish imkonini beradi."
  },
  {
    "id": "ks11-q12",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi Google Drive dagi taqdimot havolasini ustozga yubordi, lekin ustoz ochganda 'Access Denied (Ruxsat yo‘q)' chiqmoqda. Sababi nima?",
    "code": "General access: Restricted (Cheklangan)\nUstoz emaili qo‘shilmagan",
    "options": {
      "A": "Taqdimotda slaydlar soni kam",
      "B": "Fayl 'Restricted' holatda qolgan, ustozga yoki havola orqali ruxsat berilmagan",
      "C": "Ustozning monitori kichik",
      "D": "Google Drive kechasi ishlamaydi"
    },
    "correctOption": "B",
    "explanation": "Google Drive da yangi fayllar sukut bo‘yicha 'Restricted' (faqat egasiga ochiq) bo‘ladi; ulashishda ustoz emailini qo‘shish yoki 'Anyone with the link' ni tanlash kerak.",
    "codeExplanation": "Share tugmasi orqali ruxsat darajasini darhol to‘g‘rilash mumkin."
  },
  {
    "id": "ks11-q13",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘qituvchi butun sinfga faqat o‘qish uchun darslik havolasini yubormoqchi edi, lekin tasodifan 'Editor' qilib qo‘ydi. Qanday muammo bo‘lishi mumkin?",
    "code": "General access: Anyone with the link | Role: Editor",
    "options": {
      "A": "Fayl avtomatik PDF ga aylanib qoladi",
      "B": "Hech qanday xavf yo‘q",
      "C": "Istalgan o‘quvchi darslik matnini o‘zgartirib yoki o‘chirib yuborishi mumkin",
      "D": "O‘quvchilar faylni umuman ko‘ra olmaydi"
    },
    "correctOption": "C",
    "explanation": "Faqat o‘qish uchun mo‘ljallangan materiallarni har doim 'Viewer' ruxsati bilan ulashish kerak.",
    "codeExplanation": "Editor ruxsati faqat birgalikda tahrirlash kerak bo‘lgan hamkorlarga beriladi."
  },
  {
    "id": "ks11-q14",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "medium",
    "category": "terms",
    "text": "Google Docs da hujjatning oldingi kunlardagi holatini ko‘rish va tasodifan o‘chirilgan matnni qaytarish funksiyasi nima deb ataladi?",
    "options": {
      "A": "Inkognito rejimi",
      "B": "Spam filtri",
      "C": "Printer navbati",
      "D": "Versiyalar tarixi (Version History)"
    },
    "correctOption": "D",
    "explanation": "Version History (Ctrl + Alt + Shift + H) kim, qachon qanday o‘zgartirish kiritganini ko‘rsatadi va istalgan oldingi versiyani tiklash imkonini beradi."
  },
  {
    "id": "ks11-q15",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi bulutli saqlash xizmatlaridan qaysi biri har bir yangi Google hisobiga sukut bo‘yicha 15 GB bepul joy beradi?",
    "code": "Google Drive: 15 GB bepul\nOneDrive:      5 GB bepul\nDropbox:       2 GB bepul",
    "options": {
      "A": "Hech biri bepul joy bermaydi",
      "B": "Google Drive",
      "C": "OneDrive",
      "D": "Dropbox"
    },
    "correctOption": "B",
    "explanation": "Google Drive har bir hisobga 15 GB bepul bulutli xotira (Drive, Gmail va Google Photos uchun umumiy) taqdim etadi.",
    "codeExplanation": "OneDrive 5 GB, Dropbox esa boshlang‘ich 2 GB bepul joy beradi."
  },
  {
    "id": "ks11-q16",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Bulutli sinxronizatsiya (Sync) qanday ishlaydi?",
    "code": "Noutbukda fayl tahrirlandi -> Bulut (Drive) -> Telefonda darhol yangilandi",
    "options": {
      "A": "Faqat bitta qurilmada ishlaydi",
      "B": "Eski qurilmadagi fayllarni o‘chirib yuboradi",
      "C": "Har safar faylni fleshkada ko‘chirib yurish kerak",
      "D": "Bir qurilmadagi o‘zgarish avtomatik boshqa ulangan qurilmalarda ham yangilanadi"
    },
    "correctOption": "D",
    "explanation": "Sinxronizatsiya tufayli maktabda kompyuterda boshlagan loyihangizni uyda telefoningizdan davom ettirishingiz mumkin.",
    "codeExplanation": "Google Docs da 'Saqlash' tugmasini bosish shart emas — har bir o‘zgarish avtomatik saqlanadi."
  },
  {
    "id": "ks11-q17",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi Google Docs da 2 soat matn yozdi, lekin to‘satdan elektr o‘chib kompyuter yopildi. Matn butunlay yo‘qolib ketadimi?",
    "code": "Dastur: Google Docs (internet ulangan edi)",
    "options": {
      "A": "Yo‘q, Google Docs har bir o‘zgarishni avtomatik bulutda saqlab borgan",
      "B": "Faqat birinchi jumla saqlanib qoladi",
      "C": "Ha, bulutli fayllar elektr o‘chsa yo‘qoladi",
      "D": "Ha, Ctrl+S bosilmagani uchun hammasi o‘chib ketadi"
    },
    "correctOption": "A",
    "explanation": "Onlayn bulutli muharrirlar (Google Docs, Microsoft 365 Online) har soniyada avtomatik saqlashni bajaradi.",
    "codeExplanation": "Bu an’anaviy oflayn dasturlarga nisbatan katta afzallikdir."
  },
  {
    "id": "ks11-q18",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Google Docs da tayyorlangan referatni formatlash buzilmasdan chop etish yoki topshirish uchun qaysi formatda yuklab olish (Download) eng ma’qul?",
    "options": {
      "A": "PDF Document (.pdf)",
      "B": "EXE Dastur (.exe)",
      "C": "Plain Text (.txt)",
      "D": "MP3 Audio (.mp3)"
    },
    "correctOption": "A",
    "explanation": "PDF formatida shrift, jadval va sahifa ko‘rinishi istalgan kompyuter va telefonda bir xil saqlanib qoladi."
  },
  {
    "id": "ks11-q19",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "5 kishilik o‘quvchi jamoasi bitta taqdimot tayyorlayapti. Eng samarali hamkorlik usuli qaysi?",
    "options": {
      "A": "Hammasini qog‘ozga chizib rasmga olish",
      "B": "Har kim alohida fayl qilib, oxirida qayta qo‘lda ko‘chirish",
      "C": "Google Slides da bitta fayl ochib, har kim o‘z slaydlarini bir vaqtda tayyorlashi",
      "D": "Bitta fleshkani navbatma-navbat 5 kun almashib yurish"
    },
    "correctOption": "C",
    "explanation": "Google Slides bir vaqtda jamoaviy ishlash, izoh yozish va bir xil dizaynni saqlash imkonini beradi."
  },
  {
    "id": "ks11-q20",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "medium",
    "category": "theory",
    "text": "Bulutli xizmatlarning asosiy cheklovlaridan biri qaysi?",
    "options": {
      "A": "Faqat qish faslida ishlaydi",
      "B": "To‘liq ishlash va sinxronizatsiya uchun barqaror internet aloqasi kerak",
      "C": "Fayllarni telefondan ochib bo‘lmaydi",
      "D": "Fayllarga nom berib bo‘lmaydi"
    },
    "correctOption": "B",
    "explanation": "Internet yo‘q joyda oflayn rejim oldindan yoqilmagan bo‘lsa bulutdagi fayllarga kirish imkonsiz bo‘ladi."
  },
  {
    "id": "ks11-q21",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi bulutli xizmat modellari ichidan Google Docs va Trello qaysi modelga kiradi?",
    "code": "IaaS -> Virtual serverlar (AWS EC2)\nPaaS -> Dasturchilar platformasi (Vercel, Supabase)\nSaaS -> Tayyor onlayn ilovalar (Google Docs, Trello)",
    "options": {
      "A": "SaaS (Software as a Service)",
      "B": "PaaS (Platform as a Service)",
      "C": "IaaS (Infrastructure as a Service)",
      "D": "BIOS (Basic Input Output System)"
    },
    "correctOption": "A",
    "explanation": "SaaS — foydalanuvchi hech narsa o‘rnatmasdan to‘g‘ridan-to‘g‘ri brauzer orqali ishlatadigan tayyor bulutli dasturlardir.",
    "codeExplanation": "Google Workspace, Microsoft 365 va Trello — SaaS ning klassik namunalaridir."
  },
  {
    "id": "ks11-q22",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Google Docs da 'Suggesting' (Taklif kiritish) rejimi 'Editing' (Tahrirlash) rejimidan nimasi bilan farq qiladi?",
    "code": "Rejim: Suggesting -> Kiritilgan o‘zgarishlar yashil rangda taklif sifatida ko‘rinadi",
    "options": {
      "A": "Hujjatni butunlay o‘chirib yuboradi",
      "B": "Hujjatni parol bilan yopadi",
      "C": "Faqat rasmlarni ko‘rsatadi",
      "D": "Muallif tasdiqlamaguncha asl matn o‘zgarmaydi, taklif sifatida ko‘rinadi"
    },
    "correctOption": "D",
    "explanation": "Suggesting rejimi ustoz yoki muharrirga o‘quvchi matnini buzmasdan tuzatish takliflarini ko‘rsatish imkonini beradi.",
    "codeExplanation": "Muallif har bir taklifni Accept (qabul qilish) yoki Reject (rad etish) qila oladi."
  },
  {
    "id": "ks11-q23",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "hard",
    "category": "bug_finding",
    "text": "Google Drive da muhim fayl tasodifan 'Move to trash' (Savatga) yuborildi. Uni necha kun ichida qayta tiklash mumkin?",
    "code": "Holat: Google Drive -> Trash (Savat)",
    "options": {
      "A": "30 kun ichida qayta tiklash mumkin, keyin avtomatik o‘chadi",
      "B": "10 yil davomida saqlanadi",
      "C": "Faqat yangi kompyuter sotib olinsa tiklanadi",
      "D": "Hech qachon tiklab bo‘lmaydi, 1 soniyada yo‘qoladi"
    },
    "correctOption": "A",
    "explanation": "Google Drive Savatiga tushgan fayllar 30 kun saqlanadi; shu muddatda Restore tugmasi bilan qayta tiklash mumkin.",
    "codeExplanation": "30 kundan keyin ular butunlay o‘chirib yuboriladi."
  },
  {
    "id": "ks11-q24",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Bulutli xizmatlarda (Google Drive, OneDrive) shaxsiy hujjatlar xavfsizligini ta’minlash uchun qaysi ikki qoida eng muhim?",
    "options": {
      "A": "Kuchli parol + 2FA yoqish va ulashish ruxsatlarini nazorat qilish",
      "B": "Barcha papkalarni 'Anyone with the link: Editor' qilib qo‘yish",
      "C": "Fayl nomlarini faqat raqam bilan yozish",
      "D": "Parolni sinf guruhiga yozib qo‘yish"
    },
    "correctOption": "A",
    "explanation": "Hisobni 2FA bilan himoyalash va ortiqcha ochiq havolalarni yopib yurish bulutli xavfsizlikning asosidir."
  },
  {
    "id": "ks11-q25",
    "topicId": "topic-11",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Google Forms vositasi ta’limda asosan nima maqsadda qo‘llaniladi?",
    "options": {
      "A": "Kompyuter drayverlarini o‘rnatish uchun",
      "B": "3D o‘yinlar yaratish uchun",
      "C": "Video fayllarni kesish uchun",
      "D": "Onlayn so‘rovnoma, ro‘yxatdan o‘tish va avtomatik testlar tuzish uchun"
    },
    "correctOption": "D",
    "explanation": "Google Forms natijalarni avtomatik ravishda Google Sheets jadvaliga yig‘ib beruvchi qulay so‘rovnoma va test vositasidir."
  },
  {
    "id": "ks11-q26",
    "topicId": "topic-11",
    "type": "open",
    "difficulty": "easy",
    "category": "terms",
    "text": "Google ning onlayn matn hujjatlari yaratish xizmati nomini inglizcha yozing.",
    "acceptedAnswers": [
      "Google Docs",
      "google docs"
    ],
    "requiresMentorReview": false,
    "explanation": "Google Docs — onlayn matn muharriri."
  },
  {
    "id": "ks11-q27",
    "topicId": "topic-11",
    "type": "open",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Google Drive da faylni faqat o‘qish (o‘zgartirmasdan ko‘rish) ruxsatining inglizcha nomini yozing.",
    "code": "Ruxsatlar: Editor, Commenter, ???",
    "acceptedAnswers": [
      "Viewer",
      "viewer"
    ],
    "requiresMentorReview": false,
    "explanation": "Viewer ruxsati foydalanuvchiga faylni faqat ko‘rish imkonini beradi.",
    "codeExplanation": "Commenter — izoh yozuvchi, Editor — tahrirlovchi."
  },
  {
    "id": "ks11-q28",
    "topicId": "topic-11",
    "type": "open",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi ro‘yxatdan bulutli saqlash xizmati BO‘LMAGAN bitta dastur nomini yozing.",
    "code": "Ro‘yxat: Google Drive, OneDrive, Paint, Dropbox",
    "acceptedAnswers": [
      "Paint",
      "paint"
    ],
    "requiresMentorReview": false,
    "explanation": "Paint — lokal rasm chizish dasturi, bulutli saqlash xizmati emas.",
    "codeExplanation": "Google Drive, OneDrive va Dropbox bulutli saqlash xizmatlaridir."
  },
  {
    "id": "ks11-q29",
    "topicId": "topic-11",
    "type": "open",
    "difficulty": "medium",
    "category": "theory",
    "text": "Bulutli saqlash xizmatlarining oddiy fleshkaga nisbatan 2 ta afzalligini qisqacha yozing.",
    "acceptedAnswers": [
      "yoqolmaydi istalgan qurilmadan kirish jamoaviy ishlash avtomatik saqlash"
    ],
    "requiresMentorReview": true,
    "explanation": "Bulutli xizmatlar yo‘qolib yoki sinib qolmaydi, istalgan qurilmadan kirish mumkin, real vaqtda hamkorlik va avtomatik saqlashni beradi."
  },
  {
    "id": "ks11-q30",
    "topicId": "topic-11",
    "type": "open",
    "difficulty": "hard",
    "category": "practical",
    "text": "Google Docs va Trello kabi brauzerda ishlaydigan tayyor bulutli ilovalar modeli qaysi 4 harfli qisqartma bilan ataladi?",
    "acceptedAnswers": [
      "SaaS",
      "saas",
      "SAAS"
    ],
    "requiresMentorReview": false,
    "explanation": "SaaS — Software as a Service (Dasturiy ta’minot xizmat sifatida)."
  },
  {
    "id": "ks12-q1",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Git nima va dasturchilar undan asosan nima uchun foydalanadi?",
    "options": {
      "A": "Elektron pochta yuboruvchi dastur",
      "B": "Koddagi o‘zgarishlar tarixini boshqaruvchi versiya nazorati tizimi (VCS)",
      "C": "Videolarni montaj qiluvchi grafik dastur",
      "D": "Kompyuterni viruslardan tozalovchi antivirus"
    },
    "correctOption": "B",
    "explanation": "Git (Version Control System) loyiha fayllaridagi har bir o‘zgarishni saqlab boradi va jamoaviy ishlashni osonlashtiradi."
  },
  {
    "id": "ks12-q2",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Git va GitHub o‘rtasidagi asosiy farq nimada?",
    "options": {
      "A": "GitHub — operatsion tizim, Git — veb-brauzer",
      "B": "Git — kompyuterdagi dastur, GitHub — loyihalarni saqlovchi onlayn platforma",
      "C": "Git faqat telefonlarda, GitHub faqat printerda ishlaydi",
      "D": "Ikkalasi ham bir xil o‘yin dasturi"
    },
    "correctOption": "B",
    "explanation": "Git lokal kompyuterda versiyalarni boshqaradi, GitHub esa Git repozitoriylarini internetda saqlash va ulashish uchun bulutli xizmatdir."
  },
  {
    "id": "ks12-q3",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Git va GitHub da loyiha fayllari va ularning barcha o‘zgarishlar tarixi saqlanadigan joy nima deb ataladi?",
    "options": {
      "A": "Firewall",
      "B": "Browser",
      "C": "Monitor",
      "D": "Repository (Repozitoriy)"
    },
    "correctOption": "D",
    "explanation": "Repository (qisqacha repo) — loyihaning barcha kodi, hujjatlari va commit tarixi jamlangan ombordir."
  },
  {
    "id": "ks12-q4",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Loyiha haqida qisqacha ma’lumot, o‘rnatish yo‘riqnomasi va tavsif yoziladigan standart fayl nomi qaysi?",
    "options": {
      "A": "music.mp3",
      "B": "virus.exe",
      "C": "README.md",
      "D": "photo.jpg"
    },
    "correctOption": "C",
    "explanation": "README.md (Markdown formatida) GitHub repozitoriyining asosiy sahifasida loyihaning tashrif qog‘ozi sifatida ko‘rsatiladi."
  },
  {
    "id": "ks12-q5",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Git da 'commit' (kommit) amali nimani bajaradi?",
    "options": {
      "A": "Kompyuterni internetdan uzib qo‘yadi",
      "B": "Loyihadagi barcha fayllarni o‘chirib tashlaydi",
      "C": "GitHub hisobini yopib qo‘yadi",
      "D": "Kiritilgan o‘zgarishlarni izoh bilan tarixda saqlab qo‘yadi"
    },
    "correctOption": "D",
    "explanation": "Commit — loyihaning ma’lum bir paytdagi saqlangan nuqtasi (snapshot) bo‘lib, unga o‘zgarish haqida qisqa xabar yoziladi."
  },
  {
    "id": "ks12-q6",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Git da asosiy kodni buzmasdan yangi funksiya ustida alohida ishlash uchun ochiladigan tarmoq nima deyiladi?",
    "options": {
      "A": "Branch (Tarmoq)",
      "B": "Cache",
      "C": "Cookie",
      "D": "Shortcut"
    },
    "correctOption": "A",
    "explanation": "Branch (masalan, main va feature-login) loyihaning mustaqil rivojlanish tarmoqlarini yaratish imkonini beradi."
  },
  {
    "id": "ks12-q7",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "GitHub dagi mavjud repozitoriyni kompyuteringizga to‘liq nusxalab yuklab olish uchun qaysi buyruq ishlatiladi?",
    "options": {
      "A": "git print",
      "B": "git close",
      "C": "git clone",
      "D": "git delete"
    },
    "correctOption": "C",
    "explanation": "git clone <url> masofaviy GitHub repozitoriyini barcha fayllari va tarixi bilan kompyuterga ko‘chirib oladi."
  },
  {
    "id": "ks12-q8",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "easy",
    "category": "practical",
    "text": "Kompyuterdagi oddiy papkani yangi Git repozitoriyga aylantirish uchun qaysi buyruq birinchi bo‘lib bajariladi?",
    "options": {
      "A": "git pull",
      "B": "git push",
      "C": "git init",
      "D": "git log"
    },
    "correctOption": "C",
    "explanation": "git init joriy papkada yashirin .git katalogini yaratib, versiya nazoratini boshlaydi."
  },
  {
    "id": "ks12-q9",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi 3 ta Git buyrug‘i ketma-ket bajarilganda nima sodir bo‘ladi?",
    "code": "git add .\ngit commit -m \"Bosh sahifa qo‘shildi\"\ngit push origin main",
    "options": {
      "A": "O‘zgarishlar tayyorlanadi, kommit qilinadi va GitHub ga yuklanadi",
      "B": "Faqat tarix ko‘rsatiladi, hech narsa yuklanmaydi",
      "C": "GitHub dagi barcha fayllar o‘chiriladi",
      "D": "Yangi GitHub akkaunti yaratiladi"
    },
    "correctOption": "A",
    "explanation": "git add . fayllarni staging ga qo‘shadi, git commit -m saqlaydi, git push esa GitHub dagi main tarmog‘iga yuboradi.",
    "codeExplanation": "Bu dasturchilarning eng ko‘p ishlatadigan kundalik 3 buyrug‘idir."
  },
  {
    "id": "ks12-q10",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi buyruq terminalda qanday ma’lumotni chiqarib beradi?",
    "code": "git status",
    "options": {
      "A": "Internet tezligini",
      "B": "Qaysi fayllar o‘zgargani, yangi qo‘shilgani va qaysi tarmoqda turganingizni",
      "C": "GitHub parolingizni",
      "D": "Kompyuterning RAM va CPU hajmini"
    },
    "correctOption": "B",
    "explanation": "git status joriy repozitoriyning holatini (modified, untracked, staged fayllarni) aniq ko‘rsatib beradi.",
    "codeExplanation": "Har bir add yoki commit dan oldin git status ni tekshirish yaxshi odat."
  },
  {
    "id": "ks12-q11",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi buyruq nimani ko‘rsatadi?",
    "code": "git log --oneline",
    "options": {
      "A": "GitHub dan fayllarni yuklab oladi",
      "B": "Faqat eng oxirgi ochilgan rasm faylini",
      "C": "Yangi tarmoq (branch) yaratadi",
      "D": "Bajarilgan barcha kommitlar tarixini qisqa bir qatorli ro‘yxatda"
    },
    "correctOption": "D",
    "explanation": "git log kommitlar tarixini (muallif, sana, xabar, hash) ko‘rsatadi; --oneline esa uni ixcham ko‘rinishda chiqaradi.",
    "codeExplanation": "Har bir kommitning o‘z unikal kodi (hash) bo‘ladi."
  },
  {
    "id": "ks12-q12",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi faylni tahrirladi va darhol 'git commit -m \"yangilandi\"' yozdi, lekin Git 'nothing added to commit' dedi. Qaysi buyruq qolib ketgan?",
    "code": "# Fayl tahrirlandi\ngit commit -m \"yangilandi\"\n# Natija: Changes not staged for commit",
    "options": {
      "A": "README.md fayli o‘chirilmagan",
      "B": "git clone buyrug‘i yozilmagan",
      "C": "Internet kabeli ulanmagan",
      "D": "git add . (faylni staging maydoniga qo‘shish) bajarilmagan"
    },
    "correctOption": "D",
    "explanation": "Commit qilishdan oldin o‘zgargan fayllarni albatta 'git add <fayl>' yoki 'git add .' bilan tayyorlash (stage) kerak.",
    "codeExplanation": "Git da 3 bosqich bor: Working Directory -> Staging (add) -> Repository (commit)."
  },
  {
    "id": "ks12-q13",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi GitHub repozitoriyga qaysi faylni yuklash XAVFSIZLIK XATOSI hisoblanadi?",
    "code": "Fayllar: index.html, style.css, README.md, .env (ichida maxfiy parollar bor)",
    "options": {
      "A": ".env faylini (parollar va maxfiy kalitlarni) ochiq yuklash",
      "B": "index.html faylini yuklash",
      "C": "style.css faylini yuklash",
      "D": "README.md faylini yuklash"
    },
    "correctOption": "A",
    "explanation": "Maxfiy parollar saqlanadigan .env fayli hech qachon GitHub ga yuklanmasligi, balki .gitignore ga qo‘shilishi shart.",
    "codeExplanation": "Ochiq repozitoriydagi maxfiy kalitlarni botlar bir necha soniyada topib oladi."
  },
  {
    "id": "ks12-q14",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "medium",
    "category": "terms",
    "text": "GitHub da jamoadoshlar kiritgan eng yangi o‘zgarishlarni o‘z kompyuteringizga yuklab olish buyrug‘i qaysi?",
    "options": {
      "A": "git push",
      "B": "git pull",
      "C": "git rm",
      "D": "git init"
    },
    "correctOption": "B",
    "explanation": "git push — lokal kommitlarni GitHub ga yuborish; git pull — GitHub dagi yangi kommitlarni kompyuterga tortib olishdir."
  },
  {
    "id": "ks12-q15",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi .gitignore fayli nimani amalga oshiradi?",
    "code": "# .gitignore\nnode_modules/\n.env\n*.log",
    "options": {
      "A": "Fayllarni ZIP qilib beradi",
      "B": "Faqat shu fayllarni GitHub ga yuklaydi",
      "C": "Ko‘rsatilgan papka va fayllarni Git kuzatishidan va GitHub ga yuklashdan chiqaradi",
      "D": "Ko‘rsatilgan fayllarni kompyuterdan o‘chirib tashlaydi"
    },
    "correctOption": "C",
    "explanation": ".gitignore keraksiz katta papkalar (node_modules) va maxfiy fayllar (.env) ni Git ga qo‘shilmasligini ta’minlaydi.",
    "codeExplanation": "*.log — barcha .log kengaytmali fayllarni e’tiborsiz qoldiradi."
  },
  {
    "id": "ks12-q16",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "GitHub da 'Public' va 'Private' repozitoriy o‘rtasidagi farq nimada?",
    "code": "Visibility: ( ) Public   ( ) Private",
    "options": {
      "A": "Private repozitoriy 1 kundan keyin o‘chadi",
      "B": "Public hammaga ko‘rinadi, Private faqat siz va taklif qilganlarga",
      "C": "Private repozitoriyda kod yozib bo‘lmaydi",
      "D": "Public repozitoriy faqat pullik hisoblarda ishlaydi"
    },
    "correctOption": "B",
    "explanation": "Ochiq portfolio loyihalari uchun Public, shaxsiy yoki maxfiy loyihalar uchun esa Private tanlanadi.",
    "codeExplanation": "GitHub da Public ham, Private ham bepul yaratiladi."
  },
  {
    "id": "ks12-q17",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi kommit xabarini 'git commit -m \"a\"' va 'git commit -m \"123\"' deb yozmoqda. Bu nima uchun yomon amaliyot?",
    "code": "a1b2c3d a\ne4f5g6h 123\ni7j8k9l sdf",
    "options": {
      "A": "Kod ishlamay qoladi",
      "B": "Keyinchalik qaysi kommitda nima o‘zgarganini tushunib bo‘lmaydi",
      "C": "GitHub bunday hisobni bloklaydi",
      "D": "Git 3 harfdan qisqa xabarni qabul qilmaydi"
    },
    "correctOption": "B",
    "explanation": "Kommit xabari aniq va mazmunli bo‘lishi kerak (masalan, 'Login sahifasi dizayni qo‘shildi'), shunda tarixni tahlil qilish oson bo‘ladi.",
    "codeExplanation": "Tushunarli tarix jamoaviy ishda xatolarni tez topishga yordam beradi."
  },
  {
    "id": "ks12-q18",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "GitHub da boshqa bir dasturchining ochiq loyihasini o‘z GitHub hisobingizga nusxalab olish amali nima deyiladi?",
    "options": {
      "A": "Format",
      "B": "Delete",
      "C": "Archive",
      "D": "Fork"
    },
    "correctOption": "D",
    "explanation": "Fork boshqa birovning repozitoriyidan o‘z hisobingizda mustaqil nusxa yaratadi."
  },
  {
    "id": "ks12-q19",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "O‘z tarmog‘ingizda (branch) yozgan kodingizni asosiy 'main' tarmog‘iga qo‘shish uchun GitHub da qaysi so‘rov ochiladi?",
    "options": {
      "A": "Pull Request (PR)",
      "B": "Delete Request",
      "C": "Error Report",
      "D": "Spam Notice"
    },
    "correctOption": "A",
    "explanation": "Pull Request jamoadoshlar yoki mentorga kodingizni ko‘rib chiqish (Code Review) va asosiy tarmoqqa birlashtirish (Merge) imkonini beradi."
  },
  {
    "id": "ks12-q20",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "medium",
    "category": "theory",
    "text": "Git da standart asosiy tarmoq nomi zamonaviy loyihalarda qanday ataladi?",
    "options": {
      "A": "main",
      "B": "test_0",
      "C": "trash",
      "D": "temp"
    },
    "correctOption": "A",
    "explanation": "GitHub da yangi yaratilgan repozitoriylarning standart asosiy tarmog‘i 'main' (eski loyihalarda 'master') deb nomlanadi."
  },
  {
    "id": "ks12-q21",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi Git buyrug‘i qanday ikkita amalni bitta qatorda bajaradi?",
    "code": "git checkout -b yangi-dizayn",
    "options": {
      "A": "Barcha kommitlarni bekor qiladi",
      "B": "'yangi-dizayn' tarmog‘ini o‘chiradi",
      "C": "'yangi-dizayn' nomli yangi branch yaratadi va darhol unga o‘tadi",
      "D": "Loyihani GitHub ga yuklaydi"
    },
    "correctOption": "C",
    "explanation": "git checkout -b <nom> (yoki zamonaviy git switch -c <nom>) yangi tarmoq ochib, unga darhol o‘tkazadi.",
    "codeExplanation": "Bu asosiy main tarmog‘ini toza saqlash uchun ishlatiladi."
  },
  {
    "id": "ks12-q22",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi buyruq Git da nima uchun birinchi marta o‘rnatilganda bajariladi?",
    "code": "git config --global user.name \"Azizbek\"\ngit config --global user.email \"aziz@mail.uz\"",
    "options": {
      "A": "Har bir kommitda muallif ismi va emaili to‘g‘ri qayd etilishi uchun",
      "B": "GitHub da pullik obuna sotib olish uchun",
      "C": "Yangi elektron pochta qutisi ochish uchun",
      "D": "Kompyuter Windows parolini o‘zgartirish uchun"
    },
    "correctOption": "A",
    "explanation": "Git har bir kommitga kim tomonidan qilinganini yozib qo‘yadi; buning uchun user.name va user.email sozlanadi.",
    "codeExplanation": "--global bayrog‘i bu sozlamani kompyuterdagi barcha Git loyihalarga tatbiq etadi."
  },
  {
    "id": "ks12-q23",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "hard",
    "category": "bug_finding",
    "text": "Ikki dasturchi ayni bir faylning ayni bir qatorini turlicha o‘zgartirib birlashtirganda Git qanday holat haqida ogohlantiradi?",
    "code": "<<<<<<< HEAD\n<h1>Salom</h1>\n=======\n<h1>Xush kelibsiz</h1>\n>>>>>>> feature",
    "options": {
      "A": "HTML kodi eskirgan",
      "B": "Internet tezligi yetarli emas",
      "C": "Merge Conflict (Birlashtirish ziddiyati) — to‘g‘ri variantni qo‘lda tanlash kerak",
      "D": "Kompyuterda virus topildi"
    },
    "correctOption": "C",
    "explanation": "Merge Conflict ikki o‘zgarish ustma-ust tushganda yuz beradi; dasturchi kerakli qatorni qoldirib qayta add va commit qiladi.",
    "codeExplanation": "<<<<<<<, =======, >>>>>>> belgilari ziddiyatli qismlarni ajratib ko‘rsatadi."
  },
  {
    "id": "ks12-q24",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "GitHub repozitoriyingizni Netlify yoki Vercel ga ulashning eng katta afzalligi nima?",
    "options": {
      "A": "HTML fayllar avtomatik Word ga aylanadi",
      "B": "Har safar fayllarni fleshkada serverga olib borish kerak",
      "C": "Sayt faqat o‘z kompyuteringizda ochiladi",
      "D": "Har safar 'git push' qilganda sayt avtomatik yangilanadi (Auto Deploy)"
    },
    "correctOption": "D",
    "explanation": "GitHub + Netlify integratsiyasi CI/CD tamoyilida ishlaydi: yangi kod push qilinishi bilan sayt 1 daqiqada avtomatik yangilanadi."
  },
  {
    "id": "ks12-q25",
    "topicId": "topic-12",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Lokal repozitoriy qaysi masofaviy GitHub manziliga ulanganini tekshirish buyrug‘i qaysi?",
    "options": {
      "A": "git add -v",
      "B": "git status -url",
      "C": "git init -v",
      "D": "git remote -v"
    },
    "correctOption": "D",
    "explanation": "git remote -v ulangan masofaviy (origin) URL manzillarini ko‘rsatib beradi."
  },
  {
    "id": "ks12-q26",
    "topicId": "topic-12",
    "type": "open",
    "difficulty": "easy",
    "category": "terms",
    "text": "Yangi Git repozitoriyini ishga tushirish (initsializatsiya qilish) uchun yoziladigan 2 so‘zli buyruqni yozing.",
    "acceptedAnswers": [
      "git init"
    ],
    "requiresMentorReview": false,
    "explanation": "git init joriy papkada yangi Git repozitoriy yaratadi."
  },
  {
    "id": "ks12-q27",
    "topicId": "topic-12",
    "type": "open",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Kompyuterdagi tayyor kommitlarni GitHub dagi masofaviy repozitoriyga yuboruvchi asosiy Git buyrug‘ini yozing (git ...).",
    "code": "Lokal repo ===( ??? )===> GitHub",
    "acceptedAnswers": [
      "git push",
      "push"
    ],
    "requiresMentorReview": false,
    "explanation": "git push lokal kommitlarni masofaviy serverga (GitHub ga) yuklaydi.",
    "codeExplanation": "GitHub dan tortib olish uchun esa git pull ishlatiladi."
  },
  {
    "id": "ks12-q28",
    "topicId": "topic-12",
    "type": "open",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "GitHub ga yuklanmasligi kerak bo‘lgan fayllar (masalan, .env, node_modules) ro‘yxati yoziladigan nuqta bilan boshlanuvchi fayl nomini yozing.",
    "code": "Fayl nomi: ._________",
    "acceptedAnswers": [
      ".gitignore",
      "gitignore"
    ],
    "requiresMentorReview": false,
    "explanation": ".gitignore faylida ko‘rsatilgan fayl va papkalar Git tomonidan kuzatilmaydi.",
    "codeExplanation": "Maxfiy kalitlar va katta kutubxonalarni yashirish uchun ishlatiladi."
  },
  {
    "id": "ks12-q29",
    "topicId": "topic-12",
    "type": "open",
    "difficulty": "medium",
    "category": "theory",
    "text": "Git va GitHub o‘rtasidagi farqni qisqacha tushuntiring.",
    "acceptedAnswers": [
      "git lokal versiya nazorati dasturi github esa onlayn saqlash platformasi"
    ],
    "requiresMentorReview": true,
    "explanation": "Git — kompyuterga o‘rnatiladigan versiya nazorati dasturi; GitHub — Git repozitoriylarini internetda saqlash, ulashish va jamoaviy ishlash uchun onlayn platformadir."
  },
  {
    "id": "ks12-q30",
    "topicId": "topic-12",
    "type": "open",
    "difficulty": "hard",
    "category": "practical",
    "text": "GitHub dagi repozitoriyni kompyuterga nusxalab yuklab olish buyrug‘ini yozing (git ...).",
    "acceptedAnswers": [
      "git clone",
      "clone"
    ],
    "requiresMentorReview": false,
    "explanation": "git clone <repo_url> masofaviy repozitoriyni lokal kompyuterga nusxalab oladi."
  },
  {
    "id": "ks13-q1",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Veb-sayt va veb-ilovalarni yaratish bilan shug‘ullanadigan IT yo‘nalishi qaysi?",
    "options": {
      "A": "Game Testing",
      "B": "Video Editing",
      "C": "Hardware Repair",
      "D": "Web Development (Veb-dasturlash)"
    },
    "correctOption": "D",
    "explanation": "Web Development saytlarning foydalanuvchi ko‘radigan qismi (Frontend) va server qismi (Backend) ni yaratishni o‘z ichiga oladi."
  },
  {
    "id": "ks13-q2",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Android va iOS smartfonlari uchun ilovalar yaratish yo‘nalishi qanday ataladi?",
    "options": {
      "A": "Data Entry",
      "B": "DevOps",
      "C": "Cybersecurity",
      "D": "Mobile Development (Mobil dasturlash)"
    },
    "correctOption": "D",
    "explanation": "Mobil dasturchilar Kotlin, Swift, Flutter yoki React Native yordamida smartfon va planshet ilovalarini yaratadilar."
  },
  {
    "id": "ks13-q3",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Katta hajmdagi ma’lumotlarni tahlil qilib foydali xulosalar va prognozlar chiqaruvchi IT sohasi qaysi?",
    "options": {
      "A": "Kiberxavfsizlik",
      "B": "Data Science (Ma’lumotlar ilmi)",
      "C": "Tizim ma’murligi",
      "D": "UI/UX Dizayn"
    },
    "correctOption": "B",
    "explanation": "Data Science statistika, Python va vizualizatsiya yordamida katta ma’lumotlardan biznes hamda ilmiy qarorlar uchun bilim oladi."
  },
  {
    "id": "ks13-q4",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Kompyuter tizimlari, tarmoqlar va ma’lumotlarni kiberhujumlardan himoya qiluvchi yo‘nalish qaysi?",
    "options": {
      "A": "3D Animatsiya",
      "B": "Cybersecurity (Kiberxavfsizlik)",
      "C": "Copywriting",
      "D": "Frontend Development"
    },
    "correctOption": "B",
    "explanation": "Cybersecurity mutaxassislari tizimlardagi zaifliklarni aniqlab, hujumlardan himoya qiladilar."
  },
  {
    "id": "ks13-q5",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Sun’iy intellekt (AI) va Machine Learning ning asosiy imkoniyati nimada?",
    "options": {
      "A": "Kompyuterning quvvat blokini ta’mirlash",
      "B": "Faqat bitta qattiq yozilgan matnni o‘zgarmasdan chiqarish",
      "C": "Ma’lumotlar asosida mustaqil o‘rganib, bashorat va qaror qabul qilish",
      "D": "Qog‘ozga siyoh quyib berish"
    },
    "correctOption": "C",
    "explanation": "Machine Learning algoritmlari minglab misollardan qonuniyat topib, tarjima, rasm tanish va tavsiya tizimlarida ishlaydi."
  },
  {
    "id": "ks13-q6",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Dasturlarni serverlarga avtomatik joylashtirish, bulutli infratuzilma va uzluksiz ishlashni ta’minlovchi yo‘nalish qaysi?",
    "options": {
      "A": "DevOps",
      "B": "Video Montaj",
      "C": "Web Design",
      "D": "SMM"
    },
    "correctOption": "A",
    "explanation": "DevOps (Development + Operations) dasturchilar yozgan kodni serverlarga tez, avtomatik va ishonchli yetkazib berishni yo‘lga qo‘yadi."
  },
  {
    "id": "ks13-q7",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Web dasturlashda foydalanuvchi ko‘radigan tugmalar, ranglar va sahifa interfeysini kim yaratadi?",
    "options": {
      "A": "Kiberxavfsizlik auditori",
      "B": "Frontend dasturchi",
      "C": "Ma’lumotlar bazasi ma’muri",
      "D": "Tarmoq muhandisi"
    },
    "correctOption": "B",
    "explanation": "Frontend dasturchi HTML, CSS va JavaScript (React, Vue) yordamida saytning tashqi ko‘rinishi va interaktivligini quradi."
  },
  {
    "id": "ks13-q8",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "easy",
    "category": "practical",
    "text": "Agar o‘quvchi matematika, statistika va Python orqali kelajakdagi savdoni bashorat qilishga qiziqsa, qaysi yo‘nalish unga eng mos?",
    "options": {
      "A": "Data Science / Machine Learning",
      "B": "Ovoz yozish",
      "C": "Printer ta’mirlash",
      "D": "Foto retush"
    },
    "correctOption": "A",
    "explanation": "Data Science va ML aynan matematika, statistika va Python yordamida ma’lumotlardan bashorat modellarini quradi."
  },
  {
    "id": "ks13-q9",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi texnologiyalar to‘plami qaysi IT yo‘nalishiga tegishli?",
    "code": "Texnologiyalar: HTML, CSS, JavaScript, React, Python (Django), PostgreSQL",
    "options": {
      "A": "Full-Stack Web Development",
      "B": "Kiberxavfsizlik (Pentest)",
      "C": "iOS Mobile Development",
      "D": "3D o‘yinlar dizayni"
    },
    "correctOption": "A",
    "explanation": "HTML/CSS/JS/React — Frontend, Python/Django/PostgreSQL — Backend; ikkalasini bilish Full-Stack Web Development deyiladi.",
    "codeExplanation": "Frontend + Backend = Full-Stack."
  },
  {
    "id": "ks13-q10",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi mobil dasturlash texnologiyalari mosligida qaysi javob to‘g‘ri?",
    "code": "Android:        Kotlin / Java\niOS:            Swift\nCross-platform: Flutter / React Native",
    "options": {
      "A": "Swift faqat Windows kompyuterlarida ishlaydi",
      "B": "Kotlin faqat veb-sayt dizayni uchun ishlatiladi",
      "C": "Android da hech qanday dasturlash tili ishlatilmaydi",
      "D": "Flutter bir kod bilan ham Android, ham iOS uchun ilova yaratadi"
    },
    "correctOption": "D",
    "explanation": "Cross-platform (Flutter, React Native) bitta kod bazasidan ikkala mobil platforma uchun ilova chiqarish imkonini beradi.",
    "codeExplanation": "Native dasturlashda esa Android uchun Kotlin, iOS uchun Swift ishlatiladi."
  },
  {
    "id": "ks13-q11",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi kundalik ilova funksiyalaridan qaysilari Sun’iy intellekt (AI) yordamida ishlaydi?",
    "code": "1) YouTube/TikTok ning qiziqishingizga mos video tavsiya qilishi\n2) Google Translate ning ovoz va matnni tarjima qilishi\n3) Telefon kamerasining yuzni tanib qulfni ochishi (Face ID)",
    "options": {
      "A": "Faqat 1-funksiya",
      "B": "1, 2 va 3-funksiyalarning barchasi",
      "C": "Hech biri AI dan foydalanmaydi",
      "D": "Faqat 2-funksiya"
    },
    "correctOption": "B",
    "explanation": "Tavsiya tizimlari, mashina tarjimasi va kompyuter ko‘rishi (Computer Vision / Face ID) zamonaviy AI va ML ning kundalik namunalaridir.",
    "codeExplanation": "AI allaqachon kundalik smartfon va internet xizmatlariga singib ketgan."
  },
  {
    "id": "ks13-q12",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi IT kasblari va vazifalari jadvalida qaysi qator NOTO‘G‘RI moslashtirilgan?",
    "code": "1) Backend dasturchi -> Server, API va ma’lumotlar bazasi\n2) DevOps muhandisi  -> Docker, Linux server, CI/CD avtomatlashtirish\n3) Data Scientist    -> Ma’lumotlar tahlili va ML modellari\n4) Cybersecurity     -> Faqat sayt ranglari va shriftlarini tanlash",
    "options": {
      "A": "3-qator noto‘g‘ri",
      "B": "1-qator noto‘g‘ri",
      "C": "2-qator noto‘g‘ri",
      "D": "4-qator noto‘g‘ri"
    },
    "correctOption": "D",
    "explanation": "Sayt ranglari va shriftlarini UI/UX dizayner tanlaydi; Cybersecurity mutaxassisi esa axborot xavfsizligi bilan shug‘ullanadi.",
    "codeExplanation": "Har bir IT yo‘nalishining aniq mas’uliyat sohasi mavjud."
  },
  {
    "id": "ks13-q13",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi: 'Men faqat Backend dasturchi bo‘laman, shuning uchun menga ma’lumotlar bazasi (SQL) va Git umuman kerak emas' dedi. Bu fikrdagi xato nima?",
    "code": "Yo‘nalish: Backend Development\nRad etilgan ko‘nikmalar: SQL va Git",
    "options": {
      "A": "Backend dasturchi uchun ma’lumotlar bazasi va Git eng asosiy majburiy ko‘nikmalardir",
      "B": "Backend dasturchiga kompyuter ham kerak emas",
      "C": "SQL faqat rasm chizish uchun ishlatiladi",
      "D": "O‘quvchining fikri to‘g‘ri"
    },
    "correctOption": "A",
    "explanation": "Backend aynan server mantig‘i va ma’lumotlar bazasi (PostgreSQL/SQL) bilan ishlaydi; Git esa barcha IT yo‘nalishlari uchun asosiy vositadir.",
    "codeExplanation": "Har qanday jamoaviy dasturlash loyihasi Git orqali yuritiladi."
  },
  {
    "id": "ks13-q14",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "medium",
    "category": "terms",
    "text": "Sayt yoki mobil ilova qulay, tushunarli va chiroyli bo‘lishini loyihalaydigan mutaxassis kim?",
    "options": {
      "A": "Hardware muhandisi",
      "B": "DevOps muhandisi",
      "C": "UI/UX Dizayner",
      "D": "Database Admin"
    },
    "correctOption": "C",
    "explanation": "UI (User Interface) tashqi ko‘rinishni, UX (User Experience) esa foydalanuvchi uchun qulaylik va mantiqiy yo‘lni loyihalaydi."
  },
  {
    "id": "ks13-q15",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi vositalar qaysi IT yo‘nalishida eng ko‘p ishlatiladi?",
    "code": "Vositalar: Linux, Docker, Kubernetes, AWS, GitHub Actions (CI/CD)",
    "options": {
      "A": "Grafik logotip chizish",
      "B": "Matn tarjimasi",
      "C": "Mobil o‘yinlar animatsiyasi",
      "D": "DevOps va bulutli infratuzilma"
    },
    "correctOption": "D",
    "explanation": "Docker konteynerlari, Linux serverlar, AWS buluti va CI/CD avtomatlashtirish — DevOps muhandisining asosiy qurollaridir.",
    "codeExplanation": "DevOps ilovalarning uzluksiz va barqaror ishlashini ta’minlaydi."
  },
  {
    "id": "ks13-q16",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi 3 ta tushunchaning o‘zaro bog‘liqligi qaysi javobda to‘g‘ri ko‘rsatilgan?",
    "code": "[ Sun’iy intellekt (AI) ] -> [ Machine Learning (ML) ] -> [ Deep Learning (DL) ]",
    "options": {
      "A": "ML faqat kompyuter o‘yinlarida ishlatiladi",
      "B": "Ular bir-biriga umuman aloqasi yo‘q alohida fanlar",
      "C": "Deep Learning eng keng soha, AI uning kichik qismi",
      "D": "AI eng keng soha, ML uning bir qismi, Deep Learning esa ML ning chuqur tarmog‘i"
    },
    "correctOption": "D",
    "explanation": "AI umumiy intellektual tizimlar sohasi; ML ma’lumotdan o‘rganish usuli; Deep Learning esa ko‘p qatlamli neyron tarmoqlarga asoslangan ML turidir.",
    "codeExplanation": "ChatGPT va Gemini kabi modellar Deep Learning asosida qurilgan."
  },
  {
    "id": "ks13-q17",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Yangi onlayn do‘kon dasturchilar tomonidan yozildi, lekin sinovdan (QA testing) o‘tkazilmasdan foydalanuvchilarga ochib yuborildi. Nima sodir bo‘lishi mumkin?",
    "code": "Jarayon: Kod yozildi -> [QA Testing o‘tkazib yuborildi] -> Production",
    "options": {
      "A": "Xatolar o‘z-o‘zidan tuzalib ketadi",
      "B": "Server bepul bo‘lib qoladi",
      "C": "To‘lov yoki ro‘yxatdan o‘tishdagi xatolar mijozlarga chiqib qoladi",
      "D": "Sayt avtomatik ikki barobar tez ishlaydi"
    },
    "correctOption": "C",
    "explanation": "QA (Quality Assurance) muhandislari dasturni foydalanuvchilarga chiqarishdan oldin barcha xatolarni (buglarni) topib tekshiradilar.",
    "codeExplanation": "Sinovsiz chiqarilgan dastur foydalanuvchi ishonchini yo‘qotadi."
  },
  {
    "id": "ks13-q18",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Tashkilotning ruxsati bilan uning tizimidagi zaifliklarni qonuniy topib, himoyani kuchaytiruvchi kiberxavfsizlik mutaxassisi kim deyiladi?",
    "options": {
      "A": "Firibgar",
      "B": "Qora xaker (Black Hat)",
      "C": "Spammer",
      "D": "Etik xaker (White Hat / Pentester)"
    },
    "correctOption": "D",
    "explanation": "Etik xakerlar (White Hat) qonuniy shartnoma asosida zaifliklarni yomon niyatlilardan oldin topib yopishga yordam beradilar."
  },
  {
    "id": "ks13-q19",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Dasturchilar o‘z loyihalari va tajribasini ish beruvchilarga namoyish etishi uchun eng muhim vosita nima?",
    "options": {
      "A": "Faqat qog‘ozga chizilgan rasm",
      "B": "Kompyuterning tashqi rangi",
      "C": "GitHub profili va real ishlaydigan portfolio loyihalari",
      "D": "Ijtimoiy tarmoqdagi layklar soni"
    },
    "correctOption": "C",
    "explanation": "IT sohasida real kodlar joylangan GitHub profili va ishlaydigan loyihalar (portfolio) malakaning eng kuchli isbotidir."
  },
  {
    "id": "ks13-q20",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "medium",
    "category": "theory",
    "text": "Backend dasturchi veb-loyihada qaysi qismga javob beradi?",
    "options": {
      "A": "Server mantig‘i, ma’lumotlar bazasi, xavfsizlik va API ga",
      "B": "Faqat reklama bannerlarini chizishga",
      "C": "Kompyuter monitorini yig‘ishga",
      "D": "Faqat tugmalarning rangi va animatsiyasiga"
    },
    "correctOption": "A",
    "explanation": "Backend ko‘zga ko‘rinmaydigan server qismida ma’lumotlarni saqlash, hisoblash, autentifikatsiya va API uzatishni boshqaradi."
  },
  {
    "id": "ks13-q21",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi Python kutubxonalari qaysi IT yo‘nalishining asosiy vositalari hisoblanadi?",
    "code": "import pandas as pd\nimport numpy as np\nfrom sklearn.model_selection import train_test_split",
    "options": {
      "A": "Grafik video montaj",
      "B": "Data Science va Machine Learning",
      "C": "iOS mobil ilovalar yaratish",
      "D": "Lokal tarmoq kabeli tortish"
    },
    "correctOption": "B",
    "explanation": "Pandas (jadvallar tahlili), NumPy (sonli hisoblash) va Scikit-learn (ML modellari) Data Science ning asosiy kutubxonalaridir.",
    "codeExplanation": "Python oddiy sintaksisi va boy kutubxonalari sababli Data Science da #1 tildir."
  },
  {
    "id": "ks13-q22",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi CI/CD (Continuous Integration / Continuous Deployment) zanjiri qaysi yo‘nalishda qo‘llaniladi?",
    "code": "Kod (Git push) -> Avtomatik Test -> Avtomatik Build -> Serverga Deploy",
    "options": {
      "A": "SMM Marketing",
      "B": "Copywriting",
      "C": "DevOps",
      "D": "UI Dizayn"
    },
    "correctOption": "C",
    "explanation": "CI/CD DevOps ning yuragi bo‘lib, dasturchi kod yuborishi bilan uni avtomatik tekshirib foydalanuvchilarga yetkazib beradi.",
    "codeExplanation": "Masalan, GitHub + Netlify ulanishi ham CI/CD ning soddalashtirilgan namunasidir."
  },
  {
    "id": "ks13-q23",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "hard",
    "category": "bug_finding",
    "text": "Machine Learning modeli faqat 10 ta noto‘g‘ri va iflos ma’lumot asosida o‘qitildi. Model qanday natija beradi?",
    "code": "Tamoyil: Garbage In, Garbage Out (GIGO)",
    "options": {
      "A": "100% aniq ilmiy xulosa chiqaradi",
      "B": "Internet tezligini oshiradi",
      "C": "Noto‘g‘ri va ishonchsiz bashoratlar beradi",
      "D": "Ma’lumotlarni o‘zi yangidan yaratib oladi"
    },
    "correctOption": "C",
    "explanation": "GIGO qoidasiga ko‘ra, ML modelining sifati unga berilgan ma’lumotlarning sifati va tozaligiga bevosita bog‘liq.",
    "codeExplanation": "Shuning uchun Data Science da vaqtning katta qismi ma’lumotlarni tozalashga ketadi."
  },
  {
    "id": "ks13-q24",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "IT loyihada buyurtmachi talablarini yig‘ish, jamoa ishini rejalashtirish va muddatlarni nazorat qilish bilan kim shug‘ullanadi?",
    "options": {
      "A": "Project Manager (Loyiha menejeri)",
      "B": "Video operator",
      "C": "Kabel ustasi",
      "D": "Skaner operatori"
    },
    "correctOption": "A",
    "explanation": "Project Manager (PM) dasturchilar, dizaynerlar va buyurtmachi o‘rtasida aloqani boshqarib, loyiha o‘z vaqtida bitishini ta’minlaydi."
  },
  {
    "id": "ks13-q25",
    "topicId": "topic-13",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Katta IT loyihalarda Frontend va Backend dasturchilar bir-biri bilan qaysi standart orqali ma’lumot almashadi?",
    "options": {
      "A": "Fleshka orqali",
      "B": "API (masalan, REST API / JSON)",
      "C": "Qog‘oz xat orqali",
      "D": "Bluetooth kolonka orqali"
    },
    "correctOption": "B",
    "explanation": "API (Application Programming Interface) Frontend va Mobil ilovalarga Backend serveridan JSON ko‘rinishida ma’lumot olish va yuborish imkonini beradi."
  },
  {
    "id": "ks13-q26",
    "topicId": "topic-13",
    "type": "open",
    "difficulty": "easy",
    "category": "terms",
    "text": "Sun’iy intellektning inglizcha 2 harfli qisqartmasini yozing.",
    "acceptedAnswers": [
      "AI",
      "ai"
    ],
    "requiresMentorReview": false,
    "explanation": "AI — Artificial Intelligence (Sun’iy intellekt)."
  },
  {
    "id": "ks13-q27",
    "topicId": "topic-13",
    "type": "open",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Web dasturlashda ham Frontend, ham Backend qismlarini yarata oladigan dasturchi qanday ataladi (inglizcha)?",
    "code": "Frontend + Backend = ??? Developer",
    "acceptedAnswers": [
      "Full-Stack",
      "Fullstack",
      "full-stack",
      "fullstack",
      "Full Stack",
      "full stack"
    ],
    "requiresMentorReview": false,
    "explanation": "Full-Stack dasturchi veb-ilovaning ham foydalanuvchi interfeysi, ham server/baza qismini qura oladi.",
    "codeExplanation": "Frontend — mijoz tomoni, Backend — server tomoni."
  },
  {
    "id": "ks13-q28",
    "topicId": "topic-13",
    "type": "open",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi IT yo‘nalishlari ichidan axborot xavfsizligi va kiberhujumlardan himoya bilan shug‘ullanadigan yo‘nalish nomini yozing.",
    "code": "Yo‘nalishlar: Web, Mobile, DevOps, Cybersecurity, Data Science",
    "acceptedAnswers": [
      "Cybersecurity",
      "cybersecurity"
    ],
    "requiresMentorReview": false,
    "explanation": "Cybersecurity — kompyuter tizimlari va tarmoqlarni hujumlardan himoya qilish yo‘nalishidir.",
    "codeExplanation": "Bu soha zamonaviy raqamli dunyoda eng talabgir kasblardan biridir."
  },
  {
    "id": "ks13-q29",
    "topicId": "topic-13",
    "type": "open",
    "difficulty": "medium",
    "category": "theory",
    "text": "Frontend va Backend dasturlash o‘rtasidagi farqni qisqacha tushuntiring.",
    "acceptedAnswers": [
      "frontend foydalanuvchi koradigan interfeys backend server va baza mantigi"
    ],
    "requiresMentorReview": true,
    "explanation": "Frontend foydalanuvchi brauzerda ko‘radigan tashqi qism va tugmalarni yaratadi; Backend esa serverda ma’lumotlarni saqlash, hisoblash va xavfsizlikni boshqaradi."
  },
  {
    "id": "ks13-q30",
    "topicId": "topic-13",
    "type": "open",
    "difficulty": "hard",
    "category": "practical",
    "text": "Dasturiy ta’minotni sinab ko‘rib, chiqarishdan oldin xatolarni (buglarni) topuvchi sifat nazorati yo‘nalishining 2 harfli qisqartmasini yozing.",
    "acceptedAnswers": [
      "QA",
      "qa"
    ],
    "requiresMentorReview": false,
    "explanation": "QA — Quality Assurance (Sifat nazorati va testlash)."
  },
  {
    "id": "ks14-q1",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Kiberxavfsizlikda 'Phishing' (Fishing) hujumi qanday amalga oshiriladi?",
    "options": {
      "A": "Monitor ekranini yorug‘roq qilib qo‘yish",
      "B": "Kompyuterning sichqoncha simini qirqib ketish",
      "C": "Wi-Fi parolini qog‘ozga yozib qo‘yish",
      "D": "Soxta xat yoki sayt orqali foydalanuvchini aldab parol va karta ma’lumotini olish"
    },
    "correctOption": "D",
    "explanation": "Phishing (baliq ovlash) da firibgarlar bank, Telegram yoki Google nomidan soxta xabar yuborib, maxfiy ma’lumotlarni qo‘lga kiritishga urinadilar."
  },
  {
    "id": "ks14-q2",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Ijtimoiy muhandislik (Social Engineering) hujumi nimaga asoslanadi?",
    "options": {
      "A": "Internet kabelini uzib qo‘yishga",
      "B": "Kompyuter kodini emas, insonning ishonuvchanligi va shoshqaloqligini aldashga",
      "C": "Kompyuterning protsessorini almashtirishga",
      "D": "Faqat kuchli superkompyuterlar bilan hisoblashga"
    },
    "correctOption": "B",
    "explanation": "Ijtimoiy muhandislikda jinoyatchilar o‘zini bank xodimi, o‘qituvchi yoki do‘st qilib ko‘rsatib, psixologik bosim bilan SMS kod yoki parolni so‘rab oladilar."
  },
  {
    "id": "ks14-q3",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Telegram yoki bank ilovasidan telefoningizga kelgan 5–6 xonali SMS tasdiqlash kodini kimga aytish mumkin?",
    "options": {
      "A": "Hech kimga aytmaslik shart (hatto o‘zini bank xodimi deb tanishtirganga ham)",
      "B": "Sinfdagi barcha guruh chatlariga",
      "C": "Qo‘ng‘iroq qilgan har qanday notanish odamga",
      "D": "Ijtimoiy tarmoqdagi izohlarga"
    },
    "correctOption": "A",
    "explanation": "Bir martalik SMS/OTP kod faqat siz uchun; uni begonalarga berish hisobingiz yoki kartangizni darhol ularning qo‘liga topshirish demakdir."
  },
  {
    "id": "ks14-q4",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Shaxsiy ma’lumotlarni (ism, telefon, rasm, manzil) begona ko‘zlardan yashirish huquqi va amaliyoti nima deb ataladi?",
    "options": {
      "A": "Formatlash",
      "B": "Arxivlash",
      "C": "Plagiat",
      "D": "Maxfiylik (Privacy)"
    },
    "correctOption": "D",
    "explanation": "Raqamli maxfiylik — qaysi ma’lumotni kimga ko‘rsatishni o‘zingiz nazorat qilishingizdir."
  },
  {
    "id": "ks14-q5",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Akkauntni himoyalash uchun parol kamida nechta belgidan iborat bo‘lishi tavsiya etiladi?",
    "options": {
      "A": "Faqat ismning birinchi 3 harfidan",
      "B": "Kamida 12 ta (katta/kichik harf, raqam va belgilar aralash)",
      "C": "Bo‘sh paroldan",
      "D": "Faqat 4 ta raqamdan"
    },
    "correctOption": "B",
    "explanation": "Zamonaviy kompyuterlar 6–8 belgili oddiy parollarni bir necha daqiqada topa oladi; 12+ belgili murakkab parol esa ancha xavfsizdir."
  },
  {
    "id": "ks14-q6",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Telegram hisobingizni buzib kirishdan eng kuchli himoya qiluvchi sozlama qaysi?",
    "options": {
      "A": "Ikki bosqichli tekshiruv (Two-Step Verification / Bulutli parol)",
      "B": "Profil rasmini o‘zgartirib turish",
      "C": "Guruhlarga ko‘p stiker yuborish",
      "D": "Chat fonini ko‘k rangga bo‘yash"
    },
    "correctOption": "A",
    "explanation": "Telegram da bulutli parol (2FA) yoqilsa, SMS kod qo‘lga kiritilsa ham qo‘shimcha parolsiz hisobga kirib bo‘lmaydi."
  },
  {
    "id": "ks14-q7",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Telefon yoki kompyuter operatsion tizimini (Updates) muntazam yangilab turish nima uchun muhim?",
    "options": {
      "A": "Barcha rasmlar o‘chib ketadi",
      "B": "Ekran o‘lchami kattalashadi",
      "C": "Yangi aniqlangan xavfsizlik teshiklari (zaifliklar) yopiladi",
      "D": "Batareya og‘irligi kamayadi"
    },
    "correctOption": "C",
    "explanation": "Dastur yangilanishlari (Security Patches) xakerlar foydalanishi mumkin bo‘lgan xatolarni bartaraf etadi."
  },
  {
    "id": "ks14-q8",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "easy",
    "category": "practical",
    "text": "Ijtimoiy tarmoqda notanish kishi sizga 'Bepul Telegram Premium olish uchun shu havolaga kirib raqamingizni yozing' deb yubordi. Nima qilish kerak?",
    "options": {
      "A": "Parolni o‘sha odamga yozib yuborish",
      "B": "Havolaga kirmaslik, xabarni o‘chirish va bloklash",
      "C": "Darhol telefon raqami va SMS kodni kiritish",
      "D": "Havolani sinf guruhiga ham tarqatish"
    },
    "correctOption": "B",
    "explanation": "'Bepul sovg‘a / Premium / ovoz berish' bahonasi Telegram hisoblarini o‘g‘irlashning eng keng tarqalgan fishing usulidir."
  },
  {
    "id": "ks14-q9",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi havolani diqqat bilan tahlil qiling: u haqiqiy Instagram saytimi?",
    "code": "https://instagrarn-security-check.com/login",
    "options": {
      "A": "Yo‘q, 'm' o‘rniga 'rn' yozilgan (instagrarn) — soxta fishing sayti",
      "B": "Ha, chunki https:// bilan boshlangan",
      "C": "Ha, Instagram ning yangi rasmiy manzili",
      "D": "Ha, chunki 'security' so‘zi bor"
    },
    "correctOption": "A",
    "explanation": "Typosquatting usulida firibgarlar 'm' o‘rniga 'rn' yoki 'l' o‘rniga '1' yozib ko‘zni aldashadi; HTTPS borligi sayt halol ekanini kafolatlamaydi!",
    "codeExplanation": "Haqiqiy domen faqat instagram.com bo‘lishi shart."
  },
  {
    "id": "ks14-q10",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Axborot xavfsizligining CIA uchburchagi (Confidentiality, Integrity, Availability) nimani bildiradi?",
    "code": "C - Confidentiality (Maxfiylik)\nI - Integrity (Yaxlitlik)\nA - Availability (Foydalanish imkoniyati)",
    "options": {
      "A": "Kompyuterning uchta porti nomini",
      "B": "Klaviatura qatorlari tartibini",
      "C": "Uchta mashhur antivirus nomini",
      "D": "Ma’lumot begonalardan yashirin, buzilmagan va kerak paytda ochiq bo‘lishi"
    },
    "correctOption": "D",
    "explanation": "CIA triadasi kiberxavfsizlikning asosiy poydevori: Maxfiylik, Yaxlitlik va Mavjudlik.",
    "codeExplanation": "Har bir himoya chorasi shu uch tamoyildan kamida birini ta’minlaydi."
  },
  {
    "id": "ks14-q11",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi mobil ilova ruxsatlaridan qaysi biri SHUBHALI hisoblanadi?",
    "code": "Ilova: Oddiy Fonarik (Flashlight)\nSo‘rayotgan ruxsatlar: Kamera chirog‘i + Kontaktlar + SMS o‘qish + Joylashuv (GPS)",
    "options": {
      "A": "Fonarik ishlashi uchun SMS o‘qishi majburiy",
      "B": "Barcha ilovalar hamma ruxsatni olishi shart",
      "C": "Fonarikka Kontaktlar, SMS va GPS ruxsati umuman kerak emas — bu josus ilova bo‘lishi mumkin",
      "D": "Kamera chirog‘i ruxsati xato"
    },
    "correctOption": "C",
    "explanation": "Ilova o‘z vazifasiga aloqasi bo‘lmagan ruxsatlarni (SMS, kontakt, mikrofon) so‘rasa, bu ma’lumot o‘g‘irlash belgisidir.",
    "codeExplanation": "Minimal ruxsat (Least Privilege) tamoyiliga amal qilish kerak."
  },
  {
    "id": "ks14-q12",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi telefoniga yangi o‘yinni Google Play dan emas, noma’lum Telegram kanalidan 'mod_unlimited_money.apk' qilib yuklab o‘rnatdi. Qanday xato qildi?",
    "code": "Manba: Noma’lum kanal -> mod_unlimited_money.apk\nSozlama: 'Install from unknown sources' yoqilgan",
    "options": {
      "A": "Tekshirilmagan manbadan .apk o‘rnatish orqali telefonga trojan tushishi mumkin",
      "B": ".apk fayllar faqat kompyuterda ishlaydi",
      "C": "Bunday fayllar telefon batareyasini ko‘paytiradi",
      "D": "Google Play da o‘yinlar mavjud emas"
    },
    "correctOption": "A",
    "explanation": "'Bepul cheksiz pul/mod' ko‘rinishidagi norasmiy .apk fayllarning katta qismiga bank va Telegram ma’lumotlarini o‘g‘irlovchi trojanlar joylangan bo‘ladi.",
    "codeExplanation": "Ilovalarni faqat rasmiy Google Play yoki App Store dan o‘rnating."
  },
  {
    "id": "ks14-q13",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Foydalanuvchi parolini mustahkamlash uchun 'password' so‘zini 'p@ssw0rd' ga o‘zgartirdi. Nega bu hali ham ZAIF parol?",
    "code": "Eski: password -> Yangi: p@ssw0rd",
    "options": {
      "A": "Bu eng kuchli parol hisoblanadi",
      "B": "Parolda '0' raqami bo‘lmasligi kerak",
      "C": "Parolda '@' belgisi ishlatish taqiqlangan",
      "D": "Qisqa (8 belgi) va keng tarqalgan lug‘at almashtirishi bo‘lib, dasturlar tez topadi"
    },
    "correctOption": "D",
    "explanation": "Parol buzuvchi dasturlar @ -> a, 0 -> o, 3 -> e kabi odatiy almashtirishlarni soniyalar ichida tekshirib chiqadi.",
    "codeExplanation": "Tasodifiy uzun ibora (passphrase) yoki parol menejeri yaratgan parol ancha xavfsiz."
  },
  {
    "id": "ks14-q14",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "medium",
    "category": "terms",
    "text": "Veb-serverga bir vaqtning o‘zida millionlab soxta so‘rovlar yuborib, saytni ishdan chiqarish hujumi nima deyiladi?",
    "options": {
      "A": "Encryption",
      "B": "Backup",
      "C": "DDoS hujumi",
      "D": "Phishing"
    },
    "correctOption": "C",
    "explanation": "DDoS (Distributed Denial of Service) server resurslarini to‘ldirib, haqiqiy foydalanuvchilarning saytga kirishini to‘sib qo‘yadi."
  },
  {
    "id": "ks14-q15",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi Telegram 'Active Sessions' (Faol qurilmalar) oynasida notanish shahardan kirilgan qurilma ko‘rinib turibdi. Darhol nima qilish kerak?",
    "code": "Qurilmalar:\n1) Samsung A54 (Toshkent) - Joriy\n2) Windows PC (Noma’lum shahar) - 5 daqiqa oldin",
    "options": {
      "A": "Telefondagi barcha rasmlarni o‘chirish",
      "B": "Noma’lum sessiyani darhol yopish (Terminate) va 2FA parolini o‘zgartirish",
      "C": "Hech narsa qilmaslik, o‘zi chiqib ketadi",
      "D": "Wi-Fi nomini o‘zgartirish"
    },
    "correctOption": "B",
    "explanation": "Begona sessiyani darhol uzish va bulutli parolni yangilash hisobingizni to‘liq qaytarib olishni ta’minlaydi.",
    "codeExplanation": "Settings -> Devices bo‘limini vaqti-vaqti bilan tekshirib turish foydali."
  },
  {
    "id": "ks14-q16",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi 2FA turlaridan qaysi biri SMS koddan ham xavfsizroq hisoblanadi?",
    "code": "1) SMS orqali kod\n2) Autentifikator ilovasi (Google Authenticator / Authy)",
    "options": {
      "A": "Autentifikator ilovasi faqat kompyuterda ishlaydi",
      "B": "Ikkalasi ham parolsiz ishlaydi",
      "C": "SMS kod har doim 100% buzilmas",
      "D": "Autentifikator ilovasi (SIM-karta almashtirish hujumiga chidamli)"
    },
    "correctOption": "D",
    "explanation": "Google Authenticator kabi ilovalar oflayn holda har 30 soniyada yangilanadigan kod yaratadi va SMS tutib qolish xavfidan holi.",
    "codeExplanation": "Muhim hisoblar (Google, GitHub) uchun autentifikator ilovasi tavsiya etiladi."
  },
  {
    "id": "ks14-q17",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Kafeda bepul USB zaryadlash kabeli chiqib turibdi. Telefonni begona ochiq USB portga to‘g‘ridan-to‘g‘ri ulashda qanday xavf bor?",
    "code": "Xavf nomi: Juice Jacking (Ochiq USB port orqali hujum)",
    "options": {
      "A": "Hech qanday xavf mavjud emas",
      "B": "SIM-karta avtomatik bloklanadi",
      "C": "Kabel orqali zararli dastur o‘tishi yoki ma’lumotlar ko‘chirilishi mumkin",
      "D": "Telefon ekrani kattalashib ketadi"
    },
    "correctOption": "C",
    "explanation": "USB kabeli ham elektr, ham ma’lumot uzatadi; jamoat joylarida o‘zingizning rozetka adapteringiz yoki PowerBank dan foydalanish xavfsizroq.",
    "codeExplanation": "Agar ulashga majbur bo‘lsangiz, telefonda 'Faqat quvvatlash' (Charge only) rejimini tanlang."
  },
  {
    "id": "ks14-q18",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Elektron pochtangiz avvalgi biror sayt ma’lumotlar sizib chiqishida (Data Breach) qatnashganini qaysi mashhur xizmat orqali tekshirish mumkin?",
    "options": {
      "A": "Paint",
      "B": "Have I Been Pwned (haveibeenpwned.com)",
      "C": "YouTube",
      "D": "Google Translate"
    },
    "correctOption": "B",
    "explanation": "Have I Been Pwned email manzilingiz ma’lumot sizib chiqishiga tushgan-tushmaganini tekshirib, parolni almashtirish kerakligini ogohlantiradi."
  },
  {
    "id": "ks14-q19",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Ochiq jamoat Wi-Fi da ishlashga majbur bo‘lganda trafikni shifrlash uchun qaysi vosita yordam beradi?",
    "options": {
      "A": "Ovozni o‘chirib qo‘yish",
      "B": "Ekran yorug‘ligini pasaytirish",
      "C": "Ishonchli VPN va HTTPS saytlar",
      "D": "Bluetooth ni yoqib qo‘yish"
    },
    "correctOption": "C",
    "explanation": "VPN (Virtual Private Network) qurilmangiz va server o‘rtasida shifrlangan tunnel yaratib, ochiq tarmoqda ma’lumotlarni himoyalaydi."
  },
  {
    "id": "ks14-q20",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "medium",
    "category": "theory",
    "text": "Shifrlash (Encryption) jarayoni nimani amalga oshiradi?",
    "options": {
      "A": "Fayl hajmini nolga tushiradi",
      "B": "Kompyuter parolini olib tashlaydi",
      "C": "Faylni internetga ochiq tarqatadi",
      "D": "Ochiq matnni kalitsiz o‘qib bo‘lmaydigan maxfiy kodga aylantiradi"
    },
    "correctOption": "D",
    "explanation": "Shifrlash tufayli ma’lumot yo‘lda tutib qolingan taqdirda ham kalitsiz begona kishi uni o‘qiy olmaydi."
  },
  {
    "id": "ks14-q21",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "End-to-End Encryption (Uchdan-uchgacha shifrlash) xabar almashishda nimani kafolatlaydi?",
    "code": "Yuboruvchi [Shifrlaydi] ---> Server (o‘qiy olmaydi) ---> Qabul qiluvchi [Deshifrlaydi]",
    "options": {
      "A": "Xabar hamma foydalanuvchilarga ochiq ko‘rinadi",
      "B": "Server xabarni avtomatik tahrirlab beradi",
      "C": "Xabarni faqat yuboruvchi va qabul qiluvchi o‘qiy oladi, hatto server ham o‘qiy olmaydi",
      "D": "Xabar faqat 1 ta so‘zdan iborat bo‘lishi kerak"
    },
    "correctOption": "C",
    "explanation": "End-to-End shifrlashda (masalan, Telegram Secret Chat, Signal, WhatsApp) shifrlash kalitlari faqat ikki suhbatdosh qurilmasida bo‘ladi.",
    "codeExplanation": "Bu eng yuqori darajadagi suhbat maxfiyligini beradi."
  },
  {
    "id": "ks14-q22",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi ikki turdagi hujum o‘rtasidagi farq nimada?",
    "code": "Phishing -> Elektron pochta/havola orqali aldash\nVishing  -> Telefon qo‘ng‘irog‘i (ovoz) orqali aldash",
    "options": {
      "A": "Phishing faqat qog‘oz xat orqali bo‘ladi",
      "B": "Phishing matnli xat/sayt orqali, Vishing esa jonli ovozli qo‘ng‘iroq orqali",
      "C": "Vishing faqat video o‘yinlarda uchraydi",
      "D": "Ikkalasi ham antivirus funksiyasidir"
    },
    "correctOption": "B",
    "explanation": "Vishing (Voice Phishing) da firibgarlar telefon qilib o‘zini bank xavfsizlik xizmati deb tanishtirib karta kodi so‘rashadi.",
    "codeExplanation": "Smishing esa SMS xabarlar orqali amalga oshiriladigan fishingdir."
  },
  {
    "id": "ks14-q23",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "hard",
    "category": "bug_finding",
    "text": "Qisqartirilgan havola (masalan, bit.ly/3xY9z) kelganda uning ortida qaysi sayt yashiringanini bilmasdan bosish nega xavfli?",
    "code": "Havola: https://bit.ly/free-bonus-2026 -> Asl manzil yashirin",
    "options": {
      "A": "Qisqa havola internet trafikini 10 GB ga oshiradi",
      "B": "Qisqa havolalar brauzerda umuman ochilmaydi",
      "C": "Bit.ly faqat kompyuterda ishlaydi",
      "D": "Qisqa havola ortida zararli fayl yoki fishing sayti yashiringan bo‘lishi mumkin"
    },
    "correctOption": "D",
    "explanation": "Qisqartirilgan havolalar haqiqiy domenni yashiradi; noma’lum odamdan kelgan qisqa havolani bosmaslik yoki avval URL tekshiruvchida ko‘rish kerak.",
    "codeExplanation": "VirusTotal kabi xizmatlar havolani ochmasdan xavfsizligini tekshirib beradi."
  },
  {
    "id": "ks14-q24",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Shubhali fayl yoki veb-havolani kompyuterda ochmasdan turib, 70+ antivirus bazasida bepul tekshirish sayti qaysi?",
    "options": {
      "A": "VirusTotal (virustotal.com)",
      "B": "Wikipedia",
      "C": "Google Maps",
      "D": "YouTube"
    },
    "correctOption": "A",
    "explanation": "VirusTotal fayl yoki URL ni ko‘plab yetakchi antivirus dvigatellaridan o‘tkazib, xavfli yoki xavfsizligini ko‘rsatadi."
  },
  {
    "id": "ks14-q25",
    "topicId": "topic-14",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Zamonaviy kiberxavfsizlikda parolsiz, barmoq izi yoki yuz orqali xavfsiz kirish standart texnologiyasi nima deb ataladi?",
    "options": {
      "A": "Passkeys (Biometrik kriptografik kalit)",
      "B": "Plain Text",
      "C": "Cookie",
      "D": "Caps Lock"
    },
    "correctOption": "A",
    "explanation": "Passkeys fishing hujumlariga chidamli bo‘lib, parol kiritmasdan qurilmadagi barmoq izi yoki Face ID orqali xavfsiz kirish imkonini beradi."
  },
  {
    "id": "ks14-q26",
    "topicId": "topic-14",
    "type": "open",
    "difficulty": "easy",
    "category": "terms",
    "text": "Soxta xat yoki sayt orqali parol va bank ma’lumotlarini aldab olish hujumi inglizcha nima deb ataladi?",
    "acceptedAnswers": [
      "Phishing",
      "phishing",
      "Fishing",
      "fishing"
    ],
    "requiresMentorReview": false,
    "explanation": "Phishing (Fishing) — foydalanuvchini aldash orqali maxfiy ma’lumotlarni o‘g‘irlash usulidir."
  },
  {
    "id": "ks14-q27",
    "topicId": "topic-14",
    "type": "open",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Serverga millionlab soxta so‘rovlar yuborib saytni to‘xtatib qo‘yadigan hujumning 4 harfli qisqartmasini yozing.",
    "code": "Distributed Denial of Service = ???",
    "acceptedAnswers": [
      "DDoS",
      "ddos",
      "DDOS"
    ],
    "requiresMentorReview": false,
    "explanation": "DDoS — Distributed Denial of Service hujumi.",
    "codeExplanation": "Saytni haddan tashqari ko‘p so‘rov bilan ishdan chiqarishga qaratilgan."
  },
  {
    "id": "ks14-q28",
    "topicId": "topic-14",
    "type": "open",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi ikki manzildan qaysi biri haqiqiy rasmiy Google manzili ekanligini raqami (1 yoki 2) bilan yozing.",
    "code": "1) https://g00gle-verify.xyz\n2) https://accounts.google.com",
    "acceptedAnswers": [
      "2"
    ],
    "requiresMentorReview": false,
    "explanation": "2-manzil (accounts.google.com) haqiqiy Google domeni; 1-manzilda 'o' o‘rniga nol (0) ishlatilgan soxta domen bor.",
    "codeExplanation": "Asosiy domen oxirgi ikki qismdan (google.com) aniqlanadi."
  },
  {
    "id": "ks14-q29",
    "topicId": "topic-14",
    "type": "open",
    "difficulty": "medium",
    "category": "theory",
    "text": "Ijtimoiy muhandislik (Social Engineering) nima ekanligini va undan qanday saqlanishni qisqacha yozing.",
    "acceptedAnswers": [
      "insonni aldab kod yoki parol olish hech kimga sms kod va parol bermaslik"
    ],
    "requiresMentorReview": true,
    "explanation": "Ijtimoiy muhandislik insonning ishonuvchanligi yoki shoshqaloqligidan foydalanib ma’lumot olishdir; undan saqlanish uchun hech kimga SMS kod/parol bermaslik va ma’lumotni rasmiy raqamdan qayta tekshirish kerak."
  },
  {
    "id": "ks14-q30",
    "topicId": "topic-14",
    "type": "open",
    "difficulty": "hard",
    "category": "practical",
    "text": "Ochiq jamoat Wi-Fi tarmog‘ida trafikni shifrlab himoya qiluvchi 3 harfli texnologiya qisqartmasini yozing.",
    "acceptedAnswers": [
      "VPN",
      "vpn"
    ],
    "requiresMentorReview": false,
    "explanation": "VPN (Virtual Private Network) tarmoq trafikini shifrlab xavfsiz uzatadi."
  },
  {
    "id": "ks15-q1",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Algoritm tushunchasining eng aniq ta’rifi qaysi?",
    "options": {
      "A": "Internetdagi barcha saytlar ro‘yxati",
      "B": "Faqat matematika darsligidagi rasmlar",
      "C": "Qo‘yilgan masalani yechish uchun bajariladigan aniq va ketma-ket buyruqlar rejasi",
      "D": "Kompyuterning ichki elektron qismlari yig‘indisi"
    },
    "correctOption": "C",
    "explanation": "Algoritm — ma’lum bir maqsadga (natijaga) erishish uchun aniq tartibda bajariladigan chekli qadamlar ketma-ketligidir."
  },
  {
    "id": "ks15-q2",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "'Algoritm' atamasi qaysi buyuk allomaning nomi bilan bog‘liq?",
    "options": {
      "A": "Muhammad ibn Muso al-Xorazmiy",
      "B": "Mirzo Ulug‘bek",
      "C": "Abu Ali ibn Sino",
      "D": "Alisher Navoiy"
    },
    "correctOption": "A",
    "explanation": "Algoritm so‘zi buyuk bobokalonimiz al-Xorazmiy nomining lotincha talaffuzidan (Algoritmi) kelib chiqqan."
  },
  {
    "id": "ks15-q3",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Algoritmning 'Aniqlik' (Determinatsiya) xossasi nimani bildiradi?",
    "options": {
      "A": "Har bir buyruq bir ma’noli, tushunarli va aniq bo‘lishi kerak",
      "B": "Algoritm hech qachon tugamasligi kerak",
      "C": "Natija chiqishi shart emas",
      "D": "Buyruqlarni xohlagan tartibda bajarish mumkin"
    },
    "correctOption": "A",
    "explanation": "Aniqlik xossasiga ko‘ra, ijrochi har bir qadamni ikkilanmasdan, bir xil tushunib bajara olishi lozim."
  },
  {
    "id": "ks15-q4",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Algoritmning 'Natijaviylik' xossasi nimani talab qiladi?",
    "options": {
      "A": "Faqat raqamlardan tashkil topishi kerak",
      "B": "Faqat bitta qadamdan iborat bo‘lishi kerak",
      "C": "Chekli qadamlardan so‘ng albatta aniq natijaga erishib tugashi kerak",
      "D": "Algoritm cheksiz aylanib turishi kerak"
    },
    "correctOption": "C",
    "explanation": "Har bir to‘g‘ri algoritm ma’lum sondagi qadamlardan keyin yakunlanib, kutilgan natijani berishi shart."
  },
  {
    "id": "ks15-q5",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Kundalik hayotda algoritmga eng yaqqol misol qaysi?",
    "options": {
      "A": "Kitobning og‘irligi",
      "B": "Stolning rangi",
      "C": "Derazadan ko‘rinayotgan bulut",
      "D": "Taom tayyorlash retsepti yoki darsga tayyorlanish tartibi"
    },
    "correctOption": "D",
    "explanation": "Taom retsepti aniq masalliqlar (kirish), ketma-ket bosqichlar va tayyor taom (natija) dan iborat haqiqiy hayotiy algoritmdir."
  },
  {
    "id": "ks15-q6",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Katta va murakkab masalani kichik, oson hal qilinadigan qismlarga ajratish usuli nima deb ataladi?",
    "options": {
      "A": "Arxivlash",
      "B": "Shifrlash",
      "C": "Dekompozitsiya",
      "D": "Formatlash"
    },
    "correctOption": "C",
    "explanation": "Dekompozitsiya — algoritmik fikrlashning muhim qismi bo‘lib, katta muammoni kichik vazifalarga bo‘lib yechishdir."
  },
  {
    "id": "ks15-q7",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Algoritmni bajaruvchi inson, robot yoki kompyuter nima deb ataladi?",
    "options": {
      "A": "Domen",
      "B": "Ijrochi",
      "C": "Protokol",
      "D": "O‘zgaruvchi"
    },
    "correctOption": "B",
    "explanation": "Ijrochi — algoritm buyruqlarini tushunib, ketma-ket bajaruvchi obyekt (masalan, kompyuter yoki robot)."
  },
  {
    "id": "ks15-q8",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "easy",
    "category": "practical",
    "text": "Algoritmni grafik shaklda (to‘rtburchak, romb, strelkalar bilan) tasvirlash usuli qanday ataladi?",
    "options": {
      "A": "Blok-sxema (Flowchart)",
      "B": "Audio yozuv",
      "C": "Matnli xat",
      "D": "Foto kollaj"
    },
    "correctOption": "A",
    "explanation": "Blok-sxema algoritmning mantiqiy tuzilishini ko‘rgazmali va oson tushunarli shaklda ifodalaydi."
  },
  {
    "id": "ks15-q9",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi algoritm qadamlarini bajaring: oxirida 'x' ning qiymati nechaga teng bo‘ladi?",
    "code": "1) x = 5\n2) x = x + 3\n3) x = x * 2\n4) Natijani chiqar (x)",
    "options": {
      "A": "13",
      "B": "10",
      "C": "16",
      "D": "11"
    },
    "correctOption": "C",
    "explanation": "1-qadam: x=5; 2-qadam: x=5+3=8; 3-qadam: x=8*2=16.",
    "codeExplanation": "Buyruqlar yuqoridan pastga qat’iy ketma-ketlikda bajariladi."
  },
  {
    "id": "ks15-q10",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi algoritm qaysi asosiy algoritm turiga kiradi?",
    "code": "1) Boshlash\n2) Tashqarida yomg‘ir yog‘yaptimi?\n3) Agar HA bo‘lsa -> Soyabon ol\n4) Aks holda -> Soyabon olma\n5) Tugatish",
    "options": {
      "A": "Tarmoqlanuvchi algoritm",
      "B": "Chiziqli algoritm",
      "C": "Takrorlanuvchi algoritm",
      "D": "Cheksiz algoritm"
    },
    "correctOption": "A",
    "explanation": "Shart tekshirilib ('yomg‘ir yog‘yaptimi?'), javobga qarab ikki yo‘ldan biri tanlangani uchun bu tarmoqlanuvchi algoritmdir.",
    "codeExplanation": "Chiziqlida shart bo‘lmaydi, takrorlanuvchida esa amal bir necha marta qaytariladi."
  },
  {
    "id": "ks15-q11",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi qadamlar qaysi algoritm turiga misol bo‘ladi?",
    "code": "1) Boshlash\n2) Toki quti bo‘shamaguncha:\n     Qutidan 1 ta olma ol va savatga sol\n3) Tugatish",
    "options": {
      "A": "Chiziqli algoritm",
      "B": "Faqat bitta amal",
      "C": "Takrorlanuvchi (sikl) algoritm",
      "D": "Tarmoqlanuvchi emas va sikl emas"
    },
    "correctOption": "C",
    "explanation": "'Toki quti bo‘shamaguncha' sharti bajarilgunicha bir xil amal takrorlanadi — bu takrorlanuvchi (sikl) algoritm.",
    "codeExplanation": "Sikl bir xil amalni ko‘p marta qisqa yozish imkonini beradi."
  },
  {
    "id": "ks15-q12",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Choy damlash algoritmida qaysi qadamlar tartibi NOTO‘G‘RI qo‘yilgan?",
    "code": "1) Choynakka suv quy\n2) Choynakni choy ichish uchun piyolaga quy\n3) Suvni qaynat\n4) Quruq choy solib damla",
    "options": {
      "A": "Suvni qaynatish shart emas",
      "B": "2-qadam eng oxirida (damlangandan keyin) turishi kerak edi",
      "C": "1-qadam eng oxirida turishi kerak",
      "D": "Tartib mutlaqo to‘g‘ri"
    },
    "correctOption": "B",
    "explanation": "Algoritmda qadamlar ketma-ketligi buzilsa kutilgan natija olinmaydi: avval suv quyiladi, qaynatiladi, damlanadi, keyin piyolaga quyiladi.",
    "codeExplanation": "Ketma-ketlik xossasi algoritmning asosiy shartidir."
  },
  {
    "id": "ks15-q13",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi buyruq algoritmning qaysi xossasini buzmoqda?",
    "code": "Buyruq: \"Biror ta’bga ko‘ra ozgina tuz qo‘sh va xohlagancha kut\"",
    "options": {
      "A": "Hech qanday xossani buzmaydi",
      "B": "Ommaviylik xossasini",
      "C": "Grafik xossasini",
      "D": "Aniqlik xossasini ('ozgina' va 'xohlagancha' aniq o‘lchov emas)"
    },
    "correctOption": "D",
    "explanation": "Kompyuter yoki robot 'ozgina' va 'xohlagancha' so‘zlarini tushunmaydi; aniq miqdor (masalan, 5 gramm, 3 daqiqa) ko‘rsatilishi shart.",
    "codeExplanation": "Noaniq buyruqlar algoritmning aniqlik tamoyiliga zid."
  },
  {
    "id": "ks15-q14",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "medium",
    "category": "terms",
    "text": "Algoritmning 'Ommaviylik' xossasi nimani anglatadi?",
    "options": {
      "A": "Algoritmni faqat bitta aniq son uchun ishlashini",
      "B": "Bitta algoritm shu turdagi turli boshlang‘ich ma’lumotlar uchun ishlay olishini",
      "C": "Algoritmda hech qanday o‘zgaruvchi bo‘lmasligini",
      "D": "Algoritmni hamma ijtimoiy tarmoqlarda joylashni"
    },
    "correctOption": "B",
    "explanation": "Masalan, to‘g‘ri to‘rtburchak yuzini (S = a * b) topish algoritmi faqat 3 va 4 uchun emas, istalgan musbat a va b sonlari uchun ishlaydi."
  },
  {
    "id": "ks15-q15",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Ikki idishdagi (A = sut, B = suv) suyuqliklarning joyini almashtirish uchun minimal nechta qo‘shimcha bo‘sh idish (C) kerak?",
    "code": "Boshlang‘ich: A = sut, B = suv\nMaqsad:       A = suv, B = sut",
    "options": {
      "A": "3 ta",
      "B": "0 ta",
      "C": "1 ta (C = A; A = B; B = C)",
      "D": "5 ta"
    },
    "correctOption": "C",
    "explanation": "1 ta qo‘shimcha C idish yordamida: avval A ni C ga quyamiz, keyin B ni A ga, so‘ng C ni B ga quyamiz (Swap algoritmi).",
    "codeExplanation": "Dasturlashda bu ikki o‘zgaruvchi qiymatini almashtirishning klassik algoritmidir."
  },
  {
    "id": "ks15-q16",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi algoritm natijasida ekranga nima chiqadi?",
    "code": "a = 10\nb = 4\nif a > b:\n    natija = a - b\nelse:\n    natija = b - a\nChiqar(natija)",
    "options": {
      "A": "14",
      "B": "40",
      "C": "-6",
      "D": "6"
    },
    "correctOption": "D",
    "explanation": "a = 10, b = 4. Shart 10 > 4 rost (True), shuning uchun natija = 10 - 4 = 6 chiqadi.",
    "codeExplanation": "Bu algoritm ikki sonning musbat ayirmasini (|a - b|) hisoblaydi."
  },
  {
    "id": "ks15-q17",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi algoritmda qaysi xossa buzilgan?",
    "code": "1) x = 1\n2) Toki x > 0 bo‘lsa:\n     x = x + 1\n3) Natijani chiqar",
    "options": {
      "A": "Aniqlik xossasi",
      "B": "Hech qanday xato yo‘q",
      "C": "Kiritish xossasi",
      "D": "Natijaviylik (cheklilik) — sikl hech qachon tugamaydi (cheksiz sikl)"
    },
    "correctOption": "D",
    "explanation": "x = 1 dan boshlanib har safar 1 ga oshsa, x > 0 sharti abadiy rost bo‘lib qoladi va 3-qadamga hech qachon yetib kelmaydi.",
    "codeExplanation": "Cheksiz sikl algoritmning natijaviylik xossasini buzadi."
  },
  {
    "id": "ks15-q18",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Algoritmik fikrlashda 'Naqshlarni aniqlash' (Pattern Recognition) nimaga yordam beradi?",
    "options": {
      "A": "Kompyuter parolini unutishga",
      "B": "Masalalardagi takrorlanuvchi o‘xshashliklarni topib, tayyor yechimni qo‘llashga",
      "C": "Faqat chiroyli gilam chizishga",
      "D": "Masalani yanada qiyinlashtirishga"
    },
    "correctOption": "B",
    "explanation": "O‘xshash qonuniyatlarni payqash yangi masalalarni tezroq va qisqaroq algoritm bilan yechish imkonini beradi."
  },
  {
    "id": "ks15-q19",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Yo‘ldan o‘tish (svetofor) algoritmida 'Agar yashil chiroq yonsa — o‘t, aks holda — kut' qoidasi qaysi tuzilma?",
    "options": {
      "A": "Chiziqli amal",
      "B": "Tarmoqlanish (Shartli amal)",
      "C": "Ma’lumot saqlash",
      "D": "Fayl arxivlash"
    },
    "correctOption": "B",
    "explanation": "Svetofor rangi shart bo‘lib, uning holatiga qarab ikki xil harakatdan biri bajariladi."
  },
  {
    "id": "ks15-q20",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "medium",
    "category": "theory",
    "text": "Algoritmning 'Diskretlik' xossasi nimani bildiradi?",
    "options": {
      "A": "Algoritm alohida, aniq ajratilgan qadamlardan iborat ekanligini",
      "B": "Algoritm faqat qattiq diskda saqlanishini",
      "C": "Algoritmda faqat 1 ta amal bo‘lishini",
      "D": "Algoritmni o‘qib bo‘lmasligini"
    },
    "correctOption": "A",
    "explanation": "Diskretlik — jarayonning birin-ketin bajariladigan alohida tugallangan qadamlarga bo‘linishidir."
  },
  {
    "id": "ks15-q21",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi algoritm natijasida 's' o‘zgaruvchisi qanday qiymat oladi?",
    "code": "s = 0\nfor i in [2, 4, 6]:\n    s = s + i\nChiqar(s)",
    "options": {
      "A": "10",
      "B": "6",
      "C": "24",
      "D": "12"
    },
    "correctOption": "D",
    "explanation": "s = 0 + 2 = 2; s = 2 + 4 = 6; s = 6 + 6 = 12.",
    "codeExplanation": "Algoritm ro‘yxatdagi juft sonlar yig‘indisini hisoblaydi."
  },
  {
    "id": "ks15-q22",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Tartiblangan 1 dan 100 gacha sonlar orasidan o‘ylangan sonni har safar o‘rtasidan bo‘lib topish (Binar qidiruv) ko‘pi bilan nechta urinishda topadi?",
    "code": "Oraliq: 1..100 -> 50 -> 25 -> 12 -> 6 -> 3 -> 1",
    "options": {
      "A": "1 ta urinishda",
      "B": "Kamida 50 ta urinishda",
      "C": "Har doim 100 ta urinishda",
      "D": "Ko‘pi bilan 7 ta urinishda"
    },
    "correctOption": "D",
    "explanation": "2^7 = 128 > 100 bo‘lgani uchun binar qidiruv har qadamda oraliqni yarmiga qisqartirib, ko‘pi bilan 7 qadamda sonni topadi.",
    "codeExplanation": "Binar qidiruv ketma-ket qidiruvdan o‘nlab marta tezroq samarali algoritmdir."
  },
  {
    "id": "ks15-q23",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "hard",
    "category": "bug_finding",
    "text": "Ikki sonning qiymatini qo‘shimcha o‘zgaruvchisiz noto‘g‘ri almashtirishga urining: quyidagi kodda nima xato bo‘ldi?",
    "code": "a = 5\nb = 9\na = b\nb = a\nChiqar(a, b)",
    "options": {
      "A": "Ikkalasi ham 9 bo‘lib qoladi, 5 qiymati yo‘qolib ketdi",
      "B": "a = 9, b = 5 to‘g‘ri almashadi",
      "C": "Ikkalasi ham 14 bo‘lib qoladi",
      "D": "Ikkalasi ham 5 bo‘lib qoladi"
    },
    "correctOption": "A",
    "explanation": "a = b bajarilganda a ning eski 5 qiymati o‘chib 9 bo‘ladi, keyin b = a ham 9 bo‘lib qoladi; shuning uchun vaqtinchalik temp = a kerak.",
    "codeExplanation": "To‘g‘ri usul: temp = a; a = b; b = temp."
  },
  {
    "id": "ks15-q24",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Algoritmik fikrlashda 'Abstraksiya' tamoyili nimani anglatadi?",
    "options": {
      "A": "Faqat bitta rangdan foydalanish",
      "B": "Algoritmni umuman yozmaslik",
      "C": "Masalaning barcha keraksiz detallarini yodlab olish",
      "D": "Ikkinchi darajali mayda tafsilotlarni chetga surib, faqat muhim qismga e’tibor qaratish"
    },
    "correctOption": "D",
    "explanation": "Masalan, metro xaritasi ko‘chalardagi har bir daraxtni emas, faqat bekatlar va yo‘nalishlarni ko‘rsatadi — bu abstraksiyadir."
  },
  {
    "id": "ks15-q25",
    "topicId": "topic-15",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Algoritmni dasturlash tiliga o‘girishdan oldin inson tushunadigan oddiy qisqa yozuvda rejalash qanday ataladi?",
    "options": {
      "A": "HTML teg",
      "B": "Psevdokod (Pseudocode)",
      "C": "DNS yozuvi",
      "D": "Binar kod"
    },
    "correctOption": "B",
    "explanation": "Psevdokod dasturchiga aniq til sintaksisiga chalg‘imasdan algoritm mantig‘ini tez tekshirish imkonini beradi."
  },
  {
    "id": "ks15-q26",
    "topicId": "topic-15",
    "type": "open",
    "difficulty": "easy",
    "category": "terms",
    "text": "Algoritm atamasi nomi bilan bog‘liq buyuk bobokalonimizning mashhur taxallusini yozing (al-...).",
    "acceptedAnswers": [
      "al-Xorazmiy",
      "Al-Xorazmiy",
      "Xorazmiy",
      "xorazmiy",
      "al-xorazmiy"
    ],
    "requiresMentorReview": false,
    "explanation": "Muhammad ibn Muso al-Xorazmiy — algebra va algoritm asoschisi."
  },
  {
    "id": "ks15-q27",
    "topicId": "topic-15",
    "type": "open",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi algoritm bajarilgach 'y' ning yakuniy qiymati nechaga teng bo‘ladi? Faqat sonni yozing.",
    "code": "y = 4\ny = y * 3\ny = y - 2",
    "acceptedAnswers": [
      "10"
    ],
    "requiresMentorReview": false,
    "explanation": "4 * 3 = 12; 12 - 2 = 10.",
    "codeExplanation": "Ketma-ket hisoblash natijasi 10."
  },
  {
    "id": "ks15-q28",
    "topicId": "topic-15",
    "type": "open",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi algoritmning 3 ta asosiy turidan qaysi biri ro‘yxatda TUSHIB QOLGAN? Nomini yozing.",
    "code": "Algoritm turlari: 1) Chiziqli, 2) Tarmoqlanuvchi, 3) ???",
    "acceptedAnswers": [
      "Takrorlanuvchi",
      "takrorlanuvchi",
      "Sikl",
      "sikl"
    ],
    "requiresMentorReview": false,
    "explanation": "Algoritmning 3 ta asosiy tuzilmasi: Chiziqli, Tarmoqlanuvchi va Takrorlanuvchi (sikl).",
    "codeExplanation": "Istalgan murakkab dastur shu uch tuzilmadan quriladi."
  },
  {
    "id": "ks15-q29",
    "topicId": "topic-15",
    "type": "open",
    "difficulty": "medium",
    "category": "theory",
    "text": "Algoritmning kamida 3 ta asosiy xossasini (masalan, aniqlik...) sanab yozing.",
    "acceptedAnswers": [
      "aniqlik natijaviylik ketma-ketlik diskretlik ommaviylik"
    ],
    "requiresMentorReview": true,
    "explanation": "Algoritmning asosiy xossalari: aniqlik, ketma-ketlik (diskretlik), natijaviylik (cheklilik) va ommaviylik."
  },
  {
    "id": "ks15-q30",
    "topicId": "topic-15",
    "type": "open",
    "difficulty": "hard",
    "category": "practical",
    "text": "Katta murakkab masalani kichik bo‘laklarga ajratib yechish usulining ilmiy nomini yozing.",
    "acceptedAnswers": [
      "Dekompozitsiya",
      "dekompozitsiya"
    ],
    "requiresMentorReview": false,
    "explanation": "Dekompozitsiya — masalani kichik, boshqariladigan qismlarga bo‘lish."
  },
  {
    "id": "ks16-q1",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Flowgorithm dasturi asosan nima maqsadda yaratilgan?",
    "options": {
      "A": "Kompyuterni viruslardan tozalash uchun",
      "B": "Musiqa fayllarini yozib olish uchun",
      "C": "Rasmlarni fotoshopda tahrirlash uchun",
      "D": "Blok-sxemalar orqali algoritm tuzish va ularni ishga tushirib sinash uchun"
    },
    "correctOption": "D",
    "explanation": "Flowgorithm grafik blok-sxemalar yordamida dasturlash mantig‘ini o‘rganish, algoritmni ishga tushirish va hatto Python/C++ kodiga o‘girish imkonini beradi."
  },
  {
    "id": "ks16-q2",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Blok-sxemada algoritmning boshlanishi (Start / Main) va tugashi (End) qaysi geometrik shakl bilan ifodalanadi?",
    "options": {
      "A": "Oval (yumaloqlangan to‘rtburchak)",
      "B": "Uchburchak",
      "C": "Romb",
      "D": "Parallelogramm"
    },
    "correctOption": "A",
    "explanation": "Start (Main) va End bloklari har doim oval (ellips/yumaloqlangan) shaklida bo‘ladi."
  },
  {
    "id": "ks16-q3",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Flowgorithm da foydalanuvchidan ma’lumot kiritish (Input) va natija chiqarish (Output) qaysi geometrik shakl bilan beriladi?",
    "options": {
      "A": "Parallelogramm",
      "B": "To‘g‘ri to‘rtburchak",
      "C": "Romb",
      "D": "Aylana"
    },
    "correctOption": "A",
    "explanation": "Input (ko‘k parallelogramm) va Output (yashil parallelogramm) kiritish-chiqarish amallarini bildiradi."
  },
  {
    "id": "ks16-q4",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Blok-sxemada shart tekshirish (Decision / If) uchun qaysi shakl ishlatiladi?",
    "options": {
      "A": "To‘g‘ri to‘rtburchak",
      "B": "Romb",
      "C": "Parallelogramm",
      "D": "Oval"
    },
    "correctOption": "B",
    "explanation": "Romb (Decision) shartni tekshiradi va uning natijasiga qarab True (Ha) yoki False (Yo‘q) tarmog‘iga yo‘naltiradi."
  },
  {
    "id": "ks16-q5",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Hisoblash va o‘zgaruvchiga qiymat berish (Process / Assign) qaysi shakl bilan tasvirlanadi?",
    "options": {
      "A": "To‘g‘ri to‘rtburchak",
      "B": "Oval",
      "C": "Parallelogramm",
      "D": "Romb"
    },
    "correctOption": "A",
    "explanation": "Process / Assign bloki to‘g‘ri to‘rtburchak shaklida bo‘lib, hisoblash va qiymat o‘zlashtirishni bajaradi."
  },
  {
    "id": "ks16-q6",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Flowgorithm da yaratilgan blok-sxemani ishga tushirish uchun asboblar panelidagi qaysi tugma bosiladi?",
    "options": {
      "A": "Print (chop etish)",
      "B": "Zoom (kattalashtirish)",
      "C": "Save (saqlash)",
      "D": "Run (yashil uchburchak / F5)"
    },
    "correctOption": "D",
    "explanation": "Run (yashil Play tugmasi yoki F5) blok-sxemani ishga tushirib, konsol oynasida natijani ko‘rsatadi."
  },
  {
    "id": "ks16-q7",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Flowgorithm ishchi oynasida yangi blok qo‘shish uchun qayerga sichqoncha bilan bosiladi?",
    "options": {
      "A": "Oyna yopish tugmasiga",
      "B": "Faqat dastur nomining ustiga",
      "C": "Bloklarni bog‘lab turgan strelka (yo‘nalish chizig‘i) ustiga",
      "D": "End blokidan pastki bo‘sh joyga"
    },
    "correctOption": "C",
    "explanation": "Main va End orasidagi strelka chizig‘iga bosilganda qo‘shish mumkin bo‘lgan bloklar menyusi ochiladi."
  },
  {
    "id": "ks16-q8",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "easy",
    "category": "practical",
    "text": "Flowgorithm fayllari kompyuterda qaysi kengaytma bilan saqlanadi?",
    "options": {
      "A": ".fprg",
      "B": ".mp4",
      "C": ".jpg",
      "D": ".docx"
    },
    "correctOption": "A",
    "explanation": "Flowgorithm dasturi blok-sxema loyihalarini .fprg (Flowgorithm Program) kengaytmasi bilan saqlaydi."
  },
  {
    "id": "ks16-q9",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi Flowgorithm blok-sxemasi ishga tushirilganda ekranga nima chiqadi?",
    "code": "[Main]\n  |\n[Output: \"Salom, 8-sinf!\"]\n  |\n[End]",
    "options": {
      "A": "Hech narsa chiqmaydi",
      "B": "Salom, 8-sinf!",
      "C": "End",
      "D": "Main"
    },
    "correctOption": "B",
    "explanation": "Output bloki qo‘shtirnoq ichidagi matnni aynan konsol oynasiga chiqaradi.",
    "codeExplanation": "Matnli konstanta har doim qo‘shtirnoq (\"...\") ichida yoziladi."
  },
  {
    "id": "ks16-q10",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi bloklar va ularning Flowgorithm dagi vazifasi mosligida qaysi javob to‘g‘ri?",
    "code": "1) Declare -> O‘zgaruvchi e’lon qilish\n2) Assign  -> Qiymat berish / hisoblash\n3) Input   -> Klaviaturadan qiymat olish\n4) Output  -> Natijani ekranga chiqarish",
    "options": {
      "A": "Faqat 3 va 4 to‘g‘ri",
      "B": "Faqat 1 va 2 to‘g‘ri",
      "C": "Barcha 4 ta qator to‘g‘ri",
      "D": "Hammasi noto‘g‘ri"
    },
    "correctOption": "C",
    "explanation": "Flowgorithm da har bir o‘zgaruvchi avval Declare bilan e’lon qilinadi, keyin Input yoki Assign orqali qiymat oladi va Output da chiqariladi.",
    "codeExplanation": "Declare bloki ikki qirrali to‘rtburchak shaklida bo‘ladi."
  },
  {
    "id": "ks16-q11",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Flowgorithm da 'Step' (Qadamma-qadam bajarish / F7) tugmasi nima uchun ishlatiladi?",
    "code": "Run (F5):  Hammasini birdan bajaradi\nStep (F7): Har bir blokni 1 qadamdan to‘xtab bajaradi",
    "options": {
      "A": "Dasturdan chiqish uchun",
      "B": "Yangi fayl yaratish uchun",
      "C": "Algoritm qanday ishlayotganini kuzatish va xatolarni topish uchun",
      "D": "Blok-sxemani o‘chirib tashlash uchun"
    },
    "correctOption": "C",
    "explanation": "Step (Debugging) rejimi har bir blok bajarilganda o‘zgaruvchilar qanday o‘zgarayotganini ko‘rishga yordam beradi.",
    "codeExplanation": "Variable Watch oynasi bilan birga ishlatilsa juda samarali."
  },
  {
    "id": "ks16-q12",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi Flowgorithm blok-sxemasini ishga tushirganda qanday xato chiqadi?",
    "code": "[Main]\n  |\n[Input: x]\n  |\n[Output: x * 2]\n  |\n[End]",
    "options": {
      "A": "Output da ko‘paytirish bajarib bo‘lmaydi",
      "B": "x o‘zgaruvchisi Declare bloki bilan oldindan e’lon qilinmagan",
      "C": "Input bloki Main dan keyin turishi mumkin emas",
      "D": "End bloki ortiqcha qo‘yilgan"
    },
    "correctOption": "B",
    "explanation": "Flowgorithm da har qanday o‘zgaruvchini ishlatishdan (Input/Assign) oldin albatta Declare bloki bilan e’lon qilish shart.",
    "codeExplanation": "Declare: Integer x qo‘shilsa blok-sxema xatosiz ishlaydi."
  },
  {
    "id": "ks16-q13",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi Output blokiga qo‘shtirnoqsiz `Salom` deb yozdi va dastur xato berdi. Sababi nima?",
    "code": "[Output: Salom]  --> Xato: 'Salom' was not declared!",
    "options": {
      "A": "Output bloki matn chiqara olmaydi",
      "B": "Qo‘shtirnoqsiz yozilgani uchun Flowgorithm uni o‘zgaruvchi deb tushundi",
      "C": "Flowgorithm da faqat raqam chiqarish mumkin",
      "D": "Salom so‘zi juda uzun"
    },
    "correctOption": "B",
    "explanation": "Matn (String) chiqarish uchun albatta qo‘shtirnoq ichida `\"Salom\"` deb yozilishi kerak; qo‘shtirnoqsiz so‘z o‘zgaruvchi nomi hisoblanadi.",
    "codeExplanation": "To‘g‘ri yozilishi: Output: \"Salom\"."
  },
  {
    "id": "ks16-q14",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "medium",
    "category": "terms",
    "text": "Flowgorithm da blok-sxema bajarilayotganda barcha o‘zgaruvchilarning joriy qiymatini real vaqtda ko‘rsatib turuvchi oyna qaysi?",
    "options": {
      "A": "Variable Watch oynasi",
      "B": "Recycle Bin oynasi",
      "C": "Color Picker oynasi",
      "D": "Print Preview oynasi"
    },
    "correctOption": "A",
    "explanation": "Variable Watch oynasi qadamma-qadam bajarishda har bir o‘zgaruvchida qaysi qiymat turganini jonli ko‘rsatadi."
  },
  {
    "id": "ks16-q15",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi blok-sxemada 'Comment' (Izoh) blokining vazifasi nima?",
    "code": "[Comment: Bu qism yig‘indini hisoblaydi]\n  |\n[Assign: s = a + b]",
    "options": {
      "A": "Dasturni to‘xtatib qo‘yadi",
      "B": "Natijani ekranga chiqaradi",
      "C": "O‘zgaruvchi qiymatini 0 qiladi",
      "D": "Dastur ishlashiga ta’sir qilmaydi, faqat odam o‘qishi uchun tushuntirish beradi"
    },
    "correctOption": "D",
    "explanation": "Comment bloki algoritmning murakkab qismlarini tushunarli qilish uchun izoh yozishda ishlatiladi, kompyuter uni o‘tkazib yuboradi.",
    "codeExplanation": "Yaxshi dasturchilar kod va blok-sxemalarga qisqa izohlar yozib boradilar."
  },
  {
    "id": "ks16-q16",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi blok-sxema natijasida ekranga nima chiqadi (agar foydalanuvchi 7 kiritsa)?",
    "code": "[Declare: Integer a]\n[Input: a]\n[Assign: a = a + 3]\n[Output: a]",
    "options": {
      "A": "21",
      "B": "10",
      "C": "7",
      "D": "3"
    },
    "correctOption": "B",
    "explanation": "Input a = 7, Assign a = 7 + 3 = 10, Output esa 10 ni chiqaradi.",
    "codeExplanation": "O‘zgaruvchi yangi qiymat (10) ni qabul qilib eski qiymatini (7) almashtiradi."
  },
  {
    "id": "ks16-q17",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi Decision (If) blokidan nechta yo‘nalish (tarmoq) chiqishi shart?",
    "code": "      [ shart? ]\n     /          \\\n  (True)      (False)",
    "options": {
      "A": "5 ta tarmoq",
      "B": "0 ta tarmoq",
      "C": "Faqat 1 ta tarmoq",
      "D": "2 ta tarmoq (True va False)"
    },
    "correctOption": "D",
    "explanation": "Har bir shart bloki (Decision) mantiqiy tekshiruv natijasiga ko‘ra aynan 2 ta tarmoqqa — True (Rost) va False (Yolg‘on) ga ajraladi.",
    "codeExplanation": "Shart rost bo‘lsa True, yolg‘on bo‘lsa False yo‘li bajariladi."
  },
  {
    "id": "ks16-q18",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Flowgorithm da tuzilgan blok-sxemani Python, C++ yoki JavaScript kodiga aylantirib ko‘rish uchun qaysi oyna ochiladi?",
    "options": {
      "A": "Recycle Bin",
      "B": "Color Settings",
      "C": "Source Code Viewer (Tools -> Source Code Viewer)",
      "D": "Task Manager"
    },
    "correctOption": "C",
    "explanation": "Source Code Viewer blok-sxemaning Python, C++, Java, JavaScript kabi 15+ tildagi tayyor kodini darhol ko‘rsatib beradi."
  },
  {
    "id": "ks16-q19",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Flowgorithm da noto‘g‘ri qo‘yilgan blokni o‘chirish uchun qaysi amal bajariladi?",
    "options": {
      "A": "Blok ustiga bo‘sh joy yozish",
      "B": "Kompyuterni qayta yuklash",
      "C": "Blokni tanlab Delete tugmasini bosish (yoki o‘ng tugma -> Delete)",
      "D": "Dasturni kompyuterdan butunlay o‘chirish"
    },
    "correctOption": "C",
    "explanation": "Istalgan blokni belgilab Delete bosish yoki o‘ng tugma menyusidan Delete tanlash orqali oson o‘chirish mumkin."
  },
  {
    "id": "ks16-q20",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "medium",
    "category": "theory",
    "text": "Flowgorithm da Output blokida matn va o‘zgaruvchi qiymatini birlashtirib chiqarish uchun qaysi operator ishlatiladi?",
    "options": {
      "A": "* operatori",
      "B": "/ operatori",
      "C": "@ operatori",
      "D": "& operatori (masalan: \"Natija: \" & s)"
    },
    "correctOption": "D",
    "explanation": "Flowgorithm da satrlarni birlashtirish (concatenation) uchun ampersand (&) belgisi qo‘llaniladi."
  },
  {
    "id": "ks16-q21",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi Output ifodasi `ism = \"Ali\"` bo‘lganda ekranga nima chiqaradi?",
    "code": "[Output: \"Salom, \" & ism & \"!\"]",
    "options": {
      "A": "Salom, & Ali & !",
      "B": "Salom, ism!",
      "C": "Xato beradi",
      "D": "Salom, Ali!"
    },
    "correctOption": "D",
    "explanation": "& operatori \"Salom, \", ism qiymati (\"Ali\") va \"!\" ni birlashtirib \"Salom, Ali!\" ko‘rinishida chiqaradi.",
    "codeExplanation": "Qo‘shtirnoqdagi qismlar o‘zgarishsiz, ism esa o‘z qiymati bilan qo‘shiladi."
  },
  {
    "id": "ks16-q22",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Flowgorithm da blok-sxemani bajarish tezligini (Slow / Medium / Fast) o‘zgartirish nima uchun qulay?",
    "code": "Tezlik: Slow -> Har bir blok bajarilishi ko‘z bilan kuzatiladi",
    "options": {
      "A": "Internet tezligini tekshirish uchun",
      "B": "Kompyuter protsessorini almashtirish uchun",
      "C": "Katta sikl yoki shart qaysi yo‘ldan o‘tayotganini ko‘z bilan aniq ko‘rish uchun",
      "D": "Fayl hajmini kichraytirish uchun"
    },
    "correctOption": "C",
    "explanation": "Slow/Medium rejimida bajarilayotgan joriy blok yashil rangda yonib turadi va algoritm oqimini tushunishni osonlashtiradi.",
    "codeExplanation": "Bu o‘quvchilar uchun eng yaxshi vizual o‘rganish vositasidir."
  },
  {
    "id": "ks16-q23",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "hard",
    "category": "bug_finding",
    "text": "O‘quvchi Output blokida `\"Natija: \" + s` deb yozdi (`s` butun son). Flowgorithm da qanday xato chiqadi?",
    "code": "[Declare: Integer s]\n[Assign: s = 15]\n[Output: \"Natija: \" + s]",
    "options": {
      "A": "Hech qanday xato chiqmaydi",
      "B": "s o‘zgaruvchisi 15 bo‘lishi mumkin emas",
      "C": "Output da matn yozib bo‘lmaydi",
      "D": "Matn va sonni '+' bilan qo‘shib bo‘lmaydi, '&' ishlatilishi shart"
    },
    "correctOption": "D",
    "explanation": "Flowgorithm da '+' faqat sonlarni qo‘shadi; matn va sonni birlashtirish uchun albatta '&' operatori (`\"Natija: \" & s`) ishlatiladi.",
    "codeExplanation": "Bu Flowgorithm da eng ko‘p uchraydigan sintaksis xatosidir."
  },
  {
    "id": "ks16-q24",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Blok-sxemani Word yoki PowerPoint taqdimotiga rasm sifatida qo‘yish uchun Flowgorithm da qaysi funksiya bor?",
    "options": {
      "A": "Tools -> Export to an Image File (PNG/SVG)",
      "B": "File -> Format Disk",
      "C": "Help -> About",
      "D": "Edit -> Delete All"
    },
    "correctOption": "A",
    "explanation": "Export to an Image File blok-sxemani tiniq PNG yoki SVG rasm sifatida saqlab beradi."
  },
  {
    "id": "ks16-q25",
    "topicId": "topic-16",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Flowgorithm da Breakpoint (to‘xtash nuqtasi) qo‘yish qachon foydali?",
    "options": {
      "A": "Rasmni chop etishda",
      "B": "Katta blok-sxemada aynan kerakli blokda to‘xtab, o‘zgaruvchilarni tekshirishda",
      "C": "Fayl nomini o‘zgartirishda",
      "D": "Blok-sxemani butunlay o‘chirishda"
    },
    "correctOption": "B",
    "explanation": "Breakpoint dasturni aynan belgilangan blokda pauza qilib, xatoni tez topishga yordam beradi."
  },
  {
    "id": "ks16-q26",
    "topicId": "topic-16",
    "type": "open",
    "difficulty": "easy",
    "category": "terms",
    "text": "Blok-sxemada shart tekshirish (Decision) uchun ishlatiladigan geometrik shakl nomini o‘zbekcha yozing.",
    "acceptedAnswers": [
      "Romb",
      "romb"
    ],
    "requiresMentorReview": false,
    "explanation": "Romb — shart tekshirish (Decision / If) blokining standart shaklidir."
  },
  {
    "id": "ks16-q27",
    "topicId": "topic-16",
    "type": "open",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Flowgorithm da o‘zgaruvchini oldindan e’lon qilish uchun ishlatiladigan blok nomini inglizcha yozing.",
    "code": "[ ??? : Integer x ]\n[ Input: x ]",
    "acceptedAnswers": [
      "Declare",
      "declare"
    ],
    "requiresMentorReview": false,
    "explanation": "Declare bloki o‘zgaruvchi nomi va ma’lumot turini e’lon qiladi.",
    "codeExplanation": "Declare qilinmagan o‘zgaruvchini ishlatib bo‘lmaydi."
  },
  {
    "id": "ks16-q28",
    "topicId": "topic-16",
    "type": "open",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Flowgorithm Output blokida matn va sonni birlashtirish uchun '+' o‘rniga qaysi bitta belgi ishlatiladi?",
    "code": "[Output: \"Yig‘indi = \" ? s]",
    "acceptedAnswers": [
      "&"
    ],
    "requiresMentorReview": false,
    "explanation": "Flowgorithm da satr va qiymatlarni birlashtirish uchun & (ampersand) belgisi ishlatiladi.",
    "codeExplanation": "Masalan: \"Yig‘indi = \" & s."
  },
  {
    "id": "ks16-q29",
    "topicId": "topic-16",
    "type": "open",
    "difficulty": "medium",
    "category": "theory",
    "text": "Flowgorithm da Input, Process (Assign) va Output bloklarining vazifasini qisqacha yozing.",
    "acceptedAnswers": [
      "input kiritadi assign hisoblaydi output natija chiqaradi"
    ],
    "requiresMentorReview": true,
    "explanation": "Input foydalanuvchidan ma’lumot oladi, Assign (Process) hisoblash va qiymat berishni bajaradi, Output esa natijani ekranga chiqaradi."
  },
  {
    "id": "ks16-q30",
    "topicId": "topic-16",
    "type": "open",
    "difficulty": "hard",
    "category": "practical",
    "text": "Flowgorithm loyiha fayllarining nuqtadan keyingi standart kengaytmasini yozing (masalan: .txt).",
    "acceptedAnswers": [
      ".fprg",
      "fprg"
    ],
    "requiresMentorReview": false,
    "explanation": "Flowgorithm fayllari .fprg kengaytmasi bilan saqlanadi."
  },
  {
    "id": "ks17-q1",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Kompyuter dasturi (Program) nima?",
    "options": {
      "A": "Faqat monitor ekranidagi fon rasmi",
      "B": "Kompyuter tushunadigan tilda yozilgan va aniq vazifani bajaruvchi buyruqlar majmuasi",
      "C": "Klaviatura tugmalarining rangi",
      "D": "Kompyuterning tashqi plastik korpusi"
    },
    "correctOption": "B",
    "explanation": "Dastur — algoritmning dasturlash tilida (yoki blok-sxemada) kompyuter bajarishi uchun yozilgan ko‘rinishidir."
  },
  {
    "id": "ks17-q2",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Har qanday oddiy dastur mantig‘i qaysi 3 asosiy bosqichdan iborat?",
    "options": {
      "A": "O‘chirish -> Chizish -> Chop etish",
      "B": "Skanerlash -> Arxivlash -> O‘chirish",
      "C": "Faqat natija chiqarish",
      "D": "Kiritish (Input) -> Qayta ishlash (Process) -> Natija chiqarish (Output)"
    },
    "correctOption": "D",
    "explanation": "Dastur avval ma’lumot qabul qiladi (Input), ustida amal bajaradi (Process) va natijani ko‘rsatadi (Output)."
  },
  {
    "id": "ks17-q3",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Dastur ichidagi bitta yakka harakatni (masalan, qiymat kiritish yoki ekranga chiqarish) bildiruvchi element nima deyiladi?",
    "options": {
      "A": "Server",
      "B": "Buyruq (Operator / Statement)",
      "C": "Router",
      "D": "Kabel"
    },
    "correctOption": "B",
    "explanation": "Buyruq — kompyuter bajaradigan eng kichik mantiqiy ko‘rsatma (masalan, Input, Assign, Output)."
  },
  {
    "id": "ks17-q4",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Dasturlash tilida yozilgan matnli buyruqlar to‘plami nima deb ataladi?",
    "options": {
      "A": "Skaner",
      "B": "Kursor",
      "C": "Kod (Source Code)",
      "D": "Fleshka"
    },
    "correctOption": "C",
    "explanation": "Kod — dasturchi tomonidan Python, C++, JavaScript kabi tillarda yozilgan matnli ko‘rsatmalar to‘plamidir."
  },
  {
    "id": "ks17-q5",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Algoritm va kod o‘rtasidagi asosiy bog‘liqlik nimada?",
    "options": {
      "A": "Algoritm — g‘oya va reja, kod — o‘sha rejaning dasturlash tilidagi yozuvi",
      "B": "Kod har doim algoritmdan oldin yoziladi",
      "C": "Ular bir-biriga umuman bog‘liq emas",
      "D": "Algoritm faqat telefonlarda, kod faqat printerda ishlaydi"
    },
    "correctOption": "A",
    "explanation": "Avval masalaning mantiqiy yechimi (algoritm/blok-sxema) tuziladi, so‘ng u istalgan dasturlash tilida kodga o‘giriladi."
  },
  {
    "id": "ks17-q6",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Dasturlash tilining to‘g‘ri yozish qoidalari (grammatikasi) nima deb ataladi?",
    "options": {
      "A": "Domen",
      "B": "Kesh",
      "C": "Hosting",
      "D": "Sintaksis (Syntax)"
    },
    "correctOption": "D",
    "explanation": "Sintaksis — dasturlash tilida buyruqlar, qavslar va belgilarning to‘g‘ri yozilish qoidalaridir."
  },
  {
    "id": "ks17-q7",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Kompyuter dasturdagi buyruqlarni standart holda qaysi yo‘nalishda bajaradi?",
    "options": {
      "A": "Pastdan yuqoriga qarab",
      "B": "Faqat birinchi va oxirgi qatorni",
      "C": "Tasodifiy tartibda",
      "D": "Yuqoridan pastga qarab ketma-ket"
    },
    "correctOption": "D",
    "explanation": "Agar shart yoki sikl oqimni o‘zgartirmasa, dastur yuqoridan pastga qarab har bir buyruqni navbati bilan bajaradi."
  },
  {
    "id": "ks17-q8",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "easy",
    "category": "practical",
    "text": "Flowgorithm da yaratilgan bitta blok-sxemani Python da ham, C++ da ham ko‘rish mumkinligi nimani isbotlaydi?",
    "options": {
      "A": "Dastur mantig‘i (algoritm) barcha dasturlash tillari uchun umumiy ekanligini",
      "B": "Faqat ingliz tilida gapiruvchilar dastur yoza olishini",
      "C": "Python va C++ mutlaqo bir xil til ekanligini",
      "D": "Kod yozish umuman kerak emasligini"
    },
    "correctOption": "A",
    "explanation": "Mantiq va algoritmni tushungan o‘quvchi har qanday dasturlash tilini (Python, JS, C++) juda tez o‘rganib oladi."
  },
  {
    "id": "ks17-q9",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi Flowgorithm blok-sxemasining Python kodidagi ekvivalenti qaysi?",
    "code": "[Declare: Integer x]\n[Input: x]\n[Output: x + 10]",
    "options": {
      "A": "input(x + 10)",
      "B": "x = int(input())\nprint(x + 10)",
      "C": "x = 10\nprint(x)",
      "D": "print(\"x + 10\")"
    },
    "correctOption": "B",
    "explanation": "Input: x Python da int(input()), Output: x + 10 esa print(x + 10) ko‘rinishida yoziladi.",
    "codeExplanation": "Flowgorithm dagi har bir blok aniq dasturlash buyrug‘iga mos keladi."
  },
  {
    "id": "ks17-q10",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi dastur kiritish, qayta ishlash va chiqarish bosqichlariga qanday ajraladi?",
    "code": "1) Input: yil\n2) Assign: yosh = 2026 - yil\n3) Output: yosh",
    "options": {
      "A": "Hammasi faqat kiritish bosqichi",
      "B": "2-qadamda hech qanday amal yo‘q",
      "C": "1 — Kiritish, 2 — Qayta ishlash, 3 — Natija chiqarish",
      "D": "1 — Chiqarish, 2 — Kiritish, 3 — Qayta ishlash"
    },
    "correctOption": "C",
    "explanation": "Tug‘ilgan yil kiritiladi (1), 2026 dan ayirib yosh hisoblanadi (2) va natija ekranga chiqariladi (3).",
    "codeExplanation": "Masalan, yil = 2012 kiritilsa, yosh = 14 chiqadi."
  },
  {
    "id": "ks17-q11",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi dasturga `a = 6` va `b = 2` kiritilsa, ekranga nechta qator va nimalar chiqadi?",
    "code": "[Input: a]\n[Input: b]\n[Output: a + b]\n[Output: a * b]",
    "options": {
      "A": "8 va 12",
      "B": "Faqat 8",
      "C": "6 va 2",
      "D": "4 va 3"
    },
    "correctOption": "A",
    "explanation": "Birinchi Output a + b = 6 + 2 = 8 ni, ikkinchi Output a * b = 6 * 2 = 12 ni chiqaradi.",
    "codeExplanation": "Har bir Output bloki sukut bo‘yicha yangi qatordan chiqaradi."
  },
  {
    "id": "ks17-q12",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi ikki sonning o‘rtacha qiymatini topish uchun `(a + b) / 2` o‘rniga `a + b / 2` deb yozdi. `a = 10, b = 4` da natija nega noto‘g‘ri chiqdi?",
    "code": "Yozilgan:  a + b / 2   --> 10 + 4 / 2 = 12\nKutilgan: (a + b) / 2  --> (10 + 4) / 2 = 7",
    "options": {
      "A": "Flowgorithm 2 ga bo‘lishni bilmaydi",
      "B": "10 va 4 ni qo‘shib bo‘lmaydi",
      "C": "Amallar tartibi bo‘yicha bo‘lish qo‘shishdan oldin bajarildi (mantiqiy xato)",
      "D": "Bu sintaksis xatosi"
    },
    "correctOption": "C",
    "explanation": "Dastur xatosiz ishlaydi, lekin noto‘g‘ri natija (12) beradi — bu mantiqiy xato (Logic Error) dir; qavs `(a + b) / 2` qo‘yilishi kerak.",
    "codeExplanation": "Matematik amallar ustuvorligi dasturlashda ham aynan amal qiladi."
  },
  {
    "id": "ks17-q13",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi dasturda `Input: narx` dan OLDIN `Assign: jami = narx * 3` yozib qo‘yilgan. Nima sodir bo‘ladi?",
    "code": "[Declare: Integer narx, jami]\n[Assign: jami = narx * 3]\n[Input: narx]\n[Output: jami]",
    "options": {
      "A": "Output bloki o‘chib ketadi",
      "B": "jami to‘g‘ri hisoblanadi",
      "C": "narx hali kiritilmagani uchun dastur xato (Uninitialized variable) beradi",
      "D": "Dastur avval Input ni o‘zi yuqoriga ko‘tarib oladi"
    },
    "correctOption": "C",
    "explanation": "Buyruqlar yuqoridan pastga bajarilgani uchun, avval Input: narx olinib, keyin jami hisoblanishi shart.",
    "codeExplanation": "Qiymat berilmagan o‘zgaruvchini formulada ishlatib bo‘lmaydi."
  },
  {
    "id": "ks17-q14",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "medium",
    "category": "terms",
    "text": "Dasturdagi xatolarni (buglarni) izlab topish va tuzatish jarayoni nima deb ataladi?",
    "options": {
      "A": "Archiving",
      "B": "Debugging (Sozlash / Xato tuzatish)",
      "C": "Downloading",
      "D": "Formatting"
    },
    "correctOption": "B",
    "explanation": "Debugging — dasturda sintaksis, bajarilish (runtime) yoki mantiqiy xatolarni aniqlash va bartaraf etish jarayonidir."
  },
  {
    "id": "ks17-q15",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi 3 turdagi dastur xatosidan qaysi biri eng qiyin topiladi (chunki dastur to‘xtamaydi, lekin noto‘g‘ri javob chiqaradi)?",
    "code": "1) Sintaksis xatosi -> Yozuv qoidasi buzilgan (darhol to‘xtaydi)\n2) Runtime xatosi   -> Ishlash paytida 0 ga bo‘lish (darhol to‘xtaydi)\n3) Mantiqiy xato    -> Formula noto‘g‘ri (ishlaydi, lekin javob xato)",
    "options": {
      "A": "Sintaksis xatosi",
      "B": "Hech biri",
      "C": "Mantiqiy xato (Logic Error)",
      "D": "Runtime xatosi"
    },
    "correctOption": "C",
    "explanation": "Mantiqiy xatoda kompyuter qizil xato chiqarmaydi, shuning uchun uni faqat turli test misollari bilan tekshirib topish mumkin.",
    "codeExplanation": "Masalan, perimetr o‘rniga yuza formulasini yozib qo‘yish — mantiqiy xato."
  },
  {
    "id": "ks17-q16",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi dasturga `n = 5` kiritilsa, oxirgi ekrandagi natija nima bo‘ladi?",
    "code": "[Input: n]\n[Assign: n = n * n]\n[Assign: n = n - 5]\n[Output: n]",
    "options": {
      "A": "5",
      "B": "25",
      "C": "0",
      "D": "20"
    },
    "correctOption": "D",
    "explanation": "n = 5; n = 5 * 5 = 25; n = 25 - 5 = 20.",
    "codeExplanation": "Har bir Assign bloki o‘zgaruvchining joriy qiymatini yangilaydi."
  },
  {
    "id": "ks17-q17",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi dasturga `b = 0` kiritilganda qanday xato yuz beradi?",
    "code": "[Input: a]\n[Input: b]\n[Assign: natija = a / b]\n[Output: natija]",
    "options": {
      "A": "Nolga bo‘lish (Division by zero) runtime xatosi chiqadi",
      "B": "Sintaksis xatosi chiqadi",
      "C": "Natija a ga teng chiqadi",
      "D": "Natija 0 chiqadi"
    },
    "correctOption": "A",
    "explanation": "Matematikada ham, dasturlashda ham sonni 0 ga bo‘lish mumkin emas — bu bajarilish vaqtidagi (Runtime) xatoni keltirib chiqaradi.",
    "codeExplanation": "Buning oldini olish uchun bo‘lishdan oldin `b != 0` sharti tekshiriladi."
  },
  {
    "id": "ks17-q18",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Yozilgan dastur to‘g‘ri ishlashiga ishonch hosil qilish uchun nima qilish kerak?",
    "options": {
      "A": "Fayl nomini o‘zgartirib qo‘yish",
      "B": "Uni bir nechta turli qiymatlar (oddiy, 0, manfiy, katta sonlar) bilan sinab ko‘rish",
      "C": "Faqat 1 marta ishga tushirib yopib qo‘yish",
      "D": "Dasturni umuman ishga tushirmaslik"
    },
    "correctOption": "B",
    "explanation": "Turli test ma’lumotlari bilan tekshirish yashirin mantiqiy va runtime xatolarini aniqlaydi."
  },
  {
    "id": "ks17-q19",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Dastur foydalanuvchidan son so‘raganda bo‘sh qora oyna o‘rniga 'Iltimos, yoshingizni kiriting:' deb chiqarishi nima uchun yaxshi?",
    "options": {
      "A": "Bu holda Input bloki kerak bo‘lmaydi",
      "B": "Foydalanuvchi aynan qanday ma’lumot kiritish kerakligini darhol tushunadi",
      "C": "Xotira hajmi ko‘payadi",
      "D": "Dastur tezligi 100 barobar oshadi"
    },
    "correctOption": "B",
    "explanation": "Input dan oldin aniq Output yo‘riqnomasi berish foydalanuvchi tajribasini (UX) yaxshilaydi va xato kiritishni kamaytiradi."
  },
  {
    "id": "ks17-q20",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "medium",
    "category": "theory",
    "text": "Dasturlashda 'Kompilyator' yoki 'Interpretator' qanday asosiy vazifani bajaradi?",
    "options": {
      "A": "Internet tezligini o‘lchaydi",
      "B": "Kompyuterni sovutib turadi",
      "C": "Rasmlarni chiroyli tahrirlaydi",
      "D": "Inson yozgan dastur kodini kompyuter tushunadigan mashina kodiga (0 va 1 larga) o‘giradi"
    },
    "correctOption": "D",
    "explanation": "Protsessor faqat 0 va 1 larni tushunadi; kompilyator/interpretator yuqori darajali kodni mashina buyruqlariga tarjima qiladi."
  },
  {
    "id": "ks17-q21",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi ikki blok-sxemaning natijasini solishtiring (`x = 4` uchun).",
    "code": "Sxema 1: x = x + 2;  x = x * 3;  Output x\nSxema 2: x = x * 3;  x = x + 2;  Output x",
    "options": {
      "A": "Ikkalasi ham 18 chiqaradi",
      "B": "Sxema 1 -> 14, Sxema 2 -> 18",
      "C": "Ikkalasi ham 14 chiqaradi",
      "D": "Sxema 1 -> 18, Sxema 2 -> 14 (buyruqlar tartibi natijani o‘zgartiradi)"
    },
    "correctOption": "D",
    "explanation": "Sxema 1: (4 + 2) * 3 = 18. Sxema 2: (4 * 3) + 2 = 14.",
    "codeExplanation": "Dasturda qatorlar ketma-ketligi yakuniy natijaga bevosita ta’sir qiladi."
  },
  {
    "id": "ks17-q22",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Dasturda bitta vazifani qayta-qayta yozmaslik uchun alohida nomlangan kichik blok (Flowgorithm da 'Add Function') yaratish nima deb ataladi?",
    "code": "Main -> Call hisobla(a, b) -> Natija qaytadi",
    "options": {
      "A": "Funksiya (qism dastur)",
      "B": "Izoh",
      "C": "Sikl",
      "D": "Shart"
    },
    "correctOption": "A",
    "explanation": "Funksiya kodni modullarga ajratish va bitta mantiqni ko‘p joyda qayta ishlatish imkonini beradi.",
    "codeExplanation": "Flowgorithm da Call bloki orqali funksiyalar chaqiriladi."
  },
  {
    "id": "ks17-q23",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "hard",
    "category": "bug_finding",
    "text": "O‘quvchi do‘kondagi chegirma dasturini tuzdi, lekin `narx = 100000`, `chegirma = 20%` da 120000 chiqdi. Qaysi mantiqiy xato ketgan?",
    "code": "Assign: yakuniy = narx + (narx * 20 / 100)",
    "options": {
      "A": "narx o‘zgaruvchisi matn turida bo‘lgan",
      "B": "100 ga bo‘lish o‘rniga 10 ga bo‘lingan",
      "C": "Output bloki yozilmagan",
      "D": "Chegirma ayirilishi (-) o‘rniga qo‘shib (+) yuborilgan"
    },
    "correctOption": "D",
    "explanation": "Chegirma narxni kamaytiradi, shuning uchun `narx - (narx * 20 / 100)` = 80000 bo‘lishi kerak edi.",
    "codeExplanation": "Bu klassik mantiqiy xato (belgi adashishi) misolidir."
  },
  {
    "id": "ks17-q24",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Dastur yaratishning eng to‘g‘ri muhandislik ketma-ketligi qaysi?",
    "options": {
      "A": "Faqat kod yozib darhol tarqatish",
      "B": "Masalani o‘qimasdan bloklarni tasodifiy ulash",
      "C": "Masalani tushunish -> Algoritm tuzish -> Kod yozish -> Testlash va tuzatish",
      "D": "Testlash -> Kod yozish -> Masalani o‘qish"
    },
    "correctOption": "C",
    "explanation": "Avval talab va mantiq aniqlanadi, so‘ng algoritm/blok-sxema, keyin kod va yakunda sinovdan o‘tkaziladi."
  },
  {
    "id": "ks17-q25",
    "topicId": "topic-17",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Maktab uchun o‘quvchilar bahosining o‘rtachasini hisoblaydigan dasturda 'Kiritish (Input)' ma’lumotlari nima bo‘ladi?",
    "options": {
      "A": "Fanlardan olingan baholar ro‘yxati",
      "B": "O‘rtacha ball natijasi",
      "C": "Kompyuterning ishlab chiqarilgan yili",
      "D": "Sinfxona derazalari soni"
    },
    "correctOption": "A",
    "explanation": "Baholar — Input (kirish), ularni qo‘shib soniga bo‘lish — Process, o‘rtacha ball esa — Output (chiqish) dir."
  },
  {
    "id": "ks17-q26",
    "topicId": "topic-17",
    "type": "open",
    "difficulty": "easy",
    "category": "terms",
    "text": "Dasturdagi xatolarni topish va tuzatish jarayonining inglizcha nomini yozing.",
    "acceptedAnswers": [
      "Debugging",
      "debugging",
      "Debug",
      "debug"
    ],
    "requiresMentorReview": false,
    "explanation": "Debugging — dasturdagi xatolarni (buglarni) izlab topish va tuzatish."
  },
  {
    "id": "ks17-q27",
    "topicId": "topic-17",
    "type": "open",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi dasturga `x = 8` kiritilsa, ekranga qanday son chiqadi?",
    "code": "[Input: x]\n[Assign: y = (x + 2) * 3]\n[Output: y]",
    "acceptedAnswers": [
      "30"
    ],
    "requiresMentorReview": false,
    "explanation": "(8 + 2) * 3 = 10 * 3 = 30.",
    "codeExplanation": "Avval qavs ichi (10), keyin 3 ga ko‘paytirish (30) bajariladi."
  },
  {
    "id": "ks17-q28",
    "topicId": "topic-17",
    "type": "open",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Dastur xatosiz ishlaydi, lekin noto‘g‘ri formula sabab xato javob chiqaradi. Bu qanday turdagi xato? (1 so‘z: Sintaksis / Mantiqiy / Runtime)",
    "code": "Masalan: Yig‘indi o‘rniga ayirma yozib qo‘yish",
    "acceptedAnswers": [
      "Mantiqiy",
      "mantiqiy",
      "Logic",
      "logic"
    ],
    "requiresMentorReview": false,
    "explanation": "Mantiqiy xato (Logic Error) — sintaksis to‘g‘ri, ammo algoritm mantig‘i xato bo‘lgan holat.",
    "codeExplanation": "Mantiqiy xatoni test misollari orqali aniqlash mumkin."
  },
  {
    "id": "ks17-q29",
    "topicId": "topic-17",
    "type": "open",
    "difficulty": "medium",
    "category": "theory",
    "text": "Algoritm, buyruq va dastur o‘rtasidagi bog‘liqlikni qisqacha tushuntiring.",
    "acceptedAnswers": [
      "algoritm reja buyruq bitta amal dastur kodda yozilgan algoritm"
    ],
    "requiresMentorReview": true,
    "explanation": "Buyruq — bitta aniq amal; algoritm — buyruqlarning mantiqiy rejasi; dastur esa o‘sha algoritmning kompyuter tushunadigan kodda yozilgan shaklidir."
  },
  {
    "id": "ks17-q30",
    "topicId": "topic-17",
    "type": "open",
    "difficulty": "hard",
    "category": "practical",
    "text": "Dastur ishlashining uchta asosiy bosqichini (Input, Process, Output) inglizcha 3 harfli qisqartmada yozing.",
    "acceptedAnswers": [
      "IPO",
      "ipo"
    ],
    "requiresMentorReview": false,
    "explanation": "IPO — Input (kiritish), Process (qayta ishlash), Output (chiqarish)."
  },
  {
    "id": "ks18-q1",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Dasturlashda o‘zgaruvchi (Variable) nimaga o‘xshaydi va qanday vazifani bajaradi?",
    "options": {
      "A": "Kompyuter xotirasida ma’lumot saqlash uchun nomlangan katakcha (quti)",
      "B": "Faqat ekrandagi rangli rasm",
      "C": "Kompyuterni o‘chiruvchi tugma",
      "D": "Internet tezligini o‘lchovchi asbob"
    },
    "correctOption": "A",
    "explanation": "O‘zgaruvchi — xotirada ajratilgan nomli joy bo‘lib, dastur ishlashi davomida uning qiymati o‘zgarishi mumkin."
  },
  {
    "id": "ks18-q2",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Flowgorithm da butun sonlarni (masalan, 5, -12, 2026) saqlash uchun qaysi ma’lumot turi tanlanadi?",
    "options": {
      "A": "Real",
      "B": "Boolean",
      "C": "Integer",
      "D": "String"
    },
    "correctOption": "C",
    "explanation": "Integer faqat kasr qismi bo‘lmagan butun sonlarni saqlaydi."
  },
  {
    "id": "ks18-q3",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Flowgorithm da kasr sonlarni (masalan, 3.14, 4.5, -0.75) saqlash uchun qaysi tur ishlatiladi?",
    "options": {
      "A": "String",
      "B": "Real",
      "C": "Integer",
      "D": "Boolean"
    },
    "correctOption": "B",
    "explanation": "Real (haqiqiy son) o‘nli kasr qismiga ega sonlarni saqlash uchun ishlatiladi."
  },
  {
    "id": "ks18-q4",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Ism, manzil yoki jumlalarni (matnlarni) saqlash uchun Flowgorithm da qaysi ma’lumot turi tanlanadi?",
    "options": {
      "A": "Boolean",
      "B": "Integer",
      "C": "Real",
      "D": "String"
    },
    "correctOption": "D",
    "explanation": "String matnli ma’lumotlarni (harflar, so‘zlar, belgilar ketma-ketligini) saqlaydi."
  },
  {
    "id": "ks18-q5",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Boolean (Mantiqiy) ma’lumot turi faqat qaysi ikkita qiymatni qabul qila oladi?",
    "options": {
      "A": "True (Rost) yoki False (Yolg‘on)",
      "B": "0 dan 100 gacha sonlarni",
      "C": "Istalgan matnli so‘zlarni",
      "D": "Faqat manfiy sonlarni"
    },
    "correctOption": "A",
    "explanation": "Boolean mantiqiy turi faqat True yoki False qiymatini oladi va shartlarda keng qo‘llaniladi."
  },
  {
    "id": "ks18-q6",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Flowgorithm da o‘zgaruvchiga qiymat berish (masalan, `yosh = 14`) qaysi blok orqali bajariladi?",
    "options": {
      "A": "End bloki",
      "B": "Output bloki",
      "C": "Comment bloki",
      "D": "Assign bloki"
    },
    "correctOption": "D",
    "explanation": "Assign (O‘zlashtirish) bloki o‘zgaruvchiga aniq qiymat yoki formula natijasini yuklaydi."
  },
  {
    "id": "ks18-q7",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "O‘zgaruvchiga foydalanuvchi klaviaturasidan qiymat olish uchun qaysi blok ishlatiladi?",
    "options": {
      "A": "Input bloki",
      "B": "Comment bloki",
      "C": "Declare bloki",
      "D": "Output bloki"
    },
    "correctOption": "A",
    "explanation": "Input bloki dastur ishlashi davomida foydalanuvchidan qiymat so‘rab, uni ko‘rsatilgan o‘zgaruvchiga saqlaydi."
  },
  {
    "id": "ks18-q8",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "easy",
    "category": "practical",
    "text": "O‘quvchining o‘rtacha bahosini (masalan, 4.75) saqlash uchun qaysi ma’lumot turi eng mos?",
    "options": {
      "A": "Boolean",
      "B": "String",
      "C": "Real",
      "D": "Integer"
    },
    "correctOption": "C",
    "explanation": "O‘rtacha baho kasr son bo‘lishi mumkinligi uchun Real turi tanlanadi."
  },
  {
    "id": "ks18-q9",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi Declare bloklarida jami nechta o‘zgaruvchi va qaysi turlarda e’lon qilingan?",
    "code": "[Declare: Integer a, b]\n[Declare: Real ortacha]\n[Declare: String ism]",
    "options": {
      "A": "3 ta o‘zgaruvchi: hammasi Integer",
      "B": "4 ta o‘zgaruvchi: 2 ta Integer, 1 ta Real, 1 ta String",
      "C": "1 ta o‘zgaruvchi",
      "D": "2 ta o‘zgaruvchi: 1 ta Real, 1 ta String"
    },
    "correctOption": "B",
    "explanation": "Bir xil turdagi o‘zgaruvchilarni vergul bilan (a, b) bitta Declare blokida e’lon qilish mumkin: jami 4 ta.",
    "codeExplanation": "a va b — Integer, ortacha — Real, ism — String."
  },
  {
    "id": "ks18-q10",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi qiymatlar qaysi ma’lumot turlariga mos keladi?",
    "code": "1) 15\n2) 3.5\n3) \"Toshkent\"\n4) true",
    "options": {
      "A": "1-Real, 2-Integer, 3-Boolean, 4-String",
      "B": "1-Boolean, 2-String, 3-Real, 4-Integer",
      "C": "1-Integer, 2-Real, 3-String, 4-Boolean",
      "D": "1-String, 2-Boolean, 3-Integer, 4-Real"
    },
    "correctOption": "C",
    "explanation": "15 — butun son (Integer), 3.5 — kasr son (Real), \"Toshkent\" — matn (String), true — mantiqiy (Boolean).",
    "codeExplanation": "String qiymatlar har doim qo‘shtirnoq ichida yoziladi."
  },
  {
    "id": "ks18-q11",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi bloklar bajarilgach `x` o‘zgaruvchisining yakuniy qiymati nechaga teng bo‘ladi?",
    "code": "[Declare: Integer x]\n[Assign: x = 10]\n[Assign: x = 25]\n[Assign: x = x - 5]\n[Output: x]",
    "options": {
      "A": "30",
      "B": "20",
      "C": "25",
      "D": "10"
    },
    "correctOption": "B",
    "explanation": "x avval 10, keyin 25 ga o‘zgardi (10 o‘chib ketdi), oxirida 25 - 5 = 20 bo‘ldi.",
    "codeExplanation": "O‘zgaruvchiga yangi qiymat berilganda uning eski qiymati o‘chiriladi."
  },
  {
    "id": "ks18-q12",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi o‘zgaruvchi nomlaridan qaysi biri Flowgorithm da XATO (ruxsat etilmagan) hisoblanadi?",
    "code": "A) talaba_yoshi\nB) 1son\nC) narx2\nD) jamiSumma",
    "options": {
      "A": "D varianti xato",
      "B": "C varianti xato",
      "C": "B varianti xato (raqam bilan boshlanishi mumkin emas)",
      "D": "A varianti xato"
    },
    "correctOption": "C",
    "explanation": "O‘zgaruvchi nomi raqam bilan boshlanishi (1son) va bo‘sh joy (probel) o‘z ichiga olishi mumkin emas.",
    "codeExplanation": "To‘g‘ri nomlar harf bilan boshlanadi: son1, talaba_yoshi, jamiSumma."
  },
  {
    "id": "ks18-q13",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi blok-sxemada qanday ma’lumot turi xatosi (Type Mismatch) mavjud?",
    "code": "[Declare: Integer ism]\n[Assign: ism = \"Madina\"]",
    "options": {
      "A": "Madina so‘zini qo‘shtirnoqsiz yozish kerak edi",
      "B": "Hech qanday xato yo‘q",
      "C": "Assign blokida = belgisi ishlatilmaydi",
      "D": "Integer turidagi o‘zgaruvchiga matn (String) yuklab bo‘lmaydi"
    },
    "correctOption": "D",
    "explanation": "Matn saqlash uchun o‘zgaruvchi `Declare: String ism` qilib e’lon qilinishi shart.",
    "codeExplanation": "Integer faqat butun sonlarni qabul qiladi."
  },
  {
    "id": "ks18-q14",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "medium",
    "category": "terms",
    "text": "Dastur ishlashi davomida qiymati hech qachon o‘zgarmaydigan kattalik (masalan, Pi = 3.14) nima deb ataladi?",
    "options": {
      "A": "Drayver",
      "B": "Sikl",
      "C": "Kursor",
      "D": "Konstanta (O‘zgarmas)"
    },
    "correctOption": "D",
    "explanation": "Konstanta — dastur davomida o‘zgarmasdan turadigan qiymat (masalan, Pi = 3.14159, 1 soat = 60 daqiqa)."
  },
  {
    "id": "ks18-q15",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Flowgorithm da `Integer x` o‘zgaruvchisiga `Assign: x = 7 / 2` berilsa, `x` da qaysi qiymat saqlanadi?",
    "code": "[Declare: Integer x]\n[Assign: x = 7 / 2]\n[Output: x]",
    "options": {
      "A": "4",
      "B": "3 (kasr qismi tashlab yuboriladi)",
      "C": "7",
      "D": "3.5"
    },
    "correctOption": "B",
    "explanation": "x Integer (butun son) bo‘lgani uchun 3.5 ning faqat butun qismi (3) saqlanadi; 3.5 olish uchun Real turi kerak.",
    "codeExplanation": "Aniq kasr natija kerak bo‘lganda o‘zgaruvchini Real qilib e’lon qiling."
  },
  {
    "id": "ks18-q16",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi 2 ta String o‘zgaruvchini birlashtirganda ekranga nima chiqadi?",
    "code": "[Declare: String a, b]\n[Assign: a = \"8-\"]\n[Assign: b = \"sinf\"]\n[Output: a & b]",
    "options": {
      "A": "8 - sinf",
      "B": "Xato beradi",
      "C": "8-sinf",
      "D": "a & b"
    },
    "correctOption": "C",
    "explanation": "a & b ikkita matnni bo‘sh joysiz ulaydi: \"8-\" va \"sinf\" -> \"8-sinf\".",
    "codeExplanation": "Agar orasida bo‘sh joy kerak bo‘lsa `a & \" \" & b` yoziladi."
  },
  {
    "id": "ks18-q17",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi o‘zgaruvchi nomini `mening yoshim` (orasida bo‘sh joy bilan) qilib Declare qilmoqchi bo‘ldi. Nega xato berdi?",
    "code": "[Declare: Integer mening yoshim]  --> Xato!",
    "options": {
      "A": "O‘zgaruvchi nomi 5 harfdan uzun bo‘lmasligi kerak",
      "B": "O‘zgaruvchi nomida bo‘sh joy bo‘lishi taqiqlangan (meningYoshim yoki mening_yoshim kerak)",
      "C": "Integer turida yosh saqlab bo‘lmaydi",
      "D": "O‘zbekcha so‘zlar ishlatish taqiqlangan"
    },
    "correctOption": "B",
    "explanation": "O‘zgaruvchi nomi bitta yaxlit so‘z bo‘lishi shart; ikki so‘zni birlashtirish uchun camelCase (`meningYoshim`) yoki snake_case (`mening_yoshim`) ishlatiladi.",
    "codeExplanation": "Bo‘sh joy qo‘yilsa kompyuter uni ikkita alohida narsa deb o‘ylaydi."
  },
  {
    "id": "ks18-q18",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "O‘quvchi imtihondan o‘tgan-o‘tmaganligini (`Ha` yoki `Yo‘q`) saqlash uchun qaysi ma’lumot turi eng mos?",
    "options": {
      "A": "Boolean",
      "B": "Integer",
      "C": "String",
      "D": "Real"
    },
    "correctOption": "A",
    "explanation": "Faqat ikki holatdan biri (o‘tdi=True / o‘tmadi=False) kerak bo‘lganda Boolean eng tejamkor va aniq turdir."
  },
  {
    "id": "ks18-q19",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Telefon raqamini (`+998901234567`) saqlash uchun nega ko‘pincha Integer emas, String turi tanlanadi?",
    "options": {
      "A": "Integer ga 9 raqamini yozib bo‘lmagani uchun",
      "B": "'+' belgisi va boshidagi nollar saqlanib qolishi hamda raqam ustida arifmetika qilinmasligi uchun",
      "C": "Telefon raqamini ekranga chiqarib bo‘lmasligi uchun",
      "D": "String faqat raqamlarni saqlagani uchun"
    },
    "correctOption": "B",
    "explanation": "Telefon raqami ustida qo‘shish-ayirish qilinmaydi va unda `+` belgisi bor; shuning uchun String eng to‘g‘ri tanlovdir."
  },
  {
    "id": "ks18-q20",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "medium",
    "category": "theory",
    "text": "Flowgorithm da '15' (qo‘shtirnoqda) va 15 (qo‘shtirnoqsiz) o‘rtasidagi farq nimada?",
    "options": {
      "A": "Hech qanday farqi yo‘q",
      "B": "\"15\" — kasr son, 15 — mantiqiy qiymat",
      "C": "Ikkalasi ham bir xil Integer soni",
      "D": "\"15\" — matn (String), 15 — butun son (Integer)"
    },
    "correctOption": "D",
    "explanation": "Qo‘shtirnoq ichidagi har qanday belgi (hatto raqam ham) String (matn) hisoblanadi va u bilan to‘g‘ridan-to‘g‘ri arifmetik amal bajarilmaydi."
  },
  {
    "id": "ks18-q21",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Flowgorithm da `Mod` (qoldiqli bo‘lish `%`) operatori natijasini toping: `17 % 5` nechaga teng?",
    "code": "[Declare: Integer qoldiq]\n[Assign: qoldiq = 17 % 5]\n[Output: qoldiq]",
    "options": {
      "A": "2",
      "B": "12",
      "C": "3",
      "D": "5"
    },
    "correctOption": "A",
    "explanation": "17 ni 5 ga bo‘lganda butun qism 3, qoldiq esa 2 (3*5 + 2 = 17) bo‘ladi.",
    "codeExplanation": "% (Mod) operatori sonning juft-toqligini yoki oxirgi raqamini topishda juda foydali."
  },
  {
    "id": "ks18-q22",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi Flowgorithm bloklari bajarilgach `natija` o‘zgaruvchisi qanday Boolean qiymat oladi?",
    "code": "[Declare: Integer yosh]\n[Declare: Boolean voyagaYetgan]\n[Assign: yosh = 14]\n[Assign: voyagaYetgan = (yosh >= 18)]\n[Output: voyagaYetgan]",
    "options": {
      "A": "14",
      "B": "18",
      "C": "true",
      "D": "false"
    },
    "correctOption": "D",
    "explanation": "14 >= 18 sharti yolg‘on (false) bo‘lgani uchun voyagaYetgan o‘zgaruvchisi false qiymatini oladi.",
    "codeExplanation": "Taqqoslash ifodalari har doim Boolean (true yoki false) qiymat qaytaradi."
  },
  {
    "id": "ks18-q23",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "hard",
    "category": "bug_finding",
    "text": "Foydalanuvchi `Input: yosh` (Integer) so‘ralganda klaviaturadan `o‘n to‘rt` deb matn kiritdi. Flowgorithm da nima sodir bo‘ladi?",
    "code": "[Declare: Integer yosh]\n[Input: yosh]  <-- Foydalanuvchi \"o‘n to‘rt\" yozdi",
    "options": {
      "A": "Flowgorithm so‘zni avtomatik 14 soniga aylantiradi",
      "B": "yosh = 0 bo‘lib davom etadi",
      "C": "Kompyuter o‘chib qoladi",
      "D": "Ma’lumot turi mos kelmagani uchun Runtime xatosi (Invalid input) chiqadi"
    },
    "correctOption": "D",
    "explanation": "Integer o‘zgaruvchisiga faqat raqamli butun son (14) kiritilishi shart; harfli matn kiritilsa tur xatosi beradi.",
    "codeExplanation": "Kiritilayotgan qiymat o‘zgaruvchining ma’lumot turiga mos bo‘lishi zarur."
  },
  {
    "id": "ks18-q24",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Dastur kodini o‘qish oson bo‘lishi uchun o‘zgaruvchilarga qanday nom berish eng yaxshi amaliyot?",
    "options": {
      "A": "Mazmunli va tushunarli nomlar (masalan, `narx`, `oquvchiSoni`, `yuza`)",
      "B": "Har doim bir xil `x` nomi",
      "C": "Faqat bitta tasodifiy harflar (`a1`, `q2`, `z9`)",
      "D": "Raqam bilan boshlanadigan nomlar"
    },
    "correctOption": "A",
    "explanation": "Mazmunli nomlar (Clean Code) dasturni keyinchalik o‘zingiz va boshqalar oson tushunishiga yordam beradi."
  },
  {
    "id": "ks18-q25",
    "topicId": "topic-18",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Flowgorithm da `ToInteger(\"25\")` yoki `ToString(25)` funksiyalari nima uchun ishlatiladi?",
    "options": {
      "A": "O‘zgaruvchini o‘chirish uchun",
      "B": "Faylni saqlash uchun",
      "C": "Ma’lumot turini bir turdan boshqa turga o‘girish (Type Casting) uchun",
      "D": "Ekranni tozalash uchun"
    },
    "correctOption": "C",
    "explanation": "ToInteger matnni songa, ToString esa sonni matnga aylantirish (tur konvertatsiyasi) uchun qo‘llaniladi."
  },
  {
    "id": "ks18-q26",
    "topicId": "topic-18",
    "type": "open",
    "difficulty": "easy",
    "category": "terms",
    "text": "Flowgorithm da butun sonlarni saqlovchi ma’lumot turining inglizcha nomini yozing.",
    "acceptedAnswers": [
      "Integer",
      "integer"
    ],
    "requiresMentorReview": false,
    "explanation": "Integer — butun sonlar ma’lumot turi."
  },
  {
    "id": "ks18-q27",
    "topicId": "topic-18",
    "type": "open",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Flowgorithm da faqat True yoki False qiymatini qabul qiluvchi mantiqiy ma’lumot turining inglizcha nomini yozing.",
    "code": "Turlar: Integer, Real, String, ???",
    "acceptedAnswers": [
      "Boolean",
      "boolean"
    ],
    "requiresMentorReview": false,
    "explanation": "Boolean mantiqiy ma’lumot turi faqat True va False qiymatlarini oladi.",
    "codeExplanation": "Shartli operatorlar va sikllarda ishlatiladi."
  },
  {
    "id": "ks18-q28",
    "topicId": "topic-18",
    "type": "open",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi 4 ta o‘zgaruvchi nomidan QOIDA BUZILGAN bitta nomni yozing.",
    "code": "Nomlar: ism, yosh_1, 2narx, jami",
    "acceptedAnswers": [
      "2narx"
    ],
    "requiresMentorReview": false,
    "explanation": "2narx raqam bilan boshlangani uchun noto‘g‘ri o‘zgaruvchi nomidir.",
    "codeExplanation": "O‘zgaruvchi nomi har doim harf bilan boshlanishi kerak."
  },
  {
    "id": "ks18-q29",
    "topicId": "topic-18",
    "type": "open",
    "difficulty": "medium",
    "category": "theory",
    "text": "Integer va Real ma’lumot turlari o‘rtasidagi farqni misol bilan qisqacha tushuntiring.",
    "acceptedAnswers": [
      "integer butun son real kasr haqiqiy son"
    ],
    "requiresMentorReview": true,
    "explanation": "Integer faqat butun sonlarni (masalan, 5, -10), Real esa kasr qismi bor haqiqiy sonlarni (masalan, 3.14, 4.5) saqlaydi."
  },
  {
    "id": "ks18-q30",
    "topicId": "topic-18",
    "type": "open",
    "difficulty": "hard",
    "category": "practical",
    "text": "23 % 5 (23 ni 5 ga bo‘lgandagi qoldiq) nechaga teng? Faqat sonni yozing.",
    "acceptedAnswers": [
      "3"
    ],
    "requiresMentorReview": false,
    "explanation": "23 = 4 * 5 + 3, demak qoldiq 3 ga teng."
  },
  {
    "id": "ks19-q1",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Chiziqli algoritmning asosiy xususiyati nimada?",
    "options": {
      "A": "Unda hech qanday hisoblash bo‘lmaydi",
      "B": "Barcha buyruqlar shartsiz va takrorlanishsiz yuqoridan pastga ketma-ket 1 marta bajariladi",
      "C": "Unda albatta kamida 2 ta Romb (Decision) bloki bo‘ladi",
      "D": "Undagi buyruqlar 100 marta takrorlanadi"
    },
    "correctOption": "B",
    "explanation": "Chiziqli algoritmda tarmoqlanish va sikl bo‘lmaydi — har bir blok yozilgan tartibda aynan bir marta bajariladi."
  },
  {
    "id": "ks19-q2",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Flowgorithm da chiziqli algoritm tuzishda asosan qaysi bloklardan foydalaniladi?",
    "options": {
      "A": "Faqat Decision (If)",
      "B": "Declare, Input, Assign (Process) va Output",
      "C": "Faqat While va For",
      "D": "Faqat End bloki"
    },
    "correctOption": "B",
    "explanation": "Chiziqli algoritmlar e’lon qilish (Declare), kiritish (Input), formula bo‘yicha hisoblash (Assign) va chiqarish (Output) bloklaridan quriladi."
  },
  {
    "id": "ks19-q3",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "To‘g‘ri to‘rtburchakning tomonlari `a` va `b` bo‘lsa, uning yuzini (S) hisoblash formulasi qaysi?",
    "options": {
      "A": "S = 2 * (a + b)",
      "B": "S = a + b",
      "C": "S = a * b",
      "D": "S = a / b"
    },
    "correctOption": "C",
    "explanation": "To‘g‘ri to‘rtburchak yuzi S = a * b, perimetri esa P = 2 * (a + b) formula bilan topiladi."
  },
  {
    "id": "ks19-q4",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "To‘g‘ri to‘rtburchakning perimetrini (P) topish formulasi qaysi?",
    "options": {
      "A": "P = a * b",
      "B": "P = a - b",
      "C": "P = a * a",
      "D": "P = 2 * (a + b)"
    },
    "correctOption": "D",
    "explanation": "Perimetr barcha tomonlar yig‘indisi bo‘lib, P = 2 * (a + b) ga teng."
  },
  {
    "id": "ks19-q5",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Flowgorithm da sonni darajaga ko‘tarish (masalan, a^2) uchun qaysi belgi ishlatiladi?",
    "options": {
      "A": "# belgisi",
      "B": "@ belgisi",
      "C": "^ belgisi (masalan: a ^ 2)",
      "D": "& belgisi"
    },
    "correctOption": "C",
    "explanation": "Flowgorithm da `^` darajaga ko‘tarish operatoridir (shuningdek a * a ham yozish mumkin)."
  },
  {
    "id": "ks19-q6",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Uchta `a`, `b`, `c` sonlarining o‘rta arifmetik qiymatini topish formulasi qaysi?",
    "options": {
      "A": "(a + b + c) * 3",
      "B": "(a + b + c) / 3",
      "C": "(a * b * c) / 3",
      "D": "a + b + c / 3"
    },
    "correctOption": "B",
    "explanation": "O‘rta arifmetik — barcha sonlar yig‘indisini ularning soniga (3 ga) bo‘lish orqali topiladi; qavs majburiy."
  },
  {
    "id": "ks19-q7",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Dasturlashda arifmetik amallarning bajarilish ustuvorligi qanday?",
    "options": {
      "A": "Qavslar -> Daraja -> Ko‘paytirish/Bo‘lish -> Qo‘shish/Ayirish",
      "B": "Faqat qo‘shish birinchi bajariladi",
      "C": "Qo‘shish/Ayirish -> Ko‘paytirish/Bo‘lish -> Qavslar",
      "D": "O‘ngdan chapga qarab istalgan tartibda"
    },
    "correctOption": "A",
    "explanation": "Avval qavs ichi, keyin daraja, so‘ngra * va /, oxirida + va - bajariladi."
  },
  {
    "id": "ks19-q8",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "easy",
    "category": "practical",
    "text": "S so‘mlik mahsulotning 15 foizini (foiz qiymatini) hisoblash formulasi qaysi?",
    "options": {
      "A": "S + 15",
      "B": "S * 15 / 100",
      "C": "S / 15",
      "D": "S - 15 * 100"
    },
    "correctOption": "B",
    "explanation": "Sonning p foizini topish uchun uni p ga ko‘paytirib 100 ga bo‘linadi: S * 15 / 100."
  },
  {
    "id": "ks19-q9",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi chiziqli algoritmga `a = 5` va `b = 8` kiritilsa, ekranga nimalar chiqadi?",
    "code": "[Input: a]\n[Input: b]\n[Assign: P = 2 * (a + b)]\n[Assign: S = a * b]\n[Output: P]\n[Output: S]",
    "options": {
      "A": "18 va 13",
      "B": "13 va 40",
      "C": "40 va 26",
      "D": "26 va 40"
    },
    "correctOption": "D",
    "explanation": "P = 2 * (5 + 8) = 26; S = 5 * 8 = 40.",
    "codeExplanation": "Birinchi P (26), ikkinchi S (40) chiqariladi."
  },
  {
    "id": "ks19-q10",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi algoritm `narx = 20000` va `foiz = 10` kiritilganda qanday natija chiqaradi?",
    "code": "[Input: narx]\n[Input: foiz]\n[Assign: chegirma = narx * foiz / 100]\n[Assign: tolov = narx - chegirma]\n[Output: tolov]",
    "options": {
      "A": "18000",
      "B": "2000",
      "C": "19000",
      "D": "22000"
    },
    "correctOption": "A",
    "explanation": "chegirma = 20000 * 10 / 100 = 2000; tolov = 20000 - 2000 = 18000.",
    "codeExplanation": "Bu 10% chegirma bilan to‘lanadigan yakuniy summani hisoblaydi."
  },
  {
    "id": "ks19-q11",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi chiziqli algoritm `soat = 2` va `daqiqa = 35` kiritilganda umumiy daqiqalar sonini qancha chiqaradi?",
    "code": "[Input: soat]\n[Input: daqiqa]\n[Assign: jami = soat * 60 + daqiqa]\n[Output: jami]",
    "options": {
      "A": "95",
      "B": "120",
      "C": "155",
      "D": "37"
    },
    "correctOption": "C",
    "explanation": "2 * 60 + 35 = 120 + 35 = 155 daqiqa.",
    "codeExplanation": "1 soat = 60 daqiqa bo‘lgani uchun soat 60 ga ko‘paytiriladi."
  },
  {
    "id": "ks19-q12",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi 3 ta bahoning o‘rtachasini topish formulasini quyidagicha yozdi. `b1=4, b2=5, b3=3` da nega 10 chiqib qoldi?",
    "code": "[Assign: ortacha = b1 + b2 + b3 / 3]",
    "options": {
      "A": "Qavslar qo‘yilmagan: faqat b3 bo‘lindi (4 + 5 + 3/3 = 10)",
      "B": "b1 va b2 qo‘shilmaydi",
      "C": "ortacha o‘zgaruvchisi String bo‘lishi kerak edi",
      "D": "3 ga bo‘lish o‘rniga 2 ga bo‘lish kerak edi"
    },
    "correctOption": "A",
    "explanation": "Qavssiz `b3 / 3` birinchi bajariladi (3/3=1), keyin 4+5+1=10 chiqadi. To‘g‘risi: `(b1 + b2 + b3) / 3` = 4.",
    "codeExplanation": "O‘rtacha qiymat formulasida yig‘indi albatta qavsga olinadi."
  },
  {
    "id": "ks19-q13",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Doira yuzini (`S = 3.14 * r * r`) hisoblashda o‘quvchi `Declare: Integer S` deb e’lon qildi. `r = 2` bo‘lganda qanday xatolik yuz beradi?",
    "code": "[Declare: Integer r, S]\n[Assign: r = 2]\n[Assign: S = 3.14 * r * r]\n[Output: S]",
    "options": {
      "A": "r = 2 ni ko‘paytirib bo‘lmaydi",
      "B": "S Integer bo‘lgani uchun 12.56 o‘rniga kasr qismi yo‘qolib 12 chiqadi",
      "C": "S = 12.56 aniq chiqadi",
      "D": "Dastur 3.14 ni 100 ga ko‘paytiradi"
    },
    "correctOption": "B",
    "explanation": "Doira yuzi kasr son chiqishi sababli `S` albatta `Real` ma’lumot turida e’lon qilinishi kerak.",
    "codeExplanation": "Integer kasr qismni (.56) kesib tashlaydi."
  },
  {
    "id": "ks19-q14",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "medium",
    "category": "terms",
    "text": "O‘zgaruvchiga qiymat berish (`x = a + b`) jarayonida tenglik belgisining (`=`) nomi nima?",
    "options": {
      "A": "Taqqoslash operatori",
      "B": "Sikl operatori",
      "C": "Bo‘lish operatori",
      "D": "O‘zlashtirish (Assignment) operatori"
    },
    "correctOption": "D",
    "explanation": "Assign blokidagi `=` o‘ng tomondagi hisoblangan natijani chap tomondagi o‘zgaruvchiga yuklaydi (o‘zlashtiradi)."
  },
  {
    "id": "ks19-q15",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi algoritm `v = 60` (km/soat) va `t = 3` (soat) kiritilganda bosib o‘tilgan masofani (S) qancha chiqaradi?",
    "code": "[Input: v]\n[Input: t]\n[Assign: S = v * t]\n[Output: S & \" km\"]",
    "options": {
      "A": "180 km",
      "B": "20 km",
      "C": "57 km",
      "D": "63 km"
    },
    "correctOption": "A",
    "explanation": "S = v * t = 60 * 3 = 180, Output esa \"180 km\" chiqaradi.",
    "codeExplanation": "Fizikadagi masofa formulasi S = v * t."
  },
  {
    "id": "ks19-q16",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Selsiydan Farengeytga o‘tkazish algoritmida `C = 20` kiritilsa `F` nechaga teng bo‘ladi?",
    "code": "[Input: C]\n[Assign: F = C * 9 / 5 + 32]\n[Output: F]",
    "options": {
      "A": "36",
      "B": "52",
      "C": "100",
      "D": "68"
    },
    "correctOption": "D",
    "explanation": "20 * 9 / 5 + 32 = 180 / 5 + 32 = 36 + 32 = 68.",
    "codeExplanation": "20°C aynan 68°F ga teng."
  },
  {
    "id": "ks19-q17",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Kvadratning perimetri `P = 4 * a` va yuzi `S = a * a` ni topishda o‘quvchi quyidagicha yozdi. Xato qaysi qatorda?",
    "code": "1) [Declare: Real a, P, S]\n2) [Input: a]\n3) [Assign: P = 4 + a]\n4) [Assign: S = a * a]\n5) [Output: P & \" va \" & S]",
    "options": {
      "A": "5-qatorda: & belgisi noto‘g‘ri",
      "B": "2-qatorda: Input noto‘g‘ri",
      "C": "3-qatorda: 4 + a emas, 4 * a bo‘lishi kerak",
      "D": "4-qatorda: a * a noto‘g‘ri"
    },
    "correctOption": "C",
    "explanation": "Kvadratning 4 ta teng tomoni bor, shuning uchun perimetri `4 * a` (qo‘shish emas, ko‘paytirish).",
    "codeExplanation": "a = 5 bo‘lganda 4 + 5 = 9 (xato), 4 * 5 = 20 (to‘g‘ri)."
  },
  {
    "id": "ks19-q18",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Ikki xonali sonning (masalan, 47) oxirgi raqamini (7 ni) topish uchun qaysi formula ishlatiladi?",
    "options": {
      "A": "n / 10",
      "B": "n * 10",
      "C": "n - 10",
      "D": "n % 10"
    },
    "correctOption": "D",
    "explanation": "Istalgan natural sonni 10 ga bo‘lgandagi qoldiq (`n % 10`) uning oxirgi raqamini beradi (47 % 10 = 7)."
  },
  {
    "id": "ks19-q19",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Uchburchakning asosi `a` va balandligi `h` berilganda uning yuzini (S) topuvchi to‘g‘ri Assign formulasi qaysi?",
    "options": {
      "A": "S = (a * h) / 2",
      "B": "S = 2 * (a + h)",
      "C": "S = a * h * 2",
      "D": "S = a + h / 2"
    },
    "correctOption": "A",
    "explanation": "Uchburchak yuzi asos va balandlik ko‘paytmasining yarmiga teng: S = (a * h) / 2."
  },
  {
    "id": "ks19-q20",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "medium",
    "category": "theory",
    "text": "Chiziqli algoritmda 'Nechta Output bloki bo‘lishi mumkin?' degan savolga qaysi javob to‘g‘ri?",
    "options": {
      "A": "Faqat 2 ta bo‘lishi shart",
      "B": "Faqat 1 ta bo‘lishi qat’iy majburiy",
      "C": "Istalgancha — kerakli natijalar soniga qarab 1 ta yoki bir nechta",
      "D": "Umuman Output bo‘lmasligi kerak"
    },
    "correctOption": "C",
    "explanation": "Dasturda foydalanuvchiga ko‘rsatma berish va natijalarni chiqarish uchun istalgancha Output blokidan foydalanish mumkin."
  },
  {
    "id": "ks19-q21",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Ikki xonali `n = 83` sonining raqamlari yig‘indisini topuvchi quyidagi algoritm nima chiqaradi?",
    "code": "[Declare: Integer n, onlik, birlik, yigindi]\n[Assign: n = 83]\n[Assign: onlik = n / 10]\n[Assign: birlik = n % 10]\n[Assign: yigindi = onlik + birlik]\n[Output: yigindi]",
    "options": {
      "A": "5",
      "B": "83",
      "C": "24",
      "D": "11"
    },
    "correctOption": "D",
    "explanation": "onlik = 83 / 10 = 8 (Integer bo‘lgani uchun), birlik = 83 % 10 = 3; yigindi = 8 + 3 = 11.",
    "codeExplanation": "Integer bo‘lish va Mod operatori raqamlarni ajratishda keng qo‘llaniladi."
  },
  {
    "id": "ks19-q22",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi valyuta konvertori `summa = 250000` va `kurs = 12500` bo‘lganda nechta dollar chiqaradi?",
    "code": "[Input: summa]\n[Input: kurs]\n[Assign: dollar = summa / kurs]\n[Output: dollar]",
    "options": {
      "A": "25",
      "B": "200",
      "C": "125",
      "D": "20"
    },
    "correctOption": "D",
    "explanation": "250000 / 12500 = 20.",
    "codeExplanation": "So‘mdan dollarga o‘tkazishda summa kursga bo‘linadi."
  },
  {
    "id": "ks19-q23",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "hard",
    "category": "bug_finding",
    "text": "Quyidagi Assign blokida `x + 5 = y` deb yozilgan. Flowgorithm nega xato beradi?",
    "code": "[Assign: x + 5 = y]",
    "options": {
      "A": "Assign da + belgisi ishlamaydi",
      "B": "5 sonini qo‘shib bo‘lmaydi",
      "C": "Tenglikning chap tomonida faqat bitta o‘zgaruvchi nomi turishi shart (y = x + 5)",
      "D": "y o‘zgaruvchisi nomi juda qisqa"
    },
    "correctOption": "C",
    "explanation": "O‘zlashtirishda chap tomonda faqat qabul qiluvchi o‘zgaruvchi (`y`), o‘ng tomonda esa ifoda (`x + 5`) turishi shart.",
    "codeExplanation": "To‘g‘ri yozilishi: y = x + 5."
  },
  {
    "id": "ks19-q24",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "To‘g‘ri burchakli uchburchakning katetlari `a` va `b` berilgan. Gipotenuza `c = sqrt(a^2 + b^2)` ni Flowgorithm da qaysi o‘rnatilgan funksiya bilan hisoblash mumkin?",
    "options": {
      "A": "Sqrt(a * a + b * b)",
      "B": "Random(a, b)",
      "C": "Abs(a + b)",
      "D": "Len(a + b)"
    },
    "correctOption": "A",
    "explanation": "Sqrt() (Square Root) kvadrat ildiz chiqaruvchi standart matematik funksiyadir."
  },
  {
    "id": "ks19-q25",
    "topicId": "topic-19",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "`N` ta soniya berilgan (masalan, 135 soniya). Unda nechta to‘liq daqiqa va necha soniya qolishini topish formulalari qaysi?",
    "options": {
      "A": "daqiqa = N * 60, qoldiq = N + 60",
      "B": "daqiqa = N / 60 (Integer), qoldiq = N % 60",
      "C": "daqiqa = N - 60, qoldiq = N + 60",
      "D": "daqiqa = N % 60, qoldiq = N / 60"
    },
    "correctOption": "B",
    "explanation": "135 / 60 = 2 daqiqa, 135 % 60 = 15 soniya."
  },
  {
    "id": "ks19-q26",
    "topicId": "topic-19",
    "type": "open",
    "difficulty": "easy",
    "category": "terms",
    "text": "Shartsiz va takrorlanishsiz, faqat ketma-ket bajariladigan algoritm turi qanday ataladi?",
    "acceptedAnswers": [
      "Chiziqli",
      "chiziqli",
      "Chiziqli algoritm",
      "chiziqli algoritm"
    ],
    "requiresMentorReview": false,
    "explanation": "Chiziqli algoritm — buyruqlari birin-ketin 1 marta bajariladigan eng sodda algoritm turi."
  },
  {
    "id": "ks19-q27",
    "topicId": "topic-19",
    "type": "open",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi chiziqli algoritm `a = 6` va `b = 4` da qanday son chiqaradi?",
    "code": "[Assign: P = 2 * (a + b)]\n[Output: P]",
    "acceptedAnswers": [
      "20"
    ],
    "requiresMentorReview": false,
    "explanation": "2 * (6 + 4) = 2 * 10 = 20.",
    "codeExplanation": "To‘g‘ri to‘rtburchak perimetri 20 ga teng."
  },
  {
    "id": "ks19-q28",
    "topicId": "topic-19",
    "type": "open",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Ikki son (`a` va `b`) ning o‘rta arifmetigini to‘g‘ri hisoblash uchun quyidagi ifodani qavs qo‘yib to‘g‘ri yozing.",
    "code": "Xato yozuv: a + b / 2",
    "acceptedAnswers": [
      "(a + b) / 2",
      "(a+b)/2"
    ],
    "requiresMentorReview": false,
    "explanation": "(a + b) / 2 da avval yig‘indi topilib, keyin 2 ga bo‘linadi.",
    "codeExplanation": "Qavslarsiz faqat b ikkiga bo‘linib qoladi."
  },
  {
    "id": "ks19-q29",
    "topicId": "topic-19",
    "type": "open",
    "difficulty": "medium",
    "category": "theory",
    "text": "Chiziqli algoritmga kundalik hayotdan yoki matematikadan 1 ta qisqa misol yozing.",
    "acceptedAnswers": [
      "togri tortburchak yuzi va perimetrini topish ikki son yigindisini hisoblash"
    ],
    "requiresMentorReview": true,
    "explanation": "Masalan: ikki sonning yig‘indisini topish, to‘g‘ri to‘rtburchak yuzini (S = a * b) yoki o‘rtacha bahoni hisoblash chiziqli algoritmlardir."
  },
  {
    "id": "ks19-q30",
    "topicId": "topic-19",
    "type": "open",
    "difficulty": "hard",
    "category": "practical",
    "text": "Ikki xonali `n` sonining oxirgi raqamini (birlar xonasini) topuvchi qisqa ifodani yozing (masalan: n ... 10).",
    "acceptedAnswers": [
      "n % 10",
      "n%10",
      "n mod 10",
      "n Mod 10"
    ],
    "requiresMentorReview": false,
    "explanation": "n % 10 sonni 10 ga bo‘lgandagi qoldiqni, ya’ni oxirgi raqamini beradi."
  },
  {
    "id": "ks20-q1",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Tarmoqlanuvchi algoritm chiziqli algoritmdan nimasi bilan farq qiladi?",
    "options": {
      "A": "Output bloki ishlatilmaydi",
      "B": "Shart tekshiriladi va natijaga qarab turli yo‘llardan biri bajariladi",
      "C": "Faqat 1 ta o‘zgaruvchi ishlatiladi",
      "D": "Hech qanday shart tekshirilmaydi"
    },
    "correctOption": "B",
    "explanation": "Tarmoqlanuvchi algoritmda Decision (If) bloki shartni tekshirib, True yoki False tarmog‘ini bajaradi."
  },
  {
    "id": "ks20-q2",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Taqqoslash operatorlari ichida 'teng emas' degan ma’noni qaysi belgi bildiradi?",
    "options": {
      "A": "==",
      "B": "<=",
      "C": ">=",
      "D": "!="
    },
    "correctOption": "D",
    "explanation": "`!=` (teng emas), `==` (teng), `>` (katta), `<` (kichik), `>=` (katta yoki teng), `<=` (kichik yoki teng)."
  },
  {
    "id": "ks20-q3",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Flowgorithm da ikki qiymatning o‘zaro tengligini tekshirish uchun qaysi operator ishlatiladi?",
    "options": {
      "A": "!=",
      "B": "||",
      "C": "&&",
      "D": "=="
    },
    "correctOption": "D",
    "explanation": "`==` ikki qiymat teng ekanligini tekshirib True yoki False qaytaradi."
  },
  {
    "id": "ks20-q4",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Sonning musbat ekanligini tekshiruvchi shart qaysi?",
    "options": {
      "A": "n < 0",
      "B": "n == 0",
      "C": "n > 0",
      "D": "n != 1"
    },
    "correctOption": "C",
    "explanation": "0 dan katta barcha sonlar (n > 0) musbat, 0 dan kichiklar (n < 0) manfiy hisoblanadi."
  },
  {
    "id": "ks20-q5",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Butun `n` sonining JUFT ekanligini tekshirish sharti qaysi?",
    "options": {
      "A": "n / 2 == 0",
      "B": "n % 2 == 0",
      "C": "n % 2 == 1",
      "D": "n > 2"
    },
    "correctOption": "B",
    "explanation": "Juft sonlar 2 ga qoldiqsiz bo‘linadi, ya’ni `n % 2 == 0`."
  },
  {
    "id": "ks20-q6",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Mantiqiy `AND` (VA) operatori qachon `True` (Rost) qaytaradi?",
    "options": {
      "A": "Ikkala shart ham False bo‘lganda",
      "B": "Faqat bitta shart False bo‘lganda",
      "C": "Hech qachon True qaytarmaydi",
      "D": "Faqat ikkala shart ham bir vaqtda True bo‘lganda"
    },
    "correctOption": "D",
    "explanation": "AND (&&) operatorida natija rost bo‘lishi uchun barcha shartlar rost bo‘lishi shart."
  },
  {
    "id": "ks20-q7",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Mantiqiy `OR` (YOKI) operatori qachon `True` (Rost) qaytaradi?",
    "options": {
      "A": "Faqat ikkala shart ham False bo‘lganda",
      "B": "Hech qachon True qaytarmaydi",
      "C": "Faqat sonlar manfiy bo‘lganda",
      "D": "Shartlardan kamida bittasi True bo‘lganda"
    },
    "correctOption": "D",
    "explanation": "OR (||) da ikki shartdan biri yoki ikkalasi rost bo‘lsa natija True bo‘ladi; faqat ikkalasi yolg‘on bo‘lsa False."
  },
  {
    "id": "ks20-q8",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "easy",
    "category": "practical",
    "text": "Imtihondan o‘tish uchun ball kamida 18 bo‘lishi kerak. Buni tekshiruvchi shart qaysi?",
    "options": {
      "A": "ball == 18",
      "B": "ball < 18",
      "C": "ball >= 18",
      "D": "ball > 18"
    },
    "correctOption": "C",
    "explanation": "'Kamida 18' degani 18 ham kiradi, shuning uchun `ball >= 18` to‘g‘ri; `ball > 18` da 18 olgan o‘quvchi o‘tmay qolardi."
  },
  {
    "id": "ks20-q9",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi tarmoqlanuvchi algoritmga `n = 9` kiritilsa, ekranga nima chiqadi?",
    "code": "[Input: n]\n[If: n % 2 == 0]\n  True  -> [Output: \"Juft\"]\n  False -> [Output: \"Toq\"]",
    "options": {
      "A": "Hech narsa",
      "B": "Toq",
      "C": "9",
      "D": "Juft"
    },
    "correctOption": "B",
    "explanation": "9 % 2 = 1. 1 == 0 sharti yolg‘on (False), shuning uchun \"Toq\" chiqadi.",
    "codeExplanation": "Juft sonlar uchun qoldiq 0, toq sonlar uchun 1 chiqadi."
  },
  {
    "id": "ks20-q10",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi kod `a = 12`, `b = 15` kiritilganda qaysi natijani chiqaradi?",
    "code": "[If: a > b]\n  True  -> [Output: a]\n  False -> [Output: b]",
    "options": {
      "A": "27",
      "B": "3",
      "C": "12",
      "D": "15"
    },
    "correctOption": "D",
    "explanation": "12 > 15 sharti False, shuning uchun b (15) chiqadi. Bu algoritm ikki sondan kattasini topadi.",
    "codeExplanation": "Kichigini topish uchun `a < b` sharti qo‘yiladi."
  },
  {
    "id": "ks20-q11",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi mantiqiy ifodaning natijasi nima bo‘ladi (`x = 7`)?",
    "code": "(x > 5) AND (x < 10)",
    "options": {
      "A": "True",
      "B": "False",
      "C": "7",
      "D": "15"
    },
    "correctOption": "A",
    "explanation": "7 > 5 (True) AND 7 < 10 (True) -> True.",
    "codeExplanation": "Bu ifoda x ning 5 va 10 oralig‘ida ekanligini tekshiradi."
  },
  {
    "id": "ks20-q12",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi sonning musbat, manfiy yoki nol ekanligini tekshirmoqchi bo‘ldi. `n = 0` kiritilganda quyidagi sxema nima xato chiqaradi?",
    "code": "[If: n > 0]\n  True  -> [Output: \"Musbat\"]\n  False -> [Output: \"Manfiy\"]",
    "options": {
      "A": "Dastur 0 ni qabul qilmaydi",
      "B": "0 kiritilganda \"Musbat\" chiqaradi",
      "C": "0 kiritilganda \"Manfiy\" deb xato chiqaradi (nol uchun yana bitta If kerak)",
      "D": "Hech qanday xato yo‘q"
    },
    "correctOption": "C",
    "explanation": "0 na musbat, na manfiy! False tarmog‘ida yana `[If: n < 0]` qo‘yib, True da \"Manfiy\", False da \"Nol\" chiqarish kerak.",
    "codeExplanation": "3 ta holatni ajratish uchun ichma-ich (nested) 2 ta If bloki ishlatiladi."
  },
  {
    "id": "ks20-q13",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi `x` ning 1 dan 10 gacha oraliqda ekanligini tekshirish uchun quyidagi shartni yozdi. `x = 50` kiritilganda ham nega True chiqmoqda?",
    "code": "[If: (x >= 1) OR (x <= 10)]",
    "options": {
      "A": "1 va 10 o‘rnini almashtirish kerak",
      "B": "OR operatori Flowgorithm da ishlamaydi",
      "C": "OR o‘rniga AND ishlatilishi kerak edi (50 >= 1 True bo‘lgani uchun OR True berdi)",
      "D": "x Integer bo‘lishi mumkin emas"
    },
    "correctOption": "C",
    "explanation": "Oraliqqa tegishlilikni tekshirishda ikkala chegara ham bajarilishi shart: `(x >= 1) AND (x <= 10)`.",
    "codeExplanation": "OR da 50 >= 1 rost bo‘lgani uchun ikkinchi shart yolg‘on bo‘lsa ham natija True chiqadi."
  },
  {
    "id": "ks20-q14",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "medium",
    "category": "terms",
    "text": "Mantiqiy `NOT` (EMAS / inkor) operatori `NOT (5 > 3)` ifodasida qanday natija qaytaradi?",
    "options": {
      "A": "False",
      "B": "True",
      "C": "5",
      "D": "3"
    },
    "correctOption": "A",
    "explanation": "5 > 3 qiymati True, NOT esa uni teskarisiga — False ga aylantiradi."
  },
  {
    "id": "ks20-q15",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi baholash tizimiga `ball = 85` kiritilsa, qaysi baho chiqadi?",
    "code": "[If: ball >= 90] -> \"5 (A'lo)\"\nElse [If: ball >= 75] -> \"4 (Yaxshi)\"\nElse [If: ball >= 60] -> \"3 (Qoniqarli)\"\nElse -> \"2 (Qoniqarsiz)\"",
    "options": {
      "A": "2 (Qoniqarsiz)",
      "B": "4 (Yaxshi)",
      "C": "3 (Qoniqarli)",
      "D": "5 (A'lo)"
    },
    "correctOption": "B",
    "explanation": "85 >= 90 (False), keyingi shart 85 >= 75 (True) -> \"4 (Yaxshi)\" chiqadi.",
    "codeExplanation": "Ichma-ich If/Else tizimi baholash shkalalarida keng qo‘llaniladi."
  },
  {
    "id": "ks20-q16",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi ifoda `a = 4`, `b = 10` bo‘lganda qanday qiymat qaytaradi?",
    "code": "(a == 5) OR (b >= 10)",
    "options": {
      "A": "10",
      "B": "4",
      "C": "True",
      "D": "False"
    },
    "correctOption": "C",
    "explanation": "4 == 5 (False), lekin 10 >= 10 (True). False OR True -> True.",
    "codeExplanation": "OR operatorida bitta True kifoya."
  },
  {
    "id": "ks20-q17",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Login va parolni tekshirishda o‘quvchi quyidagi shartni yozdi. Qaysi jiddiy xavfsizlik xatosi bor?",
    "code": "[If: (login == \"admin\") OR (parol == \"1234\")]\n  True -> [Output: \"Xush kelibsiz!\"]",
    "options": {
      "A": "OR o‘rniga AND bo‘lishi shart (aks holda parol xato bo‘lsa ham kirib ketadi)",
      "B": "Hech qanday xato yo‘q",
      "C": "Output da matn yozib bo‘lmaydi",
      "D": "login ni tekshirish shart emas"
    },
    "correctOption": "A",
    "explanation": "Tizimga kirishda ham login, ham parol bir vaqtda to‘g‘ri bo‘lishi shart: `(login == \"admin\") AND (parol == \"1234\")`.",
    "codeExplanation": "OR qo‘yilsa faqat loginni bilgan begona odam istalgan parol bilan kirib oladi!"
  },
  {
    "id": "ks20-q18",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Sonning ham 3 ga, ham 5 ga qoldiqsiz bo‘linishini tekshiruvchi shart qaysi?",
    "options": {
      "A": "n == 35",
      "B": "n % 8 == 0",
      "C": "(n % 3 == 0) AND (n % 5 == 0)",
      "D": "(n % 3 == 0) OR (n % 5 == 0)"
    },
    "correctOption": "C",
    "explanation": "Ikkala shart ham bir vaqtda bajarilishi uchun AND operatori qo‘llaniladi (masalan, 15, 30, 45)."
  },
  {
    "id": "ks20-q19",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Tarmoqlanishning 'To‘liq' va 'To‘liqsiz' turlari o‘rtasidagi farq nimada?",
    "options": {
      "A": "To‘liqda ham True, ham False tarmog‘ida amal bor; to‘liqsizda faqat bittasida",
      "B": "To‘liqsizda Romb bloki bo‘lmaydi",
      "C": "To‘liqda 5 ta tarmoq bo‘ladi",
      "D": "Farqi yo‘q"
    },
    "correctOption": "A",
    "explanation": "To‘liqsiz tarmoqlanishda (faqat If, Else bo‘sh) shart yolg‘on bo‘lsa hech narsa bajarilmay keyingi blokga o‘tiladi."
  },
  {
    "id": "ks20-q20",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "medium",
    "category": "theory",
    "text": "Agar `x = -7` bo‘lsa, uning modulini (musbat qiymatini: 7) topuvchi tarmoqlanish qanday ishlaydi?",
    "options": {
      "A": "Agar x == 0 bo‘lsa, x = 7",
      "B": "x = x + 7",
      "C": "Agar x > 0 bo‘lsa, x = -x",
      "D": "Agar x < 0 bo‘lsa, x = -x (yoki x = x * -1)"
    },
    "correctOption": "D",
    "explanation": "Manfiy sonning ishorasini minusga ko‘paytirib o‘zgartirsak, uning moduli hosil bo‘ladi: -(-7) = 7."
  },
  {
    "id": "ks20-q21",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Uchta `a=7, b=12, c=9` sonidan eng kattasini topuvchi algoritm oxirida `max` nechaga teng bo‘ladi?",
    "code": "[Assign: max = a]\n[If: b > max] -> [Assign: max = b]\n[If: c > max] -> [Assign: max = c]\n[Output: max]",
    "options": {
      "A": "7",
      "B": "12",
      "C": "9",
      "D": "28"
    },
    "correctOption": "B",
    "explanation": "max = 7 -> 12 > 7 (True) -> max = 12 -> 9 > 12 (False) -> max = 12 qoladi.",
    "codeExplanation": "Bu usul istalgancha sondan eng kattasini topishning eng toza algoritmidir."
  },
  {
    "id": "ks20-q22",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi murakkab shart `yosh = 16`, `ruxsat = true` bo‘lganda nima qaytaradi?",
    "code": "(yosh >= 18) OR ((yosh >= 14) AND (ruxsat == true))",
    "options": {
      "A": "True",
      "B": "16",
      "C": "False",
      "D": "Xato beradi"
    },
    "correctOption": "A",
    "explanation": "16 >= 18 (False), lekin (16 >= 14 True AND ruxsat True) -> True. False OR True = True.",
    "codeExplanation": "18 yoshdan kichik bo‘lsa-da, 14+ yosh va ota-ona ruxsati borligi sababli o‘tadi."
  },
  {
    "id": "ks20-q23",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "hard",
    "category": "bug_finding",
    "text": "Quyidagi baholash shkalasida `ball = 95` kiritilsa, nega \"5\" emas \"3\" chiqib qoldi?",
    "code": "[If: ball >= 60] -> Output \"3\"\nElse [If: ball >= 75] -> Output \"4\"\nElse [If: ball >= 90] -> Output \"5\"",
    "options": {
      "A": "Else bloki ishlamaydi",
      "B": "Shartlar noto‘g‘ri tartibda: 95 >= 60 darhol True bo‘lib qolganlarga o‘tmadi",
      "C": "ball Real turida bo‘lishi kerak",
      "D": "95 soni 90 dan kichik"
    },
    "correctOption": "B",
    "explanation": "Chegaralarni eng kattasidan (`>= 90`) eng kichigiga (`>= 60`) qarab tekshirish shart, aks holda `>= 60` barcha yuqori ballarni ushlab qoladi.",
    "codeExplanation": "If/Else zanjirida birinchi True bo‘lgan shart bajariladi va qolganlari tekshirilmaydi."
  },
  {
    "id": "ks20-q24",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Kabisa yilini (Leap year, masalan 2024) tekshirishning to‘g‘ri mantiqiy sharti qaysi?",
    "options": {
      "A": "yil % 10 == 0",
      "B": "yil > 2000",
      "C": "yil % 2 == 0",
      "D": "(yil % 400 == 0) OR ((yil % 4 == 0) AND (yil % 100 != 0))"
    },
    "correctOption": "D",
    "explanation": "Yil 400 ga bo‘linsa YOKI (4 ga bo‘linib 100 ga bo‘linmasa) kabisa yili hisoblanadi."
  },
  {
    "id": "ks20-q25",
    "topicId": "topic-20",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Uchta musbat `a, b, c` kesmadan uchburchak yasash mumkinligini tekshiruvchi shart qaysi?",
    "options": {
      "A": "(a + b > c) AND (a + c > b) AND (b + c > a)",
      "B": "(a + b > c) OR (a + c > b)",
      "C": "a == b AND b == c",
      "D": "a * b > c"
    },
    "correctOption": "A",
    "explanation": "Uchburchak tengsizligiga ko‘ra, istalgan ikki tomon yig‘indisi uchinchi tomondan katta bo‘lishi shart."
  },
  {
    "id": "ks20-q26",
    "topicId": "topic-20",
    "type": "open",
    "difficulty": "easy",
    "category": "terms",
    "text": "Ikkala shart ham rost bo‘lgandagina True qaytaradigan mantiqiy operator nomini inglizcha yozing.",
    "acceptedAnswers": [
      "AND",
      "and",
      "&&"
    ],
    "requiresMentorReview": false,
    "explanation": "AND (&&) operatori faqat barcha shartlar rost bo‘lganda True qaytaradi."
  },
  {
    "id": "ks20-q27",
    "topicId": "topic-20",
    "type": "open",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi shart `n = 14` uchun qanday mantiqiy qiymat (True yoki False) qaytaradi?",
    "code": "(n % 2 == 0) AND (n > 10)",
    "acceptedAnswers": [
      "True",
      "true"
    ],
    "requiresMentorReview": false,
    "explanation": "14 juft (True) va 14 > 10 (True) -> True.",
    "codeExplanation": "Ikkala shart ham bajarildi."
  },
  {
    "id": "ks20-q28",
    "topicId": "topic-20",
    "type": "open",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Ikki qiymatning 'teng emas' ekanligini tekshiruvchi 2 belgili taqqoslash operatorini yozing.",
    "code": "If: b ___ 0   (nolga teng emas)",
    "acceptedAnswers": [
      "!="
    ],
    "requiresMentorReview": false,
    "explanation": "`!=` belgisi 'teng emas' taqqoslash operatoridir.",
    "codeExplanation": "Nolga bo‘lishdan himoyalanishda `b != 0` ko‘p ishlatiladi."
  },
  {
    "id": "ks20-q29",
    "topicId": "topic-20",
    "type": "open",
    "difficulty": "medium",
    "category": "theory",
    "text": "AND va OR mantiqiy operatorlari o‘rtasidagi farqni qisqacha tushuntiring.",
    "acceptedAnswers": [
      "and ikkala shart rost bolsa true or kamida bittasi rost bolsa true"
    ],
    "requiresMentorReview": true,
    "explanation": "AND faqat barcha shartlar rost bo‘lganda True qaytaradi; OR esa shartlardan kamida bittasi rost bo‘lsa True qaytaradi."
  },
  {
    "id": "ks20-q30",
    "topicId": "topic-20",
    "type": "open",
    "difficulty": "hard",
    "category": "practical",
    "text": "Butun `n` sonining TOQ ekanligini tekshiruvchi shartni yozing (masalan: n % 2 == ...).",
    "acceptedAnswers": [
      "n % 2 == 1",
      "n%2==1",
      "n % 2 != 0",
      "n%2!=0"
    ],
    "requiresMentorReview": false,
    "explanation": "Toq son 2 ga bo‘linganda 1 qoldiq beradi (`n % 2 == 1` yoki `n % 2 != 0`)."
  },
  {
    "id": "ks21-q1",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Takrorlanuvchi algoritm (sikl) dasturlashda asosan nima uchun ishlatiladi?",
    "options": {
      "A": "Dasturni darhol to‘xtatib yopish uchun",
      "B": "Faqat 1 ta o‘zgaruvchini o‘chirish uchun",
      "C": "Bir xil yoki o‘xshash amallarni bir necha marta avtomatik qaytarish uchun",
      "D": "Fayl kengaytmasini o‘zgartirish uchun"
    },
    "correctOption": "C",
    "explanation": "Sikl (Loop) bir xil blokni 10, 100 yoki N marta qisqa va toza ko‘rinishda takrorlash imkonini beradi."
  },
  {
    "id": "ks21-q2",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Flowgorithm da nechta asosiy sikl bloki mavjud?",
    "options": {
      "A": "Faqat 1 ta: Input",
      "B": "Faqat 1 ta: If",
      "C": "Sikl bloki mavjud emas",
      "D": "3 ta: For, While va Do"
    },
    "correctOption": "D",
    "explanation": "Flowgorithm da For (sanoqli), While (oldin shartli) va Do (keyin shartli) sikl bloklari mavjud."
  },
  {
    "id": "ks21-q3",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Takrorlanishlar soni oldindan aniq ma’lum bo‘lganda (masalan, 1 dan 10 gacha) qaysi sikl eng qulay?",
    "options": {
      "A": "Declare bloki",
      "B": "Comment bloki",
      "C": "For sikli",
      "D": "If bloki"
    },
    "correctOption": "C",
    "explanation": "For sikli boshlang‘ich qiymat, yakuniy qiymat va qadamni (Step) bitta blokda qulay sozlash imkonini beradi."
  },
  {
    "id": "ks21-q4",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Takrorlanishlar soni oldindan noma’lum bo‘lib, ma’lum bir shart rost bo‘lib turguncha ishlaydigan sikl qaysi?",
    "options": {
      "A": "While sikli",
      "B": "End bloki",
      "C": "Assign bloki",
      "D": "Output bloki"
    },
    "correctOption": "A",
    "explanation": "While sikli har bir qadamdan oldin shartni tekshiradi va shart True bo‘lsa sikl tanasini bajarishda davom etadi."
  },
  {
    "id": "ks21-q5",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Siklning bitta marta aylanib chiqishi dasturlashda qanday ataladi?",
    "options": {
      "A": "Arxiv",
      "B": "Konstanta",
      "C": "Sintaksis",
      "D": "Iteratsiya (qadam)"
    },
    "correctOption": "D",
    "explanation": "Har bir takrorlanish qadami 'iteratsiya' deb ataladi; masalan, 1 dan 5 gacha siklda 5 ta iteratsiya bor."
  },
  {
    "id": "ks21-q6",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Siklda takrorlanishlar sonini sanab boruvchi o‘zgaruvchi (masalan, `i`) nima deb ataladi?",
    "options": {
      "A": "Hisoblagich (Counter)",
      "B": "Brauzer",
      "C": "Kesh",
      "D": "Protokol"
    },
    "correctOption": "A",
    "explanation": "Hisoblagich (odatda i, j, k) har iteratsiyada qadamga (masalan, +1) o‘zgarib boradi."
  },
  {
    "id": "ks21-q7",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Yig‘indi hisoblovchi sikldan oldin yig‘indi o‘zgaruvchisi (`s`) ga qanday boshlang‘ich qiymat beriladi?",
    "options": {
      "A": "s = -1",
      "B": "s = 0",
      "C": "s = 1",
      "D": "s = 100"
    },
    "correctOption": "B",
    "explanation": "Qo‘shishning neytral elementi 0 bo‘lgani uchun yig‘indi hisoblashda `s = 0` dan boshlanadi."
  },
  {
    "id": "ks21-q8",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "easy",
    "category": "practical",
    "text": "Ko‘paytma (masalan, 1*2*3*...*N faktorial) hisoblovchi sikldan oldin `p` o‘zgaruvchisiga qaysi boshlang‘ich qiymat berilishi shart?",
    "options": {
      "A": "p = 10",
      "B": "p = -5",
      "C": "p = 0",
      "D": "p = 1"
    },
    "correctOption": "D",
    "explanation": "Agar p = 0 qo‘yilsa, 0 ga ko‘paytirilgan barcha sonlar 0 bo‘lib qoladi; shuning uchun ko‘paytmada `p = 1` olinadi."
  },
  {
    "id": "ks21-q9",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi For sikli ekranga nechta son chiqaradi?",
    "code": "[For: i = 1 to 5, step 1]\n   [Output: i]",
    "options": {
      "A": "6 ta (0, 1, 2, 3, 4, 5)",
      "B": "4 ta (1, 2, 3, 4)",
      "C": "1 ta (5)",
      "D": "5 ta (1, 2, 3, 4, 5)"
    },
    "correctOption": "D",
    "explanation": "Flowgorithm For sikli 1 dan 5 gacha (5 ham kiradi) 1 qadam bilan yuradi: 1, 2, 3, 4, 5 (jami 5 marta).",
    "codeExplanation": "Step 1 har iteratsiyada i ni 1 ga oshiradi."
  },
  {
    "id": "ks21-q10",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi sikl natijasida `s` ning yakuniy qiymati nechaga teng bo‘ladi?",
    "code": "[Assign: s = 0]\n[For: i = 1 to 4, step 1]\n   [Assign: s = s + i]\n[Output: s]",
    "options": {
      "A": "4",
      "B": "10",
      "C": "15",
      "D": "6"
    },
    "correctOption": "B",
    "explanation": "s = 0 + 1 + 2 + 3 + 4 = 10.",
    "codeExplanation": "Bu 1 dan 4 gacha sonlar yig‘indisini topuvchi sikl."
  },
  {
    "id": "ks21-q11",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi For sikli qaysi sonlarni ekranga chiqaradi?",
    "code": "[For: i = 2 to 10, step 2]\n   [Output: i]",
    "options": {
      "A": "10, 8, 6, 4, 2",
      "B": "1, 3, 5, 7, 9",
      "C": "2, 4, 6, 8, 10",
      "D": "2, 3, 4, 5, 6, 7, 8, 9, 10"
    },
    "correctOption": "C",
    "explanation": "i = 2 dan boshlanib, har safar step 2 ga oshib 10 gacha boradi: 2, 4, 6, 8, 10.",
    "codeExplanation": "Step = 2 juft sonlarni tez chiqarish imkonini beradi."
  },
  {
    "id": "ks21-q12",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi While siklida qanday jiddiy xato mavjud?",
    "code": "[Assign: i = 1]\n[While: i <= 5]\n   [Output: i]\n   # i ni oshirish esdan chiqqan!",
    "options": {
      "A": "i o‘zgarmagani uchun cheksiz sikl (Infinite Loop) yuzaga keladi",
      "B": "i = 5 bo‘lib to‘xtaydi",
      "C": "Ekranga 1 dan 5 gacha to‘g‘ri chiqadi",
      "D": "Sikl umuman 1 marta ham ishlamaydi"
    },
    "correctOption": "A",
    "explanation": "While sikli ichida hisoblagichni o‘zgartiruvchi `Assign: i = i + 1` yozilmasa, `1 <= 5` sharti abadiy True bo‘lib qoladi.",
    "codeExplanation": "While siklida shartga ta’sir qiluvchi o‘zgaruvchi albatta yangilanishi shart."
  },
  {
    "id": "ks21-q13",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "1 dan 5 gacha sonlar ko‘paytmasini (5! = 120) topishda o‘quvchi `p = 0` deb boshladi. Natija nega 0 chiqdi?",
    "code": "[Assign: p = 0]\n[For: i = 1 to 5, step 1]\n   [Assign: p = p * i]\n[Output: p]",
    "options": {
      "A": "For sikli 5 gacha bormaydi",
      "B": "p = 0 dan boshlangani uchun barcha ko‘paytmalar 0 bo‘lib qoldi (p = 1 kerak)",
      "C": "Ko‘paytirishda * o‘rniga + kerak edi",
      "D": "Output bloki sikl ichida bo‘lishi kerak edi"
    },
    "correctOption": "B",
    "explanation": "0 * 1 * 2 * 3 * 4 * 5 = 0. Ko‘paytma uchun boshlang‘ich qiymat har doim `p = 1` bo‘lishi kerak.",
    "codeExplanation": "p = 1 qilinsa: 1*1*2*3*4*5 = 120 to‘g‘ri chiqadi."
  },
  {
    "id": "ks21-q14",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "medium",
    "category": "terms",
    "text": "While sikli va Do (Do-While) sikli o‘rtasidagi asosiy farq nimada?",
    "options": {
      "A": "While sikli hech qachon shart tekshirmaydi",
      "B": "Do sikli faqat 10 marta ishlaydi",
      "C": "Farqi yo‘q, ikkalasi mutlaqo bir xil",
      "D": "While avval shartni tekshiradi, Do esa tanani kamida 1 marta bajarib keyin tekshiradi"
    },
    "correctOption": "D",
    "explanation": "Shart boshidanoq False bo‘lsa, While 0 marta ishlaydi, Do sikli esa kamida 1 marta bajariladi."
  },
  {
    "id": "ks21-q15",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi teskari sanovchi sikl qaysi ketma-ketlikni chiqaradi?",
    "code": "[For: i = 5 to 1, step -1 (Decreasing)]\n   [Output: i]",
    "options": {
      "A": "5, 3, 1",
      "B": "0, -1, -2",
      "C": "5, 4, 3, 2, 1",
      "D": "1, 2, 3, 4, 5"
    },
    "correctOption": "C",
    "explanation": "Flowgorithm For blokida 'Decreasing' (kamayish) va step 1 tanlanganda 5 dan 1 gacha teskari sanaydi.",
    "codeExplanation": "Start=5, End=1, Direction=Decreasing."
  },
  {
    "id": "ks21-q16",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi While sikli necha marta bajariladi?",
    "code": "[Assign: k = 10]\n[While: k < 5]\n   [Output: k]\n   [Assign: k = k + 1]",
    "options": {
      "A": "10 marta",
      "B": "0 marta (boshidanoq 10 < 5 yolg‘on)",
      "C": "5 marta",
      "D": "Cheksiz marta"
    },
    "correctOption": "B",
    "explanation": "While avval shartni tekshiradi: 10 < 5 darhol False bo‘lgani uchun sikl tanasi biror marta ham bajarilmaydi.",
    "codeExplanation": "Bu While siklining oldin shartli xususiyatidir."
  },
  {
    "id": "ks21-q17",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi 1 dan 5 gacha sonlar yig‘indisini faqat OXIRIDA 1 marta chiqarmoqchi edi, lekin `Output: s` ni For siklining ICHIGA qo‘ydi. Nima bo‘ladi?",
    "code": "[Assign: s = 0]\n[For: i = 1 to 5]\n   [Assign: s = s + i]\n   [Output: s]   <-- sikl ichida!",
    "options": {
      "A": "Hech narsa chiqmaydi",
      "B": "Faqat 15 chiqadi",
      "C": "Dastur xato beradi",
      "D": "Ekranga har qadamda oraliq yig‘indilar (1, 3, 6, 10, 15) 5 marta chiqadi"
    },
    "correctOption": "D",
    "explanation": "Yakuniy yig‘indini faqat 1 marta ko‘rsatish uchun `Output: s` bloki siklning tashqarisiga (pastiga) qo‘yilishi kerak.",
    "codeExplanation": "Sikl ichidagi barcha bloklar har iteratsiyada qayta bajariladi."
  },
  {
    "id": "ks21-q18",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Foydalanuvchi to‘g‘ri parolni kiritmaguncha qayta-qayta parol so‘rab turuvchi dastur uchun qaysi sikl eng mos?",
    "options": {
      "A": "While (yoki Do) sikli",
      "B": "Comment bloki",
      "C": "Faqat bitta Assign bloki",
      "D": "Chiziqli algoritm"
    },
    "correctOption": "A",
    "explanation": "Foydalanuvchi necha urinishda to‘g‘ri parol kiritishi oldindan noma’lum bo‘lgani uchun While/Do sikli (`parol != \"1234\"`) ishlatiladi."
  },
  {
    "id": "ks21-q19",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Karra jadvalidan 7 ning karrasini (7x1=7 dan 7x10=70 gacha) chiqarish uchun For sikli qanday sozlanadi?",
    "options": {
      "A": "i = 10 to 100, ichida Output: i",
      "B": "i = 1 to 7, ichida Output: i + 7",
      "C": "Sikl ishlatmasdan faqat 1 ta Input",
      "D": "i = 1 to 10, ichida Output: 7 * i"
    },
    "correctOption": "D",
    "explanation": "i = 1 dan 10 gacha aylanib, har qadamda `7 * i` ni chiqarish 7 karra jadvalini hosil qiladi."
  },
  {
    "id": "ks21-q20",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "medium",
    "category": "theory",
    "text": "Sikl ichida yana boshqa sikl joylashishi (masalan, soat va daqiqalar yoki to‘liq karra jadvali uchun) nima deb ataladi?",
    "options": {
      "A": "Ichma-ich sikl (Nested Loop)",
      "B": "Yolg‘on sikl",
      "C": "Chiziqli sikl",
      "D": "Bo‘sh sikl"
    },
    "correctOption": "A",
    "explanation": "Ichma-ich siklda tashqi siklning har bir qadami uchun ichki sikl to‘liq aylanib chiqadi."
  },
  {
    "id": "ks21-q21",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi algoritm `N = 6` uchun ekranga qanday son chiqaradi?",
    "code": "[Assign: s = 0]\n[For: i = 1 to 6, step 1]\n   [If: i % 2 == 0]\n      [Assign: s = s + i]\n[Output: s]",
    "options": {
      "A": "9",
      "B": "12",
      "C": "21",
      "D": "6"
    },
    "correctOption": "B",
    "explanation": "1 dan 6 gacha juft sonlar: 2, 4, 6. Ularning yig‘indisi: 2 + 4 + 6 = 12.",
    "codeExplanation": "Sikl va If sharti birgalikda faqat kerakli sonlarni tanlab qo‘shadi."
  },
  {
    "id": "ks21-q22",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi While sikli oxirida `sanoq` o‘zgaruvchisi nechaga teng bo‘ladi?",
    "code": "[Assign: n = 3456]\n[Assign: sanoq = 0]\n[While: n > 0]\n   [Assign: n = n / 10]   (Integer)\n   [Assign: sanoq = sanoq + 1]\n[Output: sanoq]",
    "options": {
      "A": "18",
      "B": "3",
      "C": "4",
      "D": "3456"
    },
    "correctOption": "C",
    "explanation": "n: 3456 -> 345 -> 34 -> 3 -> 0 (jami 4 marta 10 ga bo‘lindi). Bu algoritm sonning raqamlari sonini topadi!",
    "codeExplanation": "Har bir 10 ga butun bo‘lish sonning oxirgi raqamini olib tashlaydi."
  },
  {
    "id": "ks21-q23",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "hard",
    "category": "bug_finding",
    "text": "Quyidagi ichma-ich siklda `Output: \"*\"` jami necha marta bajariladi?",
    "code": "[For: i = 1 to 3]\n   [For: j = 1 to 4]\n      [Output: \"*\"]",
    "options": {
      "A": "7 marta (3 + 4)",
      "B": "3 marta",
      "C": "12 marta (3 * 4)",
      "D": "4 marta"
    },
    "correctOption": "C",
    "explanation": "Tashqi sikl 3 marta, har safar ichki sikl 4 marta aylanadi: 3 * 4 = 12 marta.",
    "codeExplanation": "Ichma-ich sikllar jadval va matritsalar bilan ishlashda qo‘llaniladi."
  },
  {
    "id": "ks21-q24",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "1 dan N gacha sonlar ichidan faqat 5 ga bo‘linadiganlarning SONINI sanash uchun sikl ichida qanday o‘zgaruvchi ishlatiladi?",
    "options": {
      "A": "sanoq = sanoq + 1 (shart i % 5 == 0 bajarilganda)",
      "B": "sanoq = sanoq * i",
      "C": "sanoq = i - 5",
      "D": "sanoq = 5"
    },
    "correctOption": "A",
    "explanation": "Shartga mos kelgan har bir element topilganda hisoblagich `sanoq = sanoq + 1` qilib oshiriladi."
  },
  {
    "id": "ks21-q25",
    "topicId": "topic-21",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "Foydalanuvchi 0 kiritmaguncha barcha kiritilgan sonlarni qo‘shib boruvchi dasturda 0 soni qanday rol o‘ynaydi?",
    "options": {
      "A": "Sintaksis xatosi",
      "B": "Siklni to‘xtatuvchi signal qiymati (Sentinel value)",
      "C": "Fayl kengaytmasi",
      "D": "Sikl qadami (Step)"
    },
    "correctOption": "B",
    "explanation": "Sentinel value (masalan, 0 yoki -1) foydalanuvchi ma’lumot kiritishni tugatganini bildirish uchun ishlatiladi."
  },
  {
    "id": "ks21-q26",
    "topicId": "topic-21",
    "type": "open",
    "difficulty": "easy",
    "category": "terms",
    "text": "Takrorlanishlar soni oldindan ma’lum bo‘lganda ishlatiladigan 3 harfli sikl nomini inglizcha yozing.",
    "acceptedAnswers": [
      "For",
      "for",
      "FOR"
    ],
    "requiresMentorReview": false,
    "explanation": "For sikli aniq oraliq (masalan, 1 dan N gacha) bo‘yicha takrorlash uchun eng qulay sikldir."
  },
  {
    "id": "ks21-q27",
    "topicId": "topic-21",
    "type": "open",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi sikl natijasida `p` (4 faktorial = 4!) nechaga teng bo‘ladi? Faqat sonni yozing.",
    "code": "[Assign: p = 1]\n[For: i = 1 to 4, step 1]\n   [Assign: p = p * i]\n[Output: p]",
    "acceptedAnswers": [
      "24"
    ],
    "requiresMentorReview": false,
    "explanation": "1 * 2 * 3 * 4 = 24.",
    "codeExplanation": "4! = 24."
  },
  {
    "id": "ks21-q28",
    "topicId": "topic-21",
    "type": "open",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "While siklida shart hech qachon False bo‘lmay, dastur to‘xtamasdan aylanib qolishi nima deb ataladi? (2 so‘z: ... sikl)",
    "code": "i = 1; While i > 0: i = i + 1",
    "acceptedAnswers": [
      "Cheksiz sikl",
      "cheksiz sikl",
      "Infinite loop",
      "infinite loop"
    ],
    "requiresMentorReview": false,
    "explanation": "Shart abadiy rost qolsa, dastur cheksiz siklga (Infinite Loop) tushib qoladi.",
    "codeExplanation": "To‘xtatish uchun shart biror qadamda False ga aylanishi shart."
  },
  {
    "id": "ks21-q29",
    "topicId": "topic-21",
    "type": "open",
    "difficulty": "medium",
    "category": "theory",
    "text": "For va While sikllari qaysi vaziyatlarda bir-biridan afzal ekanligini qisqacha tushuntiring.",
    "acceptedAnswers": [
      "for takrorlanish soni malum bolsa while nomalum shart boyicha"
    ],
    "requiresMentorReview": true,
    "explanation": "Takrorlanishlar soni oldindan ma’lum bo‘lsa (1 dan N gacha) For sikli, noma’lum bo‘lib ma’lum bir shart bajarilguncha ishlashi kerak bo‘lsa While sikli qulay."
  },
  {
    "id": "ks21-q30",
    "topicId": "topic-21",
    "type": "open",
    "difficulty": "hard",
    "category": "practical",
    "text": "1 dan 10 gacha barcha natural sonlar yig‘indisini hisoblaydigan sikl oxirida nechchi soni chiqadi? Faqat sonni yozing.",
    "acceptedAnswers": [
      "55"
    ],
    "requiresMentorReview": false,
    "explanation": "1 + 2 + 3 + 4 + 5 + 6 + 7 + 8 + 9 + 10 = 55."
  },
  {
    "id": "ksfe-q1",
    "topicId": "final-exam",
    "sourceTopicId": "topic-1",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Kompyuter o‘chirilganda ham dasturlar va rasmlarni o‘zida saqlab qoluvchi xotira turi qaysi?",
    "options": {
      "A": "Monitor buferi",
      "B": "Tezkor xotira (RAM)",
      "C": "Protsessor keshi (L1)",
      "D": "Doimiy xotira (SSD yoki HDD)"
    },
    "correctOption": "D",
    "explanation": "SSD va HDD energiyaga bog‘liq emas — elektr o‘chganda ham barcha fayllarni saqlab qoladi."
  },
  {
    "id": "ksfe-q2",
    "topicId": "final-exam",
    "sourceTopicId": "topic-2",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Windows da barcha ochiq oynalarni yig‘ib, darhol ish stolini (Desktop) ko‘rsatadigan tugmalar birikmasi qaysi?",
    "options": {
      "A": "Ctrl + P",
      "B": "F2",
      "C": "Alt + F4",
      "D": "Win + D"
    },
    "correctOption": "D",
    "explanation": "Win + D (Desktop) barcha oynalarni tezkor yig‘ib ish stolini ochadi."
  },
  {
    "id": "ksfe-q3",
    "topicId": "final-exam",
    "sourceTopicId": "topic-3",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "1 Megabayt (MB) nechta Kilobaytga (KB) teng?",
    "options": {
      "A": "1024 KB",
      "B": "512 KB",
      "C": "100 KB",
      "D": "8 KB"
    },
    "correctOption": "A",
    "explanation": "1 MB = 1024 KB."
  },
  {
    "id": "ksfe-q4",
    "topicId": "final-exam",
    "sourceTopicId": "topic-4",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Tizim blokiga simli internet kabelini ulash uchun mo‘ljallangan tarmoq porti qaysi?",
    "options": {
      "A": "HDMI",
      "B": "VGA",
      "C": "3.5mm Audio",
      "D": "RJ-45 (Ethernet)"
    },
    "correctOption": "D",
    "explanation": "RJ-45 porti lokal tarmoq va router kabelini ulash uchun ishlatiladi."
  },
  {
    "id": "ksfe-q5",
    "topicId": "final-exam",
    "sourceTopicId": "topic-5",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Veb-brauzerda joriy sahifani qayta yuklash (yangilash) uchun qaysi tugma bosiladi?",
    "options": {
      "A": "F5 (yoki Ctrl + R)",
      "B": "Win + L",
      "C": "Shift + Delete",
      "D": "F2"
    },
    "correctOption": "A",
    "explanation": "F5 yoki Ctrl + R ochiq veb-sahifani yangilaydi."
  },
  {
    "id": "ksfe-q6",
    "topicId": "final-exam",
    "sourceTopicId": "topic-7",
    "type": "mcq",
    "difficulty": "easy",
    "category": "terms",
    "text": "Touch typing da o‘ng qo‘l barmoqlari asosiy qatorda (Home Row) qaysi tugmalarga qo‘yiladi?",
    "options": {
      "A": "Z, X, C, V",
      "B": "Q, W, E, R",
      "C": "J, K, L, ;",
      "D": "A, S, D, F"
    },
    "correctOption": "C",
    "explanation": "Chap qo‘l A S D F da, o‘ng qo‘l esa J K L ; tugmalarida turadi."
  },
  {
    "id": "ksfe-q7",
    "topicId": "final-exam",
    "sourceTopicId": "topic-11",
    "type": "mcq",
    "difficulty": "easy",
    "category": "theory",
    "text": "Onlayn taqdimotlar yaratish va jamoaviy tahrirlash uchun Google ning qaysi xizmati ishlatiladi?",
    "options": {
      "A": "Google Slides",
      "B": "Google Tasks",
      "C": "Google Maps",
      "D": "Google Sheets"
    },
    "correctOption": "A",
    "explanation": "Google Slides PowerPoint ning bulutli muqobili bo‘lib, slaydlar yaratish uchun xizmat qiladi."
  },
  {
    "id": "ksfe-q8",
    "topicId": "final-exam",
    "sourceTopicId": "topic-16",
    "type": "mcq",
    "difficulty": "easy",
    "category": "practical",
    "text": "Flowgorithm da foydalanuvchidan son qabul qilish va ekranga natija chiqarish qaysi shakldagi bloklar bilan yoziladi?",
    "options": {
      "A": "Romb",
      "B": "Parallelogramm (Input va Output)",
      "C": "Aylana",
      "D": "Oval"
    },
    "correctOption": "B",
    "explanation": "Kiritish (Input) va chiqarish (Output) bloklari parallelogramm shaklida bo‘ladi."
  },
  {
    "id": "ksfe-q9",
    "topicId": "final-exam",
    "sourceTopicId": "topic-6",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi ikki kiberxavfsizlik vositasi vazifasini solishtiring.",
    "code": "1) Antivirus -> Fayllardagi zararli dasturlarni aniqlab tozalaydi\n2) Firewall  -> Tarmoqdagi shubhali ulanishlarni to‘sadi",
    "options": {
      "A": "Ikkalasi ham faqat fayl arxivlash uchun",
      "B": "Firewall bo‘lsa antivirus hech qachon kerak emas",
      "C": "Antivirus tarmoq tezligini oshiradi",
      "D": "Ikkalasi bir-birini to‘ldirib kompyuterni har tomonlama himoya qiladi"
    },
    "correctOption": "D",
    "explanation": "Antivirus tizimdagi fayllarni, Firewall esa tarmoq kirish-chiqishini nazorat qiladi.",
    "codeExplanation": "Xavfsizlik ko‘p qatlamli bo‘lishi kerak."
  },
  {
    "id": "ksfe-q10",
    "topicId": "final-exam",
    "sourceTopicId": "topic-10",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi URL manzilda sayt xavfsiz shifrlangan protokol orqali ishlayaptimi?",
    "code": "https://drf-academy.netlify.app/imtihon",
    "options": {
      "A": "Yo‘q, chunki /imtihon qismi bor",
      "B": "Aniqlab bo‘lmaydi",
      "C": "Ha, chunki https:// protokoli ishlatilgan",
      "D": "Yo‘q, chunki .app bilan tugagan"
    },
    "correctOption": "C",
    "explanation": "https:// protokoli SSL/TLS shifrlash mavjudligini tasdiqlaydi.",
    "codeExplanation": "Netlify barcha saytlarga avtomatik HTTPS sertifikati beradi."
  },
  {
    "id": "ksfe-q11",
    "topicId": "final-exam",
    "sourceTopicId": "topic-12",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi Git buyrug‘i qaysi bosqichni bajaradi?",
    "code": "git commit -m \"Yakuniy test qo‘shildi\"",
    "options": {
      "A": "Loyihani GitHub dan o‘chiradi",
      "B": "Yangi kompyuter foydalanuvchisi yaratadi",
      "C": "Staging dagi o‘zgarishlarni izoh bilan lokal tarixda saqlaydi",
      "D": "Barcha fayllarni bulutdan yuklab oladi"
    },
    "correctOption": "C",
    "explanation": "git commit -m staging maydonidagi fayllarni izoh bilan tarixga muhrlaydi.",
    "codeExplanation": "Keyin GitHub ga yuborish uchun git push bajariladi."
  },
  {
    "id": "ksfe-q12",
    "topicId": "final-exam",
    "sourceTopicId": "topic-8",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "O‘quvchi tasdiqlanmagan shov-shuvli xabarni manbasini tekshirmasdan 5 ta sinf guruhiga tarqatib yubordi. Bu qaysi raqamli madaniyat xatosi?",
    "code": "Harakat: Tekshirilmagan xabar -> 5 ta guruhga Forward",
    "options": {
      "A": "Fact-checking qilmasdan feyk xabar tarqalishiga sababchi bo‘lish",
      "B": "Plagiatga yo‘l qo‘yish",
      "C": "Internet tezligini pasaytirib qo‘yish",
      "D": "Hech qanday xato emas"
    },
    "correctOption": "A",
    "explanation": "Har qanday shov-shuvli axborotni ulashishdan oldin rasmiy manbalardan tekshirish raqamli mas’uliyat talabidir.",
    "codeExplanation": "Tekshirilmagan xabar vahima va noto‘g‘ri ma’lumot tarqalishiga olib keladi."
  },
  {
    "id": "ksfe-q13",
    "topicId": "final-exam",
    "sourceTopicId": "topic-14",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi 4 ta harakatdan qaysi biri akkaunt xavfsizligini xavf ostiga qo‘yadigan XATO hisoblanadi?",
    "code": "1) 14 belgili noyob parol qo‘yish\n2) 2FA ni yoqish\n3) Telefon qo‘ng‘irog‘ida 'bank xodimi' ga SMS kodni aytish\n4) Faol sessiyalarni tekshirib turish",
    "options": {
      "A": "1-harakat xato",
      "B": "3-harakat xato",
      "C": "2-harakat xato",
      "D": "4-harakat xato"
    },
    "correctOption": "B",
    "explanation": "Haqiqiy bank xodimi hech qachon SMS tasdiqlash kodini so‘ramaydi — bu telefon orqali ijtimoiy muhandislik (vishing) firibgarligidir.",
    "codeExplanation": "SMS kodni hech kimga aytmaslik oltin qoidadir."
  },
  {
    "id": "ksfe-q14",
    "topicId": "final-exam",
    "sourceTopicId": "topic-13",
    "type": "mcq",
    "difficulty": "medium",
    "category": "terms",
    "text": "Kompyuterga qat’iy qoida yozmasdan, katta ma’lumotlar asosida o‘zi o‘rganish imkonini beruvchi AI sohasi qaysi?",
    "options": {
      "A": "Touch Typing",
      "B": "File Compression",
      "C": "Web Hosting",
      "D": "Machine Learning (Mashinani o‘rgatish)"
    },
    "correctOption": "D",
    "explanation": "Machine Learning modellari misollar asosida qonuniyatlarni o‘rganib, yangi ma’lumotlarda bashorat qiladi."
  },
  {
    "id": "ksfe-q15",
    "topicId": "final-exam",
    "sourceTopicId": "topic-18",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi Flowgorithm bloklarida `narx` o‘zgaruvchisi qaysi ma’lumot turida e’lon qilinishi to‘g‘ri?",
    "code": "[Declare: ??? narx]\n[Assign: narx = 12.75]",
    "options": {
      "A": "Boolean",
      "B": "Real",
      "C": "Integer",
      "D": "String"
    },
    "correctOption": "B",
    "explanation": "12.75 kasr son bo‘lgani uchun `Real` ma’lumot turi tanlanishi shart.",
    "codeExplanation": "Integer tanlansa .75 qismi yo‘qolib ketadi."
  },
  {
    "id": "ksfe-q16",
    "topicId": "final-exam",
    "sourceTopicId": "topic-19",
    "type": "mcq",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi chiziqli algoritm `a = 9`, `b = 3` kiritilganda qanday natija chiqaradi?",
    "code": "[Assign: c = (a - b) * 4]\n[Output: c]",
    "options": {
      "A": "-3",
      "B": "24",
      "C": "12",
      "D": "33"
    },
    "correctOption": "B",
    "explanation": "(9 - 3) * 4 = 6 * 4 = 24.",
    "codeExplanation": "Avval qavs ichidagi ayirish, keyin ko‘paytirish bajariladi."
  },
  {
    "id": "ksfe-q17",
    "topicId": "final-exam",
    "sourceTopicId": "topic-20",
    "type": "mcq",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Quyidagi shartda `yosh = 18` bo‘lganda \"Kirish mumkin\" chiqishi kerak edi, lekin \"Taqiqlangan\" chiqdi. Xato qayerda?",
    "code": "[If: yosh > 18]\n  True  -> \"Kirish mumkin\"\n  False -> \"Taqiqlangan\"",
    "options": {
      "A": "yosh > 18 emas, yosh >= 18 bo‘lishi kerak edi",
      "B": "18 sonini taqqoslab bo‘lmaydi",
      "C": "True va False o‘rnini almashtirish kerak",
      "D": "yosh < 18 yozilishi kerak edi"
    },
    "correctOption": "A",
    "explanation": "18 > 18 yolg‘on (False); 18 yosh ham kirishi uchun `>=` (katta yoki teng) operatori ishlatilishi kerak.",
    "codeExplanation": "Chegara qiymatlarini tekshirish juda muhim."
  },
  {
    "id": "ksfe-q18",
    "topicId": "final-exam",
    "sourceTopicId": "topic-9",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Elektron davlat xizmatlari va onlayn ta’lim platformalarining keng joriy etilishi qaysi global jarayonga misol?",
    "options": {
      "A": "Hardware sovutish",
      "B": "Kiberbulling",
      "C": "Fayl arxivlash",
      "D": "Raqamli transformatsiya"
    },
    "correctOption": "D",
    "explanation": "Raqamli transformatsiya barcha sohalarni qulay va samarali elektron xizmatlarga o‘tkazadi."
  },
  {
    "id": "ksfe-q19",
    "topicId": "final-exam",
    "sourceTopicId": "topic-15",
    "type": "mcq",
    "difficulty": "medium",
    "category": "practical",
    "text": "Masalani yechishdan oldin uni 4 ta kichik mustaqil bosqichga ajratib olish algoritmik fikrlashning qaysi usuli?",
    "options": {
      "A": "Formatlash",
      "B": "Shifrlash",
      "C": "Dekompozitsiya",
      "D": "Klonlash"
    },
    "correctOption": "C",
    "explanation": "Dekompozitsiya katta muammoni kichik va oson yechiladigan vazifalarga bo‘lishdir."
  },
  {
    "id": "ksfe-q20",
    "topicId": "final-exam",
    "sourceTopicId": "topic-17",
    "type": "mcq",
    "difficulty": "medium",
    "category": "theory",
    "text": "Dasturlash tilining yozuv qoidalarini buzish (masalan, qavsni yopmay ketish) qaysi turdagi xato?",
    "options": {
      "A": "Tarmoq xatosi",
      "B": "Sintaksis xatosi",
      "C": "Mantiqiy xato",
      "D": "Apparat xatosi"
    },
    "correctOption": "B",
    "explanation": "Sintaksis xatosida dastur ishga tushmaydi va darhol qaysi qatorda qoida buzilganini ko‘rsatadi."
  },
  {
    "id": "ksfe-q21",
    "topicId": "final-exam",
    "sourceTopicId": "topic-21",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi For sikli bajarilgach ekranga qanday son chiqadi?",
    "code": "[Assign: s = 0]\n[For: i = 1 to 5, step 2]\n   [Assign: s = s + i]\n[Output: s]",
    "options": {
      "A": "15 (1 + 2 + 3 + 4 + 5)",
      "B": "5",
      "C": "9 (1 + 3 + 5)",
      "D": "6 (2 + 4)"
    },
    "correctOption": "C",
    "explanation": "i = 1, 3, 5 qiymatlarini oladi; yig‘indisi 1 + 3 + 5 = 9.",
    "codeExplanation": "Step 2 bilan 1 dan boshlanganda faqat toq sonlar olinadi."
  },
  {
    "id": "ksfe-q22",
    "topicId": "final-exam",
    "sourceTopicId": "topic-20",
    "type": "mcq",
    "difficulty": "hard",
    "category": "code_analysis",
    "text": "Quyidagi mantiqiy ifoda `a = 3, b = 8` uchun qanday natija qaytaradi?",
    "code": "NOT ((a > 5) OR (b < 4))",
    "options": {
      "A": "False",
      "B": "True",
      "C": "3",
      "D": "8"
    },
    "correctOption": "B",
    "explanation": "3 > 5 (False), 8 < 4 (False). False OR False = False. NOT (False) = True.",
    "codeExplanation": "Avval ichki qavslar, keyin OR, eng oxirida NOT bajariladi."
  },
  {
    "id": "ksfe-q23",
    "topicId": "final-exam",
    "sourceTopicId": "topic-21",
    "type": "mcq",
    "difficulty": "hard",
    "category": "bug_finding",
    "text": "Quyidagi While siklida `n = 1` dan 10 gacha chiqarilishi kerak edi, lekin `i = i - 1` yozib qo‘yilgan. Nima sodir bo‘ladi?",
    "code": "[Assign: i = 1]\n[While: i <= 10]\n   [Output: i]\n   [Assign: i = i - 1]",
    "options": {
      "A": "i manfiy tomonga ketib abadiy <= 10 qoladi (cheksiz sikl)",
      "B": "10 dan 1 gacha chiqarib to‘xtaydi",
      "C": "Faqat 1 chiqib to‘xtaydi",
      "D": "Dastur i ni o‘zi +1 ga to‘g‘rilaydi"
    },
    "correctOption": "A",
    "explanation": "i = 1, 0, -1, -2... har doim 10 dan kichik bo‘lib cheksiz sikl yuz beradi; `i = i + 1` bo‘lishi kerak edi.",
    "codeExplanation": "Sikl hisoblagichi shartni False qilish tomon harakatlanishi shart."
  },
  {
    "id": "ksfe-q24",
    "topicId": "final-exam",
    "sourceTopicId": "topic-10",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "O‘quvchi loyihasini GitHub ga yuklab Netlify ga uladi va Supabase bazasini bog‘ladi. Bu yerda har birining vazifasi qaysi javobda to‘g‘ri?",
    "options": {
      "A": "GitHub — antivirus, Netlify — brauzer, Supabase — klaviatura",
      "B": "Supabase — hosting, GitHub — operatsion tizim",
      "C": "GitHub — kod ombori, Netlify — veb-hosting, Supabase — bulutli baza",
      "D": "Uchalasi ham faqat rasm chizish dasturi"
    },
    "correctOption": "C",
    "explanation": "Zamonaviy veb-loyihalar aynan shunday ishlaydi: kod GitHub da, sayt Netlify hostingida, foydalanuvchi natijalari esa Supabase bazasida saqlanadi."
  },
  {
    "id": "ksfe-q25",
    "topicId": "final-exam",
    "sourceTopicId": "topic-3",
    "type": "mcq",
    "difficulty": "hard",
    "category": "practical",
    "text": "16 GB hajmli fleshkada 12 GB ma’lumot bor. Bo‘sh qolgan joyga 1024 MB (1 GB) li nechta film sig‘adi?",
    "options": {
      "A": "16 ta",
      "B": "12 ta",
      "C": "2 ta",
      "D": "4 ta"
    },
    "correctOption": "D",
    "explanation": "16 GB - 12 GB = 4 GB bo‘sh joy; har biri 1 GB dan 4 ta film sig‘adi."
  },
  {
    "id": "ksfe-q26",
    "topicId": "final-exam",
    "sourceTopicId": "topic-3",
    "type": "open",
    "difficulty": "easy",
    "category": "terms",
    "text": "Windows da belgilangan fayl nomini o‘zgartirish (Rename) uchun bosiladigan funksional tugmani yozing.",
    "acceptedAnswers": [
      "F2",
      "f2"
    ],
    "requiresMentorReview": false,
    "explanation": "F2 fayl yoki papka nomini tez o‘zgartirish tugmasidir."
  },
  {
    "id": "ksfe-q27",
    "topicId": "final-exam",
    "sourceTopicId": "topic-19",
    "type": "open",
    "difficulty": "medium",
    "category": "code_analysis",
    "text": "Quyidagi Flowgorithm hisobi natijasida ekranga qanday son chiqadi?",
    "code": "[Assign: x = 15]\n[Assign: y = x % 4]\n[Output: y]",
    "acceptedAnswers": [
      "3"
    ],
    "requiresMentorReview": false,
    "explanation": "15 = 3 * 4 + 3, demak 15 % 4 = 3.",
    "codeExplanation": "% (Mod) qoldiqni qaytaradi."
  },
  {
    "id": "ksfe-q28",
    "topicId": "final-exam",
    "sourceTopicId": "topic-12",
    "type": "open",
    "difficulty": "medium",
    "category": "bug_finding",
    "text": "Git da o‘zgargan barcha fayllarni kommitga tayyorlash (staging ga qo‘shish) uchun yoziladigan qisqa buyruqni yozing.",
    "code": "# Commit dan oldin bajarilishi shart:\ngit ___ .",
    "acceptedAnswers": [
      "git add .",
      "add",
      "git add"
    ],
    "requiresMentorReview": false,
    "explanation": "git add . barcha o‘zgargan fayllarni staging maydoniga qo‘shadi.",
    "codeExplanation": "Shundan keyin git commit -m bajariladi."
  },
  {
    "id": "ksfe-q29",
    "topicId": "final-exam",
    "sourceTopicId": "topic-10",
    "type": "open",
    "difficulty": "medium",
    "category": "theory",
    "text": "HTTP va HTTPS protokollari o‘rtasidagi asosiy xavfsizlik farqini qisqacha yozing.",
    "acceptedAnswers": [
      "https malumotlarni shifrlaydi xavfsiz http shifrlamaydi ochiq"
    ],
    "requiresMentorReview": true,
    "explanation": "HTTP ma’lumotlarni ochiq holda uzatadi, HTTPS esa SSL/TLS orqali shifrlab parol va shaxsiy ma’lumotlarni himoyalaydi."
  },
  {
    "id": "ksfe-q30",
    "topicId": "final-exam",
    "sourceTopicId": "topic-21",
    "type": "open",
    "difficulty": "hard",
    "category": "practical",
    "text": "Quyidagi For sikli oxirida `s` o‘zgaruvchisi nechaga teng bo‘ladi? Faqat sonni yozing.",
    "code": "[Assign: s = 0]\n[For: i = 1 to 5, step 1]\n   [Assign: s = s + 2]\n[Output: s]",
    "acceptedAnswers": [
      "10"
    ],
    "requiresMentorReview": false,
    "explanation": "Sikl 5 marta aylanadi va har safar s ga 2 qo‘shiladi: 5 * 2 = 10."
  }
];

const STORAGE_KEYS = {
  TOPICS: 'ks_academy_topics_v1',
  QUESTIONS: 'ks_academy_questions_v1',
  ATTEMPTS: 'ks_academy_attempts_v1',
  USERS: 'ks_academy_users_v1',
  SESSION: 'ks_academy_session_v1',
  CLOUD: 'ks_academy_cloud_v1'
};

const SUPABASE_SQL_SCHEMA = `-- KOMPYUTER SAVODXONLIGI — Supabase (PostgreSQL) jadval tuzilmasi
create table if not exists ks_users (
  id text primary key,
  full_name text not null,
  username text unique not null,
  password_hash text not null,
  role text not null check (role in ('student', 'mentor')),
  group_name text,
  created_at timestamptz default now()
);

create table if not exists ks_attempts (
  id text primary key,
  student_id text not null,
  student_name text not null,
  student_group text,
  topic_id text not null,
  topic_title text not null,
  started_at timestamptz,
  completed_at timestamptz default now(),
  duration_seconds int default 0,
  total_questions int not null,
  score int not null,
  percentage int not null,
  correct_count int not null,
  wrong_count int not null,
  unanswered_count int not null,
  pending_review_count int default 0,
  is_provisional boolean default false,
  is_retry_mode boolean default false,
  results jsonb not null
);

-- Masofaviy hostingda brauzer orqali yozish/o'qish uchun ruxsatlar
alter table ks_users enable row level security;
alter table ks_attempts enable row level security;
drop policy if exists "ks_users_all" on ks_users;
create policy "ks_users_all" on ks_users for all using (true) with check (true);
drop policy if exists "ks_attempts_all" on ks_attempts;
create policy "ks_attempts_all" on ks_attempts for all using (true) with check (true);`;

const DIFFICULTY_META: Record<Difficulty, { label: string; badge: string }> = {
  easy: { label: 'Oson', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  medium: { label: 'O‘rta', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  hard: { label: 'Murakkab', badge: 'bg-rose-50 text-rose-700 border-rose-200' }
};

const CATEGORY_META: Record<QuestionCategory, string> = {
  theory: 'Nazariy bilim',
  terms: 'Atamalar va prinsip',
  code_analysis: 'Amaliy tahlil',
  bug_finding: 'Xato topish',
  practical: 'Amaliy vaziyat'
};

// ============================================================================
// SAFE STORAGE & HELPERS
// ============================================================================
function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function saveToStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // localStorage unavailable
  }
}

function normalizeAnswer(val: string): string {
  return val
    .trim()
    .toLowerCase()
    .replace(/[‘’`']/g, "'")
    .replace(/\s+/g, ' ');
}

function getGradeInfo(score: number, total: number): {
  label: string;
  passed: boolean;
  colorClass: string;
  bgClass: string;
} {
  const scaled = total > 0 ? Math.round((score / total) * 30) : 0;
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
  if (total === 30) {
    if (score >= 27) return { label: "A'lo", passed: true, colorClass: 'text-emerald-700', bgClass: 'bg-emerald-50 border-emerald-200' };
    if (score >= 23) return { label: 'Yaxshi', passed: true, colorClass: 'text-blue-700', bgClass: 'bg-blue-50 border-blue-200' };
    if (score >= 18) return { label: "O‘tish chegarasidan muvaffaqiyatli o‘tdi", passed: true, colorClass: 'text-teal-700', bgClass: 'bg-teal-50 border-teal-200' };
    return { label: 'Talabga javob bermadi', passed: false, colorClass: 'text-rose-700', bgClass: 'bg-rose-50 border-rose-200' };
  }
  if (pct >= 90 || scaled >= 27) return { label: "A'lo", passed: true, colorClass: 'text-emerald-700', bgClass: 'bg-emerald-50 border-emerald-200' };
  if (pct >= 77 || scaled >= 23) return { label: 'Yaxshi', passed: true, colorClass: 'text-blue-700', bgClass: 'bg-blue-50 border-blue-200' };
  if (pct >= 60) return { label: "O‘tish chegarasidan muvaffaqiyatli o‘tdi", passed: true, colorClass: 'text-teal-700', bgClass: 'bg-teal-50 border-teal-200' };
  return { label: 'Talabga javob bermadi', passed: false, colorClass: 'text-rose-700', bgClass: 'bg-rose-50 border-rose-200' };
}

function evaluateOpenAnswer(question: Question, rawAnswer: string): 'correct' | 'wrong' | 'unanswered' | 'pending_review' {
  const cleaned = normalizeAnswer(rawAnswer);
  if (!cleaned) return 'unanswered';
  const accepted = (question.acceptedAnswers || []).map(normalizeAnswer);
  if (accepted.includes(cleaned)) return 'correct';

  if (question.requiresMentorReview) {
    const keyTokens = accepted
      .join(' ')
      .split(' ')
      .filter((w) => w.length >= 4);
    const uniqueTokens = Array.from(new Set(keyTokens));
    const matched = uniqueTokens.filter((tok) => cleaned.includes(tok));
    if (uniqueTokens.length >= 3 && matched.length >= Math.ceil(uniqueTokens.length * 0.65)) {
      return 'correct';
    }
    return 'pending_review';
  }
  return 'wrong';
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('uz-UZ', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return iso;
  }
}

function copyTextSafe(text: string): boolean {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    return true;
  } catch {
    return false;
  }
}

// Read Vite env vars safely (works on Vercel/Netlify hosting and gracefully falls back in preview)
function getDefaultCloudConfig(): CloudConfig {
  try {
    const env = (import.meta as unknown as { env?: Record<string, string> })?.env;
    const url = (env?.VITE_SUPABASE_URL || '').trim();
    const key = (env?.VITE_SUPABASE_ANON_KEY || '').trim();
    if (url.startsWith('https://') && key.length > 10) {
      return { supabaseUrl: url, supabaseAnonKey: key, enabled: true };
    }
  } catch {
    // ignore in non-Vite environments
  }
  return { supabaseUrl: '', supabaseAnonKey: '', enabled: false };
}

function buildSupabaseHeaders(apiKey: string, extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { apikey: apiKey, ...extra };
  if (apiKey.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  return headers;
}

async function pushUserToCloud(cloud: CloudConfig, user: UserAccount): Promise<boolean> {
  if (!cloud.enabled || !cloud.supabaseUrl.startsWith('https://') || !cloud.supabaseAnonKey) return false;
  try {
    const endpoint = `${cloud.supabaseUrl.replace(/\/$/, '')}/rest/v1/ks_users`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: buildSupabaseHeaders(cloud.supabaseAnonKey, {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates'
      }),
      body: JSON.stringify({
        id: user.id,
        full_name: user.fullName,
        username: user.username,
        password_hash: user.passwordHash,
        role: user.role,
        group_name: user.groupName || null,
        created_at: user.createdAt
      })
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function deleteUserFromCloud(cloud: CloudConfig, userId: string): Promise<boolean> {
  if (!cloud.enabled || !cloud.supabaseUrl.startsWith('https://') || !cloud.supabaseAnonKey) return false;
  try {
    const endpoint = `${cloud.supabaseUrl.replace(/\/$/, '')}/rest/v1/ks_users?id=eq.${encodeURIComponent(userId)}`;
    const res = await fetch(endpoint, {
      method: 'DELETE',
      headers: buildSupabaseHeaders(cloud.supabaseAnonKey)
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function fetchUsersFromCloud(cloud: CloudConfig): Promise<UserAccount[] | null> {
  if (!cloud.enabled || !cloud.supabaseUrl.startsWith('https://') || !cloud.supabaseAnonKey) return null;
  try {
    const endpoint = `${cloud.supabaseUrl.replace(/\/$/, '')}/rest/v1/ks_users?select=*&order=created_at.desc`;
    const res = await fetch(endpoint, {
      headers: buildSupabaseHeaders(cloud.supabaseAnonKey)
    });
    if (!res.ok) return null;
    const rows = await res.json();
    if (!Array.isArray(rows)) return null;
    return rows.map((r: Record<string, unknown>) => ({
      id: String(r.id),
      fullName: String(r.full_name || ''),
      username: String(r.username || ''),
      passwordHash: String(r.password_hash || ''),
      role: (r.role === 'mentor' ? 'mentor' : 'student') as UserRole,
      groupName: r.group_name ? String(r.group_name) : undefined,
      createdAt: String(r.created_at || new Date().toISOString())
    }));
  } catch {
    return null;
  }
}

// Optional Supabase REST push when mentor configures cloud hosting
async function pushAttemptToCloud(cloud: CloudConfig, attempt: Attempt): Promise<boolean> {
  if (!cloud.enabled || !cloud.supabaseUrl.startsWith('https://') || !cloud.supabaseAnonKey) return false;
  try {
    const endpoint = `${cloud.supabaseUrl.replace(/\/$/, '')}/rest/v1/ks_attempts`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: buildSupabaseHeaders(cloud.supabaseAnonKey, {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates'
      }),
      body: JSON.stringify({
        id: attempt.id,
        student_id: attempt.studentId,
        student_name: attempt.studentName,
        student_group: attempt.studentGroup || null,
        topic_id: attempt.topicId,
        topic_title: attempt.topicTitle,
        started_at: attempt.startedAt,
        completed_at: attempt.completedAt,
        duration_seconds: attempt.durationSeconds,
        total_questions: attempt.totalQuestions,
        score: attempt.score,
        percentage: attempt.percentage,
        correct_count: attempt.correctCount,
        wrong_count: attempt.wrongCount,
        unanswered_count: attempt.unansweredCount,
        pending_review_count: attempt.pendingReviewCount,
        is_provisional: attempt.isProvisional,
        is_retry_mode: Boolean(attempt.isRetryMode),
        results: attempt.results
      })
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function fetchAttemptsFromCloud(cloud: CloudConfig): Promise<Attempt[] | null> {
  if (!cloud.enabled || !cloud.supabaseUrl.startsWith('https://') || !cloud.supabaseAnonKey) return null;
  try {
    const endpoint = `${cloud.supabaseUrl.replace(/\/$/, '')}/rest/v1/ks_attempts?select=*&order=completed_at.desc`;
    const res = await fetch(endpoint, {
      headers: buildSupabaseHeaders(cloud.supabaseAnonKey)
    });
    if (!res.ok) return null;
    const rows = await res.json();
    if (!Array.isArray(rows)) return null;
    return rows.map((r: Record<string, unknown>) => ({
      id: String(r.id),
      studentId: String(r.student_id),
      studentName: String(r.student_name),
      studentGroup: r.student_group ? String(r.student_group) : undefined,
      topicId: String(r.topic_id),
      topicTitle: String(r.topic_title),
      startedAt: String(r.started_at || r.completed_at),
      completedAt: String(r.completed_at),
      durationSeconds: Number(r.duration_seconds || 0),
      totalQuestions: Number(r.total_questions || 30),
      score: Number(r.score || 0),
      percentage: Number(r.percentage || 0),
      correctCount: Number(r.correct_count || 0),
      wrongCount: Number(r.wrong_count || 0),
      unansweredCount: Number(r.unanswered_count || 0),
      pendingReviewCount: Number(r.pending_review_count || 0),
      isProvisional: Boolean(r.is_provisional),
      isRetryMode: Boolean(r.is_retry_mode),
      results: Array.isArray(r.results) ? (r.results as QuestionResult[]) : []
    }));
  } catch {
    return null;
  }
}

// ============================================================================
// SYNTAX HIGHLIGHTED CODE BLOCK
// ============================================================================
const PY_KEYWORDS = new Set([
  'from', 'import', 'class', 'def', 'return', 'if', 'elif', 'else', 'in', 'not',
  'and', 'or', 'True', 'False', 'None', 'raise', 'with', 'as', 'for', 'pass',
  'assert', 'self', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS', 'HTTP'
]);

function highlightLine(line: string): React.ReactNode[] {
  const commentIdx = line.indexOf('#');
  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : '';

  const tokens: React.ReactNode[] = [];
  const regex = /(@[A-Za-z_][\w.]*)|('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")|(\b\d+\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = regex.exec(codePart)) !== null) {
    if (match.index > lastIdx) {
      tokens.push(<span key={`t-${keyCounter++}`} className="text-slate-200">{codePart.slice(lastIdx, match.index)}</span>);
    }
    const [full, dec, str, num, ident] = match;
    if (dec) {
      tokens.push(<span key={`t-${keyCounter++}`} className="text-amber-300 font-medium">{dec}</span>);
    } else if (str) {
      tokens.push(<span key={`t-${keyCounter++}`} className="text-emerald-300">{str}</span>);
    } else if (num) {
      tokens.push(<span key={`t-${keyCounter++}`} className="text-orange-300">{num}</span>);
    } else if (ident) {
      if (PY_KEYWORDS.has(ident)) {
        tokens.push(<span key={`t-${keyCounter++}`} className="text-sky-400 font-semibold">{ident}</span>);
      } else if (/^[A-Z]/.test(ident)) {
        tokens.push(<span key={`t-${keyCounter++}`} className="text-indigo-300">{ident}</span>);
      } else {
        tokens.push(<span key={`t-${keyCounter++}`} className="text-slate-100">{ident}</span>);
      }
    } else {
      tokens.push(<span key={`t-${keyCounter++}`}>{full}</span>);
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < codePart.length) {
    tokens.push(<span key={`t-${keyCounter++}`} className="text-slate-200">{codePart.slice(lastIdx)}</span>);
  }
  if (commentPart) {
    tokens.push(<span key={`t-${keyCounter++}`} className="text-slate-400 italic">{commentPart}</span>);
  }
  return tokens;
}

const CodeBlock: React.FC<{ code: string; label?: string }> = ({ code, label = 'Tahlil / Sxema / Kod' }) => {
  const [copied, setCopied] = useState(false);
  const lines = code.split('\n');

  const handleCopy = () => {
    if (copyTextSafe(code)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="rounded-xl overflow-hidden border border-slate-700/80 bg-[#0B1528] shadow-sm my-3">
      <div className="flex items-center justify-between px-4 py-2 bg-[#101F3B] border-b border-slate-700/70">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
          <span className="ml-2 text-xs font-mono text-slate-300">{label}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white px-2 py-1 rounded-md hover:bg-slate-700/60 transition"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Nusxalandi' : 'Nusxalash'}</span>
        </button>
      </div>
      <div className="p-4 overflow-x-auto font-mono text-[13px] leading-6">
        {lines.map((line, i) => (
          <div key={i} className="flex">
            <span className="select-none w-7 shrink-0 text-right pr-3 text-slate-500 text-xs leading-6">
              {i + 1}
            </span>
            <pre className="whitespace-pre font-mono">{highlightLine(line)}</pre>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// MAIN APPLICATION (ALOHIDA O‘QUVCHI VA MENTOR PORTALLARI + PAROLLI KIRISH)
// ============================================================================
type StudentPageView =
  | { name: 'home' }
  | { name: 'topics' }
  | { name: 'topic_detail'; topicId: string }
  | { name: 'final_exam_intro' }
  | { name: 'quiz'; topicId: string; customQuestions?: Question[]; isRetry?: boolean }
  | { name: 'results'; attemptId: string }
  | { name: 'mistakes' }
  | { name: 'history' };

export default function App() {
  const [topics, setTopics] = useState<Topic[]>(() =>
    loadFromStorage<Topic[]>(STORAGE_KEYS.TOPICS, INITIAL_TOPICS)
  );
  const [questions, setQuestions] = useState<Question[]>(() =>
    loadFromStorage<Question[]>(STORAGE_KEYS.QUESTIONS, INITIAL_QUESTIONS)
  );
  const [attempts, setAttempts] = useState<Attempt[]>(() =>
    loadFromStorage<Attempt[]>(STORAGE_KEYS.ATTEMPTS, [])
  );
  const [users, setUsers] = useState<UserAccount[]>(() =>
    loadFromStorage<UserAccount[]>(STORAGE_KEYS.USERS, INITIAL_USERS)
  );
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() =>
    loadFromStorage<UserAccount | null>(STORAGE_KEYS.SESSION, null)
  );
  const [cloudConfig, setCloudConfig] = useState<CloudConfig>(() => {
    const envCfg = getDefaultCloudConfig();
    if (envCfg.enabled) return envCfg;
    return loadFromStorage<CloudConfig>(STORAGE_KEYS.CLOUD, envCfg);
  });

  const [studentView, setStudentView] = useState<StudentPageView>({ name: 'home' });
  const [mentorViewingAttemptId, setMentorViewingAttemptId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  useEffect(() => { saveToStorage(STORAGE_KEYS.TOPICS, topics); }, [topics]);
  useEffect(() => { saveToStorage(STORAGE_KEYS.QUESTIONS, questions); }, [questions]);
  useEffect(() => { saveToStorage(STORAGE_KEYS.ATTEMPTS, attempts); }, [attempts]);
  useEffect(() => { saveToStorage(STORAGE_KEYS.USERS, users); }, [users]);
  useEffect(() => { saveToStorage(STORAGE_KEYS.SESSION, currentUser); }, [currentUser]);
  useEffect(() => { saveToStorage(STORAGE_KEYS.CLOUD, cloudConfig); }, [cloudConfig]);

  // Sync users & attempts from Supabase when cloud is enabled
  const syncAllFromCloud = async (cfg: CloudConfig): Promise<{ usersCount: number; attemptsCount: number } | null> => {
    if (!cfg.enabled) return null;
    const [remoteUsers, remoteAttempts] = await Promise.all([
      fetchUsersFromCloud(cfg),
      fetchAttemptsFromCloud(cfg)
    ]);
    if (!remoteUsers && !remoteAttempts) return null;
    if (remoteUsers && remoteUsers.length > 0) {
      setUsers((prev) => {
        const byUsername = new Map<string, UserAccount>();
        for (const u of prev) byUsername.set(u.username.toLowerCase(), u);
        for (const u of remoteUsers) byUsername.set(u.username.toLowerCase(), u);
        return Array.from(byUsername.values());
      });
    }
    if (remoteAttempts && remoteAttempts.length > 0) {
      setAttempts((prev) => {
        const byId = new Map<string, Attempt>();
        for (const a of prev) byId.set(a.id, a);
        for (const a of remoteAttempts) byId.set(a.id, a);
        return Array.from(byId.values()).sort((a, b) => b.completedAt.localeCompare(a.completedAt));
      });
    }
    return { usersCount: remoteUsers?.length || 0, attemptsCount: remoteAttempts?.length || 0 };
  };

  useEffect(() => {
    if (cloudConfig.enabled) {
      syncAllFromCloud(cloudConfig);
    }
  }, [cloudConfig, currentUser]);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  const handleLogin = (user: UserAccount) => {
    setCurrentUser(user);
    setStudentView({ name: 'home' });
    setMentorViewingAttemptId(null);
    showToast(`Xush kelibsiz, ${user.fullName}!`, 'success');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setMobileMenuOpen(false);
    setMentorViewingAttemptId(null);
    showToast('Tizimdan chiqildi.', 'info');
  };

  const handleRegisterStudent = (fullName: string, username: string, password: string, groupName: string): string | null => {
    const cleanUser = username.trim().toLowerCase();
    if (!fullName.trim() || !cleanUser || password.length < 4) {
      return 'Ism, login va kamida 4 belgili parol kiritilishi shart.';
    }
    if (users.some((u) => u.username.toLowerCase() === cleanUser)) {
      return 'Bu login band. Boshqa login tanlang.';
    }
    const newUser: UserAccount = {
      id: `student-${Date.now()}`,
      fullName: fullName.trim(),
      username: cleanUser,
      passwordHash: simpleHash(password),
      role: 'student',
      groupName: groupName.trim() || '8-A sinf',
      createdAt: new Date().toISOString()
    };
    setUsers((prev) => [...prev, newUser]);
    if (cloudConfig.enabled) {
      pushUserToCloud(cloudConfig, newUser);
    }
    handleLogin(newUser);
    return null;
  };

  const handleFinishQuiz = async (attempt: Attempt) => {
    setAttempts((prev) => [attempt, ...prev]);
    setStudentView({ name: 'results', attemptId: attempt.id });
    if (cloudConfig.enabled) {
      const synced = await pushAttemptToCloud(cloudConfig, attempt);
      if (synced) {
        showToast('Natija saqlandi va bulutli bazaga yuborildi!', 'success');
        return;
      }
    }
    if (attempt.isProvisional) {
      showToast('Test yakunlandi! Yopiq savollar mentor tekshiruviga yuborildi.', 'info');
    } else {
      showToast('Test muvaffaqiyatli yakunlandi va natija saqlandi!', 'success');
    }
  };

  const handleMentorReviewDecision = (attemptId: string, questionId: string, isCorrect: boolean) => {
    setAttempts((prev) =>
      prev.map((att) => {
        if (att.id !== attemptId) return att;
        const newResults = att.results.map((r) => {
          if (r.questionId !== questionId) return r;
          return {
            ...r,
            status: isCorrect ? ('correct' as const) : ('wrong' as const),
            score: isCorrect ? 1 : 0,
            mentorReviewed: true
          };
        });
        const correctCount = newResults.filter((r) => r.status === 'correct').length;
        const wrongCount = newResults.filter((r) => r.status === 'wrong').length;
        const unansweredCount = newResults.filter((r) => r.status === 'unanswered').length;
        const pendingReviewCount = newResults.filter((r) => r.status === 'pending_review').length;
        const score = correctCount;
        const percentage = att.totalQuestions > 0 ? Math.round((score / att.totalQuestions) * 100) : 0;
        const updated: Attempt = {
          ...att,
          results: newResults,
          correctCount,
          wrongCount,
          unansweredCount,
          pendingReviewCount,
          score,
          percentage,
          isProvisional: pendingReviewCount > 0
        };
        if (cloudConfig.enabled) {
          pushAttemptToCloud(cloudConfig, updated);
        }
        return updated;
      })
    );
    showToast(isCorrect ? 'Javob to‘g‘ri deb tasdiqlandi (+1 ball).' : 'Javob noto‘g‘ri deb baholandi (0 ball).', 'success');
  };

  // ==========================================================================
  // 0. AUTH PORTAL (Not logged in -> Dedicated Student / Mentor Login Pages)
  // ==========================================================================
  if (!currentUser) {
    return (
      <>
        <AuthPortalView
          users={users}
          onLogin={handleLogin}
          onRegisterStudent={handleRegisterStudent}
          totalQuestions={questions.length}
          totalTopics={topics.length}
        />
        {toast && <ToastBanner toast={toast} />}
      </>
    );
  }

  // ==========================================================================
  // MENTOR DEDICATED PORTAL
  // ==========================================================================
  if (currentUser.role === 'mentor') {
    const pendingTotal = attempts.reduce((s, a) => s + a.pendingReviewCount, 0);
    return (
      <div className="min-h-screen bg-[#F4F6FA] text-slate-900 font-sans flex flex-col">
        <header className="sticky top-0 z-40 bg-[#0B1D3A] text-white shadow-md border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-[#0B1D3A] shadow-sm">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold tracking-tight text-base leading-tight">KOMPYUTER SAVODXONLIGI • MENTOR</div>
                <div className="text-[11px] text-amber-200/80 leading-tight">Boshqaruv va tahlil portali</div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {cloudConfig.enabled && (
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-medium">
                  <Cloud className="w-3.5 h-3.5" />
                  Bulut ulangan
                </span>
              )}
              {pendingTotal > 0 && (
                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400/20 text-amber-200 text-xs font-semibold">
                  {pendingTotal} ta tekshiruv
                </span>
              )}
              <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 text-xs">
                <UserCheck className="w-3.5 h-3.5 text-amber-300" />
                <span className="font-medium">{currentUser.fullName}</span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/30 text-rose-100 text-xs font-semibold transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Chiqish</span>
              </button>
            </div>
          </div>
        </header>

        {toast && <ToastBanner toast={toast} />}

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {mentorViewingAttemptId ? (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setMentorViewingAttemptId(null)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0F2547]"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Mentor paneliga qaytish</span>
              </button>
              <ResultsAndAnalysisView
                attempt={attempts.find((a) => a.id === mentorViewingAttemptId)}
                allQuestions={questions}
                isMentorView
                onRetryWrong={() => {}}
                onRetakeFull={() => {}}
                onBackHome={() => setMentorViewingAttemptId(null)}
              />
            </div>
          ) : (
            <MentorPanelView
              topics={topics}
              questions={questions}
              attempts={attempts}
              users={users}
              cloudConfig={cloudConfig}
              onSaveCloudConfig={(cfg) => {
                setCloudConfig(cfg);
                showToast(cfg.enabled ? 'Bulutli sinxronizatsiya saqlandi!' : 'Lokal rejim faollashtirildi.', 'success');
              }}
              onSyncNow={async () => {
                const res = await syncAllFromCloud(cloudConfig);
                if (res) {
                  showToast(`Bulutdan ${res.usersCount} ta foydalanuvchi va ${res.attemptsCount} ta natija sinxronlandi!`, 'success');
                } else {
                  showToast('Bulutli bazaga ulanib bo‘lmadi. URL va Anon Key ni tekshiring.', 'error');
                }
              }}
              onAddUser={(u) => {
                setUsers((prev) => [...prev, u]);
                if (cloudConfig.enabled) pushUserToCloud(cloudConfig, u);
                showToast(`${u.fullName} uchun hisob yaratildi!`);
              }}
              onDeleteUser={(id) => {
                setUsers((prev) => prev.filter((u) => u.id !== id));
                if (cloudConfig.enabled) deleteUserFromCloud(cloudConfig, id);
                showToast('Foydalanuvchi o‘chirildi.', 'info');
              }}
              onResetPassword={(id, newPass) => {
                const updatedHash = simpleHash(newPass);
                setUsers((prev) =>
                  prev.map((u) => {
                    if (u.id !== id) return u;
                    const updated = { ...u, passwordHash: updatedHash };
                    if (cloudConfig.enabled) pushUserToCloud(cloudConfig, updated);
                    return updated;
                  })
                );
                showToast('Parol muvaffaqiyatli yangilandi!');
              }}
              onAddTopic={(t) => {
                setTopics((prev) => [...prev, t]);
                showToast('Yangi mavzu muvaffaqiyatli qo‘shildi!');
              }}
              onUpdateTopic={(updated) => {
                setTopics((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
                showToast('Mavzu ma’lumotlari yangilandi!');
              }}
              onAddQuestion={(q) => {
                setQuestions((prev) => [...prev, q]);
                showToast('Yangi test savoli qo‘shildi!');
              }}
              onUpdateQuestion={(updated) => {
                setQuestions((prev) => prev.map((q) => (q.id === updated.id ? updated : q)));
                showToast('Savol va javob kaliti yangilandi!');
              }}
              onDeleteQuestion={(qId) => {
                setQuestions((prev) => prev.filter((q) => q.id !== qId));
                showToast('Savol o‘chirildi.', 'info');
              }}
              onImportQuestions={(imported) => {
                setQuestions((prev) => {
                  const existingIds = new Set(prev.map((x) => x.id));
                  const deduped = imported.map((item, i) => ({
                    ...item,
                    id: existingIds.has(item.id) ? `${item.id}-imp-${Date.now()}-${i}` : item.id
                  }));
                  return [...prev, ...deduped];
                });
                showToast(`${imported.length} ta savol JSON orqali import qilindi!`);
              }}
              onReviewDecision={handleMentorReviewDecision}
              onOpenAttempt={(attemptId) => setMentorViewingAttemptId(attemptId)}
              showToast={showToast}
            />
          )}
        </main>
      </div>
    );
  }

  // ==========================================================================
  // STUDENT DEDICATED PORTAL
  // ==========================================================================
  const myAttempts = attempts.filter((a) => a.studentId === currentUser.id);
  const bestAttemptByTopic: Record<string, Attempt> = {};
  for (const att of myAttempts) {
    if (att.isRetryMode) continue;
    const prev = bestAttemptByTopic[att.topicId];
    if (!prev || att.score > prev.score) bestAttemptByTopic[att.topicId] = att;
  }
  const completedTopicsCount = topics.filter((t) => {
    const b = bestAttemptByTopic[t.id];
    return b && b.percentage >= 60;
  }).length;

  // Count unique unresolved mistakes for the student
  const studentWrongQuestionIds = new Set<string>();
  const sortedMyAttempts = [...myAttempts].sort((a, b) => a.completedAt.localeCompare(b.completedAt));
  for (const att of sortedMyAttempts) {
    for (const r of att.results) {
      if (r.status === 'wrong' || r.status === 'unanswered') {
        studentWrongQuestionIds.add(r.questionId);
      } else if (r.status === 'correct') {
        studentWrongQuestionIds.delete(r.questionId);
      }
    }
  }

  const navigateStudent = (next: StudentPageView) => {
    setStudentView(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-slate-900 font-sans flex flex-col">
      <header className="sticky top-0 z-40 bg-[#0F2547] text-white shadow-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigateStudent({ name: 'home' })}
            className="flex items-center gap-2.5 text-left shrink-0"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-inner border border-white/20">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-bold tracking-tight text-base leading-tight">KOMPYUTER SAVODXONLIGI</div>
              <div className="text-[11px] text-blue-200/80 leading-tight">O‘quvchi portali</div>
            </div>
          </button>

          <nav className="hidden lg:flex items-center gap-1">
            <NavBtn active={studentView.name === 'home'} onClick={() => navigateStudent({ name: 'home' })}>
              Bosh sahifa
            </NavBtn>
            <NavBtn
              active={studentView.name === 'topics' || studentView.name === 'topic_detail'}
              onClick={() => navigateStudent({ name: 'topics' })}
            >
              Mavzular ({topics.length})
            </NavBtn>
            <NavBtn active={studentView.name === 'final_exam_intro'} onClick={() => navigateStudent({ name: 'final_exam_intro' })}>
              Yakuniy imtihon
            </NavBtn>
            <NavBtn active={studentView.name === 'mistakes'} onClick={() => navigateStudent({ name: 'mistakes' })}>
              <span className="flex items-center gap-1.5">
                Xatolarim tahlili
                {studentWrongQuestionIds.size > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-500 text-white">
                    {studentWrongQuestionIds.size}
                  </span>
                )}
              </span>
            </NavBtn>
            <NavBtn active={studentView.name === 'history'} onClick={() => navigateStudent({ name: 'history' })}>
              Natijalarim
            </NavBtn>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <div className="px-3 py-1.5 rounded-xl bg-[#183563] border border-white/10 text-xs flex items-center gap-2">
              <span className="font-semibold text-white">{currentUser.fullName}</span>
              {currentUser.groupName && (
                <span className="px-1.5 py-0.5 rounded bg-blue-500/30 text-blue-100 text-[10px]">{currentUser.groupName}</span>
              )}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-rose-500/30 text-xs font-semibold transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Chiqish</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg hover:bg-white/10 transition"
            aria-label="Menyu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#132B52] border-t border-white/10 px-4 py-3 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              <NavBtn active={studentView.name === 'home'} onClick={() => navigateStudent({ name: 'home' })}>Bosh sahifa</NavBtn>
              <NavBtn active={studentView.name === 'topics' || studentView.name === 'topic_detail'} onClick={() => navigateStudent({ name: 'topics' })}>Mavzular</NavBtn>
              <NavBtn active={studentView.name === 'final_exam_intro'} onClick={() => navigateStudent({ name: 'final_exam_intro' })}>Yakuniy imtihon</NavBtn>
              <NavBtn active={studentView.name === 'mistakes'} onClick={() => navigateStudent({ name: 'mistakes' })}>
                Xatolarim ({studentWrongQuestionIds.size})
              </NavBtn>
              <NavBtn active={studentView.name === 'history'} onClick={() => navigateStudent({ name: 'history' })}>Natijalarim</NavBtn>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
              <span>{currentUser.fullName} ({currentUser.groupName || 'O‘quvchi'})</span>
              <button type="button" onClick={handleLogout} className="px-3 py-1 rounded-lg bg-rose-500/30 text-white font-semibold">
                Chiqish
              </button>
            </div>
          </div>
        )}
      </header>

      {toast && <ToastBanner toast={toast} />}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {studentView.name === 'home' && (
          <HomeView
            topics={topics}
            questions={questions}
            attempts={myAttempts}
            bestAttemptByTopic={bestAttemptByTopic}
            completedTopicsCount={completedTopicsCount}
            studentName={currentUser.fullName}
            mistakeCount={studentWrongQuestionIds.size}
            onOpenTopic={(topicId) => navigateStudent({ name: 'topic_detail', topicId })}
            onOpenFinalExam={() => navigateStudent({ name: 'final_exam_intro' })}
            onOpenMistakes={() => navigateStudent({ name: 'mistakes' })}
            onOpenHistory={() => navigateStudent({ name: 'history' })}
          />
        )}

        {studentView.name === 'topics' && (
          <TopicsDirectoryView
            topics={topics}
            questions={questions}
            bestAttemptByTopic={bestAttemptByTopic}
            onOpenTopic={(topicId) => navigateStudent({ name: 'topic_detail', topicId })}
          />
        )}

        {studentView.name === 'topic_detail' && (
          <TopicDetailView
            topic={topics.find((t) => t.id === studentView.topicId) || topics[0]}
            topicQuestions={questions.filter((q) => q.topicId === studentView.topicId)}
            topicAttempts={myAttempts.filter((a) => a.topicId === studentView.topicId)}
            onBack={() => navigateStudent({ name: 'topics' })}
            onStartTest={() => navigateStudent({ name: 'quiz', topicId: studentView.topicId })}
            onOpenAttempt={(attemptId) => navigateStudent({ name: 'results', attemptId })}
          />
        )}

        {studentView.name === 'final_exam_intro' && (
          <FinalExamIntroView
            topics={topics}
            examQuestions={questions.filter((q) => q.topicId === 'final-exam')}
            examAttempts={myAttempts.filter((a) => a.topicId === 'final-exam')}
            completedTopicsCount={completedTopicsCount}
            onStartExam={() => navigateStudent({ name: 'quiz', topicId: 'final-exam' })}
            onOpenAttempt={(attemptId) => navigateStudent({ name: 'results', attemptId })}
          />
        )}

        {studentView.name === 'quiz' && (
          <QuizRunnerView
            topicId={studentView.topicId}
            topicTitle={
              studentView.topicId === 'final-exam'
                ? 'Umumiy Yakuniy Imtihon (21 ta mavzu)'
                : topics.find((t) => t.id === studentView.topicId)?.title || 'Test'
            }
            quizQuestions={studentView.customQuestions || questions.filter((q) => q.topicId === studentView.topicId)}
            student={currentUser}
            isRetry={Boolean(studentView.isRetry)}
            onFinish={handleFinishQuiz}
            onCancel={() =>
              studentView.topicId === 'final-exam'
                ? navigateStudent({ name: 'final_exam_intro' })
                : navigateStudent({ name: 'topic_detail', topicId: studentView.topicId })
            }
          />
        )}

        {studentView.name === 'results' && (
          <ResultsAndAnalysisView
            attempt={myAttempts.find((a) => a.id === studentView.attemptId)}
            allQuestions={questions}
            onRetryWrong={(wrongQs, topicId) =>
              navigateStudent({ name: 'quiz', topicId, customQuestions: wrongQs, isRetry: true })
            }
            onRetakeFull={(topicId) => navigateStudent({ name: 'quiz', topicId })}
            onBackHome={() => navigateStudent({ name: 'home' })}
          />
        )}

        {studentView.name === 'mistakes' && (
          <StudentMistakesHubView
            attempts={myAttempts}
            topics={topics}
            allQuestions={questions}
            unresolvedIds={studentWrongQuestionIds}
            onRetryMistakes={(qs) =>
              navigateStudent({ name: 'quiz', topicId: qs[0]?.topicId || 'topic-1', customQuestions: qs, isRetry: true })
            }
            onGoTopics={() => navigateStudent({ name: 'topics' })}
          />
        )}

        {studentView.name === 'history' && (
          <HistoryView
            attempts={myAttempts}
            onOpenAttempt={(attemptId) => navigateStudent({ name: 'results', attemptId })}
            onGoTopics={() => navigateStudent({ name: 'topics' })}
          />
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#0F2547]">KOMPYUTER SAVODXONLIGI</span>
            <span>•</span>
            <span>O‘quvchi shaxsiy kabineti</span>
          </div>
          <div>
            {cloudConfig.enabled ? 'Bulutli sinxronizatsiya faol (Supabase)' : 'Lokal saqlash (Hostingda Supabase ulash mumkin)'}
          </div>
        </div>
      </footer>
    </div>
  );
}

const ToastBanner: React.FC<{ toast: { type: 'success' | 'error' | 'info'; message: string } }> = ({ toast }) => (
  <div className="fixed bottom-5 right-5 z-50 max-w-sm">
    <div
      className={`px-4 py-3 rounded-xl shadow-lg border text-sm font-medium flex items-center gap-2.5 ${
        toast.type === 'success'
          ? 'bg-emerald-600 text-white border-emerald-500'
          : toast.type === 'error'
          ? 'bg-rose-600 text-white border-rose-500'
          : 'bg-[#0F2547] text-white border-blue-400/40'
      }`}
    >
      {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
      {toast.type === 'error' && <AlertTriangle className="w-4 h-4 shrink-0" />}
      {toast.type === 'info' && <Sparkles className="w-4 h-4 shrink-0" />}
      <span>{toast.message}</span>
    </div>
  </div>
);

const NavBtn: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({
  active,
  onClick,
  children
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
      active
        ? 'bg-white/15 text-white shadow-sm'
        : 'text-blue-100/85 hover:text-white hover:bg-white/10'
    }`}
  >
    {children}
  </button>
);

// ============================================================================
// AUTH PORTAL (Alohida O‘quvchi kirishi va Alohida Mentor kirishi)
// ============================================================================
const AuthPortalView: React.FC<{
  users: UserAccount[];
  totalQuestions: number;
  totalTopics: number;
  onLogin: (user: UserAccount) => void;
  onRegisterStudent: (fullName: string, username: string, password: string, groupName: string) => string | null;
}> = ({ users, totalQuestions, totalTopics, onLogin, onRegisterStudent }) => {
  const [portalTab, setPortalTab] = useState<'student_login' | 'student_register' | 'mentor_login'>('student_login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [groupName, setGroupName] = useState('8-A sinf');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (portalTab === 'student_register') {
      const err = onRegisterStudent(fullName, username, password, groupName);
      if (err) setError(err);
      return;
    }

    const expectedRole: UserRole = portalTab === 'mentor_login' ? 'mentor' : 'student';
    const found = users.find(
      (u) =>
        u.role === expectedRole &&
        u.username.toLowerCase() === username.trim().toLowerCase() &&
        u.passwordHash === simpleHash(password)
    );
    if (!found) {
      setError(
        expectedRole === 'mentor'
          ? 'Mentor logini yoki paroli noto‘g‘ri.'
          : 'O‘quvchi logini yoki paroli noto‘g‘ri.'
      );
      return;
    }
    onLogin(found);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0B1D3A] via-[#0F2547] to-[#1A3B70] flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Branding Panel */}
        <div className="lg:col-span-6 text-white p-6 sm:p-8 flex flex-col justify-between rounded-3xl bg-white/5 border border-white/10 backdrop-blur-sm space-y-6">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2.5">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center shadow-lg border border-white/20">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="text-xl font-extrabold tracking-tight">KOMPYUTER SAVODXONLIGI</div>
                <div className="text-xs text-blue-200">8-sinf • Kompyuter savodxonligi test platformasi</div>
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold leading-snug pt-2">
              O‘quvchilar va mentorlar uchun alohida parolli himoyalangan tizim
            </h1>
            <p className="text-sm text-blue-100/85 leading-relaxed">
              Har bir o‘quvchi o‘z shaxsiy login va paroli bilan kirib {totalTopics} ta mavzu hamda yakuniy imtihonni ishlaydi, xatolarini tahlil qiladi. Mentor esa alohida panelda barcha o‘quvchilar natijalarini tahlil qiladi.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl bg-white/10 border border-white/10 p-3.5">
              <div className="text-2xl font-bold">{totalTopics}</div>
              <div className="text-xs text-blue-200 mt-0.5">Asosiy mavzu</div>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/10 p-3.5">
              <div className="text-2xl font-bold">{totalQuestions}</div>
              <div className="text-xs text-blue-200 mt-0.5">Test savoli</div>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/10 p-3.5">
              <div className="text-2xl font-bold">60%</div>
              <div className="text-xs text-blue-200 mt-0.5">O‘tish bali</div>
            </div>
          </div>

        </div>

        {/* Right Login/Register Card */}
        <div className="lg:col-span-6 bg-white rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col justify-center space-y-6">
          {/* Portal Switch Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100">
            <button
              type="button"
              onClick={() => { setPortalTab('student_login'); setError(null); }}
              className={`py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition ${
                portalTab !== 'mentor_login'
                  ? 'bg-[#0F2547] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>O‘quvchi kirishi</span>
            </button>
            <button
              type="button"
              onClick={() => { setPortalTab('mentor_login'); setError(null); }}
              className={`py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition ${
                portalTab === 'mentor_login'
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Mentor kirishi</span>
            </button>
          </div>

          <div>
            <h2 className="text-xl font-bold text-[#0F2547]">
              {portalTab === 'mentor_login'
                ? 'Mentor boshqaruv paneliga kirish'
                : portalTab === 'student_register'
                ? 'Yangi o‘quvchi sifatida ro‘yxatdan o‘tish'
                : 'O‘quvchi shaxsiy kabinetiga kirish'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {portalTab === 'mentor_login'
                ? 'Faqat mentor login va paroli bilan tahlil va boshqaruv bo‘limiga kiriladi.'
                : 'O‘z login va parolingizni kiriting — barcha test natijalaringiz shaxsiy hisobingizda saqlanadi.'}
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {portalTab === 'student_register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">To‘liq ism-familiya</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Masalan: Sardorbek Aliyev"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Guruh nomi</label>
                  <input
                    type="text"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    placeholder="Masalan: 8-A sinf"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Login (username)</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Loginingizni kiriting"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Parol</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <button
              type="submit"
              className={`w-full py-3 rounded-xl font-bold text-sm text-white transition shadow-sm flex items-center justify-center gap-2 ${
                portalTab === 'mentor_login'
                  ? 'bg-amber-500 hover:bg-amber-600'
                  : 'bg-[#0F2547] hover:bg-[#193A6E]'
              }`}
            >
              <span>
                {portalTab === 'student_register'
                  ? 'Ro‘yxatdan o‘tish va kirish'
                  : portalTab === 'mentor_login'
                  ? 'Mentor sifatida kirish'
                  : 'O‘quvchi sifatida kirish'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {portalTab !== 'mentor_login' && (
            <div className="text-center text-xs text-slate-500 pt-2 border-t border-slate-100">
              {portalTab === 'student_login' ? (
                <>
                  Hisobingiz yo‘qmi?{' '}
                  <button
                    type="button"
                    onClick={() => { setPortalTab('student_register'); setError(null); }}
                    className="font-bold text-blue-700 hover:underline"
                  >
                    Yangi o‘quvchi sifatida ro‘yxatdan o‘ting
                  </button>
                </>
              ) : (
                <>
                  Allaqachon hisobingiz bormi?{' '}
                  <button
                    type="button"
                    onClick={() => { setPortalTab('student_login'); setError(null); }}
                    className="font-bold text-blue-700 hover:underline"
                  >
                    Tizimga kirish
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// STUDENT MISTAKES HUB (O‘quvchi uchun barcha xato savollarini tahlil qilish sahifasi)
// ============================================================================
const StudentMistakesHubView: React.FC<{
  attempts: Attempt[];
  topics: Topic[];
  allQuestions: Question[];
  unresolvedIds: Set<string>;
  onRetryMistakes: (qs: Question[]) => void;
  onGoTopics: () => void;
}> = ({ attempts, topics, allQuestions, unresolvedIds, onRetryMistakes, onGoTopics }) => {
  const [topicFilter, setTopicFilter] = useState('all');

  const qMap = useMemo(() => {
    const m: Record<string, Question> = {};
    for (const q of allQuestions) m[q.id] = q;
    return m;
  }, [allQuestions]);

  // Gather latest wrong answer info for each unresolved question
  const mistakeEntries = useMemo(() => {
    const latestWrongByQ: Record<string, { question: Question; lastAnswer: string; topicTitle: string; wrongCount: number }> = {};
    for (const att of attempts) {
      for (const r of att.results) {
        if (r.status === 'wrong' || r.status === 'unanswered') {
          const q = qMap[r.questionId];
          if (!q || !unresolvedIds.has(q.id)) continue;
          if (!latestWrongByQ[q.id]) {
            latestWrongByQ[q.id] = {
              question: q,
              lastAnswer: r.userAnswer,
              topicTitle: att.topicTitle,
              wrongCount: 1
            };
          } else {
            latestWrongByQ[q.id].wrongCount += 1;
          }
        }
      }
    }
    return Object.values(latestWrongByQ).filter((item) =>
      topicFilter === 'all' ? true : item.question.topicId === topicFilter
    );
  }, [attempts, qMap, unresolvedIds, topicFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2547]">Xatolarim tahlili</h1>
          <p className="text-sm text-slate-500">
            Barcha mavzular bo‘yicha xato yoki javobsiz qolgan savollaringiz — tushuntirishlarni o‘qing va qayta ishlab mustahkamlang.
          </p>
        </div>
        {mistakeEntries.length > 0 && (
          <button
            type="button"
            onClick={() => onRetryMistakes(mistakeEntries.map((m) => m.question))}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold shadow-sm shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Xato savollarni qayta ishlash ({mistakeEntries.length} ta)</span>
          </button>
        )}
      </div>

      {/* Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={topicFilter}
          onChange={(e) => setTopicFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm"
        >
          <option value="all">Barcha mavzular bo‘yicha ({unresolvedIds.size})</option>
          {topics.map((t) => (
            <option key={t.id} value={t.id}>{t.order}-mavzu: {t.shortTitle}</option>
          ))}
          <option value="final-exam">Yakuniy imtihon</option>
        </select>
      </div>

      {mistakeEntries.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
          <h2 className="text-lg font-bold text-slate-800">Tuzatilmagan xatolar yo‘q!</h2>
          <p className="text-sm text-slate-500">
            Testlarda xato qilingan savollar avtomatik shu yerda jamlanadi. To‘g‘ri qayta ishlaganingizda ro‘yxatdan chiqariladi.
          </p>
          <button
            type="button"
            onClick={onGoTopics}
            className="px-5 py-2.5 rounded-xl bg-[#0F2547] text-white text-sm font-semibold"
          >
            Mavzularga o‘tish
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {mistakeEntries.map((entry, idx) => {
            const q = entry.question;
            const correctDisplay =
              q.type === 'mcq' && q.options && q.correctOption
                ? `${q.correctOption}) ${q.options[q.correctOption]}`
                : (q.acceptedAnswers || [])[0] || '—';
            const userDisplay = !entry.lastAnswer
              ? 'Javob berilmagan'
              : q.type === 'mcq' && q.options
              ? `${entry.lastAnswer}) ${q.options[entry.lastAnswer as 'A' | 'B' | 'C' | 'D'] || ''}`
              : entry.lastAnswer;

            return (
              <div key={q.id} className="bg-white rounded-2xl border border-rose-200 p-5 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-bold">
                      Xato #{idx + 1}
                    </span>
                    <span className="text-xs font-semibold text-blue-700">{entry.topicTitle}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-xs">
                      {CATEGORY_META[q.category]}
                    </span>
                  </div>
                  <span className="text-xs text-rose-600 font-semibold">
                    {entry.wrongCount} marta xato qilingan
                  </span>
                </div>

                <p className="font-bold text-slate-900 text-sm sm:text-base">{q.text}</p>
                {q.code && <CodeBlock code={q.code} />}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className="p-3 rounded-xl bg-rose-50/60 border border-rose-200">
                    <div className="text-[11px] font-bold uppercase text-rose-500">Oxirgi javobingiz</div>
                    <div className="mt-1 font-medium text-rose-800">{userDisplay}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200">
                    <div className="text-[11px] font-bold uppercase text-emerald-600">To‘g‘ri javob</div>
                    <div className="mt-1 font-medium text-emerald-800">{correctDisplay}</div>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 space-y-1.5">
                  <div>
                    <strong className="text-[#0F2547]">Tushuntirish: </strong>
                    {q.explanation}
                  </div>
                  {q.codeExplanation && (
                    <div className="pt-1 border-t border-slate-200/70">
                      <strong className="text-indigo-700">Kod izohi: </strong>
                      {q.codeExplanation}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 1. HOME VIEW (STUDENT)
// ============================================================================
const HomeView: React.FC<{
  topics: Topic[];
  questions: Question[];
  attempts: Attempt[];
  bestAttemptByTopic: Record<string, Attempt>;
  completedTopicsCount: number;
  studentName: string;
  mistakeCount: number;
  onOpenTopic: (topicId: string) => void;
  onOpenFinalExam: () => void;
  onOpenMistakes: () => void;
  onOpenHistory: () => void;
}> = ({
  topics,
  questions,
  attempts,
  bestAttemptByTopic,
  completedTopicsCount,
  studentName,
  mistakeCount,
  onOpenTopic,
  onOpenFinalExam,
  onOpenMistakes,
  onOpenHistory
}) => {
  const overallProgress = topics.length > 0 ? Math.round((completedTopicsCount / topics.length) * 100) : 0;
  const avgScore = useMemo(() => {
    const regular = attempts.filter((a) => !a.isRetryMode);
    if (regular.length === 0) return 0;
    return Math.round(regular.reduce((s, a) => s + a.percentage, 0) / regular.length);
  }, [attempts]);

  const finalBest = bestAttemptByTopic['final-exam'];
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const chapters = useMemo(() => Array.from(new Set(topics.map((t) => t.chapter).filter(Boolean))) as string[], [topics]);
  const visibleTopics = useMemo(() => chapterFilter === 'all' ? topics : topics.filter((t) => t.chapter === chapterFilter), [topics, chapterFilter]);

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-gradient-to-br from-[#0F2547] via-[#153466] to-[#1E4687] text-white p-6 sm:p-8 shadow-lg relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-blue-400/10 blur-2xl pointer-events-none" />
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
          <div className="lg:col-span-2 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-blue-100">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Choraklik nazorat imtihoniga tayyorgarlik</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-snug">
              Xush kelibsiz, {studentName}! 8-sinf Kompyuter savodxonligi bilimlaringizni sinab ko‘ring.
            </h1>
            <p className="text-sm sm:text-base text-blue-100/90 max-w-2xl leading-relaxed">
              21 ta asosiy mavzuning har birida 30 tadan professional savol, 30 daqiqalik taymer, xatolar tahlili va faqat xato savollarni qayta ishlash imkoniyati. O‘tish chegarasi — 18/30 (60%).
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenTopic(topics[0]?.id || 'topic-1')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#0F2547] font-semibold text-sm hover:bg-blue-50 transition shadow-sm"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>1-mavzudan boshlash</span>
              </button>
              <button
                type="button"
                onClick={onOpenFinalExam}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-500/25 hover:bg-blue-500/35 border border-white/25 text-white font-semibold text-sm transition"
              >
                <Award className="w-4 h-4 text-amber-300" />
                <span>Umumiy yakuniy imtihon</span>
              </button>
              {mistakeCount > 0 && (
                <button
                  type="button"
                  onClick={onOpenMistakes}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/25 hover:bg-rose-500/35 border border-rose-300/30 text-white font-semibold text-sm transition"
                >
                  <RotateCcw className="w-4 h-4 text-rose-200" />
                  <span>Xatolarim ({mistakeCount})</span>
                </button>
              )}
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-blue-100 uppercase tracking-wider">Umumiy tayyorgarlik</span>
              <span className="text-xl font-bold text-white">{overallProgress}%</span>
            </div>
            <div className="w-full h-2.5 bg-white/15 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-sky-400 rounded-full transition-all duration-500"
                style={{ width: `${overallProgress}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="bg-white/10 rounded-xl p-2.5">
                <div className="text-lg font-bold">{completedTopicsCount}/{topics.length}</div>
                <div className="text-[11px] text-blue-200">O‘tilgan</div>
              </div>
              <div className="bg-white/10 rounded-xl p-2.5">
                <div className="text-lg font-bold">{avgScore}%</div>
                <div className="text-[11px] text-blue-200">O‘rtacha</div>
              </div>
              <div className="bg-white/10 rounded-xl p-2.5">
                <div className="text-lg font-bold">{mistakeCount}</div>
                <div className="text-[11px] text-blue-200">Xatolar</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#0F2547] text-amber-300 flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-[#0F2547]">Umumiy Yakuniy Imtihon</h2>
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                21 ta mavzudan 30 ta noyob savol
              </span>
            </div>
            <p className="text-sm text-slate-600 mt-1">
              Oldingi mavzu testlarining nusxasi bo‘lmagan 25 ta variantli va 5 ta yopiq savol • 30 daqiqa • 60% o‘tish chegarasi.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0 w-full md:w-auto justify-end">
          {finalBest && (
            <div className="text-right">
              <div className="text-xs text-slate-500">Eng yuqori natija</div>
              <div className={`text-sm font-bold ${finalBest.percentage >= 60 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {finalBest.score}/{finalBest.totalQuestions} ({finalBest.percentage}%)
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={onOpenFinalExam}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F2547] text-white text-sm font-semibold hover:bg-[#193A6E] transition"
          >
            <span>Imtihonga o‘tish</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#0F2547]">O‘quv dasturi — {topics.length} ta asosiy mavzu</h2>
            <p className="text-sm text-slate-500">Har bir mavzu alohida sahifada, 30 ta muvozanatli test bilan taqdim etiladi.</p>
          </div>
          {attempts.length > 0 && (
            <button
              type="button"
              onClick={onOpenHistory}
              className="text-sm font-semibold text-blue-700 hover:text-blue-900 inline-flex items-center gap-1"
            >
              <span>Barcha natijalar</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {chapters.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setChapterFilter('all')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition border ${
                chapterFilter === 'all' ? 'bg-[#0F2547] text-white border-[#0F2547]' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Barcha boblar ({topics.length})
            </button>
            {chapters.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setChapterFilter(ch)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition border ${
                  chapterFilter === ch ? 'bg-[#0F2547] text-white border-[#0F2547]' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {ch.split('.')[0]} ({topics.filter((t) => t.chapter === ch).length})
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleTopics.map((topic) => {
            const qCount = questions.filter((q) => q.topicId === topic.id).length;
            const best = bestAttemptByTopic[topic.id];
            const passed = best && best.percentage >= 60;
            return (
              <div
                key={topic.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-blue-300 transition flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-[#0F2547]/10 text-[#0F2547] text-xs font-bold">
                      {topic.order}-MAVZU
                    </span>
                    {best ? (
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          passed
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {passed ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                        {best.score}/{best.totalQuestions} ({best.percentage}%)
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400 font-medium">Ishlanmagan</span>
                    )}
                  </div>

                  <h3 className="font-bold text-base text-slate-900 leading-snug">
                    {topic.title.replace(/^\d+-MAVZU\.\s*/, '')}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">{topic.description}</p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {topic.technologies.slice(0, 3).map((tech, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium truncate max-w-[170px]">
                        {tech}
                      </span>
                    ))}
                    {topic.technologies.length > 3 && (
                      <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[11px] font-medium">
                        +{topic.technologies.length - 3} ta
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                      {qCount} savol
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-blue-600" />
                      30 daq
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenTopic(topic.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0F2547] text-white text-xs font-semibold hover:bg-[#1A3B70] transition"
                  >
                    <span>Sahifani ochish</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

// ============================================================================
// 2. TOPICS DIRECTORY VIEW
// ============================================================================
const TopicsDirectoryView: React.FC<{
  topics: Topic[];
  questions: Question[];
  bestAttemptByTopic: Record<string, Attempt>;
  onOpenTopic: (topicId: string) => void;
}> = ({ topics, questions, bestAttemptByTopic, onOpenTopic }) => {
  const [query, setQuery] = useState('');
  const filtered = topics.filter(
    (t) =>
      t.title.toLowerCase().includes(query.toLowerCase()) ||
      t.technologies.some((tech) => tech.toLowerCase().includes(query.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2547]">Barcha mavzular</h1>
          <p className="text-sm text-slate-500">Har bir mavzu alohida sahifada o‘rganiladi va baholanadi.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Mavzu yoki texnologiya qidirish..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div className="space-y-4">
        {filtered.map((topic) => {
          const qs = questions.filter((q) => q.topicId === topic.id);
          const mcqCount = qs.filter((q) => q.type === 'mcq').length;
          const openCount = qs.filter((q) => q.type === 'open').length;
          const best = bestAttemptByTopic[topic.id];
          return (
            <div
              key={topic.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm hover:border-blue-300 transition flex flex-col lg:flex-row lg:items-center justify-between gap-5"
            >
              <div className="space-y-2.5 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#0F2547] text-white text-xs font-bold">
                    {topic.order}-MAVZU
                  </span>
                  <span className="text-xs text-slate-500 font-medium">
                    {mcqCount} variantli • {openCount} yopiq • 30 daqiqa
                  </span>
                  {best && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        best.percentage >= 60 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      Eng yuqori: {best.score}/{best.totalQuestions} ({best.percentage}%)
                    </span>
                  )}
                </div>
                <h2 className="text-lg font-bold text-slate-900">{topic.title}</h2>
                <p className="text-sm text-slate-600">{topic.description}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {topic.technologies.map((tech, idx) => (
                    <span key={idx} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs">
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenTopic(topic.id)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0F2547] text-white text-sm font-semibold hover:bg-[#193A6E] transition shrink-0"
              >
                <span>Mavzu sahifasi</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 3. TOPIC DETAIL PAGE
// ============================================================================
const TopicDetailView: React.FC<{
  topic: Topic;
  topicQuestions: Question[];
  topicAttempts: Attempt[];
  onBack: () => void;
  onStartTest: () => void;
  onOpenAttempt: (attemptId: string) => void;
}> = ({ topic, topicQuestions, topicAttempts, onBack, onStartTest, onOpenAttempt }) => {
  const stats = useMemo(() => {
    const mcq = topicQuestions.filter((q) => q.type === 'mcq').length;
    const open = topicQuestions.filter((q) => q.type === 'open').length;
    const easy = topicQuestions.filter((q) => q.difficulty === 'easy').length;
    const medium = topicQuestions.filter((q) => q.difficulty === 'medium').length;
    const hard = topicQuestions.filter((q) => q.difficulty === 'hard').length;
    const withCode = topicQuestions.filter((q) => Boolean(q.code)).length;
    return { mcq, open, easy, medium, hard, withCode };
  }, [topicQuestions]);

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F2547]"
      >
        <ChevronLeft className="w-4 h-4" />
        <span>Barcha mavzularga qaytish</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#0F2547] text-white text-xs font-bold">
              <Layers className="w-3.5 h-3.5" />
              <span>{topic.order}-MAVZU SAHIFASI</span>
            </div>
            <h1 className="text-2xl font-bold text-[#0F2547] leading-snug">{topic.title}</h1>
            <p className="text-sm text-slate-600 leading-relaxed">{topic.description}</p>

            <div className="pt-2">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-3">
                O‘rganiladigan texnologiyalar va mavzular
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {topic.technologies.map((tech, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/80">
                    <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <span className="text-sm text-slate-700 font-medium">{tech}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {topicAttempts.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-[#0F2547]">Ushbu mavzu bo‘yicha urinishlaringiz</h2>
              <div className="divide-y divide-slate-100">
                {topicAttempts.map((att) => {
                  const grade = getGradeInfo(att.score, att.totalQuestions);
                  return (
                    <div key={att.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                          <span>{att.score}/{att.totalQuestions} ball ({att.percentage}%)</span>
                          {att.isRetryMode && (
                            <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[11px]">Xatolarni qayta ishlash</span>
                          )}
                          {att.isProvisional && (
                            <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 text-[11px]">Vaqtinchalik</span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">{formatDate(att.completedAt)} • {grade.label}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenAttempt(att.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0F2547] hover:bg-slate-50"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Tahlilni ko‘rish</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5 sticky top-20">
            <h2 className="text-lg font-bold text-[#0F2547]">Test parametrlari</h2>
            <div className="space-y-2.5 text-sm">
              <ParamRow label="Jami savollar" value={`${topicQuestions.length} ta (${topicQuestions.length} ball)`} />
              <ParamRow label="Variantli (A, B, C, D)" value={`${stats.mcq} ta`} />
              <ParamRow label="Yopiq (mustaqil javob)" value={`${stats.open} ta`} />
              <ParamRow label="Kodli savollar" value={`${stats.withCode} ta`} />
              <ParamRow label="Qiyinlik taqsimoti" value={`${stats.easy} oson • ${stats.medium} o‘rta • ${stats.hard} murakkab`} />
              <ParamRow label="Ajratilgan vaqt" value="30 daqiqa" />
              <ParamRow label="O‘tish chegarasi" value="18 ball (60%)" />
            </div>

            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200/80 text-xs text-blue-900 leading-relaxed">
              Test davomida javoblar to‘g‘ri yoki noto‘g‘riligi ko‘rsatilmaydi. Barcha natijalar va xatolar tahlili test yakunlangach ochiladi.
            </div>

            <button
              type="button"
              onClick={onStartTest}
              disabled={topicQuestions.length === 0}
              className="w-full py-3 rounded-xl bg-[#0F2547] hover:bg-[#193A6E] disabled:opacity-50 text-white font-semibold text-sm transition flex items-center justify-center gap-2 shadow-sm"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Testni boshlash (30 daqiqa)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const ParamRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0 gap-2">
    <span className="text-slate-500">{label}</span>
    <span className="font-semibold text-slate-900 text-right">{value}</span>
  </div>
);

// ============================================================================
// 4. FINAL EXAM INTRO VIEW
// ============================================================================
const FinalExamIntroView: React.FC<{
  topics: Topic[];
  examQuestions: Question[];
  examAttempts: Attempt[];
  completedTopicsCount: number;
  onStartExam: () => void;
  onOpenAttempt: (attemptId: string) => void;
}> = ({ topics, examQuestions, examAttempts, completedTopicsCount, onStartExam, onOpenAttempt }) => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="rounded-2xl bg-gradient-to-br from-[#0F2547] to-[#1D3E78] text-white p-6 sm:p-8 shadow-lg space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/30 text-amber-200 text-xs font-semibold">
          <Award className="w-4 h-4" />
          <span>CHORAKLIK NAZORAT — UMUMIY YAKUNIY IMTIHON</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold">8-sinf Kompyuter savodxonligi Yakuniy Imtihoni</h1>
        <p className="text-sm sm:text-base text-blue-100/90 leading-relaxed">
          Ushbu imtihon 3 ta bobdagi 21 ta mavzuning barchasini qamrab oladi. Savollar mavzu testlarining nusxasi emas — ular alohida tuzilgan 30 ta noyob imtihon savollaridir (25 ta variantli + 5 ta yopiq).
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="bg-white/10 rounded-xl p-3">
            <div className="text-xs text-blue-200">Savollar soni</div>
            <div className="text-xl font-bold mt-0.5">{examQuestions.length} ta</div>
          </div>
          <div className="bg-white/10 rounded-xl p-3">
            <div className="text-xs text-blue-200">Vaqt chegarasi</div>
            <div className="text-xl font-bold mt-0.5">30 daqiqa</div>
          </div>
          <div className="bg-white/10 rounded-xl p-3">
            <div className="text-xs text-blue-200">O‘tish bali</div>
            <div className="text-xl font-bold mt-0.5">18 / 30 (60%)</div>
          </div>
          <div className="bg-white/10 rounded-xl p-3">
            <div className="text-xs text-blue-200">O‘tilgan mavzular</div>
            <div className="text-xl font-bold mt-0.5">{completedTopicsCount} / {topics.length}</div>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={onStartExam}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0F2547] font-bold text-sm transition shadow-md"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Yakuniy imtihonni boshlash</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-[#0F2547]">Baholash mezonlari</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200">
            <div className="text-sm font-bold text-rose-700">0 – 17 ball</div>
            <div className="text-xs text-rose-600 mt-1">Talabga javob bermadi</div>
          </div>
          <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200">
            <div className="text-sm font-bold text-teal-700">18 – 22 ball</div>
            <div className="text-xs text-teal-600 mt-1">O‘tish chegarasidan muvaffaqiyatli o‘tdi</div>
          </div>
          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200">
            <div className="text-sm font-bold text-blue-700">23 – 26 ball</div>
            <div className="text-xs text-blue-600 mt-1">Yaxshi</div>
          </div>
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="text-sm font-bold text-emerald-700">27 – 30 ball</div>
            <div className="text-xs text-emerald-600 mt-1">A'lo</div>
          </div>
        </div>
      </div>

      {examAttempts.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-[#0F2547]">Yakuniy imtihon natijalaringiz</h2>
          <div className="divide-y divide-slate-100">
            {examAttempts.map((att) => (
              <div key={att.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    {att.score}/{att.totalQuestions} ball ({att.percentage}%)
                  </div>
                  <div className="text-xs text-slate-500">{formatDate(att.completedAt)}</div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAttempt(att.id)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0F2547] hover:bg-slate-50"
                >
                  Tahlilni ko‘rish
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 5. QUIZ RUNNER INTERFACE
// ============================================================================
const QuizRunnerView: React.FC<{
  topicId: string;
  topicTitle: string;
  quizQuestions: Question[];
  student: UserAccount;
  isRetry: boolean;
  onFinish: (attempt: Attempt) => void;
  onCancel: () => void;
}> = ({ topicId, topicTitle, quizQuestions, student, isRetry, onFinish, onCancel }) => {
  const TOTAL_SECONDS = isRetry ? Math.max(quizQuestions.length * 60, 300) : 30 * 60;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(TOTAL_SECONDS);
  const [confirmFinishOpen, setConfirmFinishOpen] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const startedAtRef = useRef(new Date().toISOString());
  const submittedRef = useRef(false);

  const submitQuiz = () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    const results: QuestionResult[] = quizQuestions.map((q) => {
      const userAns = (answers[q.id] || '').trim();
      if (q.type === 'mcq') {
        if (!userAns) return { questionId: q.id, userAnswer: '', status: 'unanswered', score: 0 };
        const isRight = userAns === q.correctOption;
        return { questionId: q.id, userAnswer: userAns, status: isRight ? 'correct' : 'wrong', score: isRight ? 1 : 0 };
      } else {
        const status = evaluateOpenAnswer(q, userAns);
        return { questionId: q.id, userAnswer: userAns, status, score: status === 'correct' ? 1 : 0 };
      }
    });

    const correctCount = results.filter((r) => r.status === 'correct').length;
    const wrongCount = results.filter((r) => r.status === 'wrong').length;
    const unansweredCount = results.filter((r) => r.status === 'unanswered').length;
    const pendingReviewCount = results.filter((r) => r.status === 'pending_review').length;
    const total = quizQuestions.length;
    const percentage = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    const attempt: Attempt = {
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      studentId: student.id,
      studentName: student.fullName,
      studentGroup: student.groupName,
      topicId,
      topicTitle,
      startedAt: startedAtRef.current,
      completedAt: new Date().toISOString(),
      durationSeconds: TOTAL_SECONDS - secondsLeft,
      totalQuestions: total,
      score: correctCount,
      percentage,
      correctCount,
      wrongCount,
      unansweredCount,
      pendingReviewCount,
      isProvisional: pendingReviewCount > 0,
      isRetryMode: isRetry,
      results
    };
    onFinish(attempt);
  };

  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (secondsLeft === 0 && !submittedRef.current) {
      submitQuiz();
    }
  }, [secondsLeft]);

  const currentQ = quizQuestions[currentIndex];
  const answeredCount = useMemo(
    () => quizQuestions.filter((q) => (answers[q.id] || '').trim().length > 0).length,
    [quizQuestions, answers]
  );
  const unansweredCount = quizQuestions.length - answeredCount;
  const progressPct = quizQuestions.length > 0 ? Math.round((answeredCount / quizQuestions.length) * 100) : 0;

  if (!currentQ) {
    return (
      <div className="bg-white rounded-2xl p-8 text-center border border-slate-200">
        <p className="text-slate-600">Savollar topilmadi.</p>
        <button type="button" onClick={onCancel} className="mt-4 px-4 py-2 bg-[#0F2547] text-white rounded-xl text-sm">
          Orqaga qaytish
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmExitOpen(true)}
              className="text-xs font-semibold text-slate-500 hover:text-rose-600 inline-flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Chiqish
            </button>
            <span className="text-slate-300">|</span>
            <span className="text-xs font-semibold text-blue-700 truncate">
              {isRetry ? 'Xato savollarni qayta ishlash' : topicTitle}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-40 sm:w-56 h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-[#0F2547] rounded-full transition-all duration-300" style={{ width: `${progressPct}%` }} />
            </div>
            <span className="text-xs font-semibold text-slate-600">
              {answeredCount}/{quizQuestions.length} javob berildi
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl font-mono text-sm font-bold border ${
              secondsLeft <= 60
                ? 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse'
                : secondsLeft <= 300
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : 'bg-slate-50 text-[#0F2547] border-slate-200'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{formatTimer(secondsLeft)}</span>
          </div>
          <button
            type="button"
            onClick={() => setConfirmFinishOpen(true)}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition shadow-sm"
          >
            Testni yakunlash
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-lg bg-[#0F2547] text-white text-xs font-bold">
                Savol {currentIndex + 1} / {quizQuestions.length}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${DIFFICULTY_META[currentQ.difficulty].badge}`}>
                {DIFFICULTY_META[currentQ.difficulty].label}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                {CATEGORY_META[currentQ.category]}
              </span>
            </div>
            <span className="text-xs font-semibold text-slate-400">
              {currentQ.type === 'mcq' ? 'Variantli (1 ball)' : 'Yopiq savol (1 ball)'}
            </span>
          </div>

          <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-relaxed">{currentQ.text}</h2>
          {currentQ.code && <CodeBlock code={currentQ.code} />}

          {currentQ.type === 'mcq' && currentQ.options && (
            <div className="space-y-2.5 pt-1">
              {(['A', 'B', 'C', 'D'] as const).map((letter) => {
                const selected = answers[currentQ.id] === letter;
                return (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: letter }))}
                    className={`w-full text-left p-4 rounded-xl border-2 transition flex items-start gap-3.5 ${
                      selected ? 'border-[#0F2547] bg-blue-50/70 shadow-sm' : 'border-slate-200 hover:border-blue-300 hover:bg-slate-50'
                    }`}
                  >
                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${selected ? 'bg-[#0F2547] text-white' : 'bg-slate-100 text-slate-700'}`}>
                      {letter}
                    </span>
                    <span className="text-sm sm:text-[15px] text-slate-800 leading-snug pt-0.5">{currentQ.options![letter]}</span>
                  </button>
                );
              })}
            </div>
          )}

          {currentQ.type === 'open' && (
            <div className="space-y-2.5 pt-1">
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">Javobingizni kiriting:</label>
              {currentQ.requiresMentorReview ? (
                <textarea
                  rows={4}
                  value={answers[currentQ.id] || ''}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [currentQ.id]: e.target.value }))}
                  placeholder="Javobingizni aniq va qisqa yozing..."
                  className="w-full p-3.5 rounded-xl border-2 border-slate-200 focus:border-[#0F2547] focus:outline-none text-sm text-slate-900"
                />
              ) : (
                <input
                  type="text"
                  value={answers[currentQ.id] || ''}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [currentQ.id]: e.target.value }))}
                  placeholder="Aniq atama, sintaksis yoki kod qismini yozing..."
                  className="w-full p-3.5 rounded-xl border-2 border-slate-200 focus:border-[#0F2547] focus:outline-none text-sm font-mono text-slate-900"
                />
              )}
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                {currentQ.requiresMentorReview
                  ? 'Mazmunan baholanadigan savol: kalitga mos kelmasa mentor tekshiruviga yuboriladi.'
                  : 'Avtomatik tekshiriladigan aniq javob kalitiga ega savol.'}
              </p>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Oldingi savol</span>
            </button>

            {currentIndex < quizQuestions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIndex((i) => Math.min(quizQuestions.length - 1, i + 1))}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0F2547] hover:bg-[#193A6E] text-white text-sm font-semibold transition"
              >
                <span>Keyingi savol</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmFinishOpen(true)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Testni yakunlash</span>
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0F2547]">Savollar navigatsiyasi</h3>
            <span className="text-xs text-slate-500">{quizQuestions.length} ta savol</span>
          </div>

          <div className="grid grid-cols-6 gap-2">
            {quizQuestions.map((q, idx) => {
              const isCurrent = idx === currentIndex;
              const isAnswered = (answers[q.id] || '').trim().length > 0;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`h-9 rounded-lg text-xs font-bold transition border ${
                    isCurrent
                      ? 'bg-[#0F2547] text-white border-[#0F2547] ring-2 ring-blue-300'
                      : isAnswered
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2 text-xs text-slate-600">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2"><span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-400" />Javob berilgan</span>
              <span className="font-bold text-emerald-700">{answeredCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2"><span className="w-3 h-3 rounded bg-slate-100 border border-slate-300" />Javob berilmagan</span>
              <span className="font-bold text-slate-700">{unansweredCount}</span>
            </div>
          </div>
        </div>
      </div>

      {confirmFinishOpen && (
        <Modal onClose={() => setConfirmFinishOpen(false)} title="Testni yakunlashni tasdiqlang">
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Siz <strong>{answeredCount}</strong> ta savolga javob berdingiz.
              {unansweredCount > 0 ? (
                <span className="text-amber-700 font-medium"> Hali <strong>{unansweredCount}</strong> ta savol javobsiz qolgan.</span>
              ) : (
                <span className="text-emerald-700 font-medium"> Barcha savollarga javob belgilangan!</span>
              )}
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setConfirmFinishOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700">
                Davom etish
              </button>
              <button type="button" onClick={submitQuiz} className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold">
                Ha, yakunlash
              </button>
            </div>
          </div>
        </Modal>
      )}

      {confirmExitOpen && (
        <Modal onClose={() => setConfirmExitOpen(false)} title="Testdan chiqmoqchimisiz?">
          <div className="space-y-4">
            <p className="text-sm text-slate-600">Agar hozir chiqsangiz, joriy urinishdagi javoblaringiz saqlanmaydi.</p>
            <div className="flex justify-end gap-2.5">
              <button type="button" onClick={() => setConfirmExitOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700">Qolish</button>
              <button type="button" onClick={onCancel} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold">Chiqish</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

// ============================================================================
// 6. RESULTS & ERROR ANALYSIS VIEW
// ============================================================================
const ResultsAndAnalysisView: React.FC<{
  attempt?: Attempt;
  allQuestions: Question[];
  isMentorView?: boolean;
  onRetryWrong: (wrongQuestions: Question[], topicId: string) => void;
  onRetakeFull: (topicId: string) => void;
  onBackHome: () => void;
}> = ({ attempt, allQuestions, isMentorView = false, onRetryWrong, onRetakeFull, onBackHome }) => {
  const [filterStatus, setFilterStatus] = useState<'all' | 'wrong' | 'correct' | 'pending_review'>('all');

  if (!attempt) {
    return (
      <div className="bg-white rounded-2xl p-8 text-center border border-slate-200">
        <p className="text-slate-600">Natija topilmadi.</p>
        <button type="button" onClick={onBackHome} className="mt-4 px-4 py-2 bg-[#0F2547] text-white rounded-xl text-sm">
          Orqaga qaytish
        </button>
      </div>
    );
  }

  const grade = getGradeInfo(attempt.score, attempt.totalQuestions);
  const questionMap = useMemo(() => {
    const m: Record<string, Question> = {};
    for (const q of allQuestions) m[q.id] = q;
    return m;
  }, [allQuestions]);

  const pieData = [
    { name: 'To‘g‘ri', value: attempt.correctCount, color: '#059669' },
    { name: 'Noto‘g‘ri', value: attempt.wrongCount, color: '#DC2626' },
    { name: 'Javobsiz', value: attempt.unansweredCount, color: '#94A3B8' },
    ...(attempt.pendingReviewCount > 0 ? [{ name: 'Mentor tekshiruvida', value: attempt.pendingReviewCount, color: '#D97706' }] : [])
  ].filter((d) => d.value > 0);

  const categoryChartData = useMemo(() => {
    const counts: Record<QuestionCategory, { name: string; correct: number; total: number }> = {
      theory: { name: 'Nazariya', correct: 0, total: 0 },
      terms: { name: 'Atamalar', correct: 0, total: 0 },
      code_analysis: { name: 'Amaliy tahlil', correct: 0, total: 0 },
      bug_finding: { name: 'Xato topish', correct: 0, total: 0 },
      practical: { name: 'Amaliy', correct: 0, total: 0 }
    };
    for (const r of attempt.results) {
      const q = questionMap[r.questionId];
      if (!q) continue;
      counts[q.category].total += 1;
      if (r.status === 'correct') counts[q.category].correct += 1;
    }
    return Object.values(counts)
      .filter((c) => c.total > 0)
      .map((c) => ({ name: c.name, foiz: Math.round((c.correct / c.total) * 100) }));
  }, [attempt, questionMap]);

  const wrongQuestions = useMemo(() => {
    return attempt.results
      .filter((r) => r.status === 'wrong' || r.status === 'unanswered')
      .map((r) => questionMap[r.questionId])
      .filter(Boolean);
  }, [attempt, questionMap]);

  const filteredResults = attempt.results.filter((r) => {
    if (filterStatus === 'all') return true;
    if (filterStatus === 'wrong') return r.status === 'wrong' || r.status === 'unanswered';
    return r.status === filterStatus;
  });

  return (
    <div className="space-y-6">
      {attempt.isProvisional && (
        <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 flex items-start gap-3 text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-sm">
            <strong>Vaqtinchalik natija:</strong> {attempt.pendingReviewCount} ta yopiq savol mentor tekshiruvini kutmoqda.
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-blue-700 uppercase tracking-wider">{attempt.topicTitle}</div>
            <h1 className="text-2xl font-bold text-[#0F2547] mt-1">Test natijalari</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              O‘quvchi: {attempt.studentName} {attempt.studentGroup ? `(${attempt.studentGroup})` : ''} • {formatDate(attempt.completedAt)} • Vaqt: {formatTimer(attempt.durationSeconds)}
            </p>
          </div>
          <div className={`px-4 py-2.5 rounded-xl border font-bold text-sm ${grade.bgClass} ${grade.colorClass}`}>
            {grade.label}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <StatCard label="Umumiy ball" value={`${attempt.score} / ${attempt.totalQuestions}`} accent="text-[#0F2547]" />
          <StatCard label="Foiz ko‘rsatkichi" value={`${attempt.percentage}%`} accent={grade.passed ? 'text-emerald-600' : 'text-rose-600'} />
          <StatCard label="To‘g‘ri javoblar" value={`${attempt.correctCount}`} accent="text-emerald-600" />
          <StatCard label="Noto‘g‘ri javoblar" value={`${attempt.wrongCount}`} accent="text-rose-600" />
          <StatCard label="Javobsiz" value={`${attempt.unansweredCount}`} accent="text-slate-500" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-4">
            <h3 className="text-sm font-bold text-[#0F2547] mb-2">Natijalar taqsimoti</h3>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={48} outerRadius={78} paddingAngle={3}>
                    {pieData.map((entry, idx) => <Cell key={idx} fill={entry.color} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap justify-center gap-3 text-xs mt-1">
              {pieData.map((d, i) => (
                <span key={i} className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                  {d.name}: {d.value}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-4">
            <h3 className="text-sm font-bold text-[#0F2547] mb-2">Yo‘nalishlar bo‘yicha o‘zlashtirish (%)</h3>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number) => `${v}%`} />
                  <Bar dataKey="foiz" fill="#1E40AF" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {!isMentorView && (
          <div className="flex flex-wrap gap-3 pt-2 border-t border-slate-100">
            {wrongQuestions.length > 0 && (
              <button
                type="button"
                onClick={() => onRetryWrong(wrongQuestions, attempt.topicId)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold transition"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Faqat xato savollarni qayta ishlash ({wrongQuestions.length} ta)</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onRetakeFull(attempt.topicId)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F2547] hover:bg-[#193A6E] text-white text-sm font-semibold transition"
            >
              <Play className="w-4 h-4" />
              <span>To‘liq testni qaytadan ishlash</span>
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold transition"
            >
              <span>Bosh sahifaga qaytish</span>
            </button>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#0F2547]">Xatolar tahlili va tushuntirishlar</h2>
            <p className="text-xs text-slate-500">Har bir savol bo‘yicha javob, to‘g‘ri kalit va texnik izoh.</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {([
              ['all', `Barchasi (${attempt.results.length})`],
              ['wrong', `Xato/Javobsiz (${attempt.wrongCount + attempt.unansweredCount})`],
              ['correct', `To‘g‘ri (${attempt.correctCount})`],
              ...(attempt.pendingReviewCount > 0 ? [['pending_review', `Tekshiruvda (${attempt.pendingReviewCount})`]] : [])
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilterStatus(key as typeof filterStatus)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  filterStatus === key ? 'bg-[#0F2547] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {filteredResults.map((res, idx) => {
            const q = questionMap[res.questionId];
            if (!q) return null;
            const correctDisplay =
              q.type === 'mcq' && q.options && q.correctOption
                ? `${q.correctOption}) ${q.options[q.correctOption]}`
                : (q.acceptedAnswers || [])[0] || '—';
            const userDisplay = !res.userAnswer
              ? 'Javob berilmagan'
              : q.type === 'mcq' && q.options
              ? `${res.userAnswer}) ${q.options[res.userAnswer as 'A' | 'B' | 'C' | 'D'] || ''}`
              : res.userAnswer;

            return (
              <div
                key={res.questionId}
                className={`rounded-xl border p-4 sm:p-5 space-y-3 ${
                  res.status === 'correct'
                    ? 'border-emerald-200 bg-emerald-50/30'
                    : res.status === 'pending_review'
                    ? 'border-amber-200 bg-amber-50/40'
                    : 'border-rose-200 bg-rose-50/30'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#0F2547]">#{idx + 1}</span>
                    <span className="text-xs px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                      {CATEGORY_META[q.category]}
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      res.status === 'correct'
                        ? 'bg-emerald-100 text-emerald-800'
                        : res.status === 'pending_review'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {res.status === 'correct' && <><CheckCircle2 className="w-3.5 h-3.5" /> To‘g‘ri (+1)</>}
                    {res.status === 'wrong' && <><XCircle className="w-3.5 h-3.5" /> Noto‘g‘ri (0)</>}
                    {res.status === 'unanswered' && <><AlertTriangle className="w-3.5 h-3.5" /> Javobsiz (0)</>}
                    {res.status === 'pending_review' && <><Clock className="w-3.5 h-3.5" /> Mentor tekshiruvida</>}
                  </span>
                </div>

                <p className="text-sm sm:text-base font-semibold text-slate-900">{q.text}</p>
                {q.code && <CodeBlock code={q.code} />}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className="p-3 rounded-lg bg-white border border-slate-200">
                    <div className="text-[11px] font-semibold uppercase text-slate-400">O‘quvchi javobi</div>
                    <div className={`mt-1 font-medium ${res.status === 'correct' ? 'text-emerald-700' : 'text-rose-700'}`}>{userDisplay}</div>
                  </div>
                  <div className="p-3 rounded-lg bg-white border border-slate-200">
                    <div className="text-[11px] font-semibold uppercase text-slate-400">To‘g‘ri javob</div>
                    <div className="mt-1 font-medium text-emerald-700">{correctDisplay}</div>
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-white/90 border border-slate-200 text-xs sm:text-sm text-slate-700 space-y-1.5">
                  <div><strong className="text-[#0F2547]">Tushuntirish: </strong>{q.explanation}</div>
                  {q.codeExplanation && (
                    <div className="pt-1 border-t border-slate-100">
                      <strong className="text-indigo-700">Kod izohi: </strong>{q.codeExplanation}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const StatCard: React.FC<{ label: string; value: string; accent: string }> = ({ label, value, accent }) => (
  <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-3.5 text-center">
    <div className="text-xs text-slate-500">{label}</div>
    <div className={`text-xl font-bold mt-1 ${accent}`}>{value}</div>
  </div>
);

// ============================================================================
// 7. STUDENT HISTORY VIEW
// ============================================================================
const HistoryView: React.FC<{
  attempts: Attempt[];
  onOpenAttempt: (attemptId: string) => void;
  onGoTopics: () => void;
}> = ({ attempts, onOpenAttempt, onGoTopics }) => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F2547]">Natijalarim tarixi</h1>
        <p className="text-sm text-slate-500">Shaxsiy hisobingizdagi barcha yakunlangan testlar va yakuniy imtihonlar.</p>
      </div>

      {attempts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <BarChart3 className="w-10 h-10 text-slate-300 mx-auto" />
          <div className="text-base font-bold text-slate-700">Hozircha natijalar mavjud emas</div>
          <p className="text-sm text-slate-500">Birinchi mavzu testini ishlang — barcha natijalar shu yerda saqlanadi.</p>
          <button type="button" onClick={onGoTopics} className="mt-2 px-5 py-2.5 rounded-xl bg-[#0F2547] text-white text-sm font-semibold">
            Mavzularga o‘tish
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Mavzu / Imtihon</th>
                  <th className="px-4 py-3">Ball</th>
                  <th className="px-4 py-3">Holat</th>
                  <th className="px-4 py-3">Sana</th>
                  <th className="px-4 py-3 text-right">Amal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attempts.map((att) => {
                  const grade = getGradeInfo(att.score, att.totalQuestions);
                  return (
                    <tr key={att.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {att.topicTitle}
                        {att.isRetryMode && (
                          <span className="ml-2 px-1.5 py-0.5 text-[10px] rounded bg-indigo-50 text-indigo-700">Qayta ishlash</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-bold text-[#0F2547]">{att.score}/{att.totalQuestions} ({att.percentage}%)</td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${grade.bgClass} ${grade.colorClass}`}>
                          {att.isProvisional ? 'Tekshiruvda' : grade.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">{formatDate(att.completedAt)}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenAttempt(att.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#0F2547]/5 hover:bg-[#0F2547] hover:text-white text-[#0F2547] text-xs font-semibold transition"
                        >
                          Tahlil
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 8. MENTOR PANEL VIEW (Analitika, O‘quvchilar boshqaruvi, Natijalar, Tekshiruv, CRUD, Bulut)
// ============================================================================
const MentorPanelView: React.FC<{
  topics: Topic[];
  questions: Question[];
  attempts: Attempt[];
  users: UserAccount[];
  cloudConfig: CloudConfig;
  onSaveCloudConfig: (cfg: CloudConfig) => void;
  onSyncNow: () => void;
  onAddUser: (u: UserAccount) => void;
  onDeleteUser: (id: string) => void;
  onResetPassword: (id: string, newPass: string) => void;
  onAddTopic: (t: Topic) => void;
  onUpdateTopic: (t: Topic) => void;
  onAddQuestion: (q: Question) => void;
  onUpdateQuestion: (q: Question) => void;
  onDeleteQuestion: (id: string) => void;
  onImportQuestions: (qs: Question[]) => void;
  onReviewDecision: (attemptId: string, questionId: string, isCorrect: boolean) => void;
  onOpenAttempt: (attemptId: string) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}> = ({
  topics,
  questions,
  attempts,
  users,
  cloudConfig,
  onSaveCloudConfig,
  onSyncNow,
  onAddUser,
  onDeleteUser,
  onResetPassword,
  onAddTopic,
  onUpdateTopic,
  onAddQuestion,
  onUpdateQuestion,
  onDeleteQuestion,
  onImportQuestions,
  onReviewDecision,
  onOpenAttempt,
  showToast
}) => {
  const [tab, setTab] = useState<'analytics' | 'results' | 'reviews' | 'students' | 'topics' | 'questions' | 'cloud'>('analytics');
  const [onlyBelow60, setOnlyBelow60] = useState(false);
  const [resultTopicFilter, setResultTopicFilter] = useState('all');
  const [resultSearch, setResultSearch] = useState('');

  // Student management state
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentLogin, setNewStudentLogin] = useState('');
  const [newStudentPass, setNewStudentPass] = useState('123456');
  const [newStudentGroup, setNewStudentGroup] = useState('8-A sinf');
  const [resetPassModal, setResetPassModal] = useState<{ user: UserAccount; pass: string } | null>(null);

  // Cloud config form
  const [sbUrl, setSbUrl] = useState(cloudConfig.supabaseUrl);
  const [sbKey, setSbKey] = useState(cloudConfig.supabaseAnonKey);
  const [sbEnabled, setSbEnabled] = useState(cloudConfig.enabled);

  // Topic & Question modals
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
  const [isAddingTopic, setIsAddingTopic] = useState(false);
  const [qTopicFilter, setQTopicFilter] = useState<string>('topic-1');
  const [qSearch, setQSearch] = useState('');
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [isAddingQuestion, setIsAddingQuestion] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const [jsonInput, setJsonInput] = useState('');

  const studentAccounts = useMemo(() => users.filter((u) => u.role === 'student'), [users]);

  const filteredAttempts = useMemo(() => {
    return attempts.filter((a) => {
      if (onlyBelow60 && a.percentage >= 60) return false;
      if (resultTopicFilter !== 'all' && a.topicId !== resultTopicFilter) return false;
      if (resultSearch.trim() && !a.studentName.toLowerCase().includes(resultSearch.toLowerCase())) return false;
      return true;
    });
  }, [attempts, onlyBelow60, resultTopicFilter, resultSearch]);

  const pendingItems = useMemo(() => {
    const items: Array<{ attempt: Attempt; result: QuestionResult; question: Question }> = [];
    const qMap: Record<string, Question> = {};
    for (const q of questions) qMap[q.id] = q;
    for (const att of attempts) {
      for (const r of att.results) {
        if (r.status === 'pending_review' && qMap[r.questionId]) {
          items.push({ attempt: att, result: r, question: qMap[r.questionId] });
        }
      }
    }
    return items;
  }, [attempts, questions]);

  // Deep Analytics Computations
  const topicAnalytics = useMemo(() => {
    return topics.map((t) => {
      const topicAtts = attempts.filter((a) => a.topicId === t.id && !a.isRetryMode);
      const avg = topicAtts.length > 0 ? Math.round(topicAtts.reduce((s, a) => s + a.percentage, 0) / topicAtts.length) : 0;
      const passRate = topicAtts.length > 0 ? Math.round((topicAtts.filter((a) => a.percentage >= 60).length / topicAtts.length) * 100) : 0;
      return { name: `${t.order}-mavzu`, title: t.shortTitle, ortacha: avg, otish: passRate, urinish: topicAtts.length };
    });
  }, [topics, attempts]);

  const mostMissedQuestions = useMemo(() => {
    const qMap: Record<string, Question> = {};
    for (const q of questions) qMap[q.id] = q;
    const stats: Record<string, { q: Question; wrong: number; total: number }> = {};
    for (const att of attempts) {
      for (const r of att.results) {
        const q = qMap[r.questionId];
        if (!q) continue;
        if (!stats[q.id]) stats[q.id] = { q, wrong: 0, total: 0 };
        stats[q.id].total += 1;
        if (r.status === 'wrong' || r.status === 'unanswered') stats[q.id].wrong += 1;
      }
    }
    return Object.values(stats)
      .filter((s) => s.wrong > 0)
      .sort((a, b) => b.wrong - a.wrong)
      .slice(0, 8);
  }, [attempts, questions]);

  const studentSummaries = useMemo(() => {
    return studentAccounts.map((st) => {
      const stAtts = attempts.filter((a) => a.studentId === st.id && !a.isRetryMode);
      const avg = stAtts.length > 0 ? Math.round(stAtts.reduce((s, a) => s + a.percentage, 0) / stAtts.length) : 0;
      const passedTopics = new Set(stAtts.filter((a) => a.percentage >= 60).map((a) => a.topicId)).size;
      const latest = stAtts[0];
      return { student: st, attemptsCount: stAtts.length, avg, passedTopics, latest };
    });
  }, [studentAccounts, attempts]);

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (qTopicFilter !== 'all' && q.topicId !== qTopicFilter) return false;
      if (qSearch.trim() && !q.text.toLowerCase().includes(qSearch.toLowerCase())) return false;
      return true;
    });
  }, [questions, qTopicFilter, qSearch]);

  const handleExportCSV = () => {
    const headers = ['Oquvchi', 'Guruh', 'Mavzu', 'Ball', 'Jami', 'Foiz', 'Holat', 'Sana'];
    const rows = filteredAttempts.map((a) => {
      const grade = getGradeInfo(a.score, a.totalQuestions);
      return [
        `"${a.studentName.replace(/"/g, '""')}"`,
        `"${(a.studentGroup || '').replace(/"/g, '""')}"`,
        `"${a.topicTitle.replace(/"/g, '""')}"`,
        a.score,
        a.totalQuestions,
        `${a.percentage}%`,
        `"${a.isProvisional ? 'Tekshiruvda' : grade.label}"`,
        `"${formatDate(a.completedAt)}"`
      ].join(',');
    });
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kompyuter-savodxonligi-natijalar-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Natijalar CSV formatida yuklab olindi!');
  };

  const handleExportJSON = () => {
    const payload = { exportedAt: new Date().toISOString(), schemaVersion: '2.0', topics, questions, attempts, users: studentAccounts };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kompyuter-savodxonligi-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Barcha ma’lumotlar JSON formatida eksport qilindi!');
  };

  const handleJSONImportSubmit = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      const arr: Question[] = Array.isArray(parsed) ? parsed : parsed.questions;
      if (!Array.isArray(arr) || arr.length === 0) {
        showToast('JSON ichida savollar massivi topilmadi.', 'error');
        return;
      }
      const valid = arr.every((q) => q.text && q.topicId && q.type && q.difficulty && q.category && q.explanation);
      if (!valid) {
        showToast('Ba’zi savollarda majburiy maydonlar yetishmayapti.', 'error');
        return;
      }
      onImportQuestions(arr);
      setJsonInput('');
      setJsonModalOpen(false);
    } catch {
      showToast('JSON formati noto‘g‘ri! Sintaksisni tekshiring.', 'error');
    }
  };

  const handleAddStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const login = newStudentLogin.trim().toLowerCase();
    if (!newStudentName.trim() || !login || newStudentPass.length < 4) {
      showToast('Ism, login va kamida 4 belgili parol kiriting.', 'error');
      return;
    }
    if (users.some((u) => u.username.toLowerCase() === login)) {
      showToast('Bu login band!', 'error');
      return;
    }
    onAddUser({
      id: `student-${Date.now()}`,
      fullName: newStudentName.trim(),
      username: login,
      passwordHash: simpleHash(newStudentPass),
      role: 'student',
      groupName: newStudentGroup.trim() || '8-A sinf',
      createdAt: new Date().toISOString()
    });
    setNewStudentName('');
    setNewStudentLogin('');
    setNewStudentPass('123456');
  };

  const below60Count = attempts.filter((a) => a.percentage < 60).length;
  const overallAvg = attempts.length > 0 ? Math.round(attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2547]">Mentor tahlil va boshqaruv markazi</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            O‘quvchilar natijalarini tahlil qiling, hisoblar va savollarni boshqaring, masofaviy hosting uchun bulutli bazani ulang.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleExportCSV} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition">
            <FileSpreadsheet className="w-4 h-4" />
            <span>CSV eksport</span>
          </button>
          <button type="button" onClick={handleExportJSON} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F2547] hover:bg-[#193A6E] text-white text-xs font-semibold transition">
            <Download className="w-4 h-4" />
            <span>JSON zaxira</span>
          </button>
          <button type="button" onClick={() => setJsonModalOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold transition">
            <Upload className="w-4 h-4" />
            <span>JSON import</span>
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard label="O‘quvchilar" value={`${studentAccounts.length} nafar`} accent="text-[#0F2547]" />
        <StatCard label="Jami urinishlar" value={`${attempts.length} ta`} accent="text-blue-700" />
        <StatCard label="O‘rtacha o‘zlashtirish" value={`${overallAvg}%`} accent="text-emerald-600" />
        <StatCard label="60% dan past" value={`${below60Count} ta`} accent="text-rose-600" />
        <StatCard label="Tekshiruvda" value={`${pendingItems.length} ta`} accent="text-amber-600" />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
        {([
          ['analytics', 'Analitika'],
          ['results', `Natijalar (${attempts.length})`],
          ['reviews', `Tekshiruv (${pendingItems.length})`],
          ['students', `O‘quvchilar (${studentAccounts.length})`],
          ['topics', `Mavzular (${topics.length})`],
          ['questions', `Savollar (${questions.length})`],
          ['cloud', 'Hosting / Bulut']
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
              tab === key ? 'bg-[#0F2547] text-white' : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: DEEP ANALYTICS */}
      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-bold text-[#0F2547] flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-blue-600" />
                  Mavzular bo‘yicha o‘rtacha natija (%)
                </h2>
                <span className="text-xs text-slate-400">O‘tish chegarasi: 60%</span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topicAnalytics} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v: number) => `${v}%`} />
                    <Bar dataKey="ortacha" name="O‘rtacha %" fill="#1E40AF" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <h2 className="text-base font-bold text-[#0F2547]">O‘quvchilar reytingi va holati</h2>
              <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
                {studentSummaries.map(({ student, attemptsCount, avg, passedTopics, latest }) => (
                  <div key={student.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                    <div>
                      <div className="font-semibold text-slate-900">{student.fullName}</div>
                      <div className="text-xs text-slate-500">
                        {student.groupName || 'Guruhsiz'} • {attemptsCount} ta urinish • {passedTopics} mavzu o‘tildi
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`font-bold ${avg >= 60 ? 'text-emerald-600' : attemptsCount === 0 ? 'text-slate-400' : 'text-rose-600'}`}>
                        {attemptsCount > 0 ? `${avg}%` : '—'}
                      </div>
                      {latest && (
                        <button type="button" onClick={() => onOpenAttempt(latest.id)} className="text-[11px] text-blue-700 hover:underline">
                          Oxirgi test
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Most Missed Questions */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h2 className="text-base font-bold text-[#0F2547]">Eng ko‘p xato qilinadigan savollar (Qayta tushuntirish uchun)</h2>
            {mostMissedQuestions.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                O‘quvchilar testlarni ishlagach, eng ko‘p xato qilingan savollar avtomatik shu jadvalda ko‘rinadi.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {mostMissedQuestions.map(({ q, wrong, total }, idx) => (
                  <div key={q.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-rose-600">#{idx + 1}</span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600">{CATEGORY_META[q.category]}</span>
                        <span className="text-slate-400">{q.topicId}</span>
                      </div>
                      <p className="text-sm font-medium text-slate-900">{q.text}</p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold shrink-0">
                      {wrong}/{total} xato ({Math.round((wrong / total) * 100)}%)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: RESULTS */}
      {tab === 'results' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                value={resultSearch}
                onChange={(e) => setResultSearch(e.target.value)}
                placeholder="O‘quvchi ismi bo‘yicha..."
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <select
                value={resultTopicFilter}
                onChange={(e) => setResultTopicFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm bg-white"
              >
                <option value="all">Barcha mavzular</option>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>{t.order}-mavzu: {t.shortTitle}</option>
                ))}
                <option value="final-exam">Umumiy yakuniy imtihon</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setOnlyBelow60((v) => !v)}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
                onlyBelow60 ? 'bg-rose-600 text-white border-rose-600' : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>60% dan past natijalarni ajratish</span>
            </button>
          </div>

          {filteredAttempts.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">Tanlangan filtr bo‘yicha natijalar topilmadi.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">O‘quvchi</th>
                    <th className="px-3 py-2.5">Mavzu</th>
                    <th className="px-3 py-2.5">Ball</th>
                    <th className="px-3 py-2.5">Holat</th>
                    <th className="px-3 py-2.5">Sana</th>
                    <th className="px-3 py-2.5 text-right">Xatolar tahlili</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAttempts.map((a) => {
                    const grade = getGradeInfo(a.score, a.totalQuestions);
                    return (
                      <tr key={a.id} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-slate-900">{a.studentName}</div>
                          {a.studentGroup && <div className="text-[11px] text-slate-400">{a.studentGroup}</div>}
                        </td>
                        <td className="px-3 py-2.5 text-slate-700">{a.topicTitle}</td>
                        <td className="px-3 py-2.5 font-bold">
                          <span className={a.percentage < 60 ? 'text-rose-600' : 'text-emerald-700'}>
                            {a.score}/{a.totalQuestions} ({a.percentage}%)
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${grade.bgClass} ${grade.colorClass}`}>
                            {a.isProvisional ? 'Tekshiruvda' : grade.label}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-xs text-slate-500">{formatDate(a.completedAt)}</td>
                        <td className="px-3 py-2.5 text-right">
                          <button type="button" onClick={() => onOpenAttempt(a.id)} className="text-xs font-semibold text-blue-700 hover:underline">
                            Batafsil ko‘rish
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PENDING REVIEWS */}
      {tab === 'reviews' && (
        <div className="space-y-4">
          {pendingItems.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              <ClipboardCheck className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
              Hozircha mentor tekshiruvini kutayotgan yopiq javoblar yo‘q.
            </div>
          ) : (
            pendingItems.map(({ attempt, result, question }) => (
              <div key={`${attempt.id}-${result.questionId}`} className="bg-white rounded-2xl border border-amber-200 p-5 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-500">
                    O‘quvchi: <strong className="text-slate-900">{attempt.studentName}</strong> • {attempt.topicTitle}
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">Tekshiruv kutilmoqda</span>
                </div>
                <p className="font-semibold text-slate-900 text-sm">{question.text}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200">
                    <div className="text-[11px] font-bold uppercase text-blue-700">O‘quvchi javobi</div>
                    <div className="mt-1 text-slate-900">{result.userAnswer}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                    <div className="text-[11px] font-bold uppercase text-emerald-700">Namunaviy javob / Izoh</div>
                    <div className="mt-1 text-slate-800">{question.explanation}</div>
                  </div>
                </div>
                <div className="flex justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onReviewDecision(attempt.id, result.questionId, false)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 border border-rose-200 text-xs font-bold transition"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Noto‘g‘ri (0 ball)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onReviewDecision(attempt.id, result.questionId, true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>To‘g‘ri (+1 ball)</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: STUDENTS ACCOUNT MANAGEMENT */}
      {tab === 'students' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-[#0F2547] flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-blue-600" />
              Yangi o‘quvchi qo‘shish
            </h2>
            <form onSubmit={handleAddStudentSubmit} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Ism-familiya</label>
                <input value={newStudentName} onChange={(e) => setNewStudentName(e.target.value)} required placeholder="Masalan: Dilshod Bekov" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Login</label>
                <input value={newStudentLogin} onChange={(e) => setNewStudentLogin(e.target.value)} required placeholder="dilshod" className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Parol</label>
                <input value={newStudentPass} onChange={(e) => setNewStudentPass(e.target.value)} required className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Guruh</label>
                <input value={newStudentGroup} onChange={(e) => setNewStudentGroup(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0F2547] hover:bg-[#193A6E] text-white text-xs font-bold">
                O‘quvchi hisobini yaratish
              </button>
            </form>
          </div>

          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h2 className="text-base font-bold text-[#0F2547]">Ro‘yxatdan o‘tgan o‘quvchilar ({studentAccounts.length})</h2>
            <div className="divide-y divide-slate-100">
              {studentAccounts.map((st) => (
                <div key={st.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                  <div>
                    <div className="font-bold text-slate-900">{st.fullName}</div>
                    <div className="text-xs text-slate-500">
                      Login: <code className="font-mono text-blue-700">{st.username}</code> • Guruh: {st.groupName || '—'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setResetPassModal({ user: st, pass: '' })}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Parolni almashtirish
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteUser(st.id)}
                      className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50"
                      title="O‘chirish"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: TOPICS MANAGEMENT */}
      {tab === 'topics' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button type="button" onClick={() => setIsAddingTopic(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2547] hover:bg-[#193A6E] text-white text-xs font-semibold">
              <Plus className="w-4 h-4" />
              <span>Yangi mavzu qo‘shish</span>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {topics.map((t) => (
              <div key={t.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-blue-700">{t.order}-MAVZU</span>
                    <span className="text-xs text-slate-500">{questions.filter((q) => q.topicId === t.id).length} ta savol</span>
                  </div>
                  <h3 className="font-bold text-slate-900 mt-1">{t.title}</h3>
                  <p className="text-xs text-slate-600 mt-1">{t.description}</p>
                </div>
                <div className="flex justify-end pt-2 border-t border-slate-100">
                  <button type="button" onClick={() => setEditingTopic(t)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0F2547] hover:bg-slate-50">
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Mavzuni tahrirlash</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: QUESTIONS MANAGEMENT */}
      {tab === 'questions' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <select value={qTopicFilter} onChange={(e) => setQTopicFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>{t.order}-mavzu: {t.shortTitle}</option>
                ))}
                <option value="final-exam">Umumiy yakuniy imtihon</option>
                <option value="all">Barcha savollar ({questions.length})</option>
              </select>
              <input type="text" value={qSearch} onChange={(e) => setQSearch(e.target.value)} placeholder="Savol matnidan qidirish..." className="px-3 py-2 rounded-xl border border-slate-200 text-sm w-56" />
            </div>

            <button type="button" onClick={() => setIsAddingQuestion(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2547] hover:bg-[#193A6E] text-white text-xs font-semibold">
              <Plus className="w-4 h-4" />
              <span>Savol qo‘shish</span>
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredQuestions.map((q, idx) => (
              <div key={q.id} className="py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-[#0F2547]">#{idx + 1}</span>
                    <span className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${DIFFICULTY_META[q.difficulty].badge}`}>{DIFFICULTY_META[q.difficulty].label}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px]">
                      {q.type === 'mcq' ? `Kalit: ${q.correctOption}` : `Kalit: ${(q.acceptedAnswers || [])[0] || ''}`}
                    </span>
                    <span className="text-[11px] text-slate-400">{CATEGORY_META[q.category]}</span>
                  </div>
                  <p className="text-sm font-medium text-slate-900">{q.text}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button type="button" onClick={() => setEditingQuestion(q)} className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:text-[#0F2547] hover:bg-slate-50" title="Tahrirlash">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => setDeleteConfirmId(q.id)} className="p-2 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50" title="O‘chirish">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: HOSTING & CLOUD SYNC (SUPABASE) */}
      {tab === 'cloud' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0F2547]">Masofaviy Hosting va Supabase ulash</h2>
                <p className="text-xs text-slate-500">Barcha o‘quvchilar uydan ishlaganda natijalar umumiy bazaga tushishi uchun</p>
              </div>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Supabase Project URL</label>
                <input
                  type="url"
                  value={sbUrl}
                  onChange={(e) => setSbUrl(e.target.value)}
                  placeholder="https://xxxxx.supabase.co"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Supabase Anon Public Key</label>
                <input
                  type="password"
                  value={sbKey}
                  onChange={(e) => setSbKey(e.target.value)}
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input type="checkbox" checked={sbEnabled} onChange={(e) => setSbEnabled(e.target.checked)} />
                <span>Bulutli sinxronizatsiyani yoqish</span>
              </label>
              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => onSaveCloudConfig({ supabaseUrl: sbUrl.trim(), supabaseAnonKey: sbKey.trim(), enabled: sbEnabled })}
                  className="px-4 py-2 rounded-xl bg-[#0F2547] hover:bg-[#193A6E] text-white text-xs font-semibold"
                >
                  Sozlamalarni saqlash
                </button>
                {cloudConfig.enabled && (
                  <button
                    type="button"
                    onClick={onSyncNow}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    Hozir sinxronlash
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-[#0F2547]">Supabase SQL sxemasi (1 marta ishga tushiring)</h3>
            <p className="text-xs text-slate-500">
              Supabase SQL Editor da quyidagi kodni ishga tushiring — barcha o‘quvchilar natijalari markaziy bazada saqlanadi.
            </p>
            <CodeBlock code={SUPABASE_SQL_SCHEMA} label="PostgreSQL / Supabase SQL" />
          </div>
        </div>
      )}

      {/* MODALS */}
      {resetPassModal && (
        <Modal onClose={() => setResetPassModal(null)} title={`Parolni yangilash: ${resetPassModal.user.fullName}`}>
          <div className="space-y-4">
            <input
              type="text"
              value={resetPassModal.pass}
              onChange={(e) => setResetPassModal({ ...resetPassModal, pass: e.target.value })}
              placeholder="Yangi parol (kamida 4 belgi)"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setResetPassModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Bekor qilish</button>
              <button
                type="button"
                onClick={() => {
                  if (resetPassModal.pass.length < 4) {
                    showToast('Parol kamida 4 belgidan iborat bo‘lsin.', 'error');
                    return;
                  }
                  onResetPassword(resetPassModal.user.id, resetPassModal.pass);
                  setResetPassModal(null);
                }}
                className="px-4 py-2 rounded-xl bg-[#0F2547] text-white text-sm font-semibold"
              >
                Yangilash
              </button>
            </div>
          </div>
        </Modal>
      )}

      {(isAddingTopic || editingTopic) && (
        <TopicEditorModal
          initial={editingTopic}
          nextOrder={topics.length + 1}
          onClose={() => { setIsAddingTopic(false); setEditingTopic(null); }}
          onSave={(t) => {
            if (editingTopic) onUpdateTopic(t);
            else onAddTopic(t);
            setIsAddingTopic(false);
            setEditingTopic(null);
          }}
        />
      )}

      {(isAddingQuestion || editingQuestion) && (
        <QuestionEditorModal
          initial={editingQuestion}
          defaultTopicId={qTopicFilter === 'all' ? 'topic-1' : qTopicFilter}
          topics={topics}
          onClose={() => { setIsAddingQuestion(false); setEditingQuestion(null); }}
          onSave={(q) => {
            if (editingQuestion) onUpdateQuestion(q);
            else onAddQuestion(q);
            setIsAddingQuestion(false);
            setEditingQuestion(null);
          }}
        />
      )}

      {deleteConfirmId && (
        <Modal onClose={() => setDeleteConfirmId(null)} title="Savolni o‘chirish">
          <div className="space-y-4">
            <p className="text-sm text-slate-600">Ushbu test savolini butunlay o‘chirib tashlamoqchimisiz?</p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDeleteConfirmId(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Bekor qilish</button>
              <button type="button" onClick={() => { onDeleteQuestion(deleteConfirmId); setDeleteConfirmId(null); }} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold">O‘chirish</button>
            </div>
          </div>
        </Modal>
      )}

      {jsonModalOpen && (
        <Modal onClose={() => setJsonModalOpen(false)} title="Savollarni JSON orqali import qilish">
          <div className="space-y-3">
            <input
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => setJsonInput(String(reader.result || ''));
                reader.readAsText(file);
              }}
              className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 file:font-semibold"
            />
            <textarea
              rows={7}
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder='[{"id":"custom-1","topicId":"topic-1","type":"mcq","difficulty":"easy","category":"theory","text":"...","options":{"A":"...","B":"...","C":"...","D":"..."},"correctOption":"A","explanation":"..."}]'
              className="w-full p-3 rounded-xl border border-slate-200 font-mono text-xs"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setJsonModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Bekor qilish</button>
              <button type="button" onClick={handleJSONImportSubmit} className="px-4 py-2 rounded-xl bg-[#0F2547] text-white text-sm font-semibold">Import qilish</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

// ============================================================================
// SHARED MODALS
// ============================================================================
const Modal: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({
  title,
  onClose,
  children
}) => (
  <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-xl border border-slate-200">
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
        <h3 className="font-bold text-[#0F2547]">{title}</h3>
        <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 text-slate-500">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="p-5">{children}</div>
    </div>
  </div>
);

const TopicEditorModal: React.FC<{
  initial: Topic | null;
  nextOrder: number;
  onClose: () => void;
  onSave: (t: Topic) => void;
}> = ({ initial, nextOrder, onClose, onSave }) => {
  const [title, setTitle] = useState(initial?.title || `${nextOrder}-MAVZU. `);
  const [shortTitle, setShortTitle] = useState(initial?.shortTitle || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [techText, setTechText] = useState((initial?.technologies || []).join('\n'));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      id: initial?.id || `topic-${Date.now()}`,
      order: initial?.order || nextOrder,
      title: title.trim(),
      shortTitle: shortTitle.trim() || title.trim().slice(0, 28),
      description: description.trim(),
      technologies: techText.split('\n').map((s) => s.trim()).filter(Boolean)
    });
  };

  return (
    <Modal title={initial ? 'Mavzuni tahrirlash' : 'Yangi mavzu qo‘shish'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Mavzu nomi</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Qisqa nom</label>
          <input value={shortTitle} onChange={(e) => setShortTitle(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Tavsif</label>
          <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Texnologiyalar (har birini yangi qatordan)</label>
          <textarea rows={5} value={techText} onChange={(e) => setTechText(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Bekor qilish</button>
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#0F2547] text-white text-sm font-semibold">Saqlash</button>
        </div>
      </form>
    </Modal>
  );
};

const QuestionEditorModal: React.FC<{
  initial: Question | null;
  defaultTopicId: string;
  topics: Topic[];
  onClose: () => void;
  onSave: (q: Question) => void;
}> = ({ initial, defaultTopicId, topics, onClose, onSave }) => {
  const [topicId, setTopicId] = useState(initial?.topicId || defaultTopicId);
  const [type, setType] = useState<QuestionType>(initial?.type || 'mcq');
  const [difficulty, setDifficulty] = useState<Difficulty>(initial?.difficulty || 'medium');
  const [category, setCategory] = useState<QuestionCategory>(initial?.category || 'theory');
  const [text, setText] = useState(initial?.text || '');
  const [code, setCode] = useState(initial?.code || '');
  const [optA, setOptA] = useState(initial?.options?.A || '');
  const [optB, setOptB] = useState(initial?.options?.B || '');
  const [optC, setOptC] = useState(initial?.options?.C || '');
  const [optD, setOptD] = useState(initial?.options?.D || '');
  const [correctOption, setCorrectOption] = useState<'A' | 'B' | 'C' | 'D'>(initial?.correctOption || 'A');
  const [acceptedStr, setAcceptedStr] = useState((initial?.acceptedAnswers || []).join(', '));
  const [requiresMentorReview, setRequiresMentorReview] = useState(Boolean(initial?.requiresMentorReview));
  const [explanation, setExplanation] = useState(initial?.explanation || '');
  const [codeExplanation, setCodeExplanation] = useState(initial?.codeExplanation || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !explanation.trim()) return;
    const base: Question = {
      id: initial?.id || `q-${Date.now()}`,
      topicId,
      type,
      difficulty,
      category,
      text: text.trim(),
      code: code.trim() || undefined,
      explanation: explanation.trim(),
      codeExplanation: codeExplanation.trim() || undefined
    };
    if (type === 'mcq') {
      base.options = { A: optA.trim(), B: optB.trim(), C: optC.trim(), D: optD.trim() };
      base.correctOption = correctOption;
    } else {
      base.acceptedAnswers = acceptedStr.split(',').map((s) => s.trim()).filter(Boolean);
      base.requiresMentorReview = requiresMentorReview;
    }
    onSave(base);
  };

  return (
    <Modal title={initial ? 'Savolni tahrirlash' : 'Yangi test savoli qo‘shish'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3 text-sm">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Mavzu</label>
            <select value={topicId} onChange={(e) => setTopicId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white">
              {topics.map((t) => (
                <option key={t.id} value={t.id}>{t.order}-mavzu: {t.shortTitle}</option>
              ))}
              <option value="final-exam">Yakuniy imtihon</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Savol turi</label>
            <select value={type} onChange={(e) => setType(e.target.value as QuestionType)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white">
              <option value="mcq">Variantli (A, B, C, D)</option>
              <option value="open">Yopiq (mustaqil javob)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Qiyinlik</label>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white">
              <option value="easy">Oson</option>
              <option value="medium">O‘rta</option>
              <option value="hard">Murakkab</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Yo‘nalish</label>
            <select value={category} onChange={(e) => setCategory(e.target.value as QuestionCategory)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white">
              <option value="theory">Nazariy bilim</option>
              <option value="terms">Atamalar va prinsip</option>
              <option value="code_analysis">Kod tahlili</option>
              <option value="bug_finding">Xato topish</option>
              <option value="practical">Amaliy vaziyat</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Savol matni</label>
          <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} required className="w-full px-3 py-2 rounded-xl border border-slate-200" />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Kod bloki (ixtiyoriy)</label>
          <textarea rows={3} value={code} onChange={(e) => setCode(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs" />
        </div>

        {type === 'mcq' ? (
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input value={optA} onChange={(e) => setOptA(e.target.value)} required placeholder="A varianti" className="px-3 py-2 rounded-xl border border-slate-200" />
              <input value={optB} onChange={(e) => setOptB(e.target.value)} required placeholder="B varianti" className="px-3 py-2 rounded-xl border border-slate-200" />
              <input value={optC} onChange={(e) => setOptC(e.target.value)} required placeholder="C varianti" className="px-3 py-2 rounded-xl border border-slate-200" />
              <input value={optD} onChange={(e) => setOptD(e.target.value)} required placeholder="D varianti" className="px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">To‘g‘ri javob kaliti</label>
              <select value={correctOption} onChange={(e) => setCorrectOption(e.target.value as 'A' | 'B' | 'C' | 'D')} className="px-3 py-2 rounded-xl border border-slate-200 bg-white">
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
                <option value="D">D</option>
              </select>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Qabul qilinadigan javoblar (vergul bilan)</label>
              <input value={acceptedStr} onChange={(e) => setAcceptedStr(e.target.value)} required className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs" />
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-700">
              <input type="checkbox" checked={requiresMentorReview} onChange={(e) => setRequiresMentorReview(e.target.checked)} />
              <span>Aniq mos kelmasa mentor tekshiruviga yuborilsin</span>
            </label>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Tushuntirish</label>
          <textarea rows={2} value={explanation} onChange={(e) => setExplanation(e.target.value)} required className="w-full px-3 py-2 rounded-xl border border-slate-200" />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Kod izohi (ixtiyoriy)</label>
          <input value={codeExplanation} onChange={(e) => setCodeExplanation(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200">Bekor qilish</button>
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#0F2547] text-white font-semibold">Saqlash</button>
        </div>
      </form>
    </Modal>
  );
};