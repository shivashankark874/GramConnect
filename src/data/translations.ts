import { Language } from '../types/gramconnect';

export interface TranslationDictionary {
  brand: string;
  nav: {
    home: string;
    services: string;
    updates: string;
    about: string;
    login: string;
    adminConsole: string;
    myPortal: string;
    logout: string;
    backToHome: string;
  };
  hero: {
    kicker: string;
    title: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    loginCta: string;
    captionTitle: string;
    captionMeta: string;
  };
  stats: {
    totalComplaints: string;
    resolvedComplaints: string;
    inProgress: string;
    activeProjects: string;
    demoNotice: string;
  };
  services: {
    heading: string;
    subheading: string;
    items: {
      report: { title: string; desc: string; cta: string };
      track: { title: string; desc: string; cta: string };
      schemes: { title: string; desc: string; cta: string };
      announcements: { title: string; desc: string; cta: string };
      facilities: { title: string; desc: string; cta: string };
      development: { title: string; desc: string; cta: string };
    };
  };
  civicHub: {
    heading: string;
    subheading: string;
    tabs: {
      announcements: string;
      schemes: string;
      facilities: string;
    };
    urgentLabel: string;
    eligibilityLabel: string;
    documentsLabel: string;
    hoursLabel: string;
    contactLabel: string;
    allCategories: string;
  };
  development: {
    heading: string;
    subheading: string;
    budgetLabel: string;
    targetLabel: string;
    completionLabel: string;
  };
  loginSection: {
    heading: string;
    subheading: string;
    villagerTitle: string;
    villagerDesc: string;
    villagerCta: string;
    adminTitle: string;
    adminDesc: string;
    adminCta: string;
  };
  about: {
    heading: string;
    body1: string;
    body2: string;
    officeHoursTitle: string;
    officeHoursValue: string;
    helplineTitle: string;
    helplineValue: string;
    languagesTitle: string;
    languagesValue: string;
  };
  footer: {
    tagline: string;
    note: string;
  };
  statusLabels: {
    pending: string;
    under_review: string;
    in_progress: string;
    resolved: string;
  };
  categoryLabels: {
    road: string;
    water: string;
    drainage: string;
    streetlight: string;
    sanitation: string;
    other: string;
  };
  roleLabels: {
    villager: string;
    officer: string;
    admin: string;
  };
  modals: {
    reportTitle: string;
    reportSubtitle: string;
    fullName: string;
    mobile: string;
    ward: string;
    areaName: string;
    areaPlaceholder: string;
    crossName: string;
    crossPlaceholder: string;
    category: string;
    location: string;
    description: string;
    submitComplaint: string;
    cancel: string;
    submittedTitle: string;
    submittedDesc: string;
    trackingIdLabel: string;
    trackNowBtn: string;
    fileAnotherBtn: string;
    trackTitle: string;
    trackSubtitle: string;
    enterIdPlaceholder: string;
    searchBtn: string;
    recentComplaints: string;
    notFound: string;
    officialRemarks: string;
  };
  auth: {
    welcomeTitle: string;
    subtitle: string;
    loginTab: string;
    registerTab: string;
    emailPlaceholder: string;
    passwordPlaceholder: string;
    fullNamePlaceholder: string;
    mobilePlaceholder: string;
    createPasswordPlaceholder: string;
    confirmPasswordPlaceholder: string;
    loginBtn: string;
    createAccountBtn: string;
    demoAccessHeading: string;
    demoAccessHint: string;
    useAdminDemo: string;
    useVillagerDemo: string;
    errPasswordMismatch: string;
    errEmailExists: string;
    errInvalidLogin: string;
    errMobileInvalid: string;
    errPasswordShort: string;
    msgRegSuccess: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationDictionary> = {
  en: {
    brand: 'GramConnect',
    nav: {
      home: 'Home',
      services: 'Services',
      updates: 'Updates',
      about: 'About',
      login: 'Login',
      adminConsole: 'Admin Dashboard',
      myPortal: 'Villager Portal',
      logout: 'Logout',
      backToHome: 'Back to Home',
    },
    hero: {
      kicker: 'Smart Village Civic Platform · Wards 1 – 6',
      title: 'Your Village, Your Voice, Your Development.',
      subtitle:
        'A next-generation digital civic platform connecting village residents directly with Gram Panchayat services, real-time complaint tracking, welfare schemes, and public infrastructure.',
      primaryCta: 'Report a Problem',
      secondaryCta: 'Explore Village',
      loginCta: 'Villager Login',
      captionTitle: 'Smart Gram Panchayat Civic Center & Solar Street Network',
      captionMeta: 'Open Mon–Sat · 09:30 AM – 05:30 PM · Public Grievance Desk',
    },
    stats: {
      totalComplaints: 'Total Complaints',
      resolvedComplaints: 'Resolved Cases',
      inProgress: 'In Progress',
      activeProjects: 'Active Projects',
      demoNotice:
        'Figures above reflect actual records in your GramConnect database and update live as complaints are filed or resolved.',
    },
    services: {
      heading: 'Gram Panchayat Services',
      subheading:
        'Every civic service is available online in English, Kannada, and Hindi with clear tracking from submission to resolution.',
      items: {
        report: {
          title: 'Report a Problem',
          desc: 'Report road repairs, drinking water supply, drainage blocks, sanitation, and streetlight outages with ward details.',
          cta: 'File Complaint',
        },
        track: {
          title: 'Track Complaint',
          desc: 'Look up your tracking reference number to inspect current verification stage and official Panchayat remarks.',
          cta: 'Track Status',
        },
        schemes: {
          title: 'Government Schemes',
          desc: 'Review central and state rural welfare programmes, beneficiary eligibility criteria, and required documents.',
          cta: 'View Schemes',
        },
        announcements: {
          title: 'Announcements',
          desc: 'Read official Gram Sabha notices, drinking water schedules, cleanliness drives, and village camp dates.',
          cta: 'Read Notices',
        },
        facilities: {
          title: 'Public Facilities',
          desc: 'Locate nearby government schools, primary health centres, Anganwadi hubs, and essential public offices.',
          cta: 'Browse Directory',
        },
        development: {
          title: 'Village Development',
          desc: 'Inspect ongoing civic infrastructure works, allocated budgets, target dates, and ward completion progress.',
          cta: 'View Progress',
        },
      },
    },
    civicHub: {
      heading: 'Village Updates & Public Directory',
      subheading:
        'Official announcements published by Gram Panchayat administrators, active government schemes, and essential local facilities.',
      tabs: {
        announcements: 'Announcements',
        schemes: 'Government Schemes',
        facilities: 'Public Facilities',
      },
      urgentLabel: 'Priority Notice',
      eligibilityLabel: 'Eligibility',
      documentsLabel: 'Documents Required',
      hoursLabel: 'Hours',
      contactLabel: 'Helpline',
      allCategories: 'All',
    },
    development: {
      heading: 'Village Development Overview',
      subheading:
        'Public ledger of ongoing rural infrastructure works across village wards with physical completion percentages and sanctioned budgets.',
      budgetLabel: 'Sanctioned Budget',
      targetLabel: 'Target Completion',
      completionLabel: 'Progress',
    },
    loginSection: {
      heading: 'Citizen & Administrator Access',
      subheading:
        'Sign in to submit and track personal complaints as a villager, or access the role-restricted Gram Panchayat Admin Dashboard.',
      villagerTitle: 'Villager Portal',
      villagerDesc:
        'Register your household account, submit ward problems, and review updates on your complaints.',
      villagerCta: 'Villager Login',
      adminTitle: 'Admin Dashboard',
      adminDesc:
        'Restricted to logged-in Panchayat administrators to review complaints, update statuses, publish notices, and manage user roles.',
      adminCta: 'Admin Login',
    },
    about: {
      heading: 'About GramConnect',
      body1:
        'GramConnect is a community-focused civic web platform built to bridge communication between villagers and their local Gram Panchayat office.',
      body2:
        'By bringing complaint registration, status tracking, government scheme eligibility, public facility contacts, and development monitoring into a single trilingual portal, residents gain clearer accountability without unnecessary paperwork.',
      officeHoursTitle: 'Panchayat Seva Desk',
      officeHoursValue: 'Monday – Saturday, 09:30 AM – 05:30 PM',
      helplineTitle: 'Citizen Helpline',
      helplineValue: '1800-425-7890 (Toll Free)',
      languagesTitle: 'Supported Languages',
      languagesValue: 'English · ಕನ್ನಡ · हिन्दी',
    },
    footer: {
      tagline: 'Your Village, Your Voice, Your Development.',
      note: 'Community Project · GramConnect Civic Portal',
    },
    statusLabels: {
      pending: 'Pending',
      under_review: 'Under Review',
      in_progress: 'In Progress',
      resolved: 'Resolved',
    },
    categoryLabels: {
      road: 'Road Problem',
      water: 'Water Supply',
      drainage: 'Drainage Problem',
      streetlight: 'Streetlight',
      sanitation: 'Garbage Collection',
      other: 'Other',
    },
    roleLabels: {
      villager: 'Villager',
      officer: 'Ward Officer',
      admin: 'Administrator',
    },
    modals: {
      reportTitle: 'Report a Village Problem',
      reportSubtitle:
        'Provide clear area / locality and cross / street details so the Gram Panchayat field team can inspect and resolve the issue promptly.',
      fullName: 'Full Name',
      mobile: 'Mobile Number (10 digits)',
      ward: 'Area / Locality Name',
      areaName: 'Area / Locality Name',
      areaPlaceholder: 'Enter your area or locality name',
      crossName: 'Cross / Street Name',
      crossPlaceholder: 'Enter your cross number or street name',
      category: 'Problem Category',
      location: 'Area & Cross Location',
      description: 'Describe the Problem',
      submitComplaint: 'Submit Complaint',
      cancel: 'Cancel',
      submittedTitle: 'Complaint Registered',
      submittedDesc:
        'Your grievance has been logged with the Gram Panchayat desk. Keep your tracking ID to check status updates.',
      trackingIdLabel: 'Tracking Reference ID',
      trackNowBtn: 'Track This Complaint',
      fileAnotherBtn: 'Report Another Issue',
      trackTitle: 'Track Complaint Status',
      trackSubtitle:
        'Enter your reference ID (e.g. GC-2026-0121) or choose a recent public case below.',
      enterIdPlaceholder: 'Enter Tracking ID (e.g. GC-2026-0121)',
      searchBtn: 'Check Status',
      recentComplaints: 'Recent Village Complaints',
      notFound: 'No complaint found matching that Tracking ID. Please verify and try again.',
      officialRemarks: 'Gram Panchayat Remarks',
    },
    auth: {
      welcomeTitle: 'Welcome to GramConnect',
      subtitle: 'Villager Login / Registration & Administrator Access',
      loginTab: 'Login',
      registerTab: 'Register',
      emailPlaceholder: 'Enter your email address',
      passwordPlaceholder: 'Enter your password',
      fullNamePlaceholder: 'Full Name',
      mobilePlaceholder: '10-digit Mobile Number',
      createPasswordPlaceholder: 'Create Password (min. 8 characters)',
      confirmPasswordPlaceholder: 'Confirm Password',
      loginBtn: 'Login',
      createAccountBtn: 'Create Account',
      demoAccessHeading: 'Quick Test Accounts',
      demoAccessHint: 'Select a sample account below or register your own new villager account.',
      useAdminDemo: 'Fill Admin Account',
      useVillagerDemo: 'Fill Villager Account',
      errPasswordMismatch: 'Passwords do not match.',
      errEmailExists: 'This email address is already registered.',
      errInvalidLogin: 'Invalid email or password. Register first or check your credentials.',
      errMobileInvalid: 'Please enter a valid 10-digit mobile number.',
      errPasswordShort: 'Password must be at least 8 characters long.',
      msgRegSuccess: 'Registration successful! Please login with your new account.',
    },
  },

  kn: {
    brand: 'GramConnect',
    nav: {
      home: 'ಮುಖಪುಟ',
      services: 'ಸೇವೆಗಳು',
      updates: 'ಅಪ್ಡೇಟ್ಗಳು',
      about: 'ನಮ್ಮ ಬಗ್ಗೆ',
      login: 'ಲಾಗಿನ್',
      adminConsole: 'ಅಡ್ಮಿನ್ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
      myPortal: 'ಗ್ರಾಮಸ್ಥರ ಪೋರ್ಟಲ್',
      logout: 'ಲಾಗ್ ಔಟ್',
      backToHome: 'ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ',
    },
    hero: {
      kicker: 'ಗ್ರಾಮ ಪಂಚಾಯಿತಿ ಡಿಜಿಟಲ್ ಸೇವೆಗಳು · ವಾರ್ಡ್ 1 – 6',
      title: 'ನಿಮ್ಮ ಗ್ರಾಮ, ನಿಮ್ಮ ಧ್ವನಿ, ನಿಮ್ಮ ಅಭಿವೃದ್ಧಿ',
      subtitle:
        'ಗ್ರಾಮಸ್ಥರನ್ನು ಗ್ರಾಮ ಪಂಚಾಯಿತಿ ಸೇವೆಗಳು, ದೂರು ಪರಿಹಾರ, ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು ಮತ್ತು ಗ್ರಾಮ ಅಭಿವೃದ್ಧಿ ಕಾಮಗಾರಿಗಳೊಂದಿಗೆ ಸಂಪರ್ಕಿಸುವ ಸರಳ ಡಿಜಿಟಲ್ ವೇದಿಕೆ.',
      primaryCta: 'ಸಮಸ್ಯೆ ವರದಿ ಮಾಡಿ',
      secondaryCta: 'ಸೇವೆಗಳನ್ನು ನೋಡಿ',
      loginCta: 'ಗ್ರಾಮಸ್ಥರ / ಅಡ್ಮಿನ್ ಲಾಗಿನ್',
      captionTitle: 'ಗ್ರಾಮ ಪಂಚಾಯಿತಿ ಸೇವಾ ಕೇಂದ್ರ ಮತ್ತು ಮೂಲಸೌಕರ್ಯ',
      captionMeta: 'ಸೋಮ–ಶನಿ · ಬೆಳಿಗ್ಗೆ 09:30 – ಸಂಜೆ 05:30 · ಸಾರ್ವಜನಿಕ ದೂರು ಕೇಂದ್ರ',
    },
    stats: {
      totalComplaints: 'ದಾಖಲಾದ ದೂರುಗಳು',
      resolvedComplaints: 'ಪರಿಹರಿಸಿದ ದೂರುಗಳು',
      inProgress: 'ಪ್ರಗತಿಯಲ್ಲಿರುವ ಕಾಮಗಾರಿ',
      activeProjects: 'ಅಭಿವೃದ್ಧಿ ಯೋಜನೆಗಳು',
      demoNotice:
        'ಈ ಅಂಕಿಅಂಶಗಳು ಮಾದರಿ ದಾಖಲೆಗಳು ಹಾಗೂ ನೀವು ಹೊಸದಾಗಿ ಸಲ್ಲಿಸುವ ದೂರುಗಳನ್ನು ಒಳಗೊಂಡಿವೆ.',
    },
    services: {
      heading: 'ನಮ್ಮ ಸೇವೆಗಳು',
      subheading:
        'ಎಲ್ಲಾ ಗ್ರಾಮ ಪಂಚಾಯಿತಿ ಸೇವೆಗಳು ಕನ್ನಡ, ಇಂಗ್ಲಿಷ್ ಮತ್ತು ಹಿಂದಿಯಲ್ಲಿ ಸ್ಪಷ್ಟ ಸ್ಥಿತಿಗತಿಯೊಂದಿಗೆ ಲಭ್ಯವಿವೆ.',
      items: {
        report: {
          title: 'ಸಮಸ್ಯೆ ವರದಿ ಮಾಡಿ',
          desc: 'ರಸ್ತೆ, ಕುಡಿಯುವ ನೀರು, ಚರಂಡಿ, ಸ್ವಚ್ಛತೆ ಮತ್ತು ಬೀದಿ ದೀಪಗಳ ಸಮಸ್ಯೆಗಳನ್ನು ವಾರ್ಡ್ ವಿವರಗಳೊಂದಿಗೆ ವರದಿ ಮಾಡಿ.',
          cta: 'ದೂರು ದಾಖಲಿಸಿ',
        },
        track: {
          title: 'ದೂರು ಪರಿಶೀಲಿಸಿ',
          desc: 'ನಿಮ್ಮ ದೂರು ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ ಪ್ರಸ್ತುತ ಹಂತ ಮತ್ತು ಪಂಚಾಯಿತಿ ಅಧಿಕಾರಿಗಳ ಟಿಪ್ಪಣಿಯನ್ನು ಪರಿಶೀಲಿಸಿ.',
          cta: 'ಸ್ಥಿತಿ ನೋಡಿ',
        },
        schemes: {
          title: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು',
          desc: 'ಕೇಂದ್ರ ಮತ್ತು ರಾಜ್ಯ ಸರ್ಕಾರದ ಗ್ರಾಮೀಣ ಯೋಜನೆಗಳು, ಅರ್ಹತೆ ಮತ್ತು ಅಗತ್ಯ ದಾಖಲೆಗಳ ಬಗ್ಗೆ ತಿಳಿಯಿರಿ.',
          cta: 'ಯೋಜನೆಗಳನ್ನು ನೋಡಿ',
        },
        announcements: {
          title: 'ಸೂಚನೆಗಳು',
          desc: 'ಗ್ರಾಮ ಸಭೆ, ಕುಡಿಯುವ ನೀರಿನ ವೇಳಾಪಟ್ಟಿ, ಸ್ವಚ್ಛತಾ ಅಭಿಯಾನ ಮತ್ತು ಗ್ರಾಮದ ಪ್ರಮುಖ ಪ್ರಕಟಣೆಗಳನ್ನು ಓದಿ.',
          cta: 'ಸೂಚನೆಗಳನ್ನು ಓದಿ',
        },
        facilities: {
          title: 'ಸಾರ್ವಜನಿಕ ಸೌಲಭ್ಯಗಳು',
          desc: 'ಹತ್ತಿರದ ಸರ್ಕಾರಿ ಶಾಲೆಗಳು, ಪ್ರಾಥಮಿಕ ಆರೋಗ್ಯ ಕೇಂದ್ರ, ಅಂಗನವಾಡಿ ಮತ್ತು ಪಂಚಾಯಿತಿ ಕಚೇರಿಗಳನ್ನು ಹುಡುಕಿ.',
          cta: 'ವಿವರ ನೋಡಿ',
        },
        development: {
          title: 'ಗ್ರಾಮ ಅಭಿವೃದ್ಧಿ',
          desc: 'ಗ್ರಾಮದ ಅಭಿವೃದ್ಧಿ ಯೋಜನೆಗಳು, ಅನುದಾನ ಮತ್ತು ಕಾಮಗಾರಿಯ ಪ್ರಗತಿಯನ್ನು ವೀಕ್ಷಿಸಿ.',
          cta: 'ಪ್ರಗತಿ ನೋಡಿ',
        },
      },
    },
    civicHub: {
      heading: 'ಗ್ರಾಮದ ಸೂಚನೆಗಳು ಮತ್ತು ಸಾರ್ವಜನಿಕ ಮಾಹಿತಿ',
      subheading:
        'ಗ್ರಾಮ ಪಂಚಾಯಿತಿ ಪ್ರಕಟಿಸುವ ಅಧಿಕೃತ ಸೂಚನೆಗಳು, ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು ಮತ್ತು ಸ್ಥಳೀಯ ಸೌಲಭ್ಯಗಳ ವಿವರ.',
      tabs: {
        announcements: 'ಸೂಚನೆಗಳು',
        schemes: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು',
        facilities: 'ಸಾರ್ವಜನಿಕ ಸೌಲಭ್ಯಗಳು',
      },
      urgentLabel: 'ಪ್ರಮುಖ ಸೂಚನೆ',
      eligibilityLabel: 'ಅರ್ಹತೆ',
      documentsLabel: 'ಅಗತ್ಯ ದಾಖಲೆಗಳು',
      hoursLabel: 'ಸಮಯ',
      contactLabel: 'ಸಹಾಯವಾಣಿ',
      allCategories: 'ಎಲ್ಲಾ',
    },
    development: {
      heading: 'ಗ್ರಾಮ ಅಭಿವೃದ್ಧಿ ವಿವರ',
      subheading:
        'ಗ್ರಾಮದ ವಿವಿಧ ವಾರ್ಡ್‌ಗಳಲ್ಲಿ ನಡೆಯುತ್ತಿರುವ ಮೂಲಸೌಕರ್ಯ ಕಾಮಗಾರಿಗಳ ಅನುದಾನ ಮತ್ತು ಪ್ರಗತಿ ವಿವರ.',
      budgetLabel: 'ಮಂಜೂರಾದ ಅನುದಾನ',
      targetLabel: 'ಪೂರ್ಣಗೊಳ್ಳುವ ಗುರಿ',
      completionLabel: 'ಪ್ರಗತಿ',
    },
    loginSection: {
      heading: 'ನಿಮ್ಮ ಲಾಗಿನ್ ಆಯ್ಕೆಮಾಡಿ',
      subheading:
        'ದೂರು ಸಲ್ಲಿಸಲು ಗ್ರಾಮಸ್ಥರಾಗಿ ಲಾಗಿನ್ ಆಗಿ, ಅಥವಾ ಪಂಚಾಯಿತಿ ಆಡಳಿತಕ್ಕಾಗಿ ಅಡ್ಮಿನ್ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಪ್ರವೇಶಿಸಿ.',
      villagerTitle: 'ಗ್ರಾಮಸ್ಥರ ಲಾಗಿನ್',
      villagerDesc: 'ಸೇವೆಗಳನ್ನು ಪಡೆಯಿರಿ, ಗ್ರಾಮದ ಸಮಸ್ಯೆಗಳನ್ನು ವರದಿ ಮಾಡಿ ಮತ್ತು ದೂರಿನ ಸ್ಥಿತಿ ನೋಡಿ.',
      villagerCta: 'ಗ್ರಾಮಸ್ಥರ ಲಾಗಿನ್ / ನೋಂದಣಿ',
      adminTitle: 'ಅಡ್ಮಿನ್ ಲಾಗಿನ್',
      adminDesc: 'ದೂರುಗಳನ್ನು ನಿರ್ವಹಿಸಿ, ಸ್ಥಿತಿ ಬದಲಾಯಿಸಿ, ಸೂಚನೆಗಳನ್ನು ಪ್ರಕಟಿಸಿ ಮತ್ತು ಬಳಕೆದಾರರ ಪಾತ್ರಗಳನ್ನು ನಿರ್ವಹಿಸಿ.',
      adminCta: 'ಅಡ್ಮಿನ್ ಲಾಗಿನ್',
    },
    about: {
      heading: 'GramConnect ಬಗ್ಗೆ',
      body1:
        'GramConnect ಗ್ರಾಮಸ್ಥರನ್ನು ಗ್ರಾಮ ಪಂಚಾಯಿತಿ ಸೇವೆಗಳೊಂದಿಗೆ ಸರಳ ಡಿಜಿಟಲ್ ವೇದಿಕೆಯ ಮೂಲಕ ಸಂಪರ್ಕಿಸಲು ವಿನ್ಯಾಸಗೊಳಿಸಲಾದ ಸಮುದಾಯ ಯೋಜನೆಯಾಗಿದೆ.',
      body2:
        'ದೂರು ನೋಂದಣಿ, ಸ್ಥಿತಿ ಪರಿಶೀಲನೆ, ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು ಮತ್ತು ಗ್ರಾಮ ಅಭಿವೃದ್ಧಿ ಮಾಹಿತಿಯನ್ನು ಒಂದೇ ವೇದಿಕೆಯಲ್ಲಿ ನೀಡುವ ಮೂಲಕ ಪಾರದರ್ಶಕತೆ ಹೆಚ್ಚಿಸುವುದು ನಮ್ಮ ಗುರಿಯಾಗಿದೆ.',
      officeHoursTitle: 'ಪಂಚಾಯಿತಿ ಸೇವಾ ಸಮಯ',
      officeHoursValue: 'ಸೋಮವಾರ – ಶನಿವಾರ, ಬೆಳಿಗ್ಗೆ 09:30 – ಸಂಜೆ 05:30',
      helplineTitle: 'ನಾಗರಿಕ ಸಹಾಯವಾಣಿ',
      helplineValue: '1800-425-7890 (ಉಚಿತ ಕರೆ)',
      languagesTitle: 'ಲಭ್ಯವಿರುವ ಭಾಷೆಗಳು',
      languagesValue: 'English · ಕನ್ನಡ · हिन्दी',
    },
    footer: {
      tagline: 'ನಿಮ್ಮ ಗ್ರಾಮ, ನಿಮ್ಮ ಧ್ವನಿ, ನಿಮ್ಮ ಅಭಿವೃದ್ಧಿ.',
      note: 'ಸಮುದಾಯ ಯೋಜನೆ · GramConnect ಪೋರ್ಟಲ್',
    },
    statusLabels: {
      pending: 'ಬಾಕಿ ಇದೆ',
      under_review: 'ಪರಿಶೀಲನೆಯಲ್ಲಿದೆ',
      in_progress: 'ಪ್ರಗತಿಯಲ್ಲಿದೆ',
      resolved: 'ಪರಿಹರಿಸಲಾಗಿದೆ',
    },
    categoryLabels: {
      road: 'ರಸ್ತೆ ಸಮಸ್ಯೆ',
      water: 'ಕುಡಿಯುವ ನೀರು',
      drainage: 'ಚರಂಡಿ ಸಮಸ್ಯೆ',
      streetlight: 'ಬೀದಿ ದೀಪಗಳು',
      sanitation: 'ಕಸ ಸಂಗ್ರಹಣೆ',
      other: 'ಇತರೆ',
    },
    roleLabels: {
      villager: 'ಗ್ರಾಮಸ್ಥರು',
      officer: 'ವಾರ್ಡ್ ಅಧಿಕಾರಿ',
      admin: 'ಆಡಳಿತಾಧಿಕಾರಿ',
    },
    modals: {
      reportTitle: 'ಗ್ರಾಮದ ಸಮಸ್ಯೆಯನ್ನು ವರದಿ ಮಾಡಿ',
      reportSubtitle: 'ಪಂಚಾಯಿತಿ ತಂಡವು ಶೀಘ್ರವಾಗಿ ಪರಿಶೀಲಿಸಲು ನಿಮ್ಮ ಪ್ರದೇಶ ಮತ್ತು ಕ್ರಾಸ್ / ಬೀದಿಯ ವಿವರಗಳನ್ನು ನೀಡಿ.',
      fullName: 'ಪೂರ್ಣ ಹೆಸರು',
      mobile: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ (10 ಅಂಕೆಗಳು)',
      ward: 'ಪ್ರದೇಶ / ಸ್ಥಳದ ಹೆಸರು',
      areaName: 'ಪ್ರದೇಶ / ಸ್ಥಳದ ಹೆಸರು',
      areaPlaceholder: 'ನಿಮ್ಮ ಪ್ರದೇಶ ಅಥವಾ ಸ್ಥಳದ ಹೆಸರನ್ನು ನಮೂದಿಸಿ',
      crossName: 'ಕ್ರಾಸ್ / ಬೀದಿಯ ಹೆಸರು',
      crossPlaceholder: 'ನಿಮ್ಮ ಕ್ರಾಸ್ ಸಂಖ್ಯೆ ಅಥವಾ ಬೀದಿಯ ಹೆಸರನ್ನು ನಮೂದಿಸಿ',
      category: 'ಸಮಸ್ಯೆಯ ವಿಭಾಗ',
      location: 'ಪ್ರದೇಶ ಮತ್ತು ಕ್ರಾಸ್ ವಿವರ',
      description: 'ಸಮಸ್ಯೆಯ ವಿವರ',
      submitComplaint: 'ದೂರು ಸಲ್ಲಿಸಿ',
      cancel: 'ರದ್ದುಮಾಡಿ',
      submittedTitle: 'ದೂರು ದಾಖಲಾಗಿದೆ',
      submittedDesc: 'ನಿಮ್ಮ ದೂರು ಗ್ರಾಮ ಪಂಚಾಯಿತಿಯಲ್ಲಿ ದಾಖಲಾಗಿದೆ. ಸ್ಥಿತಿ ನೋಡಲು ಈ ಸಂಖ್ಯೆಯನ್ನು ಉಳಿಸಿಕೊಳ್ಳಿ.',
      trackingIdLabel: 'ದೂರು ಸಂಖ್ಯೆ',
      trackNowBtn: 'ಈ ದೂರನ್ನು ಪರಿಶೀಲಿಸಿ',
      fileAnotherBtn: 'ಮತ್ತೊಂದು ಸಮಸ್ಯೆ ವರದಿ ಮಾಡಿ',
      trackTitle: 'ದೂರಿನ ಸ್ಥಿತಿ ಪರಿಶೀಲಿಸಿ',
      trackSubtitle: 'ನಿಮ್ಮ ದೂರು ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ ಅಥವಾ ಕೆಳಗಿನ ಇತ್ತೀಚಿನ ದೂರುಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
      enterIdPlaceholder: 'ದೂರು ಸಂಖ್ಯೆ ನಮೂದಿಸಿ (ಉದಾ: GC-2026-0121)',
      searchBtn: 'ಪರಿಶೀಲಿಸಿ',
      recentComplaints: 'ಇತ್ತೀಚಿನ ದೂರುಗಳು',
      notFound: 'ಈ ಸಂಖ್ಯೆಗೆ ಯಾವುದೇ ದೂರು ಕಂಡುಬಂದಿಲ್ಲ. ದಯವಿಟ್ಟು ಸರಿಯಾದ ಸಂಖ್ಯೆಯನ್ನು ಪರಿಶೀಲಿಸಿ.',
      officialRemarks: 'ಗ್ರಾಮ ಪಂಚಾಯಿತಿ ಟಿಪ್ಪಣಿ',
    },
    auth: {
      welcomeTitle: 'GramConnect ಗೆ ಸ್ವಾಗತ',
      subtitle: 'ಗ್ರಾಮಸ್ಥರ ಲಾಗಿನ್ / ನೋಂದಣಿ ಮತ್ತು ಅಡ್ಮಿನ್ ಪ್ರವೇಶ',
      loginTab: 'ಲಾಗಿನ್',
      registerTab: 'ನೋಂದಣಿ',
      emailPlaceholder: 'ನಿಮ್ಮ ಇಮೇಲ್ ನಮೂದಿಸಿ',
      passwordPlaceholder: 'ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ',
      fullNamePlaceholder: 'ಪೂರ್ಣ ಹೆಸರು',
      mobilePlaceholder: '10 ಅಂಕೆಗಳ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ',
      createPasswordPlaceholder: 'ಪಾಸ್‌ವರ್ಡ್ ರಚಿಸಿ (ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳು)',
      confirmPasswordPlaceholder: 'ಪಾಸ್‌ವರ್ಡ್ ದೃಢೀಕರಿಸಿ',
      loginBtn: 'ಲಾಗಿನ್',
      createAccountBtn: 'ಖಾತೆ ರಚಿಸಿ',
      demoAccessHeading: 'ತ್ವರಿತ ಪರೀಕ್ಷಾ ಖಾತೆಗಳು',
      demoAccessHint: 'ಕೆಳಗಿನ ಮಾದರಿ ಖಾತೆಯನ್ನು ಬಳಸಿ ಅಥವಾ ಹೊಸ ಗ್ರಾಮಸ್ಥರ ಖಾತೆಯನ್ನು ನೋಂದಾಯಿಸಿ.',
      useAdminDemo: 'ಅಡ್ಮಿನ್ ಖಾತೆ ಬಳಸಿ',
      useVillagerDemo: 'ಗ್ರಾಮಸ್ಥರ ಖಾತೆ ಬಳಸಿ',
      errPasswordMismatch: 'ಪಾಸ್‌ವರ್ಡ್‌ಗಳು ಹೊಂದಾಣಿಕೆಯಾಗುತ್ತಿಲ್ಲ.',
      errEmailExists: 'ಈ ಇಮೇಲ್ ಈಗಾಗಲೇ ನೋಂದಾಯಿಸಲ್ಪಟ್ಟಿದೆ.',
      errInvalidLogin: 'ತಪ್ಪಾದ ಇಮೇಲ್ ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್. ಮೊದಲು ನೋಂದಾಯಿಸಿ ಅಥವಾ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.',
      errMobileInvalid: 'ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ 10 ಅಂಕೆಗಳ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ.',
      errPasswordShort: 'ಪಾಸ್‌ವರ್ಡ್ ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳನ್ನು ಹೊಂದಿರಬೇಕು.',
      msgRegSuccess: 'ನೋಂದಣಿ ಯಶಸ್ವಿಯಾಗಿದೆ! ದಯವಿಟ್ಟು ಈಗ ಲಾಗಿನ್ ಮಾಡಿ.',
    },
  },

  hi: {
    brand: 'GramConnect',
    nav: {
      home: 'होम',
      services: 'सेवाएँ',
      updates: 'अपडेट',
      about: 'हमारे बारे में',
      login: 'लॉगिन',
      adminConsole: 'एडमिन डैशबोर्ड',
      myPortal: 'ग्रामीण पोर्टल',
      logout: 'लॉगआउट',
      backToHome: 'होमपेज पर वापस जाएँ',
    },
    hero: {
      kicker: 'ग्राम पंचायत डिजिटल सेवाएँ · वार्ड 1 – 6',
      title: 'आपका गाँव, आपकी आवाज़, आपका विकास',
      subtitle:
        'ग्रामीणों को ग्राम पंचायत सेवाओं, शिकायत समाधान, सरकारी कल्याण योजनाओं और गाँव के विकास कार्यों से जोड़ने वाला पारदर्शी डिजिटल मंच।',
      primaryCta: 'समस्या दर्ज करें',
      secondaryCta: 'सेवाएँ देखें',
      loginCta: 'ग्रामीण / एडमिन लॉगिन',
      captionTitle: 'ग्राम पंचायत सेवा भवन एवं वार्ड संरचना',
      captionMeta: 'सोम–शनि · सुबह 09:30 – शाम 05:30 · जन शिकायत केंद्र',
    },
    stats: {
      totalComplaints: 'दर्ज शिकायतें',
      resolvedComplaints: 'हल की गई शिकायतें',
      inProgress: 'प्रगति पर कार्य',
      activeProjects: 'विकास परियोजनाएँ',
      demoNotice:
        'इन आँकड़ों में नमूना रिकॉर्ड के साथ आपके द्वारा दर्ज या अपडेट की गई नई शिकायतें भी शामिल हैं।',
    },
    services: {
      heading: 'हमारी सेवाएँ',
      subheading:
        'सभी ग्राम पंचायत सेवाएँ हिंदी, अंग्रेज़ी और कन्नड़ में पारदर्शी ट्रैकिंग के साथ उपलब्ध हैं।',
      items: {
        report: {
          title: 'समस्या दर्ज करें',
          desc: 'सड़क, पेयजल, नाली, स्वच्छता और स्ट्रीट लाइट की समस्याएँ वार्ड विवरण के साथ दर्ज करें।',
          cta: 'शिकायत दर्ज करें',
        },
        track: {
          title: 'शिकायत ट्रैक करें',
          desc: 'अपना ट्रैकिंग नंबर डालकर शिकायत की वर्तमान स्थिति और पंचायत अधिकारी की टिप्पणी देखें।',
          cta: 'स्थिति देखें',
        },
        schemes: {
          title: 'सरकारी योजनाएँ',
          desc: 'केंद्र एवं राज्य की ग्रामीण कल्याण योजनाओं, पात्रता और आवश्यक दस्तावेज़ों की जानकारी पाएं।',
          cta: 'योजनाएँ देखें',
        },
        announcements: {
          title: 'घोषणाएँ',
          desc: 'ग्राम सभा बैठक, पेयजल आपूर्ति समय-सारणी, स्वच्छता अभियान और शिविरों की सूचनाएँ पढ़ें।',
          cta: 'सूचनाएँ पढ़ें',
        },
        facilities: {
          title: 'सार्वजनिक सुविधाएँ',
          desc: 'नज़दीकी सरकारी स्कूल, प्राथमिक स्वास्थ्य केंद्र, आँगनवाड़ी और पंचायत कार्यालय खोजें।',
          cta: 'सूची देखें',
        },
        development: {
          title: 'गाँव का विकास',
          desc: 'चल रही विकास परियोजनाओं, स्वीकृत बजट और वार्ड-वार प्रगति का विवरण देखें।',
          cta: 'प्रगति देखें',
        },
      },
    },
    civicHub: {
      heading: 'गाँव के अपडेट और सार्वजनिक निर्देशिका',
      subheading:
        'ग्राम पंचायत द्वारा प्रकाशित आधिकारिक घोषणाएँ, सरकारी योजनाएँ और स्थानीय सुविधाओं की जानकारी।',
      tabs: {
        announcements: 'घोषणाएँ',
        schemes: 'सरकारी योजनाएँ',
        facilities: 'सार्वजनिक सुविधाएँ',
      },
      urgentLabel: 'आवश्यक सूचना',
      eligibilityLabel: 'पात्रता',
      documentsLabel: 'आवश्यक दस्तावेज़',
      hoursLabel: 'समय',
      contactLabel: 'हेल्पलाइन',
      allCategories: 'सभी',
    },
    development: {
      heading: 'गाँव के विकास की जानकारी',
      subheading:
        'गाँव के विभिन्न वार्डों में चल रहे बुनियादी ढाँचा कार्यों का स्वीकृत बजट और प्रगति विवरण।',
      budgetLabel: 'स्वीकृत बजट',
      targetLabel: 'लक्ष्य तिथि',
      completionLabel: 'प्रगति',
    },
    loginSection: {
      heading: 'अपना लॉगिन चुनें',
      subheading:
        'समस्या दर्ज करने के लिए ग्रामीण के रूप में लॉगिन करें, या पंचायत प्रबंधन हेतु एडमिन डैशबोर्ड खोलें।',
      villagerTitle: 'ग्रामीण पोर्टल',
      villagerDesc: 'नया खाता बनाएँ, गाँव की समस्याएँ दर्ज करें और अपनी शिकायतों की स्थिति देखें।',
      villagerCta: 'ग्रामीण लॉगिन / पंजीकरण',
      adminTitle: 'एडमिन डैशबोर्ड',
      adminDesc: 'केवल लॉगिन किए गए पंचायत प्रशासकों के लिए शिकायतें अपडेट करने, घोषणाएँ पोस्ट करने और भूमिकाएँ प्रबंधित करने हेतु।',
      adminCta: 'एडमिन लॉगिन',
    },
    about: {
      heading: 'GramConnect के बारे में',
      body1:
        'GramConnect ग्रामीणों को सरल डिजिटल मंच के माध्यम से ग्राम पंचायत सेवाओं से जोड़ने के लिए तैयार एक सामुदायिक पहल है।',
      body2:
        'शिकायत दर्ज करने, स्थिति ट्रैक करने, सरकारी योजनाओं की पात्रता और विकास कार्यों की जानकारी को एक मंच पर लाकर पारदर्शिता बढ़ाना हमारा उद्देश्य है।',
      officeHoursTitle: 'पंचायत सेवा समय',
      officeHoursValue: 'सोमवार – शनिवार, सुबह 09:30 – शाम 05:30',
      helplineTitle: 'नागरिक हेल्पलाइन',
      helplineValue: '1800-425-7890 (टोल फ्री)',
      languagesTitle: 'उपलब्ध भाषाएँ',
      languagesValue: 'English · ಕನ್ನಡ · हिन्दी',
    },
    footer: {
      tagline: 'आपका गाँव, आपकी आवाज़, आपका विकास।',
      note: 'सामुदायिक परियोजना · GramConnect पोर्टल',
    },
    statusLabels: {
      pending: 'लंबित',
      under_review: 'समीक्षाधीन',
      in_progress: 'प्रगति में',
      resolved: 'समाधान हो गया',
    },
    categoryLabels: {
      road: 'सड़क समस्या',
      water: 'पेयजल आपूर्ति',
      drainage: 'नाली समस्या',
      streetlight: 'स्ट्रीट लाइट',
      sanitation: 'कचरा संग्रहण',
      other: 'अन्य',
    },
    roleLabels: {
      villager: 'ग्रामीण',
      officer: 'वार्ड अधिकारी',
      admin: 'प्रशासक (एडमिन)',
    },
    modals: {
      reportTitle: 'गाँव की समस्या दर्ज करें',
      reportSubtitle: 'कृपया सही क्षेत्र और क्रॉस / गली का विवरण दें ताकि पंचायत दल शीघ्र निरीक्षण कर सके।',
      fullName: 'पूरा नाम',
      mobile: 'मोबाइल नंबर (10 अंक)',
      ward: 'क्षेत्र / मोहल्ले का नाम',
      areaName: 'क्षेत्र / मोहल्ले का नाम',
      areaPlaceholder: 'अपना क्षेत्र या मोहल्ले का नाम दर्ज करें',
      crossName: 'क्रॉस / गली का नाम',
      crossPlaceholder: 'अपना क्रॉस नंबर या गली का नाम दर्ज करें',
      category: 'समस्या की श्रेणी',
      location: 'क्षेत्र और क्रॉस स्थान',
      description: 'समस्या का विवरण लिखें',
      submitComplaint: 'शिकायत दर्ज करें',
      cancel: 'रद्द करें',
      submittedTitle: 'शिकायत सफलतापूर्वक दर्ज',
      submittedDesc: 'आपकी शिकायत ग्राम पंचायत कार्यालय में दर्ज हो गई है। स्थिति देखने हेतु ट्रैकिंग आईडी सुरक्षित रखें।',
      trackingIdLabel: 'ट्रैकिंग संदर्भ संख्या',
      trackNowBtn: 'इस शिकायत को ट्रैक करें',
      fileAnotherBtn: 'अन्य समस्या दर्ज करें',
      trackTitle: 'शिकायत की स्थिति ट्रैक करें',
      trackSubtitle: 'अपना ट्रैकिंग नंबर दर्ज करें या नीचे हाल की शिकायत चुनें।',
      enterIdPlaceholder: 'ट्रैकिंग नंबर दर्ज करें (जैसे GC-2026-0121)',
      searchBtn: 'स्थिति देखें',
      recentComplaints: 'हाल की ग्राम शिकायतें',
      notFound: 'इस ट्रैकिंग नंबर से कोई शिकायत नहीं मिली। कृपया नंबर जाँचें।',
      officialRemarks: 'ग्राम पंचायत टिप्पणी',
    },
    auth: {
      welcomeTitle: 'GramConnect में आपका स्वागत है',
      subtitle: 'ग्रामीण लॉगिन / पंजीकरण एवं प्रशासक प्रवेश',
      loginTab: 'लॉगिन',
      registerTab: 'पंजीकरण',
      emailPlaceholder: 'अपना ईमेल दर्ज करें',
      passwordPlaceholder: 'अपना पासवर्ड दर्ज करें',
      fullNamePlaceholder: 'पूरा नाम',
      mobilePlaceholder: '10 अंकों का मोबाइल नंबर',
      createPasswordPlaceholder: 'पासवर्ड बनाएँ (कम से कम 8 अक्षर)',
      confirmPasswordPlaceholder: 'पासवर्ड की पुष्टि करें',
      loginBtn: 'लॉगिन करें',
      createAccountBtn: 'खाता बनाएँ',
      demoAccessHeading: 'त्वरित परीक्षण खाते',
      demoAccessHint: 'नीचे दिए गए डेमो खाते से परीक्षण करें या नया ग्रामीण खाता पंजीकृत करें।',
      useAdminDemo: 'एडमिन खाता भरें',
      useVillagerDemo: 'ग्रामीण खाता भरें',
      errPasswordMismatch: 'पासवर्ड मेल नहीं खाते हैं।',
      errEmailExists: 'यह ईमेल पहले से पंजीकृत है।',
      errInvalidLogin: 'अमान्य ईमेल या पासवर्ड। पहले पंजीकरण करें या विवरण जाँचें।',
      errMobileInvalid: 'कृपया 10 अंकों का सही मोबाइल नंबर दर्ज करें।',
      errPasswordShort: 'पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।',
      msgRegSuccess: 'पंजीकरण सफल रहा! कृपया अपने नए खाते से लॉगिन करें।',
    },
  },
};
