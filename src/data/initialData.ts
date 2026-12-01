import {
  Announcement,
  Complaint,
  DevelopmentProject,
  GovernmentScheme,
  PublicFacility,
  UserAccount,
} from '../types/gramconnect';

export const STORAGE_KEYS = {
  users: 'gramconnect_users_v1',
  complaints: 'gramconnect_complaints_v1',
  announcements: 'gramconnect_announcements_v1',
  sessionUserId: 'gramconnect_session_user_id_v1',
  adminAuditLogs: 'gramconnect_admin_audit_logs_v1',
} as const;

export const INITIAL_USERS: UserAccount[] = [
  {
    id: 'USR-001',
    name: 'Suresh Gowda',
    mobile: '9845011223',
    email: 'admin@gramconnect.in',
    password: 'Admin@123',
    ward: 'Gram Panchayat HQ',
    role: 'admin',
    createdAt: '2026-08-12',
    emailVerified: true,
    isActive: true,
    isDeveloper: true,
    isSuperAdmin: true,
  },
  {
    id: 'USR-002',
    name: 'Ramesh Naik',
    mobile: '9880433219',
    email: 'ramesh.ward@gramconnect.in',
    password: 'Ward@1234',
    ward: 'Ward 3',
    role: 'officer',
    createdAt: '2026-09-04',
  },
  {
    id: 'USR-003',
    name: 'Lakshmi Devi',
    mobile: '9741288904',
    email: 'lakshmi.devi@gramconnect.in',
    password: 'Village@123',
    ward: 'Ward 2',
    role: 'villager',
    createdAt: '2026-10-15',
  },
  {
    id: 'USR-004',
    name: 'Manjunath K',
    mobile: '9901566742',
    email: 'manjunath.k@gramconnect.in',
    password: 'Village@123',
    ward: 'Ward 4',
    role: 'villager',
    createdAt: '2026-10-28',
  },
  {
    id: 'USR-005',
    name: 'Kavitha Sharma',
    mobile: '9611423098',
    email: 'kavitha.s@gramconnect.in',
    password: 'Village@123',
    ward: 'Ward 5',
    role: 'villager',
    createdAt: '2026-11-05',
  },
];

export const INITIAL_COMPLAINTS: Complaint[] = [
  {
    id: 'GC-2026-0122',
    citizenName: 'Lakshmi Devi',
    citizenEmail: 'lakshmi.devi@gramconnect.in',
    mobile: '9741288904',
    ward: 'Old Banyan Locality',
    areaName: 'Old Banyan Locality',
    crossName: 'East Lane, 2nd Cross',
    category: 'water',
    location: 'Old Banyan Locality, East Lane, 2nd Cross',
    description:
      'Morning drinking water pipeline pressure has dropped sharply over the past 3 days near the east lane tap stand.',
    status: 'pending',
    submittedAt: '2026-11-21',
    updatedAt: '2026-11-21',
    adminRemark: 'Queued for Junior Engineer valve inspection.',
  },
  {
    id: 'GC-2026-0121',
    citizenName: 'Manjunath K',
    citizenEmail: 'manjunath.k@gramconnect.in',
    mobile: '9901566742',
    ward: 'Primary School Area',
    areaName: 'Primary School Area',
    crossName: 'School Approach Road, 4th Cross',
    category: 'streetlight',
    location: 'Primary School Area, School Approach Road, 4th Cross',
    description:
      'Three solar LED streetlight poles near the school gate have not illuminated since the rainstorm on Tuesday.',
    status: 'in_progress',
    submittedAt: '2026-11-19',
    updatedAt: '2026-11-20',
    adminRemark: 'Technician inspected battery packs; replacement controllers scheduled tomorrow morning.',
  },
  {
    id: 'GC-2026-0120',
    citizenName: 'Kavitha Sharma',
    citizenEmail: 'kavitha.s@gramconnect.in',
    mobile: '9611423098',
    ward: 'Milk Dairy Junction',
    areaName: 'Milk Dairy Junction',
    crossName: 'Culvert Cross Road, 5th Cross',
    category: 'drainage',
    location: 'Milk Dairy Junction, Culvert Cross Road, 5th Cross',
    description:
      'Stormwater stone drain is silted up near the culvert, causing waterlogging across the footpath.',
    status: 'in_progress',
    submittedAt: '2026-11-17',
    updatedAt: '2026-11-20',
    adminRemark: 'Desilting crew deployed under MGNREGA sanitation work order.',
  },
  {
    id: 'GC-2026-0119',
    citizenName: 'Basavaraj Patil',
    mobile: '9448120934',
    ward: 'Temple Main Area',
    areaName: 'Temple Main Area',
    crossName: 'Temple Main Lane, 1st Cross',
    category: 'road',
    location: 'Temple Main Area, Temple Main Lane, 1st Cross',
    description:
      'Interlocking paver blocks loosened near the bus shelter turn making cycling difficult for students.',
    status: 'resolved',
    submittedAt: '2026-11-12',
    updatedAt: '2026-11-18',
    adminRemark: 'Paver blocks relaid and compacted by Panchayat civil contractor. Verified on site.',
  },
  {
    id: 'GC-2026-0118',
    citizenName: 'Meenakshi Rao',
    mobile: '9845678012',
    ward: 'Anganwadi Colony',
    areaName: 'Anganwadi Colony',
    crossName: 'Anganwadi Back Lane, 6th Cross',
    category: 'sanitation',
    location: 'Anganwadi Colony, Anganwadi Back Lane, 6th Cross',
    description:
      'Requesting dry-waste collection cart visit twice a week near the Anganwadi compost shed.',
    status: 'resolved',
    submittedAt: '2026-11-08',
    updatedAt: '2026-11-14',
    adminRemark: 'Swachh Vahini cart route updated to cover Anganwadi Colony every Tuesday and Friday.',
  },
  {
    id: 'GC-2026-0117',
    citizenName: 'Lakshmi Devi',
    citizenEmail: 'lakshmi.devi@gramconnect.in',
    mobile: '9741288904',
    ward: 'Lake Bund Area',
    areaName: 'Lake Bund Area',
    crossName: 'South Corner Footpath, 2nd Cross',
    category: 'road',
    location: 'Lake Bund Area, South Corner Footpath, 2nd Cross',
    description:
      'Gravel shoulder eroded along the south corner after heavy rainfall.',
    status: 'resolved',
    submittedAt: '2026-11-03',
    updatedAt: '2026-11-11',
    adminRemark: 'Shoulder filled with stone aggregate and levelled.',
  },
];

export const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ANN-001',
    title: {
      en: 'Village Cleanliness Awareness & Plastic-Free Drive',
      kn: 'ಗ್ರಾಮ ಸ್ವಚ್ಛತಾ ಜಾಗೃತಿ ಮತ್ತು ಪ್ಲಾಸ್ಟಿಕ್ ಮುಕ್ತ ಅಭಿಯಾನ',
      hi: 'गाँव स्वच्छता जागरूकता एवं प्लास्टिक-मुक्त अभियान',
    },
    summary: {
      en: 'All ward residents are invited to join the Saturday morning cleanliness drive starting 07:30 AM at Gram Panchayat Hall. Cloth bags and compost bins will be distributed.',
      kn: 'ಶನಿವಾರ ಬೆಳಿಗ್ಗೆ 07:30ಕ್ಕೆ ಗ್ರಾಮ ಪಂಚಾಯಿತಿ ಆವರಣದಿಂದ ಆರಂಭವಾಗುವ ಸ್ವಚ್ಛತಾ ಅಭಿಯಾನದಲ್ಲಿ ಎಲ್ಲಾ ವಾರ್ಡ್ ನಿವಾಸಿಗಳು ಭಾಗವಹಿಸಲು ಕೋರಲಾಗಿದೆ.',
      hi: 'शनिवार सुबह 07:30 बजे ग्राम पंचायत भवन से शुरू होने वाले स्वच्छता अभियान में सभी ग्रामीणों को आमंत्रित किया जाता है।',
    },
    category: 'cleanliness',
    wardScope: 'All Wards',
    publishedAt: '2026-11-20',
    publishedBy: 'Suresh Gowda (PDO)',
    urgent: false,
  },
  {
    id: 'ANN-002',
    title: {
      en: 'Revised Drinking Water Supply Schedule — Overhead Tank Maintenance',
      kn: 'ಕುಡಿಯುವ ನೀರು ಪೂರೈಕೆ ಪರಿಷ್ಕೃತ ವೇಳಾಪಟ್ಟಿ — ಟ್ಯಾಂಕ್ ಸ್ವಚ್ಛತೆ',
      hi: 'पेयजल आपूर्ति की संशोधित समय-सारणी — ओवरहेड टैंक सफाई',
    },
    summary: {
      en: 'Chlorination and cleaning of the Ward 2 overhead water tank will occur on Wednesday from 11:00 AM to 03:00 PM. Morning supply (06:00–08:30 AM) remains unchanged.',
      kn: 'ಬುಧವಾರ ಬೆಳಿಗ್ಗೆ 11:00 ರಿಂದ ಮಧ್ಯಾಹ್ನ 03:00 ರವರೆಗೆ ವಾರ್ಡ್ 2 ರ ನೀರಿನ ಟ್ಯಾಂಕ್ ಸ್ವಚ್ಛತೆ ನಡೆಯಲಿದೆ. ಬೆಳಗಿನ ನೀರು ಪೂರೈಕೆ ಎಂದಿನಂತೆ ಇರುತ್ತದೆ.',
      hi: 'बुधवार सुबह 11:00 से दोपहर 03:00 बजे तक वार्ड 2 के पानी के टैंक की सफाई होगी। सुबह की आपूर्ति सामान्य रहेगी।',
    },
    category: 'water',
    wardScope: 'Ward 1, Ward 2, Ward 3',
    publishedAt: '2026-11-19',
    publishedBy: 'Suresh Gowda (PDO)',
    urgent: true,
  },
  {
    id: 'ANN-003',
    title: {
      en: 'Government Welfare Scheme Enrollment & e-KYC Helpdesk Camp',
      kn: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳ ನೋಂದಣಿ ಮತ್ತು ಇ-ಕೆವೈಸಿ ಸಹಾಯ ಶಿಬಿರ',
      hi: 'सरकारी कल्याण योजना पंजीकरण एवं ई-केवाईसी सहायता शिविर',
    },
    summary: {
      en: 'Bring Aadhaar, ration card, and bank passbook to Bapuji Seva Kendra on 26 Nov (10:00 AM – 04:00 PM) for PM-KISAN, Gruha Lakshmi, and Ayushman Bharat assistance.',
      kn: 'ನವೆಂಬರ್ 26 ರಂದು ಬಾಪೂಜಿ ಸೇವಾ ಕೇಂದ್ರದಲ್ಲಿ ಪಿಎಂ-ಕಿಸಾನ್, ಗೃಹಲಕ್ಷ್ಮಿ ಮತ್ತು ಆಯುಷ್ಮಾನ್ ಭಾರತ್ ನೋಂದಣಿಗೆ ಆಧಾರ್ ಹಾಗೂ ರೇಷನ್ ಕಾರ್ಡ್ ತನ್ನಿರಿ.',
      hi: '26 नवंबर को बापूजी सेवा केंद्र में पीएम-किसान और आयुष्मान भारत सहायता हेतु आधार, राशन कार्ड व बैंक पासबुक लाएँ।',
    },
    category: 'scheme',
    wardScope: 'All Wards',
    publishedAt: '2026-11-17',
    publishedBy: 'Ramesh Naik (Ward Officer)',
    urgent: false,
  },
  {
    id: 'ANN-004',
    title: {
      en: 'Monthly Gram Sabha Open Meeting — Annual Action Plan Review',
      kn: 'ಮಾಸಿಕ ಗ್ರಾಮ ಸಭೆ — ವಾರ್ಷಿಕ ಅಭಿವೃದ್ಧಿ ಕ್ರಿಯಾ ಯೋಜನೆ ಪರಿಶೀಲನೆ',
      hi: 'मासिक ग्राम सभा खुली बैठक — वार्षिक विकास कार्य योजना समीक्षा',
    },
    summary: {
      en: 'Villagers may propose new road, drainage, and streetlight priorities for the upcoming financial quarter during the open Gram Sabha at 10:30 AM on 30 Nov.',
      kn: 'ನವೆಂಬರ್ 30 ರಂದು ಬೆಳಿಗ್ಗೆ 10:30ಕ್ಕೆ ನಡೆಯುವ ಗ್ರಾಮ ಸಭೆಯಲ್ಲಿ ಹೊಸ ರಸ್ತೆ, ಚರಂಡಿ ಮತ್ತು ಬೀದಿ ದೀಪಗಳ ಪ್ರಸ್ತಾವನೆಗಳನ್ನು ಸಲ್ಲಿಸಬಹುದು.',
      hi: '30 नवंबर को सुबह 10:30 बजे आयोजित ग्राम सभा में ग्रामीण आगामी तिमाही के लिए सड़क, नाली व लाइट के प्रस्ताव रख सकते हैं।',
    },
    category: 'gram_sabha',
    wardScope: 'All Wards',
    publishedAt: '2026-11-14',
    publishedBy: 'Suresh Gowda (PDO)',
    urgent: false,
  },
];

export const GOVERNMENT_SCHEMES: GovernmentScheme[] = [
  {
    id: 'SCH-01',
    name: {
      en: 'Jal Jeevan Mission (Har Ghar Jal)',
      kn: 'ಜಲ ಜೀವನ್ ಮಿಷನ್ (ಮನೆ ಮನೆಗೆ ಗಂಗೆ)',
      hi: 'जल जीवन मिशन (हर घर जल)',
    },
    department: {
      en: 'Rural Drinking Water & Sanitation Dept.',
      kn: 'ಗ್ರಾಮೀಣ ಕುಡಿಯುವ ನೀರು ಮತ್ತು ನೈರ್ಮಲ್ಯ ಇಲಾಖೆ',
      hi: 'ग्रामीण पेयजल एवं स्वच्छता विभाग',
    },
    benefit: {
      en: 'Functional household tap water connection supplying 55 litres per person per day.',
      kn: 'ಪ್ರತಿ ಗ್ರಾಮೀಣ ಮನೆಗೆ ಶುದ್ಧ ಕುಡಿಯುವ ನೀರಿನ ನಲ್ಲಿ ಸಂಪರ್ಕ.',
      hi: 'प्रत्येक ग्रामीण परिवार को स्वच्छ पेयजल हेतु कार्यशील नल कनेक्शन।',
    },
    eligibility: {
      en: 'All rural households currently without a functional metered tap connection.',
      kn: 'ನಲ್ಲಿ ಸಂಪರ್ಕ ಹೊಂದಿರದ ಎಲ್ಲಾ ಗ್ರಾಮೀಣ ಕುಟುಂಬಗಳು ಅರ್ಹವಾಗಿವೆ.',
      hi: 'सभी ग्रामीण परिवार जिनके पास अभी तक नल जल कनेक्शन नहीं है।',
    },
    documents: ['Aadhaar Card', 'Household Property / Tax Receipt', 'Mobile Number'],
    category: 'water',
  },
  {
    id: 'SCH-02',
    name: {
      en: 'PM Awas Yojana — Gramin (Rural Housing)',
      kn: 'ಪ್ರಧಾನ ಮಂತ್ರಿ ಆವಾಸ್ ಯೋಜನೆ — ಗ್ರಾಮೀಣ',
      hi: 'प्रधानमंत्री आवास योजना — ग्रामीण',
    },
    department: {
      en: 'Ministry of Rural Development',
      kn: 'ಗ್ರಾಮೀಣಾಭಿವೃದ್ಧಿ ಸಚಿವಾಲಯ',
      hi: 'ग्रामीण विकास मंत्रालय',
    },
    benefit: {
      en: 'Financial assistance up to ₹1.20 Lakh in plains (₹1.30 Lakh in hilly areas) for pucca home construction.',
      kn: 'ಪಕ್ಕಾ ಮನೆ ನಿರ್ಮಾಣಕ್ಕಾಗಿ ₹1.20 ಲಕ್ಷದವರೆಗೆ ಆರ್ಥಿಕ ನೆರವು.',
      hi: 'पक्का मकान निर्माण हेतु ₹1.20 लाख तक की वित्तीय सहायता।',
    },
    eligibility: {
      en: 'Houseless families or households living in kutcha dwellings verified in Gram Sabha priority list.',
      kn: 'ಗ್ರಾಮ ಸಭೆಯ ಆದ್ಯತಾ ಪಟ್ಟಿಯಲ್ಲಿ ದೃಢೀಕರಿಸಿದ ವಸತಿ ರಹಿತ ಕುಟುಂಬಗಳು.',
      hi: 'ग्राम सभा प्राथमिकता सूची में सत्यापित आवासहीन या कच्चे मकान वाले परिवार।',
    },
    documents: ['Aadhaar Card', 'MGNREGA Job Card', 'Bank Account Passbook', 'BPL / Ration Card'],
    category: 'housing',
  },
  {
    id: 'SCH-03',
    name: {
      en: 'MGNREGA Guaranteed Rural Employment',
      kn: 'ಮಹಾತ್ಮ ಗಾಂಧಿ ನರೇಗಾ ಉದ್ಯೋಗ ಖಾತ್ರಿ ಯೋಜನೆ',
      hi: 'मनरेगा ग्रामीण रोजगार गारंटी योजना',
    },
    department: {
      en: 'Panchayat Raj & Rural Development',
      kn: 'ಪಂಚಾಯತ್ ರಾಜ್ ಮತ್ತು ಗ್ರಾಮೀಣಾಭಿವೃದ್ಧಿ ಇಲಾಖೆ',
      hi: 'पंचायती राज एवं ग्रामीण विकास विभाग',
    },
    benefit: {
      en: '100 days of guaranteed wage employment per financial year in local water conservation, road, and farm works.',
      kn: 'ವರ್ಷಕ್ಕೆ 100 ದಿನಗಳ ಖಚಿತ ಕೂಲಿ ಉದ್ಯೋಗ ಹಾಗೂ ನೇರ ಬ್ಯಾಂಕ್ ಖಾತೆಗೆ ವೇತನ.',
      hi: 'प्रति वित्तीय वर्ष 100 दिनों के सुनिश्चित रोजगार और सीधे बैंक खाते में मजदूरी भुगतान।',
    },
    eligibility: {
      en: 'Adult members of any rural household willing to undertake unskilled manual work.',
      kn: 'ಕೆಲಸ ಮಾಡಲು ಇಚ್ಛಿಸುವ ಗ್ರಾಮೀಣ ಕುಟುಂಬದ ವಯಸ್ಕ ಸದಸ್ಯರು.',
      hi: 'किसी भी ग्रामीण परिवार के वयस्क सदस्य जो कार्य करने के इच्छुक हों।',
    },
    documents: ['Aadhaar Card', 'Passport Photo', 'Bank / Post Office Account'],
    category: 'employment',
  },
  {
    id: 'SCH-04',
    name: {
      en: 'PM-KISAN Samman Nidhi',
      kn: 'ಪಿಎಂ-ಕಿಸಾನ್ ಸಮ್ಮಾನ್ ನಿಧಿ',
      hi: 'पीएम-किसान सम्मान निधि',
    },
    department: {
      en: 'Department of Agriculture & Farmers Welfare',
      kn: 'ಕೃಷಿ ಮತ್ತು ರೈತ ಕಲ್ಯಾಣ ಇಲಾಖೆ',
      hi: 'कृषि एवं किसान कल्याण विभाग',
    },
    benefit: {
      en: 'Direct income support of ₹6,000 per year disbursed in three equal ₹2,000 installments.',
      kn: 'ವರ್ಷಕ್ಕೆ ₹6,000 ನೇರ ಆರ್ಥಿಕ ನೆರವು (ಮೂರು ಕಂತುಗಳಲ್ಲಿ ₹2,000).',
      hi: 'प्रति वर्ष ₹6,000 की सीधी आर्थिक सहायता तीन बराबर किस्तों में।',
    },
    eligibility: {
      en: 'Landholding farmer families with verified cultivable land records (RTC / Khasra).',
      kn: 'ದೃಢೀಕೃತ ಕೃಷಿ ಭೂಮಿ ದಾಖಲೆ (ಪಹಣಿ/ಆರ್‌ಟಿಸಿ) ಹೊಂದಿರುವ ರೈತ ಕುಟುಂಬಗಳು.',
      hi: 'सत्यापित कृषि भूमि अभिलेख रखने वाले किसान परिवार।',
    },
    documents: ['Aadhaar Card', 'Land Record (RTC / Khatauni)', 'Aadhaar-linked Bank Account'],
    category: 'agriculture',
  },
  {
    id: 'SCH-05',
    name: {
      en: 'Ayushman Bharat — Arogya Karnataka Health Card',
      kn: 'ಆಯುಷ್ಮಾನ್ ಭಾರತ್ — ಆರೋಗ್ಯ ಕರ್ನಾಟಕ ಕಾರ್ಡ್',
      hi: 'आयुष्मान भारत — आरोग्य स्वास्थ्य कार्ड',
    },
    department: {
      en: 'Health & Family Welfare Department',
      kn: 'ಆರೋಗ್ಯ ಮತ್ತು ಕುಟುಂಬ ಕಲ್ಯಾಣ ಇಲಾಖೆ',
      hi: 'स्वास्थ्य एवं परिवार कल्याण विभाग',
    },
    benefit: {
      en: 'Cashless secondary and tertiary hospital coverage up to ₹5 Lakh per family annually.',
      kn: 'ಪ್ರತಿ ಕುಟುಂಬಕ್ಕೆ ವಾರ್ಷಿಕ ₹5 ಲಕ್ಷದವರೆಗೆ ನಗದು ರಹಿತ ಆಸ್ಪತ್ರೆ ಚಿಕಿತ್ಸೆ.',
      hi: 'प्रति परिवार सालाना ₹5 लाख तक का कैशलेस अस्पताल उपचार।',
    },
    eligibility: {
      en: 'BPL / Antyodaya cardholders receive full coverage; APL households receive co-pay coverage.',
      kn: 'ಬಿಪಿಎಲ್ ಕುಟುಂಬಗಳಿಗೆ ಸಂಪೂರ್ಣ ಉಚಿತ ಚಿಕಿತ್ಸೆ ಹಾಗೂ ಎಪಿಎಲ್ ಕುಟುಂಬಗಳಿಗೆ ರಿಯಾಯಿತಿ ಸೌಲಭ್ಯ.',
      hi: 'बीपीएल परिवारों को पूर्ण निःशुल्क कवरेज तथा पात्र ग्रामीण परिवारों को स्वास्थ्य सुरक्षा।',
    },
    documents: ['Ration Card', 'Aadhaar Card'],
    category: 'welfare',
  },
];

export const PUBLIC_FACILITIES: PublicFacility[] = [
  {
    id: 'FAC-01',
    name: {
      en: 'Gram Panchayat Office & Bapuji Seva Kendra',
      kn: 'ಗ್ರಾಮ ಪಂಚಾಯಿತಿ ಕಚೇರಿ ಮತ್ತು ಬಾಪೂಜಿ ಸೇವಾ ಕೇಂದ್ರ',
      hi: 'ग्राम पंचायत कार्यालय एवं बापूजी सेवा केंद्र',
    },
    category: 'civic',
    ward: 'Ward 1',
    hours: 'Mon–Sat · 09:30 AM – 05:30 PM',
    contact: '0821-2441010',
    landmark: {
      en: 'Main Circle, Opposite Bus Shelter',
      kn: 'ಮುಖ್ಯ ವೃತ್ತ, ಬಸ್ ನಿಲ್ದಾಣದ ಎದುರು',
      hi: 'मुख्य चौक, बस स्टैंड के सामने',
    },
  },
  {
    id: 'FAC-02',
    name: {
      en: 'Government Higher Primary School',
      kn: 'ಸರ್ಕಾರಿ ಹಿರಿಯ ಪ್ರಾಥಮಿಕ ಶಾಲೆ',
      hi: 'सरकारी उच्च प्राथमिक विद्यालय',
    },
    category: 'education',
    ward: 'Ward 4',
    hours: 'Mon–Sat · 09:00 AM – 04:00 PM',
    contact: '0821-2441042',
    landmark: {
      en: 'School Approach Road, East Wing',
      kn: 'ಶಾಲಾ ರಸ್ತೆ, ಪೂರ್ವ ಭಾಗ',
      hi: 'स्कूल मार्ग, पूर्वी क्षेत्र',
    },
  },
  {
    id: 'FAC-03',
    name: {
      en: 'Primary Health Centre (PHC) & Maternity Ward',
      kn: 'ಪ್ರಾಥಮಿಕ ಆರೋಗ್ಯ ಕೇಂದ್ರ (PHC)',
      hi: 'प्राथमिक स्वास्थ्य केंद्र (PHC)',
    },
    category: 'healthcare',
    ward: 'Ward 2',
    hours: '24 × 7 Emergency · OPD 09:00 AM – 04:30 PM',
    contact: '108 / 0821-2441088',
    landmark: {
      en: 'Near Overhead Water Tank, Main Road',
      kn: 'ನೀರಿನ ಟ್ಯಾಂಕ್ ಹತ್ತಿರ, ಮುಖ್ಯ ರಸ್ತೆ',
      hi: 'ओवरहेड वाटर टैंक के पास, मुख्य सड़क',
    },
  },
  {
    id: 'FAC-04',
    name: {
      en: 'Anganwadi Centre & Nutrition Hub',
      kn: 'ಅಂಗನವಾಡಿ ಕೇಂದ್ರ ಮತ್ತು ಪೌಷ್ಟಿಕಾಂಶ ಘಟಕ',
      hi: 'आँगनवाड़ी केंद्र एवं पोषण इकाई',
    },
    category: 'education',
    ward: 'Ward 6',
    hours: 'Mon–Sat · 09:30 AM – 03:30 PM',
    contact: '0821-2441065',
    landmark: {
      en: 'South Community Courtyard, Ward 6',
      kn: 'ದಕ್ಷಿಣ ಸಮುದಾಯ ಭವನದ ಹತ್ತಿರ, ವಾರ್ಡ್ 6',
      hi: 'दक्षिण सामुदायिक प्रांगण, वार्ड 6',
    },
  },
  {
    id: 'FAC-05',
    name: {
      en: 'Fair Price Ration Shop & Co-op Society',
      kn: 'ನ್ಯಾಯಬೆಲೆ ಅಂಗಡಿ ಮತ್ತು ಸಹಕಾರ ಸಂಘ',
      hi: 'उचित मूल्य राशन दुकान एवं सहकारी समिति',
    },
    category: 'essential',
    ward: 'Ward 3',
    hours: 'Tue–Sun · 08:30 AM – 01:00 PM, 03:30 PM – 07:00 PM',
    contact: '0821-2441033',
    landmark: {
      en: 'Milk Dairy Junction, Ward 3',
      kn: 'ಹಾಲಿನ ಡೈರಿ ವೃತ್ತ, ವಾರ್ಡ್ 3',
      hi: 'दुग्ध डेयरी चौराहा, वार्ड 3',
    },
  },
  {
    id: 'FAC-06',
    name: {
      en: 'Rural Veterinary Sub-Centre',
      kn: 'ಗ್ರಾಮೀಣ ಪಶು ಚಿಕಿತ್ಸಾಲಯ',
      hi: 'ग्रामीण पशु चिकित्सा उप-केंद्र',
    },
    category: 'healthcare',
    ward: 'Ward 5',
    hours: 'Mon–Sat · 09:00 AM – 04:00 PM',
    contact: '1962 / 0821-2441059',
    landmark: {
      en: 'Agricultural Co-op Lane, Ward 5',
      kn: 'ಕೃಷಿ ಸಹಕಾರ ಬೀದಿ, ವಾರ್ಡ್ 5',
      hi: 'कृषि सहकारी गली, वार्ड 5',
    },
  },
];

export const DEVELOPMENT_PROJECTS: DevelopmentProject[] = [
  {
    id: 'PRJ-01',
    title: {
      en: '1.5 Lakh Litre Overhead Drinking Water Tank & Tap Network',
      kn: '1.5 ಲಕ್ಷ ಲೀಟರ್ ಕುಡಿಯುವ ನೀರಿನ ಓವರ್‌ಹೆಡ್ ಟ್ಯಾಂಕ್ ಮತ್ತು ಪೈಪ್‌ಲೈನ್',
      hi: '1.5 लाख लीटर ओवरहेड पेयजल टैंक एवं पाइपलाइन नेटवर्क',
    },
    ward: 'Ward 2 & Ward 3',
    budgetLakhs: 28.5,
    progress: 82,
    phase: {
      en: 'Distribution pipeline pressure testing underway',
      kn: 'ಪೈಪ್‌ಲೈನ್ ಒತ್ತಡ ಪರೀಕ್ಷೆ ಪ್ರಗತಿಯಲ್ಲಿದೆ',
      hi: 'वितरण पाइपलाइन दबाव परीक्षण प्रगति पर',
    },
    targetDate: 'Jan 2027',
    artworkKey: 'water',
  },
  {
    id: 'PRJ-02',
    title: {
      en: 'Solar LED Streetlight Corridor (48 Poles)',
      kn: 'ಸೋಲಾರ್ ಎಲ್‌ಇಡಿ ಬೀದಿ ದೀಪಗಳ ಅಳವಡಿಕೆ (48 ಕಂಬಗಳು)',
      hi: 'सोलर एलईडी स्ट्रीट लाइट कॉरिडोर (48 खंभे)',
    },
    ward: 'Ward 1 – Ward 6',
    budgetLakhs: 14.2,
    progress: 92,
    phase: {
      en: '44 poles commissioned; final 4 poles in Ward 5 scheduled',
      kn: '44 ಕಂಬಗಳು ಕಾರ್ಯಾರಂಭ; ವಾರ್ಡ್ 5 ರ 4 ಕಂಬಗಳು ಬಾಕಿ',
      hi: '44 खंभे चालू; वार्ड 5 में अंतिम 4 खंभों का कार्य शेष',
    },
    targetDate: 'Dec 2026',
    artworkKey: 'solar',
  },
  {
    id: 'PRJ-03',
    title: {
      en: 'Primary School Smart Classroom & Library Wing',
      kn: 'ಪ್ರಾಥಮಿಕ ಶಾಲಾ ಸ್ಮಾರ್ಟ್ ತರಗತಿ ಮತ್ತು ಗ್ರಂಥಾಲಯ ಕಟ್ಟಡ',
      hi: 'प्राथमिक विद्यालय स्मार्ट कक्षा एवं पुस्तकालय कक्ष',
    },
    ward: 'Ward 4',
    budgetLakhs: 19.0,
    progress: 68,
    phase: {
      en: 'Roof tiling complete; electrical & furniture installation next',
      kn: 'ಛಾವಣಿ ಕಾಮಗಾರಿ ಪೂರ್ಣ; ವಿದ್ಯುತ್ ಮತ್ತು ಪೀಠೋಪಕರಣ ಬಾಕಿ',
      hi: 'छत कार्य पूर्ण; विद्युत व फर्नीचर स्थापना अगला चरण',
    },
    targetDate: 'Mar 2027',
    artworkKey: 'school',
  },
  {
    id: 'PRJ-04',
    title: {
      en: 'Concrete Village Link Road & Covered Stormwater Drains',
      kn: 'ಕಾಂಕ್ರೀಟ್ ಗ್ರಾಮ ಸಂಪರ್ಕ ರಸ್ತೆ ಮತ್ತು ಮುಚ್ಚಿದ ಚರಂಡಿ ನಿರ್ಮಾಣ',
      hi: 'कंक्रीट ग्राम संपर्क सड़क एवं ढकी हुई नाली निर्माण',
    },
    ward: 'Ward 5 & Ward 6',
    budgetLakhs: 34.0,
    progress: 54,
    phase: {
      en: 'Sub-base compaction completed for 680m stretch',
      kn: '680 ಮೀಟರ್ ರಸ್ತೆ ಅಡಿಪಾಯ ಕಾಮಗಾರಿ ಪೂರ್ಣ',
      hi: '680 मीटर मार्ग का आधार कार्य पूर्ण',
    },
    targetDate: 'Apr 2027',
    artworkKey: 'road',
  },
];

export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function trySaveToStorage<T>(
  key: string,
  value: T,
): { ok: true } | { ok: false; error: string } {
  try {
    const serialized = JSON.stringify(value);
    window.localStorage.setItem(key, serialized);
    const verified = window.localStorage.getItem(key);
    if (verified === null) {
      return {
        ok: false,
        error: 'Unable to verify saved record in browser storage. Please try again.',
      };
    }
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error && err.name === 'QuotaExceededError'
        ? 'Browser storage is full. Please clear some space and try submitting again.'
        : 'Could not save the complaint to browser storage. Please check storage permissions and try again.';
    return { ok: false, error: message };
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  trySaveToStorage(key, value);
}
