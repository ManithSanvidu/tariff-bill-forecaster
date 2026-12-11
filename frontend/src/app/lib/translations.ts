export type Language = "en" | "si" | "ta";

export interface Translations {
  appName: string;
  appSubtitle: string;
  utilityArbitrage: string;
  electricity: string;
  water: string;
  addReading: string;
  household: string;
  refresh: string;
  limitationNotice: string;
  pucslSchedule: string;
  tabForecaster: string;
  tabTrends: string;
  tabPreferences: string;
  antiSlabAlertTitle: string;
  potentialSaving: string;
  remainingDays: string;
  dailyCutNeeded: string;
  crossingConfidence: string;
  projectedMonthEndUnits: string;
  unitsKwh: string;
  interval80: string;
  projectedBill: string;
  expectedRange: string;
  cycleElapsed: string;
  days: string;
  daysLeft: string;
  recordedToDate: string;
  tariffSlabLevel: string;
  approachingThreshold: string;
  ofCurrentBlockConsumed: string;
  consumptionDisaggregation: string;
  baselineHouseholdLoad: string;
  baselineDescription: string;
  weatherDrivenLoad: string;
  weatherDescription: string;
  historicalTrends: string;
  historicalSubtitle: string;
  tempLabel: string;
  unitsLabel: string;
  appPreferences: string;
  weeklyReminderTitle: string;
  weeklyReminderDesc: string;
  weeklyReminderStatusOn: string;
  weeklyReminderStatusOff: string;
  testNotificationBtn: string;
  notificationPermissionRequested: string;
  languageTitle: string;
  languageDesc: string;
  settingsSavedNotice: string;
  recordMeterReading: string;
  inputMethod: string;
  scanMeterOcr: string;
  readingSavedSuccess: string;
  ocrCandidateExtracted: string;
  ocrDialInspectPrompt: string;
  ocrConfirmCheckbox: string;
  cumulativeDialReading: string;
  readingDateLabel: string;
  cancelBtn: string;
  confirmSaveBtn: string;
  backToHome: string;
  reminderNoticeActive: string;
  reminderPromptWeekend: string;
  dismissNotice: string;
  logoutBtn: string;
  switchAccount: string;
  logoutConfirm: string;
  // System-wide navigation, landing, auth & preferences keys
  navFeatures: string;
  navHowItWorks: string;
  navAntiSlab: string;
  navDashboard: string;
  navSignIn: string;
  navGetStarted: string;
  heroBadge: string;
  heroTitleLine1: string;
  heroTitleLine2: string;
  heroSubtitle: string;
  heroCtaPrimary: string;
  heroCtaSecondary: string;
  loginTitle: string;
  loginSubtitle: string;
  registerTitle: string;
  registerSubtitle: string;
  appPreferencesSubtitle: string;
  simulateWeekend: string;
  weekendSimActive: string;
  accountSessionTitle: string;
  likelyMedian: string;
  awaitingData: string;
  likelyBill: string;
  deterministicBadge: string;
  noUsageYet: string;
  backToDashboard: string;
  b2bPortalTitle: string;
  simulatorTitle: string;
  solarTitle: string;
  greenScoreTitle: string;
  exportMonthlyPdf: string;
  switchOrg: string;
  b2bCreateOrg: string;
  b2bLoadOrg: string;
  b2bFindOrgs: string;
  b2bAddProperty: string;
  b2bAddMeter: string;
  b2bStatements: string;
  b2bExportCsv: string;
  b2bNoStatements: string;
  b2bSearchBtn: string;
  simPreviewBadge: string;
  simProjectedUsage: string;
  simProjectedBill: string;
  simEstSavings: string;
  simAdjustHabits: string;
  simChartTitle: string;
  solarPreviewBadge: string;
  solarMonthlyUsage: string;
  solarSystemSize: string;
  solarInstallCost: string;
  solarCashFlowTitle: string;
}

export const translations: Record<Language, Translations> = {
  en: {
    appName: "TariffArbitrage.lk",
    appSubtitle: "Utility Tariff Arbitrage & Disaggregation",
    utilityArbitrage: "Utility Tariff Arbitrage & Disaggregation",
    electricity: "Electricity",
    water: "Water",
    addReading: "Add Reading",
    household: "Household",
    refresh: "Refresh",
    limitationNotice: "Limitation Notice: Tariff rates are unverified placeholders. Actual bill may vary.",
    pucslSchedule: "PUCSL Schedule",
    tabForecaster: "Month-End Forecaster",
    tabTrends: "Historical Trends & Weather",
    tabPreferences: "Preferences & i18n",
    antiSlabAlertTitle: "Anti-Slab Alert",
    potentialSaving: "Potential Saving",
    remainingDays: "Remaining Days",
    dailyCutNeeded: "Daily Cut Needed",
    crossingConfidence: "Crossing Confidence",
    projectedMonthEndUnits: "Projected Month-End Units",
    unitsKwh: "kWh units",
    interval80: "80% Interval",
    projectedBill: "Projected Bill (Config Engine)",
    expectedRange: "Expected Range",
    cycleElapsed: "Cycle Elapsed",
    days: "days",
    daysLeft: "left",
    recordedToDate: "Recorded",
    tariffSlabLevel: "Tariff Slab Level",
    approachingThreshold: "Approaching Next Threshold",
    ofCurrentBlockConsumed: "of current block consumed",
    consumptionDisaggregation: "Consumption Disaggregation",
    baselineHouseholdLoad: "Baseline Household Load",
    baselineDescription: "Routine lighting, refrigeration, appliances.",
    weatherDrivenLoad: "Weather-Driven Load",
    weatherDescription: "Weather forecast cooling load (+CDD) impact.",
    historicalTrends: "Historical Consumption vs Weather Overlay",
    historicalSubtitle: "Monthly billed units correlated with Open-Meteo temperature and rainfall",
    tempLabel: "Temp (°C)",
    unitsLabel: "Units",
    appPreferences: "Application Preferences",
    weeklyReminderTitle: "Weekly Reminder Notifications",
    weeklyReminderDesc: "Prompt for sparse manual meter reading on weekends",
    weeklyReminderStatusOn: "Weekly reminder is active (scheduled every Saturday morning).",
    weeklyReminderStatusOff: "Weekly reminder is paused.",
    testNotificationBtn: "Send Test Browser Notification",
    notificationPermissionRequested: "Browser notifications enabled! You will be reminded on weekends.",
    languageTitle: "Language / භාෂාව / மொழி",
    languageDesc: "Select interface localization",
    settingsSavedNotice: "Preferences updated and saved to your device.",
    recordMeterReading: "Record Meter Reading",
    inputMethod: "Input Method",
    scanMeterOcr: "Scan Meter (OCR Assist)",
    readingSavedSuccess: "Reading saved and confirmed successfully!",
    ocrCandidateExtracted: "OCR candidate value extracted",
    ocrDialInspectPrompt: "Please inspect the dial and confirm or correct the number below before saving.",
    ocrConfirmCheckbox: "I confirm this reading matches my physical meter",
    cumulativeDialReading: "Cumulative Dial Reading",
    readingDateLabel: "Reading Date",
    cancelBtn: "Cancel",
    confirmSaveBtn: "Confirm & Save Reading",
    backToHome: "Back to Home",
    reminderNoticeActive: "Weekend Reading Reminder",
    reminderPromptWeekend: "It's time for your weekly sparse meter check! Record today's reading to keep your Anti-Slab forecast razor sharp.",
    dismissNotice: "Dismiss",
    logoutBtn: "Log Out",
    switchAccount: "Switch / Register Another Household",
    logoutConfirm: "Are you sure you want to log out of this account?",
    navFeatures: "Features",
    navHowItWorks: "How It Works",
    navAntiSlab: "Anti-Slab Alert",
    navDashboard: "Dashboard",
    navSignIn: "Sign In",
    navGetStarted: "Get Started",
    heroBadge: "Sri Lanka Utility FinTech · CEB · LECO · NWSDB",
    heroTitleLine1: "A useful predictor",
    heroTitleLine2: "for tiered bills.",
    heroSubtitle: "TariffIQ brings sparse meter tracking, forward-looking run-rate forecasts, weather disaggregation, and timely Anti-Slab Alerts right before expensive billing cycle cliffs.",
    heroCtaPrimary: "Protect your household bill",
    heroCtaSecondary: "Explore Live Dashboard",
    loginTitle: "Sign In to TariffIQ",
    loginSubtitle: "Access your household forecasts, meter readings, and Anti-Slab Alerts",
    registerTitle: "Create Your TariffIQ Account",
    registerSubtitle: "Set up your household meter profile for CEB, LECO, or NWSDB",
    appPreferencesSubtitle: "Customize reminders, localization, and automated notification triggers",
    simulateWeekend: "Simulate Weekend",
    weekendSimActive: "Weekend Simulation Active",
    accountSessionTitle: "Account Session & Switching",
    likelyMedian: "Likely Median",
    awaitingData: "Awaiting Data",
    likelyBill: "Likely Bill",
    deterministicBadge: "Deterministic",
    noUsageYet: "No usage yet",
    backToDashboard: "Dashboard",
    b2bPortalTitle: "B2B Multi-Property & Tenant Portal",
    simulatorTitle: 'Interactive "What-If" Appliance Simulator',
    solarTitle: "Solar ROI & Payback Dashboard",
    greenScoreTitle: "Neighborhood Green Score",
    exportMonthlyPdf: "Export Monthly PDF",
    switchOrg: "Switch Org",
    b2bCreateOrg: "Create Organization",
    b2bLoadOrg: "Load Existing Organization",
    b2bFindOrgs: "Find Your Organizations",
    b2bAddProperty: "Add Property",
    b2bAddMeter: "Add Sub-Meter",
    b2bStatements: "Tenant Utility Statements",
    b2bExportCsv: "Export CSV",
    b2bNoStatements: "No tenant statements yet. Add a property and meter above.",
    b2bSearchBtn: "Search",
    simPreviewBadge: "Preview Mode (Awaiting ML Disaggregation API)",
    simProjectedUsage: "Projected Monthly Usage",
    simProjectedBill: "Projected Bill",
    simEstSavings: "Estimated Monthly Savings",
    simAdjustHabits: "Adjust Daily Appliance Habits",
    simChartTitle: "Current vs. Simulated Bill (LKR)",
    solarPreviewBadge: "Preview Mode (Awaiting Solar ROI API)",
    solarMonthlyUsage: "Monthly Usage (kWh)",
    solarSystemSize: "System Size (kWp)",
    solarInstallCost: "Installation Cost (LKR)",
    solarCashFlowTitle: "Cumulative Cash Flow (LKR)"
  },
  si: {
    appName: "TariffArbitrage.lk",
    appSubtitle: "විදුලි හා ජල ගාස්තු පුරෝකථන පද්ධතිය",
    utilityArbitrage: "ගාස්තු කළමනාකරණය සහ උපයෝගිතා විශ්ලේෂණය",
    electricity: "විදුලිය",
    water: "ජලය",
    addReading: "මීටර් අගය ඇතුළත් කරන්න",
    household: "නිවස",
    refresh: "යාවත්කාලීන කරන්න",
    limitationNotice: "සීමා නිවේදනය: ගාස්තු අනුපාත ආසන්න ඇස්තමේන්තු වේ. සැබෑ බිල්පත වෙනස් විය හැක.",
    pucslSchedule: "PUCSL ගාස්තු ලේඛනය",
    tabForecaster: "මාසාන්ත බිල්පත් පුරෝකථනය",
    tabTrends: "පසුගිය භාවිතය සහ කාලගුණ දත්ත",
    tabPreferences: "මනාප සහ භාෂාව (Settings)",
    antiSlabAlertTitle: "Anti-Slab අනතුරු ඇඟවීම",
    potentialSaving: "ඉතිරි කරගත හැකි මුදල",
    remainingDays: "ඉතිරි දින ගණන",
    dailyCutNeeded: "දෛනිකව අඩු කළ යුතු ප්‍රමාණය",
    crossingConfidence: "සීමාව ඉක්මවීමේ සම්භාවිතාව",
    projectedMonthEndUnits: "මාසාන්තයේ අපේක්ෂිත ඒකක",
    unitsKwh: "kWh ඒකක",
    interval80: "80% සම්භාවිතා පරාසය",
    projectedBill: "ඇස්තමේන්තුගත බිල (LKR)",
    expectedRange: "අපේක්ෂිත බිල්පත් පරාසය",
    cycleElapsed: "ගතවූ දින ගණන",
    days: "දින",
    daysLeft: "ඉතිරිව ඇත",
    recordedToDate: "දැනට වාර්තාගත අගය",
    tariffSlabLevel: "වත්මන් ගාස්තු කාණ්ඩය",
    approachingThreshold: "ඊළඟ කාණ්ඩ සීමාව",
    ofCurrentBlockConsumed: "වත්මන් කාණ්ඩයෙන් භාවිත කළ ප්‍රතිශතය",
    consumptionDisaggregation: "භාවිතය වෙන්කර හඳුනාගැනීම",
    baselineHouseholdLoad: "මූලික ගෘහස්ථ භාවිතය",
    baselineDescription: "සාමාන්‍ය ආලෝකකරණය, ශීතකරණ සහ උපකරණ භාවිතය.",
    weatherDrivenLoad: "කාලගුණය නිසා සිදුවූ අමතර භාවිතය",
    weatherDescription: "ඉදිරි උණුසුම් කාලගුණ තත්ත්වය (+CDD) නිසා එක්වන අමතර ඒකක.",
    historicalTrends: "පසුගිය භාවිතය සහ කාලගුණ සටහන",
    historicalSubtitle: "Open-Meteo උෂ්ණත්වය හා වර්ෂාපතනය සමග බිල්පත් ඒකක සැසඳීම",
    tempLabel: "උෂ්ණත්වය (°C)",
    unitsLabel: "ඒකක (kWh)",
    appPreferences: "යෙදුම් මනාප (Preferences)",
    weeklyReminderTitle: "සතිපතා මතක් කිරීම් (Weekly Reminders)",
    weeklyReminderDesc: "සති අන්තයේ මීටර් අගය සටහන් කරගැනීමට මතක් කරන්න",
    weeklyReminderStatusOn: "සතිපතා සිහිකැඳවීම සක්‍රීයයි (සෑම සෙනසුරාදා දිනකම).",
    weeklyReminderStatusOff: "සතිපතා සිහිකැඳවීම අක්‍රීය කර ඇත.",
    testNotificationBtn: "පරීක්ෂණ දැනුම්දීමක් එවන්න",
    notificationPermissionRequested: "බ්‍රවුසර දැනුම්දීම් සක්‍රීය කරන ලදී! සති අන්තයේදී මතක් කරනු ලැබේ.",
    languageTitle: "භාෂාව / Language / மொழி",
    languageDesc: "අතුරුමුහුණතේ භාෂාව තෝරන්න",
    settingsSavedNotice: "ඔබගේ මනාප සාර්ථකව සුරැකිණි.",
    recordMeterReading: "මීටර් කියවීම ඇතුළත් කිරීම",
    inputMethod: "ආදාන ක්‍රමය",
    scanMeterOcr: "කැමරාවෙන් ස්කෑන් කරන්න (OCR)",
    readingSavedSuccess: "මීටර් අගය සාර්ථකව තහවුරු කර සුරැකිණි!",
    ocrCandidateExtracted: "OCR මගින් හඳුනාගත් අගය",
    ocrDialInspectPrompt: "කරුණාකර මීටරය පරීක්ෂා කර අගය නිවැරදි දැයි තහවුරු කරන්න.",
    ocrConfirmCheckbox: "මෙම අගය මගේ සැබෑ මීටරයට ගැළපෙන බව තහවුරු කරමි",
    cumulativeDialReading: "මීටරයේ සම්පූර්ණ කියවීම",
    readingDateLabel: "දිනය",
    cancelBtn: "අවලංගු කරන්න",
    confirmSaveBtn: "තහවුරු කර සුරකින්න",
    backToHome: "මුල් පිටුවට",
    reminderNoticeActive: "සති අන්ත මීටර් මතක් කිරීම",
    reminderPromptWeekend: "අද ඔබගේ සතිපතා මීටර් කියවීම සටහන් කරගන්නා දිනයයි! නිවැරදි Anti-Slab අනතුරු ඇඟවීම් ලබාගැනීමට අදම අගය ඇතුළත් කරන්න.",
    dismissNotice: "වසන්න",
    logoutBtn: "ඉවත් වන්න (Log Out)",
    switchAccount: "වෙනත් ගිණුමකට මාරු වන්න / ලියාපදිංචි වන්න",
    logoutConfirm: "ඔබට මෙම ගිණුමෙන් ඉවත් වීමට අවශ්‍ය බව සහතිකද?",
    navFeatures: "විශේෂාංග",
    navHowItWorks: "ක්‍රියා කරන ආකාරය",
    navAntiSlab: "Anti-Slab අනතුරු ඇඟවීම්",
    navDashboard: "පාලන පුවරුව",
    navSignIn: "පිවිසෙන්න",
    navGetStarted: "ආරම්භ කරන්න",
    heroBadge: "ශ්‍රී ලංකා උපයෝගිතා FinTech · CEB · LECO · NWSDB",
    heroTitleLine1: "ස්ථර ගාස්තු බිල්පත් සඳහා",
    heroTitleLine2: "බුද්ධිමත් පුරෝකථකයක්.",
    heroSubtitle: "TariffIQ මඟින් මීටර් කියවීම්, ඉදිරි භාවිත පුරෝකථන, කාලගුණ විශ්ලේෂණය සහ මිල අධික බිල්පත් සීමා ඉක්මවීමට පෙර Anti-Slab අනතුරු ඇඟවීම් ලබා දෙයි.",
    heroCtaPrimary: "ඔබේ නිවසේ බිල්පත ආරක්ෂා කරගන්න",
    heroCtaSecondary: "සජීවී පුවරුව බලන්න",
    loginTitle: "TariffIQ වෙත පිවිසෙන්න",
    loginSubtitle: "ඔබේ නිවසේ බිල්පත් පුරෝකථන, මීටර් කියවීම් සහ Anti-Slab ඇඟවීම් වෙත පිවිසන්න",
    registerTitle: "TariffIQ ගිණුමක් සාදන්න",
    registerSubtitle: "CEB, LECO, හෝ NWSDB සඳහා ඔබේ නිවසේ මීටර් පැතිකඩ සකසන්න",
    appPreferencesSubtitle: "සිහිකැඳවීම්, භාෂාව සහ ස්වයංක්‍රීය දැනුම්දීම් අභිරුචිකරණය කරන්න",
    simulateWeekend: "සති අන්තය අනුකරණය කරන්න",
    weekendSimActive: "සති අන්ත අනුකරණය සක්‍රීයයි",
    accountSessionTitle: "ගිණුම් සැසිය සහ මාරු වීම",
    likelyMedian: "අපේක්ෂිත මධ්‍යන්‍යය",
    awaitingData: "දත්ත බලාපොරොත්තුවෙන්",
    likelyBill: "අපේක්ෂිත බිල",
    deterministicBadge: "නිශ්චිත ගණනය",
    noUsageYet: "තවම භාවිතයක් නැත",
    backToDashboard: "පුවරුව",
    b2bPortalTitle: "B2B බහු-දේපළ සහ කුලී නිවැසි ද්වාරය",
    simulatorTitle: '"What-If" උපකරණ අනුකරණය',
    solarTitle: "සූර්ය බලශක්ති ROI පුවරුව",
    greenScoreTitle: "අසල්වැසි හරිත ලකුණු",
    exportMonthlyPdf: "මාසික PDF බාගන්න",
    switchOrg: "ආයතනය මාරු කරන්න",
    b2bCreateOrg: "ආයතනයක් සාදන්න",
    b2bLoadOrg: "පවතින ආයතනයක් පූරණය කරන්න",
    b2bFindOrgs: "ඔබේ ආයතන සොයන්න",
    b2bAddProperty: "දේපළක් එක් කරන්න",
    b2bAddMeter: "උප-මීටරයක් එක් කරන්න",
    b2bStatements: "කුලී නිවැසි උපයෝගිතා ප්‍රකාශන",
    b2bExportCsv: "CSV බාගන්න",
    b2bNoStatements: "තවම ප්‍රකාශන නැත. ඉහත දේපළක් සහ මීටරයක් එක් කරන්න.",
    b2bSearchBtn: "සොයන්න",
    simPreviewBadge: "පෙරදසුන් ප්‍රකාරය (ML API බලාපොරොත්තුවෙන්)",
    simProjectedUsage: "පුරෝකථනය කළ මාසික භාවිතය",
    simProjectedBill: "පුරෝකථනය කළ බිල",
    simEstSavings: "ඇස්තමේන්තුගත මාසික ඉතිරිය",
    simAdjustHabits: "දෛනික උපකරණ භාවිතය සකසන්න",
    simChartTitle: "වත්මන් සහ අනුකරණ බිල (LKR)",
    solarPreviewBadge: "පෙරදසුන් ප්‍රකාරය (Solar ROI API බලාපොරොත්තුවෙන්)",
    solarMonthlyUsage: "මාසික භාවිතය (kWh)",
    solarSystemSize: "පද්ධති ප්‍රමාණය (kWp)",
    solarInstallCost: "ස්ථාපන පිරිවැය (LKR)",
    solarCashFlowTitle: "සමුච්චිත මුදල් ප්‍රවාහය (LKR)"
  },
  ta: {
    appName: "TariffArbitrage.lk",
    appSubtitle: "மின் மற்றும் நீர் கட்டண முன்னறிவிப்பு முறைமை",
    utilityArbitrage: "கட்டண நடுவர் மற்றும் பயன்பாட்டு பகுப்பாய்வு",
    electricity: "மின்சாரம்",
    water: "நீர்",
    addReading: "மீட்டர் அளவீட்டைச் சேர்க்க",
    household: "குடும்பம்",
    refresh: "புதுப்பிக்கவும்",
    limitationNotice: "வரம்பு அறிவிப்பு: கட்டண விகிதங்கள் மதிப்பிடப்பட்டவை. உண்மையான கட்டணம் மாறுபடலாம்.",
    pucslSchedule: "PUCSL கட்டண அட்டவணை",
    tabForecaster: "மாத இறுதி முன்னறிவிப்பாளர்",
    tabTrends: "வரலாற்றுப் போக்குகள் & வானிலை",
    tabPreferences: "விருப்பத்தேர்வுகள் & மொழி (Settings)",
    antiSlabAlertTitle: "Anti-Slab எச்சரிக்கை",
    potentialSaving: "சேமிக்கக்கூடிய தொகை",
    remainingDays: "மீதமுள்ள நாட்கள்",
    dailyCutNeeded: "தேவையான தினசரி குறைப்பு",
    crossingConfidence: "வரம்பை மீறும் நிகழ்தகவு",
    projectedMonthEndUnits: "எதிர்பார்க்கப்படும் மாத இறுதி அலகுகள்",
    unitsKwh: "kWh அலகுகள்",
    interval80: "80% இடைவெளி",
    projectedBill: "மதிப்பிடப்பட்ட கட்டணம் (LKR)",
    expectedRange: "எதிர்பார்க்கப்படும் கட்டண வரம்பு",
    cycleElapsed: "கடந்த நாட்கள்",
    days: "நாட்கள்",
    daysLeft: "மீதம்",
    recordedToDate: "பதிவுசெய்யப்பட்டது",
    tariffSlabLevel: "கட்டண அடுக்கு நிலை",
    approachingThreshold: "அடுத்த வரம்பை நெருங்குகிறது",
    ofCurrentBlockConsumed: "தற்போதைய அடுக்கில் பயன்படுத்தப்பட்ட சதவீதம்",
    consumptionDisaggregation: "பயன்பாட்டு பிரித்தெடுத்தல்",
    baselineHouseholdLoad: "அடிப்படை வீட்டு பயன்பாடு",
    baselineDescription: "வழக்கமான விளக்குகள், குளிர்சாதன பெட்டி மற்றும் உபகரணங்கள்.",
    weatherDrivenLoad: "வானிலை சார்ந்த பயன்பாடு",
    weatherDescription: "வெப்பமான வானிலை காரணமாக (+CDD) ஏற்படும் கூடுதல் குளிர்ச்சி சுமை.",
    historicalTrends: "வரலாற்று பயன்பாடு மற்றும் வானிலை தரவு",
    historicalSubtitle: "Open-Meteo வெப்பநிலை மற்றும் மழையுடன் ஒப்பிடப்பட்ட கட்டண அலகுகள்",
    tempLabel: "வெப்பநிலை (°C)",
    unitsLabel: "அலகுகள் (kWh)",
    appPreferences: "பயன்பாட்டு விருப்பத்தேர்வுகள்",
    weeklyReminderTitle: "வாராந்திர நினைவூட்டல் அறிவிப்புகள்",
    weeklyReminderDesc: "வார இறுதி நாட்களில் மீட்டர் அளவீட்டைப் பதிவுசெய்ய நினைவூட்டு",
    weeklyReminderStatusOn: "வாராந்திர நினைவூட்டல் செயலில் உள்ளது (ஒவ்வொரு சனிக்கிழமையும்).",
    weeklyReminderStatusOff: "வாராந்திர நினைவூட்டல் இடைநிறுத்தப்பட்டுள்ளது.",
    testNotificationBtn: "சோதனை அறிவிப்பை அனுப்பவும்",
    notificationPermissionRequested: "உலாவி அறிவிப்புகள் இயக்கப்பட்டன! வார இறுதியில் உங்களுக்கு நினைவூட்டப்படும்.",
    languageTitle: "மொழி / Language / භාෂාව",
    languageDesc: "இடைமுக மொழியைத் தேர்ந்தெடுக்கவும்",
    settingsSavedNotice: "விருப்பத்தேர்வுகள் சாதனத்தில் சேமிக்கப்பட்டன.",
    recordMeterReading: "மீட்டர் அளவீட்டைப் பதிவுசெய்க",
    inputMethod: "உள்ளீட்டு முறை",
    scanMeterOcr: "கேமரா மூலம் ஸ்கேன் செய் (OCR)",
    readingSavedSuccess: "அளவீடு வெற்றிகரமாக சேமிக்கப்பட்டது!",
    ocrCandidateExtracted: "OCR மூலம் கண்டறியப்பட்ட மதிப்பு",
    ocrDialInspectPrompt: "சேமிப்பதற்கு முன் அளவீட்டைச் சரிபார்த்து உறுதிப்படுத்தவும்.",
    ocrConfirmCheckbox: "இந்த வாசிப்பு எனது மீட்டருடன் பொருந்துகிறது என்பதை உறுதிப்படுத்துகிறேன்",
    cumulativeDialReading: "மீட்டரின் மொத்த அளவீடு",
    readingDateLabel: "அளவீட்டு தேதி",
    cancelBtn: "ரத்து செய்",
    confirmSaveBtn: "உறுதிசெய்து சேமிக்கவும்",
    backToHome: "முகப்புக்கு",
    reminderNoticeActive: "வார இறுதி மீட்டர் நினைவூட்டல்",
    reminderPromptWeekend: "உங்கள் வாராந்திர மீட்டர் அளவீட்டைப் பதிவுசெய்ய வேண்டிய நேரம் இது! துல்லியமான எச்சரிக்கைகளைப் பெற இன்றே அளவீட்டை உள்ளிடவும்.",
    dismissNotice: "நிராகரி",
    logoutBtn: "வெளியேறு (Log Out)",
    switchAccount: "வேறு கணக்குக்கு மாற / பதிவு செய்ய",
    logoutConfirm: "இந்தக் கணக்கிலிருந்து வெளியேற விரும்புகிறீர்களா?",
    navFeatures: "அம்சங்கள்",
    navHowItWorks: "செயல்படும் விதம்",
    navAntiSlab: "Anti-Slab எச்சரிக்கை",
    navDashboard: "டாஷ்போர்டு",
    navSignIn: "உள்நுழைக",
    navGetStarted: "தொடங்கவும்",
    heroBadge: "இலங்கை பயன்பாட்டு FinTech · CEB · LECO · NWSDB",
    heroTitleLine1: "அடுக்கு கட்டண பில்களுக்கான",
    heroTitleLine2: "புத்திசாலி முன்னறிவிப்பான்.",
    heroSubtitle: "TariffIQ மீட்டர் அளவீடுகள், எதிர்கால பயன்பாட்டு கணிப்புகள், வானிலை பகுப்பாய்வு மற்றும் அதிக கட்டண வரம்புகளைத் தாண்டும் முன் Anti-Slab எச்சரிக்கைகளை வழங்குகிறது.",
    heroCtaPrimary: "உங்கள் வீட்டு பில்லைப் பாதுகாக்கவும்",
    heroCtaSecondary: "நேரடி டாஷ்போர்டைப் பார்க்கவும்",
    loginTitle: "TariffIQ இல் உள்நுழைக",
    loginSubtitle: "உங்கள் வீட்டு முன்னறிவிப்புகள், மீட்டர் அளவீடுகள் மற்றும் Anti-Slab எச்சரிக்கைகளை அணுகவும்",
    registerTitle: "TariffIQ கணக்கை உருவாக்கவும்",
    registerSubtitle: "CEB, LECO அல்லது NWSDB க்கான உங்கள் வீட்டு மீட்டர் சுயவிவரத்தை அமைக்கவும்",
    appPreferencesSubtitle: "நினைவூட்டல்கள், மொழி மற்றும் தானியங்கி அறிவிப்புகளைத் தனிப்பயனாக்குங்கள்",
    simulateWeekend: "வார இறுதியை உருவகப்படுத்துக",
    weekendSimActive: "வார இறுதி உருவகப்படுத்துதல் செயலில்",
    accountSessionTitle: "கணக்கு அமர்வு மற்றும் மாற்றம்",
    likelyMedian: "எதிர்பார்க்கப்படும் நடுநிலை",
    awaitingData: "தரவுக்காக காத்திருக்கிறது",
    likelyBill: "எதிர்பார்க்கப்படும் பில்",
    deterministicBadge: "துல்லிய கணக்கீடு",
    noUsageYet: "இன்னும் பயன்பாடு இல்லை",
    backToDashboard: "முகப்பு",
    b2bPortalTitle: "B2B பல-சொத்து மற்றும் குத்தகைதாரர் தளம்",
    simulatorTitle: '"What-If" சாதன உருவகப்படுத்தி',
    solarTitle: "சூரிய சக்தி ROI பலகை",
    greenScoreTitle: "அண்டை பசுமை மதிப்பெண்",
    exportMonthlyPdf: "மாதாந்திர PDF பதிவிறக்கு",
    switchOrg: "நிறுவனத்தை மாற்று",
    b2bCreateOrg: "நிறுவனத்தை உருவாக்கு",
    b2bLoadOrg: "ஏற்கனவே உள்ள நிறுவனத்தை ஏற்று",
    b2bFindOrgs: "உங்கள் நிறுவனங்களைத் தேடுங்கள்",
    b2bAddProperty: "சொத்தைச் சேர்",
    b2bAddMeter: "துணை மீட்டரைச் சேர்",
    b2bStatements: "குத்தகைதாரர் பயன்பாட்டு அறிக்கைகள்",
    b2bExportCsv: "CSV ஏற்றுமதி",
    b2bNoStatements: "இன்னும் அறிக்கைகள் இல்லை. மேலே சொத்து மற்றும் மீட்டரைச் சேர்க்கவும்.",
    b2bSearchBtn: "தேடு",
    simPreviewBadge: "முன்னோட்ட பயன்முறை (ML API காத்திருக்கிறது)",
    simProjectedUsage: "எதிர்பார்க்கப்படும் மாதாந்திர பயன்பாடு",
    simProjectedBill: "எதிர்பார்க்கப்படும் பில்",
    simEstSavings: "மதிப்பிடப்பட்ட மாதாந்திர சேமிப்பு",
    simAdjustHabits: "தினசரி சாதன பயன்பாட்டை மாற்றுங்கள்",
    simChartTitle: "தற்போதைய vs உருவகப்படுத்தப்பட்ட பில் (LKR)",
    solarPreviewBadge: "முன்னோட்ட பயன்முறை (Solar ROI API காத்திருக்கிறது)",
    solarMonthlyUsage: "மாதாந்திர பயன்பாடு (kWh)",
    solarSystemSize: "அமைப்பு அளவு (kWp)",
    solarInstallCost: "நிறுவல் செலவு (LKR)",
    solarCashFlowTitle: "திரட்டப்பட்ட பணப்புழக்கம் (LKR)"
  }
};
