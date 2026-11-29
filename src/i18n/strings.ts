import type {
  AqiBandId,
  BudgetLevel,
  CommuteMode,
  HomeType,
  LanguageCode,
  OutdoorActivity,
  PlanCategory,
  ValidationErrorKey,
} from '../types/index.ts';

/** Complete localized UI dictionary shape. */
export interface TranslationBundle {
  appName: string;
  skipToContent: string;
  tagline: string;
  navAqi: string;
  navPlan: string;
  navImpact: string;
  navChat: string;
  themeDark: string;
  themeLight: string;
  themeToggleLabel: string;
  languageLabel: string;
  profileHeading: string;
  profileSubheading: string;
  cityLabel: string;
  cityPlaceholder: string;
  useLocation: string;
  locating: string;
  locationUnsupported: string;
  locationDenied: string;
  householdLegend: string;
  hasKidsLabel: string;
  hasElderlyLabel: string;
  hasAsthmaLabel: string;
  commuteLabel: string;
  outdoorLabel: string;
  homeTypeLabel: string;
  budgetLabel: string;
  submitPlan: string;
  loadingPlan: string;
  manualFallbackToggle: string;
  manualAqiLabel: string;
  manualAqiHint: string;
  applyManualAqi: string;
  aqiSectionTitle: string;
  aqiLoading: string;
  aqiEmptyTitle: string;
  aqiEmptyBody: string;
  aqiManualTag: string;
  aqiLiveTag: string;
  pm25Label: string;
  pm10Label: string;
  dominantPollutantLabel: string;
  outlook24hLabel: string;
  sourcesLabel: string;
  noSourcesNote: string;
  notMedicalAdvice: string;
  impactHeading: string;
  impactSubheading: string;
  combinedExposureLabel: string;
  weeklyCo2Label: string;
  totalActionsLabel: string;
  chartTitle: string;
  chartSummaryPrefix: string;
  planHeading: string;
  planEmpty: string;
  exposureBadgeLabel: string;
  co2BadgeLabel: string;
  healthBenefitLabel: string;
  whyLabel: string;
  timeframeLabel: string;
  chatHeading: string;
  chatSubheading: string;
  chatEmpty: string;
  chatPlaceholder: string;
  chatLabel: string;
  chatSend: string;
  chatSending: string;
  chatRateLimit: string;
  planRateLimit: string;
  chatRefusalNote: string;
  errorBoundaryTitle: string;
  errorBoundaryBody: string;
  errorBoundaryRetry: string;
  footerDisclaimer: string;
  footerAttribution: string;
  genericError: string;
  bands: Record<AqiBandId, { label: string; guidance: string }>;
  categories: Record<PlanCategory, string>;
  commuteOptions: Record<CommuteMode, string>;
  outdoorOptions: Record<OutdoorActivity, string>;
  homeTypeOptions: Record<HomeType, string>;
  budgetOptions: Record<BudgetLevel, string>;
  validationErrors: Record<ValidationErrorKey, string>;
}

/** English, Tamil, and Hindi translations for SaafHawa. */
export const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  en: {
    appName: 'SaafHawa',
    skipToContent: 'Skip to main content',
    tagline:
      'Navigate severe winter smog and urban air pollution with live CPCB readings, low-emission routines, indoor hacks, and clear impact math.',
    navAqi: 'Air Status',
    navPlan: 'Action Plan',
    navImpact: 'Weekly Impact',
    navChat: 'Ask Companion',
    themeDark: 'Dark mode',
    themeLight: 'Light mode',
    themeToggleLabel: 'Toggle color theme',
    languageLabel: 'Language',
    profileHeading: 'Household & Location Profile',
    profileSubheading:
      'Tailor recommendations to your city, vulnerability profile, commute, and home setup.',
    cityLabel: 'City or neighborhood',
    cityPlaceholder: 'e.g. New Delhi, Chennai, Bengaluru',
    useLocation: 'Use my location',
    locating: 'Locating...',
    locationUnsupported: 'Browser geolocation is unavailable. Please enter your city.',
    locationDenied: 'Location permission was declined. Enter your city or try again.',
    householdLegend: 'Household sensitivity factors',
    hasKidsLabel: 'Children at home',
    hasElderlyLabel: 'Elderly family members',
    hasAsthmaLabel: 'Asthma or respiratory sensitivity',
    commuteLabel: 'Primary commute mode',
    outdoorLabel: 'Daily outdoor activity',
    homeTypeLabel: 'Home ventilation type',
    budgetLabel: 'Intervention budget',
    submitPlan: 'Check AQI & Build Plan',
    loadingPlan: 'Checking live AQI & building plan...',
    manualFallbackToggle: 'Use manual AQI entry',
    manualAqiLabel: 'Manual CPCB AQI (0–999)',
    manualAqiHint: 'Use this fallback if live search is offline or you have a local monitor.',
    applyManualAqi: 'Build Plan with Manual AQI',
    aqiSectionTitle: 'Current Air Quality & Risk Band',
    aqiLoading: 'Fetching live CPCB air quality and 24-hour outlook...',
    aqiEmptyTitle: 'No air quality reading loaded yet',
    aqiEmptyBody:
      'Enter your city or click Use my location to fetch live CPCB AQI, PM2.5, PM10, and a tailored plan.',
    aqiManualTag: 'Manual entry',
    aqiLiveTag: 'Live Search Grounded',
    pm25Label: 'PM2.5 (µg/m³)',
    pm10Label: 'PM10 (µg/m³)',
    dominantPollutantLabel: 'Dominant pollutant',
    outlook24hLabel: '24-hour outlook',
    sourcesLabel: 'Verified sources',
    noSourcesNote: 'No external source links returned for this reading.',
    notMedicalAdvice:
      'Informational guidance only — not medical advice. Consult a clinician for respiratory symptoms.',
    impactHeading: 'Estimated Weekly Household Impact',
    impactSubheading: 'Combined exposure drop and weekly carbon emissions avoided across all tabs.',
    combinedExposureLabel: 'Est. exposure reduction',
    weeklyCo2Label: 'CO₂ avoided / week',
    totalActionsLabel: 'Tailored actions',
    chartTitle: 'Impact breakdown by action category',
    chartSummaryPrefix: 'Category breakdown:',
    planHeading: 'Personalised Clean-Air Action Plan',
    planEmpty:
      'Generate an action plan above to view Daily Routine, Indoor Hacks, and Sustainable Swaps.',
    exposureBadgeLabel: 'Exposure drop',
    co2BadgeLabel: 'CO₂ saved / wk',
    healthBenefitLabel: 'Health benefit',
    whyLabel: 'Why it works',
    timeframeLabel: 'When',
    chatHeading: 'Follow-Up Companion Chat',
    chatSubheading:
      'Ask follow-up questions with your city, AQI, and household context. Off-topic requests are declined.',
    chatEmpty:
      'Ask about mask fit, school commute timing, kitchen ventilation, or low-emission swaps for your household.',
    chatPlaceholder: 'Ask a clean-air question (max 500 characters)...',
    chatLabel: 'Follow-up air-quality question',
    chatSend: 'Send',
    chatSending: 'Replying...',
    chatRateLimit: 'Rate limit reached (10 messages per minute). Please wait briefly.',
    planRateLimit: 'Please wait a few seconds before requesting another plan.',
    chatRefusalNote: 'Scope reminder',
    errorBoundaryTitle: 'Something went wrong in this section',
    errorBoundaryBody:
      'An unexpected error occurred while rendering. You can reset and continue safely.',
    errorBoundaryRetry: 'Reset view',
    footerDisclaimer: 'Not medical advice. Data grounded via Google Search and CPCB guidelines.',
    footerAttribution: 'SaafHawa · Clean Air Companion for Families & Communities',
    genericError:
      'Unable to complete the request right now. Please try again or use manual AQI entry.',
    bands: {
      good: {
        label: 'Good (0–50)',
        guidance: 'Minimal impact. Keep low-emission habits active to preserve clean air.',
      },
      satisfactory: {
        label: 'Satisfactory (51–100)',
        guidance:
          'Minor breathing discomfort possible for sensitive individuals; ventilate during midday.',
      },
      moderate: {
        label: 'Moderate (101–200)',
        guidance: 'Sensitive groups should reduce prolonged outdoor exertion near busy roads.',
      },
      poor: {
        label: 'Poor (201–300)',
        guidance: 'Use N95/FFP2 masks outdoors; avoid early-morning and late-evening smog peaks.',
      },
      very_poor: {
        label: 'Very Poor (301–400)',
        guidance: 'Keep windows sealed during inversion hours; run HEPA or DIY box-fan filtration.',
      },
      severe: {
        label: 'Severe (401+)',
        guidance:
          'Health emergency conditions. Stay indoors with filtration; avoid all outdoor exertion.',
      },
    },
    categories: {
      dailyRoutine: 'Daily Routine',
      indoorHacks: 'Indoor Hacks',
      sustainableSwaps: 'Sustainable Swaps',
    },
    commuteOptions: {
      walk_cycle: 'Walking / Cycling',
      public_transit: 'Metro / Bus Transit',
      two_wheeler: 'Two-Wheeler',
      carpool_ev: 'Carpool / EV',
      private_car: 'Private Car',
      work_from_home: 'Work / Study from Home',
    },
    outdoorOptions: {
      none: 'Mostly Indoors',
      light_errands: 'Short Errands',
      school_drop: 'School Drop-off / Pick-up',
      outdoor_exercise: 'Outdoor Exercise',
      outdoor_work: 'Outdoor Work',
    },
    homeTypeOptions: {
      apartment_closed: 'Sealed Apartment / Flats',
      independent_house: 'Independent House',
      cross_ventilated: 'Open / Cross-Ventilated Home',
      shared_hostel: 'Shared Room / Hostel',
    },
    budgetOptions: {
      zero_cost: 'Zero-Cost Habits',
      low_budget: 'Low Budget (< ₹2,000)',
      moderate: 'Moderate (Purifier / Upgrades)',
    },
    validationErrors: {
      city_required: 'Please enter a city name or use your current location.',
      city_too_long: 'City name must be 80 characters or fewer.',
      city_invalid: 'Please enter a valid city name.',
      coordinates_invalid: 'Location coordinates are outside valid ranges.',
      aqi_invalid: 'Enter a whole AQI number between 0 and 999.',
      chat_required: 'Please enter a question before sending.',
      chat_too_long: 'Message must be 500 characters or fewer.',
      profile_invalid: 'Please check your household profile selections.',
    },
  },
  ta: {
    appName: 'SaafHawa',
    skipToContent: 'முதன்மை உள்ளடக்கத்திற்குச் செல்லவும்',
    tagline:
      'நேரடி CPCB காற்றுத் தரக் குறியீடு, குறைந்த மாசு தினசரி பழக்கங்கள், வீட்டு உள் காற்று பாதுகாப்பு மற்றும் தெளிவான தாக்க விளக்கங்களுடன் குளிர்காலப் புகையை எதிர்கொள்ளுங்கள்.',
    navAqi: 'காற்று நிலை',
    navPlan: 'செயல் திட்டம்',
    navImpact: 'வாராந்திர தாக்கம்',
    navChat: 'துணைவர் உரையாடல்',
    themeDark: 'இருள் பயன்முறை',
    themeLight: 'ஒளி பயன்முறை',
    themeToggleLabel: 'வண்ண பயன்முறையை மாற்றவும்',
    languageLabel: 'மொழி',
    profileHeading: 'குடும்பம் மற்றும் இட விவரம்',
    profileSubheading:
      'உங்கள் நகரம், குடும்ப நிலை, பயணம் மற்றும் வீட்டு அமைப்புக்கு ஏற்ப பரிந்துரைகளைப் பெறுங்கள்.',
    cityLabel: 'நகரம் அல்லது பகுதி',
    cityPlaceholder: 'எ.கா. சென்னை, மதுரை, புது தில்லி',
    useLocation: 'என் இடத்தைப் பயன்படுத்து',
    locating: 'இடம் கண்டறியப்படுகிறது...',
    locationUnsupported: 'உலாவியில் இருப்பிட சேவை இல்லை. நகரத்தை உள்ளிடவும்.',
    locationDenied: 'இருப்பிட அனுமதி மறுக்கப்பட்டது. நகரத்தை உள்ளிடவும்.',
    householdLegend: 'குடும்ப உணர்திறன் காரணிகள்',
    hasKidsLabel: 'வீட்டில் குழந்தைகள் உள்ளனர்',
    hasElderlyLabel: 'முதியவர்கள் உள்ளனர்',
    hasAsthmaLabel: 'ஆஸ்துமா அல்லது சுவாச உணர்திறன்',
    commuteLabel: 'முதன்மைப் பயண முறை',
    outdoorLabel: 'தினசரி வெளிப்புறச் செயல்பாடு',
    homeTypeLabel: 'வீட்டின் காற்றோட்ட வகை',
    budgetLabel: 'செலவு வரம்பு',
    submitPlan: 'AQI மற்றும் திட்டம் பெறுக',
    loadingPlan: 'நேரடி AQI மற்றும் திட்டம் உருவாக்கப்படுகிறது...',
    manualFallbackToggle: 'கையேடு AQI உள்ளீடு',
    manualAqiLabel: 'கையேடு CPCB AQI (0–999)',
    manualAqiHint: 'நேரடி தேடல் இல்லாதபோது உள்ளூர் AQI மதிப்பை உள்ளிடவும்.',
    applyManualAqi: 'கையேடு AQI உடன் திட்டம் உருவாக்கு',
    aqiSectionTitle: 'தற்போதைய காற்றுத் தரம் மற்றும் அபாய நிலை',
    aqiLoading: 'நேரடி CPCB காற்றுத் தரம் மற்றும் 24 மணி நேர முன்னறிவிப்பு பெறப்படுகிறது...',
    aqiEmptyTitle: 'காற்றுத் தரத் தகவல் இன்னும் பெறப்படவில்லை',
    aqiEmptyBody: 'நேரடி CPCB AQI மற்றும் தனிப்பயன் திட்டத்தைப் பெற நகரத்தை உள்ளிடவும்.',
    aqiManualTag: 'கையேடு உள்ளீடு',
    aqiLiveTag: 'நேரடி தேடல் ஆதாரம்',
    pm25Label: 'PM2.5 (µg/m³)',
    pm10Label: 'PM10 (µg/m³)',
    dominantPollutantLabel: 'முதன்மை மாசுபடுத்தி',
    outlook24hLabel: '24 மணி நேர முன்னறிவிப்பு',
    sourcesLabel: 'சரிபார்க்கப்பட்ட ஆதாரங்கள்',
    noSourcesNote: 'வெளிப்புற ஆதார இணைப்புகள் எதுவும் இல்லை.',
    notMedicalAdvice:
      'இது தகவல் வழிகாட்டல் மட்டுமே — மருத்துவ ஆலோசனை அல்ல. அறிகுறிகளுக்கு மருத்துவரை அணுகவும்.',
    impactHeading: 'வாராந்திர குடும்ப தாக்க மதிப்பீடு',
    impactSubheading: 'அனைத்து பிரிவுகளிலும் மொத்த வெளிப்பாடு குறைப்பு மற்றும் கார்பன் சேமிப்பு.',
    combinedExposureLabel: 'மதிப்பிடப்பட்ட வெளிப்பாடு குறைப்பு',
    weeklyCo2Label: 'வாரத்திற்கு சேமித்த CO₂',
    totalActionsLabel: 'தனிப்பயன் செயல்கள்',
    chartTitle: 'பிரிவு வாரியான தாக்க விவரம்',
    chartSummaryPrefix: 'பிரிவு சுருக்கம்:',
    planHeading: 'தனிப்பயன் சுத்தமான காற்று செயல் திட்டம்',
    planEmpty: 'தினசரி வழக்கம், வீட்டு குறிப்புகள் மற்றும் பசுமை மாற்றங்களைப் பார்க்க திட்டத்தை உருவாக்கவும்.',
    exposureBadgeLabel: 'வெளிப்பாடு குறைப்பு',
    co2BadgeLabel: 'CO₂ சேமிப்பு / வாரம்',
    healthBenefitLabel: 'ஆரோக்கிய நன்மை',
    whyLabel: 'ஏன் இது பயனுள்ளது',
    timeframeLabel: 'எப்போது',
    chatHeading: 'தொடர் உரையாடல் துணைவர்',
    chatSubheading: 'உங்கள் நகரம் மற்றும் AQI சூழலுடன் கேள்விகள் கேளுங்கள். தொடர்பற்ற கேள்விகள் மறுக்கப்படும்.',
    chatEmpty: 'முகக்கவசம், பள்ளிப் பயண நேரம், சமையலறை காற்றோட்டம் குறித்து கேளுங்கள்.',
    chatPlaceholder: 'காற்றுத் தரம் குறித்த கேள்வியை உள்ளிடவும் (அதிகபட்சம் 500 எழுத்துகள்)...',
    chatLabel: 'தொடர் காற்றுத் தரக் கேள்வி',
    chatSend: 'அனுப்பு',
    chatSending: 'பதிலளிக்கிறது...',
    chatRateLimit: 'நிமிடத்திற்கு 10 செய்திகள் வரம்பு எட்டப்பட்டது. சிறிது நேரம் காத்திருக்கவும்.',
    planRateLimit: 'புதிய திட்டம் கோர சில வினாடிகள் காத்திருக்கவும்.',
    chatRefusalNote: 'வரம்பு நினைவூட்டல்',
    errorBoundaryTitle: 'இந்தப் பகுதியில் பிழை ஏற்பட்டது',
    errorBoundaryBody: 'எதிர்பாராத பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.',
    errorBoundaryRetry: 'மீட்டமை',
    footerDisclaimer: 'மருத்துவ ஆலோசனை அல்ல. CPCB வழிகாட்டுதல் மற்றும் Google தேடல் அடிப்படையிலானது.',
    footerAttribution: 'SaafHawa · குடும்பங்களுக்கான சுத்தமான காற்றுத் துணைவர்',
    genericError: 'தற்போது கோரிக்கையை முடிக்க முடியவில்லை. கையேடு AQI உள்ளீட்டை முயற்சிக்கவும்.',
    bands: {
      good: {
        label: 'நல்லது (0–50)',
        guidance: 'குறைந்தபட்ச தாக்கம். சுத்தமான காற்று பழக்கங்களைத் தொடரவும்.',
      },
      satisfactory: {
        label: 'திருப்திகரமானது (51–100)',
        guidance: 'உணர்திறன் உள்ளவர்களுக்கு சிறிய சிரமம் இருக்கலாம்; மதியம் காற்றோட்டம் செய்யவும்.',
      },
      moderate: {
        label: 'மிதமானது (101–200)',
        guidance: 'சாலை அருகே நீண்ட வெளிப்புறப் பயிற்சியைக் குறைக்கவும்.',
      },
      poor: {
        label: 'மோசம் (201–300)',
        guidance: 'வெளியே N95/FFP2 முகக்கவசம் அணியவும்; அதிகாலை புகையைத் தவிர்க்கவும்.',
      },
      very_poor: {
        label: 'மிக மோசம் (301–400)',
        guidance: 'ஜன்னல்களை மூடி வைத்து காற்று வடிகட்டியைப் பயன்படுத்தவும்.',
      },
      severe: {
        label: 'கடுமையானது (401+)',
        guidance: 'அவசர நிலை. உள்ளேயே தங்கி காற்று சுத்திகரிப்பைப் பயன்படுத்தவும்.',
      },
    },
    categories: {
      dailyRoutine: 'தினசரி வழக்கம்',
      indoorHacks: 'வீட்டு உள் குறிப்புகள்',
      sustainableSwaps: 'நிலையான மாற்றங்கள்',
    },
    commuteOptions: {
      walk_cycle: 'நடை / மிதிவண்டி',
      public_transit: 'மெட்ரோ / பேருந்து',
      two_wheeler: 'இரு சக்கர வாகனம்',
      carpool_ev: 'கார்பூல் / மின்சார வாகனம்',
      private_car: 'தனிப்பட்ட கார்',
      work_from_home: 'வீட்டிலிருந்து வேலை / படிப்பு',
    },
    outdoorOptions: {
      none: 'பெரும்பாலும் உள்ளே',
      light_errands: 'சிறிய வெளி வேலைகள்',
      school_drop: 'பள்ளி அழைத்துச் செல்லல்',
      outdoor_exercise: 'வெளிப்புற உடற்பயிற்சி',
      outdoor_work: 'வெளிப்புற வேலை',
    },
    homeTypeOptions: {
      apartment_closed: 'மூடிய அடுக்குமாடி வீடு',
      independent_house: 'தனி வீடு',
      cross_ventilated: 'குறுக்கு காற்றோட்ட வீடு',
      shared_hostel: 'பகிர்ந்த அறை / விடுதி',
    },
    budgetOptions: {
      zero_cost: 'செலவில்லா பழக்கங்கள்',
      low_budget: 'குறைந்த செலவு (< ₹2,000)',
      moderate: 'மிதமான செலவு (சுத்திகரிப்பான்)',
    },
    validationErrors: {
      city_required: 'நகரத்தின் பெயரை உள்ளிடவும் அல்லது இருப்பிடத்தைப் பயன்படுத்தவும்.',
      city_too_long: 'நகரத்தின் பெயர் 80 எழுத்துகளுக்குள் இருக்க வேண்டும்.',
      city_invalid: 'சரியான நகரத்தின் பெயரை உள்ளிடவும்.',
      coordinates_invalid: 'இருப்பிட ஆயத்தொலைவுகள் தவறானவை.',
      aqi_invalid: '0 முதல் 999 வரை முழு AQI எண்ணை உள்ளிடவும்.',
      chat_required: 'அனுப்புவதற்கு முன் கேள்வியை உள்ளிடவும்.',
      chat_too_long: 'செய்தி 500 எழுத்துகளுக்குள் இருக்க வேண்டும்.',
      profile_invalid: 'உங்கள் குடும்ப விவரங்களைச் சரிபார்க்கவும்.',
    },
  },
  hi: {
    appName: 'SaafHawa',
    skipToContent: 'मुख्य सामग्री पर जाएं',
    tagline:
      'लाइव CPCB AQI, कम-उत्सर्जन दिनचर्या, इनडोर सुरक्षा उपाय और स्पष्ट प्रभाव डेटा के साथ सर्दियों के स्मॉग और शहरी प्रदूषण से बचें।',
    navAqi: 'वायु स्थिति',
    navPlan: 'कार्य योजना',
    navImpact: 'साप्ताहिक प्रभाव',
    navChat: 'सहायक चैट',
    themeDark: 'डार्क मोड',
    themeLight: 'लाइट मोड',
    themeToggleLabel: 'रंग थीम बदलें',
    languageLabel: 'भाषा',
    profileHeading: 'परिवार और स्थान प्रोफ़ाइल',
    profileSubheading: 'अपने शहर, स्वास्थ्य संवेदनशीलता, यात्रा और घर के अनुसार सुझाव पाएं।',
    cityLabel: 'शहर या क्षेत्र',
    cityPlaceholder: 'जैसे: नई दिल्ली, लखनऊ, चेन्नई',
    useLocation: 'मेरा स्थान उपयोग करें',
    locating: 'स्थान खोजा जा रहा है...',
    locationUnsupported: 'ब्राउज़र लोकेशन उपलब्ध नहीं है। कृपया शहर दर्ज करें।',
    locationDenied: 'लोकेशन की अनुमति अस्वीकृत हुई। कृपया शहर का नाम लिखें।',
    householdLegend: 'परिवार की संवेदनशीलता',
    hasKidsLabel: 'घर में बच्चे हैं',
    hasElderlyLabel: 'बुजुर्ग सदस्य हैं',
    hasAsthmaLabel: 'अस्थमा या श्वसन संवेदनशीलता',
    commuteLabel: 'मुख्य यात्रा माध्यम',
    outdoorLabel: 'दैनिक बाहरी गतिविधि',
    homeTypeLabel: 'घर के वेंटिलेशन का प्रकार',
    budgetLabel: 'बजट स्तर',
    submitPlan: 'AQI जांचें और योजना बनाएं',
    loadingPlan: 'लाइव AQI और योजना तैयार की जा रही है...',
    manualFallbackToggle: 'मैनुअल AQI दर्ज करें',
    manualAqiLabel: 'मैनुअल CPCB AQI (0–999)',
    manualAqiHint: 'यदि लाइव खोज उपलब्ध न हो या आपके पास लोकल मॉनिटर हो तो उपयोग करें।',
    applyManualAqi: 'मैनुअल AQI से योजना बनाएं',
    aqiSectionTitle: 'वर्तमान वायु गुणवत्ता और जोखिम स्तर',
    aqiLoading: 'लाइव CPCB AQI और 24 घंटे का पूर्वानुमान प्राप्त किया जा रहा है...',
    aqiEmptyTitle: 'अभी कोई AQI डेटा लोड नहीं हुआ है',
    aqiEmptyBody: 'लाइव CPCB AQI और व्यक्तिगत योजना पाने के लिए अपना शहर दर्ज करें।',
    aqiManualTag: 'मैनुअल प्रविष्टि',
    aqiLiveTag: 'लाइव खोज प्रमाणित',
    pm25Label: 'PM2.5 (µg/m³)',
    pm10Label: 'PM10 (µg/m³)',
    dominantPollutantLabel: 'मुख्य प्रदूषक',
    outlook24hLabel: '24 घंटे का पूर्वानुमान',
    sourcesLabel: 'सत्यापित स्रोत',
    noSourcesNote: 'इस रीडिंग के लिए कोई बाहरी लिंक नहीं मिला।',
    notMedicalAdvice: 'यह केवल जानकारी है — चिकित्सीय सलाह नहीं। लक्षण होने पर डॉक्टर से परामर्श लें।',
    impactHeading: 'अनुमानित साप्ताहिक पारिवारिक प्रभाव',
    impactSubheading: 'सभी श्रेणियों में संयुक्त प्रदूषण बचाव और साप्ताहिक कार्बन उत्सर्जन बचत।',
    combinedExposureLabel: 'अनुमानित जोखिम कमी',
    weeklyCo2Label: 'साप्ताहिक CO₂ बचत',
    totalActionsLabel: 'सुझाए गए कदम',
    chartTitle: 'श्रेणी के अनुसार प्रभाव विवरण',
    chartSummaryPrefix: 'श्रेणी सारांश:',
    planHeading: 'व्यक्तिगत स्वच्छ-वायु कार्य योजना',
    planEmpty: 'दैनिक दिनचर्या, इनडोर उपाय और हरित विकल्प देखने के लिए ऊपर योजना बनाएं।',
    exposureBadgeLabel: 'प्रदूषण बचाव',
    co2BadgeLabel: 'CO₂ बचत / सप्ताह',
    healthBenefitLabel: 'स्वास्थ्य लाभ',
    whyLabel: 'यह क्यों प्रभावी है',
    timeframeLabel: 'समय',
    chatHeading: 'फॉलो-अप सहायक चैट',
    chatSubheading: 'अपने शहर, AQI और परिवार के संदर्भ में प्रश्न पूछें। असंबंधित प्रश्न अस्वीकार किए जाएंगे।',
    chatEmpty: 'मास्क फिट, स्कूल समय, रसोई वेंटिलेशन या कम-उत्सर्जन विकल्पों के बारे में पूछें।',
    chatPlaceholder: 'वायु गुणवत्ता से जुड़ा प्रश्न लिखें (अधिकतम 500 अक्षर)...',
    chatLabel: 'फॉलो-अप वायु गुणवत्ता प्रश्न',
    chatSend: 'भेजें',
    chatSending: 'उत्तर आ रहा है...',
    chatRateLimit: 'सीमा पूरी हुई (प्रति मिनट 10 संदेश)। कृपया थोड़ी प्रतीक्षा करें।',
    planRateLimit: 'नई योजना के लिए कृपया कुछ सेकंड प्रतीक्षा करें।',
    chatRefusalNote: 'विषय सीमा सूचना',
    errorBoundaryTitle: 'इस अनुभाग में त्रुटि हुई',
    errorBoundaryBody: 'प्रदर्शन के दौरान अनपेक्षित त्रुटि हुई। आप इसे रीसेट कर सकते हैं।',
    errorBoundaryRetry: 'पुनः प्रारंभ करें',
    footerDisclaimer: 'चिकित्सीय सलाह नहीं। डेटा Google खोज और CPCB मानकों पर आधारित है।',
    footerAttribution: 'SaafHawa · परिवारों और समुदायों के लिए स्वच्छ वायु साथी',
    genericError: 'अभी अनुरोध पूरा नहीं हो सका। कृपया पुनः प्रयास करें या मैनुअल AQI का उपयोग करें।',
    bands: {
      good: { label: 'अच्छा (0–50)', guidance: 'न्यूनतम प्रभाव। स्वच्छ वायु की आदतें जारी रखें।' },
      satisfactory: {
        label: 'संतोषजनक (51–100)',
        guidance: 'संवेदनशील लोगों को हल्की असुविधा संभव; दोपहर में वेंटिलेशन करें।',
      },
      moderate: { label: 'मध्यम (101–200)', guidance: 'व्यस्त सड़कों के पास लंबे बाहरी व्यायाम से बचें।' },
      poor: { label: 'खराब (201–300)', guidance: 'बाहर N95/FFP2 मास्क पहनें; सुबह-शाम स्मॉग पीक से बचें।' },
      very_poor: {
        label: 'बहुत खराब (301–400)',
        guidance: 'खिड़कियां बंद रखें और HEPA या DIY बॉक्स-फैन फ़िल्टर चलाएं।',
      },
      severe: {
        label: 'गंभीर (401+)',
        guidance: 'स्वास्थ्य आपात स्थिति। अंदर रहें, एयर फ़िल्टर चलाएं और बाहरी श्रम रोकें।',
      },
    },
    categories: {
      dailyRoutine: 'दैनिक दिनचर्या',
      indoorHacks: 'इनडोर उपाय',
      sustainableSwaps: 'हरित विकल्प',
    },
    commuteOptions: {
      walk_cycle: 'पैदल / साइकिल',
      public_transit: 'मेट्रो / बस',
      two_wheeler: 'दोपहिया वाहन',
      carpool_ev: 'कारपूल / इलेक्ट्रिक वाहन',
      private_car: 'निजी कार',
      work_from_home: 'घर से काम / पढ़ाई',
    },
    outdoorOptions: {
      none: 'अधिकतर घर के अंदर',
      light_errands: 'हल्के बाहरी काम',
      school_drop: 'स्कूल छोड़ना / लाना',
      outdoor_exercise: 'बाहरी व्यायाम',
      outdoor_work: 'बाहरी कार्य',
    },
    homeTypeOptions: {
      apartment_closed: 'बंद अपार्टमेंट / फ्लैट',
      independent_house: 'स्वतंत्र घर',
      cross_ventilated: 'खुला / क्रॉस-वेंटिलेटेड घर',
      shared_hostel: 'साझा कमरा / हॉस्टल',
    },
    budgetOptions: {
      zero_cost: 'शून्य-लागत आदतें',
      low_budget: 'कम बजट (< ₹2,000)',
      moderate: 'मध्यम बजट (प्यूरीफायर)',
    },
    validationErrors: {
      city_required: 'कृपया शहर का नाम दर्ज करें या वर्तमान स्थान चुनें।',
      city_too_long: 'शहर का नाम 80 अक्षरों से कम होना चाहिए।',
      city_invalid: 'कृपया मान्य शहर का नाम दर्ज करें।',
      coordinates_invalid: 'स्थान निर्देशांक मान्य सीमा से बाहर हैं।',
      aqi_invalid: '0 से 999 के बीच एक पूर्ण AQI संख्या दर्ज करें।',
      chat_required: 'भेजने से पहले कृपया एक प्रश्न लिखें।',
      chat_too_long: 'संदेश 500 अक्षरों से कम होना चाहिए।',
      profile_invalid: 'कृपया अपनी परिवार प्रोफ़ाइल जांचें।',
    },
  },
};
