import { Injectable, signal } from '@angular/core';

export type Lang = 'en' | 'om' | 'am';

const DICT: Record<Lang, Record<string, string>> = {
  en: {
    platform: 'Platform', dashboard: 'Dashboard', familySpaces: 'Family spaces', notifications: 'Notifications', account: 'Account', myProfile: 'My profile',
    signOut: 'Sign out', signIn: 'Sign in', searchPlaceholder: 'Search family memories, people, events...', messages: 'Messages', role: 'Role',
    familySpace: 'Family space', members: 'Members', albums: 'Albums', memories: 'Memories', events: 'Events', feed: 'Feed', tree: 'Tree',
    exportData: 'Export data (JSON)', more: 'More', copyright: 'All rights reserved.', privatePlatform: 'Private family platform',
    language: 'Language', english: 'English', oromo: 'Oromo', amharic: 'Amharic'
  },
  om: {
    platform: 'Waltajjii', dashboard: 'Daashboordii', familySpaces: 'Iddoowwan maatii', notifications: 'Beeksisa', account: 'Herrega', myProfile: 'Piroofaayilii koo',
    signOut: "Ba'i", signIn: 'Seeni', searchPlaceholder: 'Yaadannoo, namoota, taateewwan maatii barbaadi...', messages: 'Ergaawwan', role: 'Gahee',
    familySpace: 'Iddoo maatii', members: 'Miseensota', albums: 'Albamoota', memories: 'Yaadannoowwan', events: 'Taateewwan', feed: 'Oduu', tree: 'Mukaa maatii',
    exportData: 'Daataa al-ergi (JSON)', more: 'Dabalata', copyright: 'Mirgi hundi eegameera.', privatePlatform: 'Waltajjii maatii dhuunfaa',
    language: 'Afaan', english: 'Ingiliffa', oromo: 'Afaan Oromoo', amharic: 'Amaaraa'
  },
  am: {
    platform: 'መድረክ', dashboard: 'ዳሽቦርድ', familySpaces: 'የቤተሰብ ቦታዎች', notifications: 'ማሳወቂያዎች', account: 'መለያ', myProfile: 'የእኔ መገለጫ',
    signOut: 'ውጣ', signIn: 'ግባ', searchPlaceholder: 'የቤተሰብ ትዝታዎችን፣ ሰዎችን፣ ክስተቶችን ፈልግ...', messages: 'መልዕክቶች', role: 'ሚና',
    familySpace: 'የቤተሰብ ቦታ', members: 'አባላት', albums: 'አልበሞች', memories: 'ትዝታዎች', events: 'ክስተቶች', feed: 'ፊድ', tree: 'የቤተሰብ ዛፍ',
    exportData: 'ውሂብ ላክ (JSON)', more: 'ተጨማሪ', copyright: 'መብቱ በህግ የተጠበቀ ነው።', privatePlatform: 'የግል የቤተሰብ መድረክ',
    language: 'ቋንቋ', english: 'እንግሊዝኛ', oromo: 'ኦሮምኛ', amharic: 'አማርኛ'
  }
};

@Injectable({ providedIn: 'root' })
export class LanguageService {
  lang = signal<Lang>((localStorage.getItem('fh_lang') as Lang) || 'en');
  readonly options: { code: Lang; label: string }[] = [
    { code: 'en', label: 'EN' },
    { code: 'om', label: 'OM' },
    { code: 'am', label: 'AM' },
  ];

  /** Set active language (persisted). Default is English. */
  setLang(l: Lang) {
    const next = (l === 'om' || l === 'am' || l === 'en') ? l : 'en';
    this.lang.set(next);
    localStorage.setItem('fh_lang', next);
    document.documentElement.lang = next;
  }

  /** Translate a UI key with English fallback. */
  t(key: string): string {
    const l = this.lang();
    return DICT[l]?.[key] || DICT.en[key] || key;
  }
}
