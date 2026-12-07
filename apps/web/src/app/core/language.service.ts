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
    confirmPassword:'Confirm password', acceptTerms:'I accept the Terms of Service and applicable policies', createAccount:'Create account', alreadyHave:'Already have an account?',
    systemConfiguration:'System Configuration', subscriptionManagement:'Subscription Management', applicablePolicies:'Applicable Policies', saveChanges:'Save Changes', refresh:'Refresh',
    subscription:'Subscription', plans:'Plans', overview:'Overview', logout:'Logout',
    createFamilySpace:'Create family space', joinFamilySpace:'Join family space', settings:'Settings', policies:'Policies', billing:'Billing', status:'Status',
    active:'Active', inactive:'Inactive', cancel:'Cancel', reactivate:'Reactivate', choosePlan:'Choose a plan', currentPlan:'Current plan', invoices:'Invoices', noInvoices:'No invoices yet.',
    platformOverview:'Platform overview', platformOverviewDesc:'Monitor FamilyHub health, growth, and community safety at a glance.', systemsOperational:'Systems operational', refreshData:'Refresh data',
    totalUsers:'Total users', familySpacesLabel:'Family spaces', postsShared:'Posts shared', mediaAssets:'Media assets', platformActivity:'Platform activity', communityEngagement:'Community engagement overview',
    systemStatus:'System status', coreServices:'Core platform services', recentFamilySpaces:'Recent family spaces', recentUsers:'Recent users', recentAudit:'Recent audit activity', securityAdminEvents:'Security and administration events',
    noFamiliesYet:'No family spaces to display yet.', noUsersYet:'No users to display yet.', adminConsoleReady:'Admin console ready',
    // auth/login/register
    privateInvitationOnly:'Private & invitation-only', heroTitle:"A warm, secure home for your family's moments.",
    heroDesc:'Share memories, plan events, stay connected, and keep everything in one private family space designed for every generation.',
    privateByDesign:'Private by design', privateByDesignDesc:'No public discovery. Invitation-only family spaces.',
    memoriesThatLast:'Memories that last', memoriesThatLastDesc:'Photos, stories, albums, and milestones in one place.',
    stayConnected:'Stay connected', stayConnectedDesc:'Feed, chat, events, and reminders for your whole family.',
    signInToContinue:'Sign in to continue', signInDesc:'Access your private family spaces, memories, and conversations.',
    emailOrPhoneLabel:'Email or phone', passwordLabel:'Password', enterPassword:'Enter your password', forgotPassword:'Forgot password?',
    or:'or', notRobot:'I am not a robot', signingIn:'Signing in...', dontHaveAccount:"Don't have an account?", forgotPasswordQ:'Forgot your password?',
    forgotPasswordDesc:"Enter your email and we'll send a reset link.",
    sendResetLink:'Send reset link', sending:'Sending...', backToSignIn:'Back to sign in', resetLinkSent:'If the account exists, a reset link was sent.',
    resetToken:'Reset token', newPassword:'New password', min8:'Min 8 characters', resetPassword:'Reset password', passwordUpdated:'Password updated. Please sign in.',
    registerHeroDesc:'Create your FamilyHub account and start a private space for the people who matter most.',
    createAccountTitle:'Create your account', createAccountDesc:'It only takes a minute to get started.',
    passwordsDoNotMatch:'Passwords do not match.', confirmPasswordLabel:'Confirm password', reenterPassword:'Re-enter password',
    creatingAccount:'Creating account...', createAccountBtn:'Create account', haveAccount:'Already have an account?', termsRequired:'Terms required', verificationRequired:'Verification required',
    // shell
    chat:'Chat', platformAdmin:'Platform Administration', userAccounts:'User Accounts', subscriptions:'Subscriptions', noNotifications:'No notifications yet', notificationsTitle:'Notifications',
    profile:'Profile', menu:'Menu'
  },
  om: {
    platform:'Waltajjii', dashboard:'Daashboordii', familySpaces:'Iddoowwan maatii', notifications:'Beeksisa', account:'Herrega', myProfile:'Piroofaayilii koo',
    signOut:"Ba'i", signIn:'Seeni', searchPlaceholder:'Yaadannoo, namoota, taateewwan maatii barbaadi...', messages:'Ergaawwan', role:'Gahee',
    familySpace:'Iddoo maatii', members:'Miseensota', albums:'Albamoota', memories:'Yaadannoowwan', events:'Taateewwan', feed:'Oduu', tree:'Mukaa maatii',
    exportData:'Daataa al-ergi (JSON)', more:'Dabalata', copyright:'Mirgi hundi eegameera.', privatePlatform:'Waltajjii maatii dhuunfaa',
    language:'Afaan', english:'Ingiliffa', oromo:'Afaan Oromoo', amharic:'Amaaraa',
    welcomeBack:'Baga nagaan deebi\'tan', createSpace:'Iddoo maatii dhuunfaa uumi', signUp:'Galmaa\'i', emailOrPhone:'Imeelii ykn bilbila', password:'Jecha icciitii',
    continueGoogle:'Google waliin itti fufi', setupRequired:'qindaa\'ina barbaada', fullName:'Maqaa guutuu', email:'Teessoo imeelii', phone:'Lakkoofsa bilbilaa', dob:'Guyyaa dhalootaa',
    confirmPassword:'Jecha icciitii mirkaneessi', acceptTerms:'Haala Tajaajilaa fi imaammata hojjetaman nan fudhadha', createAccount:'Herrega uumi', alreadyHave:'Herrega qabdaa?',
    systemConfiguration:'Qindaa\'ina Sirnaa', subscriptionManagement:'Bulchiinsa Galmee', applicablePolicies:'Imaammata Hojjetaman', saveChanges:'Jijjiirama Olkaa\'i', refresh:'Haaromsi',
    subscription:'Galmee', plans:'Karoora', overview:'Cuunfaa', logout:"Ba'i",
    createFamilySpace:'Iddoo maatii uumi', joinFamilySpace:'Iddoo maatii makami', settings:'Qindaa\'ina', policies:'Imaammata', billing:'Kaffaltii', status:'Haala',
    active:'Hojii irra jira', inactive:'Hojii irra hin jiru', cancel:'Haqi', reactivate:'Deebisii hojiitti galchi', choosePlan:'Karoora filadhu', currentPlan:'Karoora ammaa', invoices:'Invooysii', noInvoices:'Invooysiin hin jiru.',
    privateInvitationOnly:'Dhuunfaa fi affeerraan qofa', heroTitle:'Mana ho\'aa fi nageenya qabu yeroo maatii keessaniif.',
    heroDesc:'Yaadannoo qoodaa, taateewwan karoorfadhaa, wal qunnamaa, waan hunda iddo maatii dhuunfaa tokko keessatti kaa\'aa.',
    privateByDesign:'Dhuuminaan ijaarame', privateByDesignDesc:'Ummaataan hin argamu. Iddoo maatii affeerraan qofa.',
    memoriesThatLast:'Yaadannoo hin irraanfatamne', memoriesThatLastDesc:'Suuraawwan, seenaa fi milkaa\'inoota iddo tokkootti.',
    stayConnected:'Wal qunnamaa turaa', stayConnectedDesc:'Oduu, ergaa, taateewwan fi yaadachiisa maatii hundaaf.',
    signInToContinue:'Itti fufuuf seeni', signInDesc:'Iddoowwan maatii dhuunfaa, yaadannoo fi haasawa keessan argadhaa.',
    emailOrPhoneLabel:'Imeelii ykn bilbila', passwordLabel:'Jecha icciitii', enterPassword:'Jecha icciitii galchi', forgotPassword:'Jecha icciitii dagattanii?',
    or:'ykn', notRobot:'Ani roobootii miti', signingIn:'Seenaa jira...', dontHaveAccount:'Herrega hin qabduu?', forgotPasswordQ:'Jecha icciitii dagattanii?',
    forgotPasswordDesc:'Imeelii keessan galchaa, linkiin haaromsuu ni ergama.',
    sendResetLink:'Linkii haaromsuu ergi', sending:'Ergaa jira...', backToSignIn:'Gara seensuutti deebi\'i', resetLinkSent:'Yoo herregni jiraate, linkiin haaromsuu ergameera.',
    resetToken:'Mallattoo haaromsuu', newPassword:'Jecha icciitii haaraa', min8:'Yoo xiqqaate qubee 8', resetPassword:'Jecha icciitii haaromsi', passwordUpdated:'Jecha icciitiin haaromeera. Mee seenaa.',
    registerHeroDesc:'Herrega FamilyHub uumaa, namoota barbaachisoo ta\'aniif iddo dhuunfaa jalqabaa.',
    createAccountTitle:'Herrega keessan uumaa', createAccountDesc:'Jalqabuuf daqiiqaa tokko qofa fudhata.',
    passwordsDoNotMatch:'Jechi icciitii wal hin simne.', confirmPasswordLabel:'Jecha icciitii mirkaneessi', reenterPassword:'Jecha icciitii irra deebi\'ii galchi',
    creatingAccount:'Herrega uumaa jira...', createAccountBtn:'Herrega uumi', haveAccount:'Duraan herrega qabduu?', termsRequired:'Haalli barbaachisaadha', verificationRequired:'Mirkaneessi barbaachisaadha',
    chat:'Haasawa', platformAdmin:'Bulchiinsa Waltajjii', userAccounts:'Herrega Fayyadamtootaa', subscriptions:'Galmeewwan', noNotifications:'Beeksisni hin jiru', notificationsTitle:'Beeksisa',
    profile:'Piroofaayilii', menu:'Baafata'
  },
  am: {
    platform:'መድረክ', dashboard:'ዳሽቦርድ', familySpaces:'የቤተሰብ ቦታዎች', notifications:'ማሳወቂያዎች', account:'መለያ', myProfile:'የእኔ መገለጫ',
    signOut:'ውጣ', signIn:'ግባ', searchPlaceholder:'የቤተሰብ ትውስታዎችን፣ ሰዎችን፣ ክስተቶችን ፈልግ...', messages:'መልዕክቶች', role:'ሚና',
    familySpace:'የቤተሰብ ቦታ', members:'አባላት', albums:'አልበሞች', memories:'ትውስታዎች', events:'ክስተቶች', feed:'ፊድ', tree:'የቤተሰብ ዛፍ',
    exportData:'ውሂብ ላክ (JSON)', more:'ተጨማሪ', copyright:'መብቱ በህግ የተጠበቀ ነው።', privatePlatform:'የግል የቤተሰብ መድረክ',
    language:'ቋንቋ', english:'እንግሊዝኛ', oromo:'ኦሮምኛ', amharic:'አማርኛ',
    welcomeBack:'እንኳን ደህና መጡ', createSpace:'የግል የቤተሰብ ቦታ ፍጠር', signUp:'ተመዝገብ', emailOrPhone:'ኢሜይል ወይም ስልክ', password:'የይለፍ ቃል',
    continueGoogle:'በGoogle ቀጥል', setupRequired:'ማዋቀር ያስፈልጋል', fullName:'ሙሉ ስም', email:'ኢሜይል አድራሻ', phone:'ስልክ ቁጥር', dob:'የትውልድ ቀን',
    confirmPassword:'የይለፍ ቃል አረጋግጥ', acceptTerms:'የአገልግሎት ውሉን እና የሚመለከቱ ፖሊሲዎችን እቀበላለሁ', createAccount:'መለያ ፍጠር', alreadyHave:'መለያ አለዎት?',
    systemConfiguration:'የስርዓት ቅንብር', subscriptionManagement:'የምዝገባ አስተዳደር', applicablePolicies:'የሚመለከቱ ፖሊሲዎች', saveChanges:'ለውጦችን አስቀምጥ', refresh:'አድስ',
    subscription:'ምዝገባ', plans:'እቅዶች', overview:'አጠቃላይ እይታ', logout:'ውጣ',
    createFamilySpace:'የቤተሰብ ቦታ ፍጠር', joinFamilySpace:'የቤተሰብ ቦታ ተቀላቀል', settings:'ቅንብሮች', policies:'ፖሊሲዎች', billing:'ክፍያ', status:'ሁኔታ',
    active:'ንቁ', inactive:'ንቁ ያልሆነ', cancel:'ሰርዝ', reactivate:'እንደገና አንቃ', choosePlan:'እቅድ ይምረጡ', currentPlan:'የአሁኑ እቅድ', invoices:'ደረሰኞች', noInvoices:'ገና ደረሰኝ የለም።',
    privateInvitationOnly:'የግል እና በግብዣ ብቻ', heroTitle:'ለቤተሰብዎ ትውስታዎች ሞቅ ያለ እና ደህንነቱ የተጠበቀ ቤት።',
    heroDesc:'ትውስታዎችን ያጋሩ፣ ክስተቶችን ያቅዱ፣ ይገናኙ እና ሁሉንም ነገር ለቤተሰብዎ በተዘጋጀ የግል ቦታ ውስጥ ያስቀምጡ።',
    privateByDesign:'በንድፍ የግል', privateByDesignDesc:'ለህዝብ አይታይም። በግብዣ ብቻ የሚገቡ የቤተሰብ ቦታዎች።',
    memoriesThatLast:'የሚቆዩ ትውስታዎች', memoriesThatLastDesc:'ፎቶዎች፣ ታሪኮች፣ አልበሞች እና ምዕራፎች በአንድ ቦታ።',
    stayConnected:'ተገናኝተው ይቆዩ', stayConnectedDesc:'ፊድ፣ ውይይት፣ ክስተቶች እና ማስታወሻዎች ለመላው ቤተሰብ።',
    signInToContinue:'ለመቀጠል ይግቡ', signInDesc:'የግል የቤተሰብ ቦታዎችዎን፣ ትውስታዎችዎን እና ውይይቶችዎን ያግኙ።',
    emailOrPhoneLabel:'ኢሜይል ወይም ስልክ', passwordLabel:'የይለፍ ቃል', enterPassword:'የይለፍ ቃልዎን ያስገቡ', forgotPassword:'የይለፍ ቃል ረሱ?',
    or:'ወይም', notRobot:'እኔ ሮቦት አይደለሁም', signingIn:'በመግባት ላይ...', dontHaveAccount:'መለያ የለዎትም?', forgotPasswordQ:'የይለፍ ቃልዎን ረሱ?',
    forgotPasswordDesc:'ኢሜይልዎን ያስገቡ እና የዳግም ማስጀመሪያ አገናኝ እንልክልዎታለን።',
    sendResetLink:'የዳግም ማስጀመሪያ አገናኝ ላክ', sending:'በመላክ ላይ...', backToSignIn:'ወደ መግቢያ ተመለስ', resetLinkSent:'መለያው ካለ የዳግም ማስጀመሪያ አገናኝ ተልኳል።',
    resetToken:'የዳግም ማስጀመሪያ ምልክት', newPassword:'አዲስ የይለፍ ቃል', min8:'ቢያንስ 8 ቁምፊዎች', resetPassword:'የይለፍ ቃል ዳግም አስጀምር', passwordUpdated:'የይለፍ ቃል ተዘምኗል። እባክዎ ይግቡ።',
    registerHeroDesc:'የFamilyHub መለያዎን ይፍጠሩ እና ለሚወዷቸው ሰዎች የግል ቦታ ይጀምሩ።',
    createAccountTitle:'መለያዎን ይፍጠሩ', createAccountDesc:'ለመጀመር አንድ ደቂቃ ብቻ ይወስዳል።',
    passwordsDoNotMatch:'የይለፍ ቃሎቹ አይዛመዱም።', confirmPasswordLabel:'የይለፍ ቃል አረጋግጥ', reenterPassword:'የይለፍ ቃል እንደገና ያስገቡ',
    creatingAccount:'መለያ በመፍጠር ላይ...', createAccountBtn:'መለያ ፍጠር', haveAccount:'ቀድሞውኑ መለያ አለዎት?', termsRequired:'ውሉ ያስፈልጋል', verificationRequired:'ማረጋገጫ ያስፈልጋል',
    chat:'ውይይት', platformAdmin:'የመድረክ አስተዳደር', userAccounts:'የተጠቃሚ መለያዎች', subscriptions:'ምዝገባዎች', noNotifications:'ገና ማሳወቂያ የለም', notificationsTitle:'ማሳወቂያዎች',
    profile:'መገለጫ', menu:'ምናሌ'
  }
};

@Injectable({ providedIn: 'root' })
export class LanguageService {
  lang = signal<Lang>((localStorage.getItem('fh_lang') as Lang) || 'en');
  readonly options: { code: Lang; label: string }[] = [
    { code: 'en', label: 'EN' },
    { code: 'om', label: 'OR' },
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
