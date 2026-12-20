import type { LanguageCode } from './types';

export interface Translations {
  dashboard: string;
  pdfStudio: string;
  dataStudio: string;
  fileTools: string;
  notes: string;
  aiAssistant: string;
  downloadCenter: string;
  settings: string;
  helpDocs: string;
  online: string;
  offline: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  quickActions: string;
  coreTools: string;
  recentlyUsed: string;
  favorites: string;
  localStorage: string;
  futureRoadmap: string;
  installApp: string;
}

export const TRANSLATIONS: Record<LanguageCode, Translations> = {
  en: {
    dashboard: 'Dashboard',
    pdfStudio: 'PDF Studio',
    dataStudio: 'Data Studio',
    fileTools: 'File Tools',
    notes: 'Notes',
    aiAssistant: 'AI Assistant',
    downloadCenter: 'Download Center',
    settings: 'Settings',
    helpDocs: 'Help & Privacy',
    online: 'Online',
    offline: 'Offline Mode',
    welcomeTitle: 'Your Intelligence. Your Tools. Your Freedom.',
    welcomeSubtitle:
      'Process documents, clean spreadsheets, convert files, and manage notes directly on your device—with zero mandatory subscriptions.',
    quickActions: 'Quick Actions',
    coreTools: 'Core Software Modules',
    recentlyUsed: 'Recently Used',
    favorites: 'Favorites',
    localStorage: 'Local Storage',
    futureRoadmap: 'Planned Expansion Architecture',
    installApp: 'Install App',
  },
  hi: {
    dashboard: 'डैशबोर्ड',
    pdfStudio: 'PDF स्टूडियो',
    dataStudio: 'डेटा स्टूडियो',
    fileTools: 'फ़ाइल टूल्स',
    notes: 'नोट्स',
    aiAssistant: 'AI सहायक',
    downloadCenter: 'डाउनलोड सेंटर',
    settings: 'सेटिंग्स',
    helpDocs: 'मदद और गोपनीयता',
    online: 'ऑनलाइन',
    offline: 'ऑफ़लाइन मोड',
    welcomeTitle: 'आपकी बुद्धिमत्ता। आपके टूल्स। आपकी आज़ादी।',
    welcomeSubtitle:
      'बिना किसी अनिवार्य सब्सक्रिप्शन के सीधे अपने डिवाइस पर PDF, डेटा, फ़ाइलें और नोट्स सुरक्षित रूप से प्रबंधित करें।',
    quickActions: 'त्वरित कार्य',
    coreTools: 'मुख्य सॉफ्टवेयर मॉड्यूल',
    recentlyUsed: 'हाल ही में प्रयुक्त',
    favorites: 'पसंदीदा',
    localStorage: 'लोकल स्टोरेज',
    futureRoadmap: 'आगामी विस्तार योजना',
    installApp: 'ऐप इंस्टॉल करें',
  },
  ur: {
    dashboard: 'ڈیش بورڈ',
    pdfStudio: 'PDF اسٹوڈیو',
    dataStudio: 'ڈیٹا اسٹوڈیو',
    fileTools: 'فائل ٹولز',
    notes: 'نوٹس',
    aiAssistant: 'AI اسسٹنٹ',
    downloadCenter: 'ڈاؤن لوڈ سینٹر',
    settings: 'ترتیبات',
    helpDocs: 'مدد اور رازداری',
    online: 'آن لائن',
    offline: 'آف لائن موڈ',
    welcomeTitle: 'آپ کی ذہانت۔ آپ کے ٹولز۔ آپ کی آزادی۔',
    welcomeSubtitle:
      'بغیر کسی لازمی سبسکرپشن کے براہ راست اپنے ڈیوائس پر PDF، ڈیٹا، فائلیں اور نوٹس محفوظ طریقے سے استعمال کریں۔',
    quickActions: 'فوری اقدامات',
    coreTools: 'بنیادی سافٹ ویئر ماڈیولز',
    recentlyUsed: 'حال ہی میں استعمال شدہ',
    favorites: 'پسندیدہ',
    localStorage: 'لوکل اسٹوریج',
    futureRoadmap: 'آئندہ توسیع کا منصوبہ',
    installApp: 'ایپ انسٹال کریں',
  },
};
