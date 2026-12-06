import { Injectable, signal } from '@angular/core';

export type Lang = 'en' | 'om' | 'am';

const DICT: Record<Lang, Record<string, string>> = {
  en: {
    platform:'Platform', dashboard:'Dashboard', familySpaces:'Family spaces', notifications:'Notifications', account:'Account', myProfile:'My profile',
    signOut:'Sign out', signIn:'Sign in', searchPlaceholder:'Search family memories, people, events...', messages:'Messages', role:'Role',
    familySpace:'Family space', members:'Members', albums:'Albums', memories:'Memories', events:'Events', feed:'Feed', tree:'Tree',
    exportData:'Export data (JSON)', more:'More', copyright:'All rights reserved.', privatePlatform:'Private family platform',
    language:'Language', english:'English', oromo:'Oromo', amharic:'Amharic',
    welcomeBack:'Welcome back', createSpace:'Create family private space', signUp:'Sign up', emailOrPhone:'Email address or phone', password:'Password',
    continueGoogle:'Continue with Google', setupRequired:'setup required', fullName:'Full name', email:'Email address', phone:'Phone number', dob:'Date of birth',
    confirmPassword:'Confirm password', acceptTerms:'I accept the terms and policies', createAccount:'Create account', alreadyHave:'Already have an account?',
    systemConfiguration:'System Configuration', subscriptionManagement:'Subscription Management', applicablePolicies:'Applicable Policies', saveChanges:'Save Changes', refresh:'Refresh',
    subscription:'Subscription', plans:'Plans', overview:'Overview', logout:'Logout',
    confirmPassword2:"Confirm password",
    createFamilySpace:"Create family space",
    joinFamilySpace:"Join family space",
    settings:"Settings",
    policies:"Policies",
    billing:"Billing",
    status:"Status",
    active:"Active",
    inactive:"Inactive",
    cancel:"Cancel",
    reactivate:"Reactivate",
    choosePlan:"Choose a plan",
    currentPlan:"Current plan",
    invoices:"Invoices",
    noInvoices:"No invoices yet.",
    platformOverview:"Platform overview",
    platformOverviewDesc:"Monitor FamilyHub health, growth, and community safety at a glance.",
    systemsOperational:"Systems operational",
    refreshData:"Refresh data",
    totalUsers:"Total users",
    familySpacesLabel:"Family spaces",
    postsShared:"Posts shared",
    mediaAssets:"Media assets",
    platformActivity:"Platform activity",
    communityEngagement:"Community engagement overview",
    systemStatus:"System status",
    coreServices:"Core platform services",
    recentFamilySpaces:"Recent family spaces",
    recentUsers:"Recent users",
    recentAudit:"Recent audit activity",
    securityAdminEvents:"Security and administration events",
    noFamiliesYet:"No family spaces to display yet.",
    noUsersYet:"No users to display yet.",
    adminConsoleReady:"Admin console ready"
  },
  om: {
    platform:'Waltajjii', dashboard:'Daashboordii', familySpaces:'Iddoowwan maatii', notifications:'Beeksisa', account:'Herrega', myProfile:'Piroofaayilii koo',
    signOut:"Ba'i", signIn:'Seeni', searchPlaceholder:'Yaadannoo, namoota, taateewwan maatii barbaadi...', messages:'Ergaawwan', role:'Gahee',
    familySpace:'Iddoo maatii', members:'Miseensota', albums:'Albamoota', memories:'Yaadannoowwan', events:'Taateewwan', feed:'Oduu', tree:'Mukaa maatii',
    exportData:'Daataa al-ergi (JSON)', more:'Dabalata', copyright:'Mirgi hundi eegameera.', privatePlatform:'Waltajjii maatii dhuunfaa',
    language:'Afaan', english:'Ingiliffa', oromo:'Afaan Oromoo', amharic:'Amaaraa',
    welcomeBack:'Baga nagaan deebi\'tan', createSpace:'Iddoo maatii dhuunfaa uumi', signUp:'Galmaa\'i', emailOrPhone:'Imeelii ykn bilbila', password:'Jecha icciitii',
    continueGoogle:'Google waliin itti fufi', setupRequired:'qindaa\'ina barbaada', fullName:'Maqaa guutuu', email:'Teessoo imeelii', phone:'Lakkoofsa bilbilaa', dob:'Guyyaa dhalootaa',
    confirmPassword:'Jecha icciitii mirkaneessi', acceptTerms:'Haala fi imaammata nan fudhadha', createAccount:'Herrega uumi', alreadyHave:'Herrega qabdaa?',
    systemConfiguration:'Qindaa\'ina Sirnaa', subscriptionManagement:'Bulchiinsa Galmee', applicablePolicies:'Imaammata Hojjetaman', saveChanges:'Jijjiirama Olkaa\'i', refresh:'Haaromsi',
    subscription:'Galmee', plans:'Karoora', overview:'Cuunfaa', logout:"Ba'i"
  },
  am: {
    platform:'መድረክ', dashboard:'ዳሽቦርድ', familySpaces:'የቤተሰብ ቦታዎች', notifications:'ማሳወቂያዎች', account:'መለያ', myProfile:'የእኔ መገለጫ',
    signOut:'ውጣ', signIn:'ግባ', searchPlaceholder:'የቤተሰብ ትውስታዎችን፣ ሰዎችን፣ ክስተቶችን ፈልግ...', messages:'መልዕክቶች', role:'ሚና',
    familySpace:'የቤተሰብ ቦታ', members:'አባላት', albums:'አልበሞች', memories:'ትውስታዎች', events:'ክስተቶች', feed:'ፊድ', tree:'የቤተሰብ ዛፍ',
    exportData:'ውሂብ ላክ (JSON)', more:'ተጨማሪ', copyright:'መብቱ የተጠበቀ ነው።', privatePlatform:'የግል የቤተሰብ መድረክ',
    language:'ቋንቋ', english:'እንግሊዝኛ', oromo:'ኦሮምኛ', amharic:'አማርኛ',
    welcomeBack:'እንኳን በደህና ተመለሱ', createSpace:'የቤተሰብ ግል ቦታ ፍጠር', signUp:'ተመዝገብ', emailOrPhone:'ኢሜይል ወይም ስልክ', password:'የይለፍ ቃል',
    continueGoogle:'በGoogle ቀጥል', setupRequired:'ማዋቀር ያስፈልጋል', fullName:'ሙሉ ስም', email:'ኢሜይል አድራሻ', phone:'ስልክ ቁጥር', dob:'የትውልድ ቀን',
    confirmPassword:'የይለፍ ቃል አረጋግጥ', acceptTerms:'ውሎችን እና ፖሊሲዎችን እቀበላለሁ', createAccount:'መለያ ፍጠር', alreadyHave:'መለያ አለህ?',
    systemConfiguration:'የስርዓት ቅንብር', subscriptionManagement:'የምዝገባ አስተዳደር', applicablePolicies:'የሚመለከቱ ፖሊሲዎች', saveChanges:'ለውጦችን አስቀምጥ', refresh:'አድስ',
    subscription:'ምዝገባ', plans:'እቅዶች', overview:'አጠቃላይ እይታ', logout:'ውጣ'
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
