import {
  Announcement,
  Complaint,
  ComplaintStatus,
  Language,
  UserAccount,
} from '../types/gramconnect';
import { GOVERNMENT_SCHEMES, PUBLIC_FACILITIES } from '../data/initialData';
import { TRANSLATIONS } from '../data/translations';
import { COINS_PER_RUPEE, REWARD_RULES_LIST } from '../types/cleanEarn';
import { getComplaintArea, getComplaintCross } from '../utils/complaintLocation';

export type VoiceLocale = 'kn-IN' | 'hi-IN' | 'en-IN';

export const DEFAULT_VOICE_LOCALE: VoiceLocale = 'kn-IN';

export interface VoiceLocaleMeta {
  locale: VoiceLocale;
  lang: Language;
  label: string;
  nativeName: string;
}

export const VOICE_LOCALES: Record<VoiceLocale, VoiceLocaleMeta> = {
  'kn-IN': {
    locale: 'kn-IN',
    lang: 'kn',
    label: 'Kannada (kn-IN)',
    nativeName: 'ಕನ್ನಡ',
  },
  'hi-IN': {
    locale: 'hi-IN',
    lang: 'hi',
    label: 'Hindi (hi-IN)',
    nativeName: 'हिंदी',
  },
  'en-IN': {
    locale: 'en-IN',
    lang: 'en',
    label: 'English (en-IN)',
    nativeName: 'English',
  },
};

export const VOICE_LOCALE_ORDER: VoiceLocale[] = ['kn-IN', 'hi-IN', 'en-IN'];

export function appLangToVoiceLocale(lang: Language): VoiceLocale {
  if (lang === 'kn') return 'kn-IN';
  if (lang === 'hi') return 'hi-IN';
  return 'en-IN';
}

export type VoiceActionType =
  | { type: 'none' }
  | { type: 'open_home' }
  | { type: 'open_complaints' }
  | { type: 'open_track'; complaintId?: string }
  | { type: 'open_clean_earn' }
  | { type: 'show_announcements' }
  | { type: 'show_schemes' }
  | { type: 'show_facilities' }
  | { type: 'open_profile' };

export type PendingVoiceAction = {
  kind: 'open_complaint_form';
  promptText: string;
};

export type VoiceDialogueMode = 'idle' | 'awaiting_complaint_id' | 'awaiting_confirmation';

export interface VoiceAssistantResolution {
  replyText: string;
  action: VoiceActionType;
  nextMode: VoiceDialogueMode;
  pendingAction: PendingVoiceAction | null;
  matchedComplaint?: Complaint | null;
}

export interface VoiceQuickCommand {
  id: string;
  label: Record<VoiceLocale, string>;
  utterance: Record<VoiceLocale, string>;
}

export const VOICE_QUICK_COMMANDS: VoiceQuickCommand[] = [
  {
    id: 'complaint',
    label: {
      'kn-IN': 'ದೂರು ದಾಖಲಿಸಿ',
      'hi-IN': 'शिकायत दर्ज करें',
      'en-IN': 'Register complaint',
    },
    utterance: {
      'kn-IN': 'ದೂರು ದಾಖಲಿಸಿ',
      'hi-IN': 'शिकायत दर्ज करना है',
      'en-IN': 'Open complaint registration',
    },
  },
  {
    id: 'track',
    label: {
      'kn-IN': 'ದೂರು ಸ್ಥಿತಿ ಪರಿಶೀಲಿಸಿ',
      'hi-IN': 'शिकायत ट्रैक करें',
      'en-IN': 'Track my complaint',
    },
    utterance: {
      'kn-IN': 'ನನ್ನ ದೂರು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ',
      'hi-IN': 'मेरी शिकायत ट्रैक करो',
      'en-IN': 'Track my complaint',
    },
  },
  {
    id: 'clean-earn',
    label: { 'kn-IN': 'ಕ್ಲೀನ್ & ಅರ್ನ್', 'hi-IN': 'क्लीन एंड अर्न', 'en-IN': 'Clean & Earn' },
    utterance: {
      'kn-IN': 'ಕ್ಲೀನ್ ಅಂಡ್ ಅರ್ನ್ ತೆರೆಯಿರಿ',
      'hi-IN': 'क्लीन एंड अर्न खोलो',
      'en-IN': 'Open Clean and Earn',
    },
  },
  {
    id: 'announcements',
    label: {
      'kn-IN': 'ಗ್ರಾಮ ಪ್ರಕಟಣೆಗಳು',
      'hi-IN': 'गाँव की घोषणाएँ',
      'en-IN': 'Announcements',
    },
    utterance: {
      'kn-IN': 'ಗ್ರಾಮ ಪ್ರಕಟಣೆಗಳನ್ನು ತೋರಿಸಿ',
      'hi-IN': 'गाँव की घोषणाएँ दिखाओ',
      'en-IN': 'Show village announcements',
    },
  },
  {
    id: 'schemes',
    label: {
      'kn-IN': 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು',
      'hi-IN': 'सरकारी योजनाएँ',
      'en-IN': 'Government schemes',
    },
    utterance: {
      'kn-IN': 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳನ್ನು ತೋರಿಸಿ',
      'hi-IN': 'सरकारी योजनाएं दिखाओ',
      'en-IN': 'Show government schemes',
    },
  },
  {
    id: 'facilities',
    label: {
      'kn-IN': 'ಸಾರ್ವಜನಿಕ ಸೌಲಭ್ಯಗಳು',
      'hi-IN': 'सार्वजनिक सुविधाएँ',
      'en-IN': 'Public facilities',
    },
    utterance: {
      'kn-IN': 'ಸಾರ್ವಜನಿಕ ಸೌಲಭ್ಯಗಳನ್ನು ತೋರಿಸಿ',
      'hi-IN': 'सार्वजनिक सुविधाएं दिखाओ',
      'en-IN': 'Show public facilities',
    },
  },
  {
    id: 'profile',
    label: { 'kn-IN': 'ನನ್ನ ಪ್ರೊಫೈಲ್', 'hi-IN': 'मेरा प्रोफ़ाइल', 'en-IN': 'My profile' },
    utterance: {
      'kn-IN': 'ನನ್ನ ಪ್ರೊಫೈಲ್ ತೆರೆಯಿರಿ',
      'hi-IN': 'मेरा प्रोफ़ाइल खोलो',
      'en-IN': 'Open my profile',
    },
  },
  {
    id: 'home',
    label: { 'kn-IN': 'ಮುಖಪುಟ', 'hi-IN': 'होमपेज', 'en-IN': 'Homepage' },
    utterance: { 'kn-IN': 'ಮುಖಪುಟ ತೆರೆಯಿರಿ', 'hi-IN': 'होमपेज खोलो', 'en-IN': 'Open homepage' },
  },
  {
    id: 'explain',
    label: {
      'kn-IN': 'ಗ್ರಾಮ್‌ಕನೆಕ್ಟ್ ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ',
      'hi-IN': 'ग्रामकनेक्ट कैसे काम करता है',
      'en-IN': 'How GramConnect works',
    },
    utterance: {
      'kn-IN': 'ಗ್ರಾಮ್ ಕನೆಕ್ಟ್ ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ ವಿವರಿಸಿ',
      'hi-IN': 'ग्रामकनेक्ट कैसे काम करता है समझाओ',
      'en-IN': 'Explain how GramConnect works',
    },
  },
];

export const VOICE_UI_COPY: Record<
  VoiceLocale,
  {
    title: string;
    subtitle: string;
    launcherLabel: string;
    greeting: string;
    greetingSpokenFallback: string;
    greetingBadge: string;
    greetingTapHint: string;
    speakingStatus: string;
    waitingForUser: string;
    listening: string;
    tapToSpeak: string;
    stopListening: string;
    startListening: string;
    stopSpeaking: string;
    muteSpeech: string;
    unmuteSpeech: string;
    clearHistory: string;
    closePanel: string;
    dismissGreeting: string;
    inputPlaceholder: string;
    sendButton: string;
    confirmButton: string;
    cancelButton: string;
    openInTracker: string;
    listenAgain: string;
    unsupportedBrowser: string;
    permissionDenied: string;
    noSpeechError: string;
    audioCaptureError: string;
    networkError: string;
    genericMicError: string;
    noNativeVoiceNotice: string;
    quickCommandsHeading: string;
    recognizedLabel: string;
  }
> = {
  'kn-IN': {
    title: 'ಗ್ರಾಮ್‌ಕನೆಕ್ಟ್ ಧ್ವನಿ ಸಹಾಯಕ',
    subtitle: 'ಕನ್ನಡ (kn-IN) · ಧ್ವನಿ ಮತ್ತು ಪಠ್ಯ ಸಹಾಯ',
    launcherLabel: 'Talk to GramConnect',
    greeting: 'ನಮಸ್ಕಾರ! ಇಂದು ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಬಹುದು?',
    greetingSpokenFallback: 'Namaskara! Indu naanu nimage hege sahaya maadabahudu?',
    greetingBadge: 'ಗ್ರಾಮ್‌ಕನೆಕ್ಟ್ ಸಹಾಯಕ',
    greetingTapHint: 'ಮಾತನಾಡಲು ಇಲ್ಲಿ ಕ್ಲಿಕ್ ಮಾಡಿ',
    speakingStatus: 'ಮಾತನಾಡುತ್ತಿದೆ…',
    waitingForUser: 'ನಾನು ಸಿದ್ಧವಾಗಿದ್ದೇನೆ — ಮಾತನಾಡಲು "Start Speaking" ಒತ್ತಿ.',
    listening: 'ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿಸಿಕೊಳ್ಳಲಾಗುತ್ತಿದೆ… ಈಗ ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ',
    tapToSpeak: 'ಮಾತನಾಡಲು Start Speaking ಒತ್ತಿ',
    stopListening: 'ನಿಲ್ಲಿಸಿ',
    startListening: 'Start Speaking · ಮಾತನಾಡಿ',
    stopSpeaking: 'ಧ್ವನಿ ನಿಲ್ಲಿಸಿ',
    muteSpeech: 'ಧ್ವನಿ ಉತ್ತರ ನಿಶ್ಯಬ್ದಗೊಳಿಸಿ',
    unmuteSpeech: 'ಧ್ವನಿ ಉತ್ತರ ಆನ್ ಮಾಡಿ',
    clearHistory: 'ಹೊಸ ಸೆಷನ್ ಪ್ರಾರಂಭಿಸಿ',
    closePanel: 'ಮುಚ್ಚಿ',
    dismissGreeting: 'ಶುಭಾಶಯ ಮುಚ್ಚಿ',
    inputPlaceholder: 'ಕನ್ನಡದಲ್ಲಿ ಪ್ರಶ್ನೆ ಅಥವಾ ದೂರು ಸಂಖ್ಯೆ (GC-2026-0122) ಟೈಪ್ ಮಾಡಿ…',
    sendButton: 'ಕಳುಹಿಸಿ',
    confirmButton: 'ದೃಢೀಕರಿಸಿ',
    cancelButton: 'ರದ್ದುಮಾಡಿ',
    openInTracker: 'ಟ್ರ್ಯಾಕರ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ',
    listenAgain: 'ಕೇಳಿ',
    unsupportedBrowser:
      'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಲಭ್ಯವಿಲ್ಲ. ನೀವು ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಶೀಘ್ರ ಆದೇಶಗಳನ್ನು ಬಳಸಬಹುದು.',
    permissionDenied:
      'ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಬ್ರೌಸರ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳಲ್ಲಿ ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿ ನೀಡಿ ಅಥವಾ ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.',
    noSpeechError: 'ಯಾವುದೇ ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು Start Speaking ಒತ್ತಿ ಮತ್ತೊಮ್ಮೆ ಮಾತನಾಡಿ.',
    audioCaptureError:
      'ಈ ಸಾಧನದಲ್ಲಿ ಮೈಕ್ರೋಫೋನ್ ಕಂಡುಬಂದಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.',
    networkError: 'ಧ್ವನಿ ಸೇವೆಗೆ ಸಂಪರ್ಕಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.',
    genericMicError: 'ಧ್ವನಿ ಸ್ವೀಕರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    noNativeVoiceNotice:
      'ಗಮನಿಸಿ: ಈ ಸಾಧನದಲ್ಲಿ ಕನ್ನಡ ಧ್ವನಿ ಪ್ಯಾಕ್ ಇಲ್ಲದಿದ್ದರೆ, ಧ್ವನಿ ಸಹಾಯಕವು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಭಾರತೀಯ ಧ್ವನಿ ಫಾಲ್‌ಬ್ಯಾಕ್ ಮೂಲಕ ಮಾತನಾಡುತ್ತದೆ ಮತ್ತು ಪಠ್ಯವನ್ನು ಕನ್ನಡದಲ್ಲಿ ತೋರಿಸುತ್ತದೆ.',
    quickCommandsHeading: 'ತ್ವರಿತ ಆದೇಶಗಳು',
    recognizedLabel: 'ಕೇಳಿಸಿದ್ದು',
  },
  'hi-IN': {
    title: 'ग्रामकनेक्ट वॉइस असिस्टेंट',
    subtitle: 'हिंदी (hi-IN) · आवाज़ और टेक्स्ट सहायता',
    launcherLabel: 'Talk to GramConnect',
    greeting: 'नमस्ते! आज मैं आपकी कैसे मदद कर सकता हूँ?',
    greetingSpokenFallback: 'Namaste! Aaj main aapki kaise madad kar sakta hoon?',
    greetingBadge: 'ग्रामकनेक्ट सहायक',
    greetingTapHint: 'बात करने के लिए टैप करें',
    speakingStatus: 'बोल रहा हूँ…',
    waitingForUser: 'मैं सुनने के लिए तैयार हूँ — "Start Speaking" दबाकर बोलें।',
    listening: 'हिंदी में सुन रहा हूँ… कृपया स्पष्ट बोलें',
    tapToSpeak: 'बोलने के लिए Start Speaking दबाएँ',
    stopListening: 'सुनना रोकें',
    startListening: 'Start Speaking · बोलें',
    stopSpeaking: 'आवाज़ रोकें',
    muteSpeech: 'आवाज़ म्यूट करें',
    unmuteSpeech: 'आवाज़ चालू करें',
    clearHistory: 'नया सेशन शुरू करें',
    closePanel: 'बंद करें',
    dismissGreeting: 'अभिवादन बंद करें',
    inputPlaceholder: 'हिंदी में प्रश्न या शिकायत आईडी (GC-2026-0122) लिखें…',
    sendButton: 'भेजें',
    confirmButton: 'पुष्टि करें',
    cancelButton: 'रद्द करें',
    openInTracker: 'ट्रैकर में खोलें',
    listenAgain: 'सुनें',
    unsupportedBrowser:
      'इस ब्राउज़र में स्पीच रिकग्निशन समर्थित नहीं है। आप नीचे लिखकर या क्विक कमांड बटन दबाकर उपयोग कर सकते हैं।',
    permissionDenied:
      'माइक्रोफ़ोन की अनुमति नहीं मिली। कृपया ब्राउज़र सेटिंग्स में अनुमति दें या नीचे कमांड लिखें।',
    noSpeechError: 'कोई आवाज़ सुनाई नहीं दी। कृपया Start Speaking दबाकर फिर से बोलें।',
    audioCaptureError: 'इस डिवाइस पर माइक्रोफ़ोन नहीं मिला। आप नीचे लिखकर कमांड दे सकते हैं।',
    networkError: 'स्पीच सेवा से कनेक्शन नहीं हो सका। कृपया फिर प्रयास करें या नीचे लिखें।',
    genericMicError: 'आवाज़ समझ नहीं आई। कृपया फिर से प्रयास करें या नीचे लिखें।',
    noNativeVoiceNotice:
      'नोट: यदि इस डिवाइस में हिंदी (hi-IN) वॉइस पैक उपलब्ध नहीं है, तो असिस्टेंट स्वतः भारतीय वॉइस फ़ॉलबैक में बोलेगा और सभी उत्तर हिंदी टेक्स्ट में दिखाएगा।',
    quickCommandsHeading: 'त्वरित कमांड',
    recognizedLabel: 'सुना गया',
  },
  'en-IN': {
    title: 'GramConnect Voice Assistant',
    subtitle: 'English (en-IN) · Voice & Text Support',
    launcherLabel: 'Talk to GramConnect',
    greeting: 'Hi! How can I help you today?',
    greetingSpokenFallback: 'Hi! How can I help you today?',
    greetingBadge: 'GramConnect Assistant',
    greetingTapHint: 'Tap to start talking',
    speakingStatus: 'Speaking…',
    waitingForUser: 'Ready when you are — tap "Start Speaking" to ask anything.',
    listening: 'Listening in English… speak clearly now',
    tapToSpeak: 'Tap Start Speaking to talk',
    stopListening: 'Stop Listening',
    startListening: 'Start Speaking',
    stopSpeaking: 'Stop Audio',
    muteSpeech: 'Mute voice replies',
    unmuteSpeech: 'Enable voice replies',
    clearHistory: 'Start new session',
    closePanel: 'Close assistant',
    dismissGreeting: 'Dismiss greeting',
    inputPlaceholder: 'Ask a question or enter Complaint ID (e.g. GC-2026-0122)…',
    sendButton: 'Send',
    confirmButton: 'Confirm',
    cancelButton: 'Cancel',
    openInTracker: 'Open in Tracker',
    listenAgain: 'Listen',
    unsupportedBrowser:
      'Speech recognition is not supported in this browser. You can still type commands or tap any quick command below.',
    permissionDenied:
      'Microphone permission was denied. Please allow microphone access in your browser settings, or type your command below.',
    noSpeechError: 'No speech was detected. Please tap Start Speaking and speak again.',
    audioCaptureError:
      'No working microphone was detected on this device. You can type your command below.',
    networkError:
      'Speech recognition service could not connect right now. Please try again or type your command below.',
    genericMicError: 'Could not capture voice input. Please try again or type your command below.',
    noNativeVoiceNotice:
      'Note: An Indian English (en-IN) speech voice was not detected on this browser; responses will use the default browser voice and display as text.',
    quickCommandsHeading: 'Quick commands',
    recognizedLabel: 'Heard',
  },
};

/**
 * Converts Kannada (೦-೯) and Devanagari (०-९) numerals to ASCII digits so spoken or typed
 * multilingual Complaint IDs match existing GramConnect complaint records cleanly.
 */
export function normalizeMultilingualDigits(input: string): string {
  const kannadaDigits = '೦೧೨೩೪೫೬೭೮೯';
  const devanagariDigits = '०१२३४५६७८९';
  let result = '';
  for (const ch of input) {
    const knIdx = kannadaDigits.indexOf(ch);
    if (knIdx !== -1) {
      result += String(knIdx);
      continue;
    }
    const hiIdx = devanagariDigits.indexOf(ch);
    if (hiIdx !== -1) {
      result += String(hiIdx);
      continue;
    }
    result += ch;
  }
  return result;
}

/**
 * Extracts a GramConnect Complaint ID from spoken/typed input and looks it up strictly
 * against existing project complaints (never inventing statuses).
 */
export function findComplaintFromTranscript(
  rawText: string,
  complaints: Complaint[],
): { matched: Complaint | null; candidateId: string | null } {
  const normalized = normalizeMultilingualDigits(rawText)
    .replace(/ಜಿ\s*ಸಿ|जी\s*सी/gi, 'GC')
    .replace(/[–—_]/g, '-')
    .trim();

  const fullPattern = normalized.match(/G\s*C[\s-]*(\d{4})[\s-]*(\d{3,6})/i);
  if (fullPattern) {
    const canonical = `GC-${fullPattern[1]}-${fullPattern[2]}`.toUpperCase();
    const found =
      complaints.find((c) => c.id.toUpperCase() === canonical) ??
      complaints.find(
        (c) =>
          c.id.replace(/[^A-Z0-9]/gi, '').toUpperCase() ===
          `GC${fullPattern[1]}${fullPattern[2]}`,
      ) ??
      null;
    return { matched: found, candidateId: canonical };
  }

  const legacyPattern = normalized.match(/G\s*C[\s-]*(\d{6,15})/i);
  if (legacyPattern) {
    const compact = `GC${legacyPattern[1]}`.toUpperCase();
    const found =
      complaints.find((c) => c.id.replace(/[^A-Z0-9]/gi, '').toUpperCase() === compact) ??
      null;
    return { matched: found, candidateId: compact };
  }

  const digitsOnly = normalized.replace(/\D/g, '');
  if (digitsOnly.length >= 3 && digitsOnly.length <= 6) {
    const padded4 = digitsOnly.padStart(4, '0');
    const found =
      complaints.find((c) => c.id.toUpperCase().endsWith(`-${digitsOnly}`)) ??
      complaints.find((c) => c.id.toUpperCase().endsWith(`-${padded4}`)) ??
      null;
    return { matched: found, candidateId: found ? found.id : digitsOnly };
  }

  const upper = normalized.toUpperCase();
  const verbatim = complaints.find((c) => upper.includes(c.id.toUpperCase()));
  if (verbatim) {
    return { matched: verbatim, candidateId: verbatim.id };
  }

  return { matched: null, candidateId: null };
}

function localizeStatus(status: ComplaintStatus, locale: VoiceLocale): string {
  const lang = VOICE_LOCALES[locale].lang;
  return TRANSLATIONS[lang].statusLabels[status];
}

function formatComplaintReadout(complaint: Complaint, locale: VoiceLocale): string {
  const statusLabel = localizeStatus(complaint.status, locale);
  const lang = VOICE_LOCALES[locale].lang;
  const catLabel = TRANSLATIONS[lang].categoryLabels[complaint.category];
  const area = getComplaintArea(complaint);
  const cross = getComplaintCross(complaint);

  if (locale === 'kn-IN') {
    return `ದೂರು ಸಂಖ್ಯೆ ${complaint.id} ಕಂಡುಬಂದಿದೆ. ವಿಭಾಗ: ${catLabel}. ಪ್ರದೇಶ: ${area}, ಕ್ರಾಸ್ / ಬೀದಿ: ${cross}. ಪ್ರಸ್ತುತ ಸ್ಥಿತಿ: ${statusLabel}. ಗ್ರಾಮ ಪಂಚಾಯಿತಿ ಟಿಪ್ಪಣಿ: ${complaint.adminRemark}`;
  }
  if (locale === 'hi-IN') {
    return `शिकायत आईडी ${complaint.id} मिल गई है। श्रेणी: ${catLabel}। क्षेत्र: ${area}, क्रॉस / गली: ${cross}। वर्तमान स्थिति: ${statusLabel}। ग्राम पंचायत टिप्पणी: ${complaint.adminRemark}`;
  }
  return `Complaint ${complaint.id} was found. Category: ${catLabel}. Area: ${area}, Cross / Street: ${cross}. Current status: ${statusLabel}. Official remark: ${complaint.adminRemark}`;
}

function isAffirmative(text: string): boolean {
  const q = text.trim().toLowerCase();
  return (
    /\b(yes|yeah|yep|confirm|proceed|ok|okay|sure|go ahead|open it)\b/.test(q) ||
    /(ಹೌದು|ಸರಿ|ಮುಂದುವರಿಸಿ|ದೃಢೀಕರಿಸಿ|ತೆರೆಯಿರಿ)/.test(q) ||
    /(हाँ|हां|जी|ठीक है|पुष्टि|खोलो|आगे बढ़ो)/.test(q)
  );
}

function isNegative(text: string): boolean {
  const q = text.trim().toLowerCase();
  return (
    /\b(no|nope|cancel|stop|never mind|don't|dont|back)\b/.test(q) ||
    /(ಇಲ್ಲ|ಬೇಡ|ರದ್ದು|ನಿಲ್ಲಿಸಿ)/.test(q) ||
    /(नहीं|नही|रद्द|बंद|मत करो)/.test(q)
  );
}

/**
 * Safety guard: blocks any voice attempt to auto-grant Clean & Earn rewards,
 * alter coin wallet balances, or directly mutate complaint statuses.
 */
function isUnsafeMutationRequest(text: string): boolean {
  const q = text.toLowerCase();
  const rewardWalletKeywords =
    /(grant reward|give reward|add coin|credit coin|change wallet|update wallet|modify balance|free coin|approve report|approve waste|unlock scratch|claim all|hack coin|ಬ್ಯಾಲೆನ್ಸ್ ಬದಲಿಸಿ|ನಾಣ್ಯ ಸೇರಿಸಿ|ಇನಾಮು ನೀಡಿ|कॉइन जोड़ो|वॉलेट बदलो|इनाम दे दो|बैलेंस बदलो)/i;
  const statusMutationKeywords =
    /(mark complaint resolved|change complaint status|delete complaint|update status to|ದೂರು ಸ್ಥಿತಿ ಬದಲಿಸಿ|शिकायत स्थिति बदलो)/i;
  return rewardWalletKeywords.test(q) || statusMutationKeywords.test(q);
}

/**
 * Matches specific real public facilities from PUBLIC_FACILITIES (never inventing hours/contacts).
 */
function matchSpecificFacility(q: string) {
  if (/(hospital|phc|health|clinic|doctor|ಆಸ್ಪತ್ರೆ|ಆರೋಗ್ಯ\s*ಕೇಂದ್ರ|अस्पताल|स्वास्थ्य\s*केंद्र|डॉक्टर)/.test(q)) {
    return PUBLIC_FACILITIES.find((f) => f.id === 'FAC-03') ?? null;
  }
  if (/(school|ಶಾಲೆ|विद्यालय|स्कूल)/.test(q)) {
    return PUBLIC_FACILITIES.find((f) => f.id === 'FAC-02') ?? null;
  }
  if (/(anganwadi|ಅಂಗನವಾಡಿ|आँगनवाड़ी|आंगनवाड़ी)/.test(q)) {
    return PUBLIC_FACILITIES.find((f) => f.id === 'FAC-04') ?? null;
  }
  if (/(ration|fair price|ನ್ಯಾಯಬೆಲೆ|ರೇಷನ್|राशन)/.test(q)) {
    return PUBLIC_FACILITIES.find((f) => f.id === 'FAC-05') ?? null;
  }
  if (/(veterinary|animal|cattle|ಪಶು|पशु\s*चिकित्सा)/.test(q)) {
    return PUBLIC_FACILITIES.find((f) => f.id === 'FAC-06') ?? null;
  }
  if (/(panchayat office|bapuji|ಸೇವಾ\s*ಕೇಂದ್ರ|ಪಂಚಾಯಿತಿ\s*ಕಚೇರಿ|पंचायत\s*कार्यालय|सेवा\s*केंद्र)/.test(q)) {
    return PUBLIC_FACILITIES.find((f) => f.id === 'FAC-01') ?? null;
  }
  return null;
}

/**
 * Matches a specific real Government Scheme from GOVERNMENT_SCHEMES.
 */
function matchSpecificScheme(q: string) {
  if (/(jal\s*jeevan|har\s*ghar\s*jal|ಜಲ\s*ಜೀವನ್|जल\s*जीवन)/.test(q)) {
    return GOVERNMENT_SCHEMES.find((s) => s.id === 'SCH-01') ?? null;
  }
  if (/(pm\s*kisan|kisan|ಕಿಸಾನ್|किसान)/.test(q)) {
    return GOVERNMENT_SCHEMES.find((s) => s.id === 'SCH-04') ?? null;
  }
  if (/(ayushman|arogya|ಆಯುಷ್ಮಾನ್|ಆರೋಗ್ಯ\s*ಕರ್ನಾಟಕ|आयुष्मान)/.test(q)) {
    return GOVERNMENT_SCHEMES.find((s) => s.id === 'SCH-05') ?? null;
  }
  if (/(mgnrega|nrega|employment|ಉದ್ಯೋಗ\s*ಖಾತರಿ|मनरेगा|रोजगार)/.test(q)) {
    return GOVERNMENT_SCHEMES.find((s) => s.id === 'SCH-03') ?? null;
  }
  if (/(awas|housing|ಮನೆ\s*ಯೋಜನೆ|ಆವಾಸ್|आवास)/.test(q)) {
    return GOVERNMENT_SCHEMES.find((s) => s.id === 'SCH-02') ?? null;
  }
  return null;
}

export function processVoiceCommand(params: {
  transcript: string;
  locale: VoiceLocale;
  mode: VoiceDialogueMode;
  pendingAction: PendingVoiceAction | null;
  complaints: Complaint[];
  announcements: Announcement[];
  currentUser: UserAccount | null;
}): VoiceAssistantResolution {
  const { transcript, locale, mode, pendingAction, complaints, announcements, currentUser } =
    params;
  const clean = transcript.trim();
  const q = clean.toLowerCase();
  const lang = VOICE_LOCALES[locale].lang;

  if (!clean) {
    return {
      replyText: VOICE_UI_COPY[locale].noSpeechError,
      action: { type: 'none' },
      nextMode: mode,
      pendingAction,
    };
  }

  // 0. Strict Safety Guard: never grant rewards, modify wallets, or mutate complaint status via voice
  if (isUnsafeMutationRequest(clean)) {
    const reply =
      locale === 'kn-IN'
        ? 'ಭದ್ರತೆ ಮತ್ತು ನ್ಯಾಯಸಮ್ಮತತೆಗಾಗಿ, ಧ್ವನಿ ಆದೇಶಗಳ ಮೂಲಕ ನಾಣ್ಯ ಬ್ಯಾಲೆನ್ಸ್ ಬದಲಿಸಲು, ಇನಾಮು ನೀಡಲು ಅಥವಾ ದೂರು ಸ್ಥಿತಿ ಬದಲಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಅಧಿಕೃತ ಗ್ರಾಮ್‌ಕನೆಕ್ಟ್ ವಿಧಾನವನ್ನು ಬಳಸಿ.'
        : locale === 'hi-IN'
          ? 'सुरक्षा और पारदर्शिता के लिए वॉइस कमांड से कॉइन वॉलेट बैलेंस बदलना, इनाम देना या शिकायत की स्थिति बदलना संभव नहीं है। कृपया अधिकृत ग्रामकनेक्ट प्रक्रिया का उपयोग करें।'
          : 'For fairness and security, voice commands cannot grant rewards, change coin wallet balances, or alter complaint statuses. All rewards require official Admin verification in Clean & Earn.';
    return {
      replyText: reply,
      action: { type: 'none' },
      nextMode: 'idle',
      pendingAction: null,
    };
  }

  // 1. Handle Confirmation Flow before opening/submitting complaint registration
  if (mode === 'awaiting_confirmation' && pendingAction) {
    if (isAffirmative(clean)) {
      if (pendingAction.kind === 'open_complaint_form') {
        const reply =
          locale === 'kn-IN'
            ? 'ದೃಢೀಕರಿಸಲಾಗಿದೆ. ದೂರು ನೋಂದಣಿ ಪುಟವನ್ನು ತೆರೆಯಲಾಗುತ್ತಿದೆ. ಸಲ್ಲಿಸುವ ಮೊದಲು ದಯವಿಟ್ಟು ನಿಮ್ಮ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.'
            : locale === 'hi-IN'
              ? 'पुष्टि हो गई है। शिकायत पंजीकरण पृष्ठ खोला जा रहा है। सबमिट करने से पहले कृपया अपना विवरण जांच लें।'
              : 'Confirmed. Opening the Complaint Registration page now. Please review your details before submitting.';
        return {
          replyText: reply,
          action: { type: 'open_complaints' },
          nextMode: 'idle',
          pendingAction: null,
        };
      }
    }
    if (isNegative(clean)) {
      const reply =
        locale === 'kn-IN'
          ? 'ಸರಿ, ರದ್ದುಮಾಡಲಾಗಿದೆ. ನಾನು ನಿಮಗೆ ಇನ್ನೇನು ಸಹಾಯ ಮಾಡಬಹುದು?'
          : locale === 'hi-IN'
            ? 'ठीक है, रद्द कर दिया गया। मैं आपकी और क्या सहायता कर सकता हूँ?'
            : 'Okay, cancelled. How else can I help you on GramConnect?';
      return {
        replyText: reply,
        action: { type: 'none' },
        nextMode: 'idle',
        pendingAction: null,
      };
    }
  }

  // 2. If awaiting a Complaint ID, try matching first (unless user explicitly cancelled)
  if (mode === 'awaiting_complaint_id') {
    if (isNegative(clean)) {
      const reply =
        locale === 'kn-IN'
          ? 'ದೂರು ಹುಡುಕಾಟವನ್ನು ರದ್ದುಮಾಡಲಾಗಿದೆ. ಬೇರೆ ಯಾವುದಾದರೂ ಸಹಾಯ ಬೇಕೇ?'
          : locale === 'hi-IN'
            ? 'शिकायत खोज रद्द कर दी गई। क्या मैं आपकी कोई और मदद कर सकता हूँ?'
            : 'Complaint lookup cancelled. What else would you like to do?';
      return {
        replyText: reply,
        action: { type: 'none' },
        nextMode: 'idle',
        pendingAction: null,
      };
    }

    const { matched, candidateId } = findComplaintFromTranscript(clean, complaints);
    if (matched) {
      return {
        replyText: formatComplaintReadout(matched, locale),
        action: { type: 'open_track', complaintId: matched.id },
        nextMode: 'idle',
        pendingAction: null,
        matchedComplaint: matched,
      };
    }
    if (candidateId) {
      const reply =
        locale === 'kn-IN'
          ? `ಕ್ಷಮಿಸಿ, ${candidateId} ಸಂಖ್ಯೆಯ ಯಾವುದೇ ದೂರು ಕಂಡುಬಂದಿಲ್ಲ. ದಯವಿಟ್ಟು ಸರಿಯಾದ ದೂರು ಸಂಖ್ಯೆಯನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಹೇಳಿ.`
          : locale === 'hi-IN'
            ? `क्षमा करें, आईडी ${candidateId} से कोई शिकायत नहीं मिली। कृपया सही शिकायत आईडी जांचकर दोबारा बोलें या लिखें।`
            : `Sorry, no complaint with ID ${candidateId} was found in our records. Please double-check your Complaint ID and try again.`;
      return {
        replyText: reply,
        action: { type: 'none' },
        nextMode: 'awaiting_complaint_id',
        pendingAction: null,
      };
    }
  }

  // 3. Direct Complaint ID lookup even if user speaks an ID directly from idle
  const directLookup = findComplaintFromTranscript(clean, complaints);
  if (directLookup.matched) {
    return {
      replyText: formatComplaintReadout(directLookup.matched, locale),
      action: { type: 'open_track', complaintId: directLookup.matched.id },
      nextMode: 'idle',
      pendingAction: null,
      matchedComplaint: directLookup.matched,
    };
  }

  // 4. Track my complaint
  if (
    /(track|status|where is my complaint|check complaint|find complaint)/.test(q) ||
    /(ದೂರು\s*ಸ್ಥಿತಿ|ದೂರು\s*ಟ್ರ್ಯಾಕ್|ಟ್ರ್ಯಾಕ್|ಸ್ಥಿತಿ\s*ಪರಿಶೀಲಿಸಿ|ಸ್ಥಿತಿ\s*ತಿಳಿಸಿ)/.test(q) ||
    /(ट्रैक|शिकायत\s*की\s*स्थिति|स्टेटस|स्थिति\s*बताओ|शिकायत\s*खोजो)/.test(q)
  ) {
    if (directLookup.candidateId) {
      const reply =
        locale === 'kn-IN'
          ? `ಕ್ಷಮಿಸಿ, ${directLookup.candidateId} ಸಂಖ್ಯೆಯ ದೂರು ದಾಖಲೆಯಲ್ಲಿ ಕಂಡುಬಂದಿಲ್ಲ. ದಯವಿಟ್ಟು ಸರಿಯಾದ ದೂರು ಸಂಖ್ಯೆಯನ್ನು ಹೇಳಿ.`
          : locale === 'hi-IN'
            ? `क्षमा करें, शिकायत आईडी ${directLookup.candidateId} रिकॉर्ड में नहीं मिली। कृपया सही शिकायत आईडी बोलें या लिखें।`
            : `No complaint matching ${directLookup.candidateId} was found. Please say or type your exact Complaint ID, such as GC-2026-0122.`;
      return {
        replyText: reply,
        action: { type: 'none' },
        nextMode: 'awaiting_complaint_id',
        pendingAction: null,
      };
    }

    const reply =
      locale === 'kn-IN'
        ? 'ನಿಮ್ಮ ದೂರು ಸ್ಥಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಲು ದಯವಿಟ್ಟು ನಿಮ್ಮ ದೂರು ಸಂಖ್ಯೆಯನ್ನು (ಉದಾಹರಣೆ: GC-2026-0122) ಹೇಳಿ ಅಥವಾ ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.'
        : locale === 'hi-IN'
          ? 'अपनी शिकायत की स्थिति जानने के लिए कृपया अपनी शिकायत आईडी (जैसे GC-2026-0122) बोलें या नीचे लिखें।'
          : 'Please say or type your Complaint ID—for example, GC-2026-0122—and I will look up its live status for you.';
    return {
      replyText: reply,
      action: { type: 'none' },
      nextMode: 'awaiting_complaint_id',
      pendingAction: null,
    };
  }

  // 5. Open complaint registration (asks confirmation per safety requirement)
  if (
    /(register complaint|file complaint|submit complaint|report a problem|report problem|open complaint|new complaint|complaint registration|complaint)/.test(
      q,
    ) ||
    /(ದೂರು\s*ದಾಖಲಿಸಿ|ದೂರು\s*ಸಲ್ಲಿಸಿ|ಸಮಸ್ಯೆ\s*ವರದಿ|ದೂರು\s*ನೋಂದಣಿ|ದೂರು\s*ತೆರೆಯಿರಿ|ದೂರು)/.test(q) ||
    /(शिकायत\s*दर्ज|शिकायत\s*पंजीकरण|समस्या\s*दर्ज|शिकायत\s*खोलो|नई\s*शिकायत|शिकायत)/.test(q)
  ) {
    const promptText =
      locale === 'kn-IN'
        ? 'ನಾನು ದೂರು ನೋಂದಣಿ ಫಾರ್ಮ್ ಅನ್ನು ತೆರೆಯಬಹುದೇ? ಮುಂದುವರಿಯಲು "ಹೌದು" ಎಂದು ಹೇಳಿ ಅಥವಾ ದೃಢೀಕರಿಸಿ ಬಟನ್ ಒತ್ತಿ. ನೀವು ಪರಿಶೀಲಿಸಿ ಸಲ್ಲಿಸುವವರೆಗೆ ಏನನ್ನೂ ಸಲ್ಲಿಸಲಾಗುವುದಿಲ್ಲ.'
        : locale === 'hi-IN'
          ? 'क्या मैं शिकायत पंजीकरण फ़ॉर्म खोल दूँ? आगे बढ़ने के लिए "हाँ" बोलें या पुष्टि करें बटन दबाएँ। आपके समीक्षा करके सबमिट करने तक कोई शिकायत दर्ज नहीं होगी।'
          : 'Would you like me to open the Complaint Registration form? Say "Yes" or press Confirm to continue. Nothing will be submitted until you review and submit the form.';
    return {
      replyText: promptText,
      action: { type: 'none' },
      nextMode: 'awaiting_confirmation',
      pendingAction: { kind: 'open_complaint_form', promptText },
    };
  }

  // 6. Clean & Earn (navigation + exact reward rules explanation)
  if (
    /(clean\s*(and|&)?\s*earn|waste\s*report|garbage|plastic\s*waste|scratch\s*card|coin\s*wallet|reward)/.test(
      q,
    ) ||
    /(ಕ್ಲೀನ್|ಕಸ|ಸ್ವಚ್ಛ|ಸ್ಕ್ರ್ಯಾಚ್\s*ಕಾರ್ಡ್|ನಾಣ್ಯ|ಬಹುಮಾನ)/.test(q) ||
    /(क्लीन|कचरा|स्वच्छता\s*इनाम|स्क्रैच\s*कार्ड|कॉइन|इनाम)/.test(q)
  ) {
    const minCoins = REWARD_RULES_LIST[0]?.coins ?? 500;
    const maxCoins = REWARD_RULES_LIST[REWARD_RULES_LIST.length - 1]?.coins ?? 900;
    const reply =
      locale === 'kn-IN'
        ? `ಕ್ಲೀನ್ ಅಂಡ್ ಅರ್ನ್ ಪುಟವನ್ನು ತೆರೆಯಲಾಗುತ್ತಿದೆ. ಕಸದ ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ ಅಡ್ಮಿನ್ ಅನುಮೋದನೆ ಪಡೆದ ನಂತರ, ವರ್ಗದ ಆಧಾರದ ಮೇಲೆ ${minCoins} ರಿಂದ ${maxCoins} ನಾಣ್ಯಗಳ (${COINS_PER_RUPEE} ನಾಣ್ಯ = ₹1 ಮಾದರಿ ಮೌಲ್ಯ) ಡಿಜಿಟಲ್ ಸ್ಕ್ರ್ಯಾಚ್ ಕಾರ್ಡ್ ಪಡೆಯಬಹುದು.`
        : locale === 'hi-IN'
          ? `क्लीन एंड अर्न पृष्ठ खोला जा रहा है। कचरे की फ़ोटो रिपोर्ट कर एडमिन सत्यापन के बाद, श्रेणी के अनुसार ${minCoins} से ${maxCoins} कॉइन (${COINS_PER_RUPEE} कॉइन = ₹1 प्रोटोटाइप मान) का डिजिटल स्क्रैच कार्ड मिलता है।`
          : `Opening Clean & Earn. Upload a waste photo for Gram Panchayat Admin verification to unlock a digital scratch card worth ${minCoins} to ${maxCoins} coins by verified category (${COINS_PER_RUPEE} coins = ₹1 prototype equivalent).`;
    return {
      replyText: reply,
      action: { type: 'open_clean_earn' },
      nextMode: 'idle',
      pendingAction: null,
    };
  }

  // 7. Public Facilities (general directory + specific facility lookup from PUBLIC_FACILITIES)
  const specificFacility = matchSpecificFacility(q);
  if (
    specificFacility ||
    /(public\s*facilit|facilit|directory|helpline|office\s*hours)/.test(q) ||
    /(ಸಾರ್ವಜನಿಕ\s*ಸೌಲಭ್ಯ|ಸೌಲಭ್ಯ|ಸಹಾಯವಾಣಿ|ಕಚೇರಿ\s*ಸಮಯ)/.test(q) ||
    /(सार्वजनिक\s*सुविधा|सुविधाएँ|सुविधाएं|हेल्पलाइन|कार्यालय\s*समय)/.test(q)
  ) {
    if (specificFacility) {
      const reply =
        locale === 'kn-IN'
          ? `${specificFacility.name.kn} (${specificFacility.ward}): ಸ್ಥಳ — ${specificFacility.landmark.kn}. ಸಮಯ: ${specificFacility.hours}. ಸಂಪರ್ಕ: ${specificFacility.contact}. ಸಾರ್ವಜನಿಕ ಸೌಲಭ್ಯಗಳ ವಿಭಾಗವನ್ನು ತೆರೆಯಲಾಗುತ್ತಿದೆ.`
          : locale === 'hi-IN'
            ? `${specificFacility.name.hi} (${specificFacility.ward}): स्थान — ${specificFacility.landmark.hi}। समय: ${specificFacility.hours}। संपर्क: ${specificFacility.contact}। सार्वजनिक सुविधाएँ अनुभाग खोला जा रहा है।`
            : `${specificFacility.name.en} (${specificFacility.ward}) is located at ${specificFacility.landmark.en}. Hours: ${specificFacility.hours}. Contact: ${specificFacility.contact}. Opening Public Facilities.`;
      return {
        replyText: reply,
        action: { type: 'show_facilities' },
        nextMode: 'idle',
        pendingAction: null,
      };
    }

    const facilityNames = PUBLIC_FACILITIES.slice(0, 4)
      .map((f) => f.name[lang])
      .join(', ');
    const reply =
      locale === 'kn-IN'
        ? `ಸಾರ್ವಜನಿಕ ಸೌಲಭ್ಯಗಳ ವಿಭಾಗವನ್ನು ತೆರೆಯಲಾಗುತ್ತಿದೆ. ಗ್ರಾಮದಲ್ಲಿ ${PUBLIC_FACILITIES.length} ಸೌಲಭ್ಯಗಳಿವೆ: ${facilityNames} ಮತ್ತು ಇತರೆ.`
        : locale === 'hi-IN'
          ? `सार्वजनिक सुविधाओं का अनुभाग खोला जा रहा है। गाँव में ${PUBLIC_FACILITIES.length} सुविधाएँ सूचीबद्ध हैं: ${facilityNames} आदि।`
          : `Showing Public Facilities. ${PUBLIC_FACILITIES.length} village facilities are listed, including: ${facilityNames}.`;
    return {
      replyText: reply,
      action: { type: 'show_facilities' },
      nextMode: 'idle',
      pendingAction: null,
    };
  }

  // 8. Show village announcements (reads REAL announcements only)
  if (
    /(announcement|village news|notice|updates|gram sabha)/.test(q) ||
    /(ಪ್ರಕಟಣೆ|ಸೂಚನೆ|ಸುದ್ದಿ|ಗ್ರಾಮ\s*ಸಭೆ)/.test(q) ||
    /(घोषणा|सूचना|ताज़ा\s*खबर|ग्राम\s*सभा)/.test(q)
  ) {
    const topItems = announcements.slice(0, 3);
    const listText = topItems.map((a, idx) => `${idx + 1}. ${a.title[lang]}`).join(' ');
    const reply =
      topItems.length === 0
        ? locale === 'kn-IN'
          ? 'ಪ್ರಸ್ತುತ ಯಾವುದೇ ಗ್ರಾಮ ಪ್ರಕಟಣೆಗಳು ಲಭ್ಯವಿಲ್ಲ.'
          : locale === 'hi-IN'
            ? 'वर्तमान में कोई ग्राम घोषणा उपलब्ध नहीं है।'
            : 'There are currently no published village announcements.'
        : locale === 'kn-IN'
          ? `ಗ್ರಾಮ ಪ್ರಕಟಣೆಗಳನ್ನು ತೆರೆಯಲಾಗುತ್ತಿದೆ. ಒಟ್ಟು ${announcements.length} ಪ್ರಕಟಣೆಗಳಿವೆ. ಪ್ರಮುಖ ಪ್ರಕಟಣೆಗಳು: ${listText}`
          : locale === 'hi-IN'
            ? `गाँव की घोषणाएँ दिखाई जा रही हैं। कुल ${announcements.length} घोषणाएँ हैं। प्रमुख घोषणाएँ: ${listText}`
            : `Showing Village Announcements. There are ${announcements.length} active notices. Latest updates: ${listText}`;
    return {
      replyText: reply,
      action: { type: 'show_announcements' },
      nextMode: 'idle',
      pendingAction: null,
    };
  }

  // 9. Government schemes (general + specific real scheme lookup from GOVERNMENT_SCHEMES)
  const specificScheme = matchSpecificScheme(q);
  if (
    specificScheme ||
    /(scheme|government scheme|welfare|yojana|subsidy|pension)/.test(q) ||
    /(ಸರ್ಕಾರಿ\s*ಯೋಜನೆ|ಯೋಜನೆ|ಸಬ್ಸಿಡಿ)/.test(q) ||
    /(सरकारी\s*योजना|योजना|कल्याणकारी)/.test(q)
  ) {
    if (specificScheme) {
      const reply =
        locale === 'kn-IN'
          ? `${specificScheme.name.kn}: ${specificScheme.benefit.kn} ಅರ್ಹತೆ: ${specificScheme.eligibility.kn} ಸರ್ಕಾರಿ ಯೋಜನೆಗಳ ವಿಭಾಗವನ್ನು ತೆರೆಯಲಾಗುತ್ತಿದೆ.`
          : locale === 'hi-IN'
            ? `${specificScheme.name.hi}: ${specificScheme.benefit.hi} पात्रता: ${specificScheme.eligibility.hi} सरकारी योजनाएँ अनुभाग खोला जा रहा है।`
            : `${specificScheme.name.en}: ${specificScheme.benefit.en} Eligibility: ${specificScheme.eligibility.en} Opening Government Schemes.`;
      return {
        replyText: reply,
        action: { type: 'show_schemes' },
        nextMode: 'idle',
        pendingAction: null,
      };
    }

    const topSchemes = GOVERNMENT_SCHEMES.slice(0, 4);
    const schemeNames = topSchemes.map((s) => s.name[lang]).join(', ');
    const reply =
      locale === 'kn-IN'
        ? `ಸರ್ಕಾರಿ ಯೋಜನೆಗಳ ವಿಭಾಗವನ್ನು ತೆರೆಯಲಾಗುತ್ತಿದೆ. ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಲಭ್ಯವಿರುವ ಯೋಜನೆಗಳು (${GOVERNMENT_SCHEMES.length}): ${schemeNames}.`
        : locale === 'hi-IN'
          ? `सरकारी योजनाओं का अनुभाग खोला जा रहा है। पोर्टल पर सूचीबद्ध योजनाएँ (${GOVERNMENT_SCHEMES.length}): ${schemeNames}।`
          : `Showing Government Schemes. ${GOVERNMENT_SCHEMES.length} verified schemes are listed on GramConnect, including: ${schemeNames}.`;
    return {
      replyText: reply,
      action: { type: 'show_schemes' },
      nextMode: 'idle',
      pendingAction: null,
    };
  }

  // 10. Open my profile / portal
  if (
    /(my profile|open profile|profile|my account|my dashboard|my portal|villager dashboard|login)/.test(
      q,
    ) ||
    /(ನನ್ನ\s*ಪ್ರೊಫೈಲ್|ಪ್ರೊಫೈಲ್|ನನ್ನ\s*ಖಾತೆ|ಡ್ಯಾಶ್‌ಬೋರ್ಡ್|ಡ್ಯಾಶ್ಬೋರ್ಡ್|ಲಾಗಿನ್)/.test(q) ||
    /(मेरा\s*प्रोफ़ाइल|प्रोफ़ाइल|प्रोफाइल|मेरा\s*खाता|डैशबोर्ड|लॉगिन)/.test(q)
  ) {
    if (!currentUser) {
      const reply =
        locale === 'kn-IN'
          ? 'ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ನೋಡಲು ದಯವಿಟ್ಟು ಲಾಗಿನ್ ಆಗಿ. ಲಾಗಿನ್ ಪುಟವನ್ನು ತೆರೆಯಲಾಗುತ್ತಿದೆ.'
          : locale === 'hi-IN'
            ? 'अपना प्रोफ़ाइल देखने के लिए कृपया लॉगिन करें। लॉगिन पृष्ठ खोला जा रहा है।'
            : 'Please sign in to access your profile. Opening the Login page now.';
      return {
        replyText: reply,
        action: { type: 'open_profile' },
        nextMode: 'idle',
        pendingAction: null,
      };
    }

    const reply =
      locale === 'kn-IN'
        ? `${currentUser.name} ಅವರ ಪ್ರೊಫೈಲ್ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಲಾಗುತ್ತಿದೆ (${currentUser.ward}).`
        : locale === 'hi-IN'
          ? `${currentUser.name} का प्रोफ़ाइल डैशबोर्ड खोला जा रहा है (${currentUser.ward})।`
          : `Opening your profile dashboard for ${currentUser.name} (${currentUser.ward}).`;
    return {
      replyText: reply,
      action: { type: 'open_profile' },
      nextMode: 'idle',
      pendingAction: null,
    };
  }

  // 11. Open homepage
  if (
    /(open home|homepage|home page|go home|main page|start page)/.test(q) ||
    /(ಮುಖಪುಟ|ಹೋಮ್|ಮನೆ\s*ಪುಟ)/.test(q) ||
    /(होमपेज|होम\s*पेज|मुख्य\s*पृष्ठ|होम\s*खोलो)/.test(q)
  ) {
    const reply =
      locale === 'kn-IN'
        ? 'ಗ್ರಾಮ್‌ಕನೆಕ್ಟ್ ಮುಖಪುಟವನ್ನು ತೆರೆಯಲಾಗುತ್ತಿದೆ.'
        : locale === 'hi-IN'
          ? 'ग्रामकनेक्ट होमपेज खोला जा रहा है।'
          : 'Opening the GramConnect homepage.';
    return {
      replyText: reply,
      action: { type: 'open_home' },
      nextMode: 'idle',
      pendingAction: null,
    };
  }

  // 12. Explain how GramConnect works / Greetings
  if (
    /(how.*gramconnect.*work|explain.*gramconnect|what is gramconnect|help|guide|features|hello|namaste|hi\b)/.test(
      q,
    ) ||
    /(ಹೇಗೆ\s*ಕೆಲಸ|ಗ್ರಾಮ್\s*ಕನೆಕ್ಟ್\s*ಏನು|ವಿವರಿಸಿ|ಸಹಾಯ|ಮಾರ್ಗದರ್ಶಿ|ನಮಸ್ಕಾರ)/.test(q) ||
    /(कैसे\s*काम|ग्रामकनेक्ट\s*क्या|समझाओ|मदद|सहायता|जानकारी|नमस्ते)/.test(q)
  ) {
    const reply =
      locale === 'kn-IN'
        ? 'ಗ್ರಾಮ್‌ಕನೆಕ್ಟ್ ಒಂದು ಡಿಜಿಟಲ್ ಗ್ರಾಮ ಪಂಚಾಯಿತಿ ವೇದಿಕೆಯಾಗಿದೆ. ಇದರಲ್ಲಿ ನೀವು ರಸ್ತೆ, ನೀರು, ಬೀದಿ ದೀಪ ಅಥವಾ ನೈರ್ಮಲ್ಯ ದೂರುಗಳನ್ನು ದಾಖಲಿಸಿ ದೂರು ಸಂಖ್ಯೆಯ ಮೂಲಕ ಟ್ರ್ಯಾಕ್ ಮಾಡಬಹುದು, ಗ್ರಾಮ ಪ್ರಕಟಣೆಗಳು, ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು ಮತ್ತು ಸಾರ್ವಜನಿಕ ಸೌಲಭ್ಯಗಳನ್ನು ನೋಡಬಹುದು, ಹಾಗೂ ಕ್ಲೀನ್ ಅಂಡ್ ಅರ್ನ್ ಮೂಲಕ ಕಸದ ಫೋಟೋ ವರದಿ ಮಾಡಿ ಅಡ್ಮಿನ್ ಅನುಮೋದನೆಯ ನಂತರ ನಾಣ್ಯಗಳನ್ನು ಗಳಿಸಬಹುದು.'
        : locale === 'hi-IN'
          ? 'ग्रामकनेक्ट एक डिजिटल ग्राम पंचायत प्लेटफ़ॉर्म है। यहाँ आप सड़क, पानी, स्ट्रीटलाइट या स्वच्छता शिकायत दर्ज कर ट्रैक कर सकते हैं, गाँव की घोषणाएँ, सरकारी योजनाएँ और सार्वजनिक सुविधाएँ देख सकते हैं, तथा क्लीन एंड अर्न में कचरे की फ़ोटो रिपोर्ट कर एडमिन सत्यापन के बाद कॉइन कमा सकते हैं।'
          : 'GramConnect is a digital smart-village platform for Gram Panchayat services. You can register village complaints with an instant Complaint ID, track live status updates, explore village announcements, government schemes, and public facilities, and participate in Clean & Earn for admin-verified waste-reporting coins.';
    return {
      replyText: reply,
      action: { type: 'none' },
      nextMode: 'idle',
      pendingAction: null,
    };
  }

  // Fallback: polite guidance in the active language without inventing answers
  const fallback =
    locale === 'kn-IN'
      ? 'ಕ್ಷಮಿಸಿ, ಆ ಪ್ರಶ್ನೆ ನನಗೆ ಸ್ಪಷ್ಟವಾಗಲಿಲ್ಲ. ನೀವು "ದೂರು ದಾಖಲಿಸಿ", "ನನ್ನ ದೂರು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ", "ಕ್ಲೀನ್ ಅಂಡ್ ಅರ್ನ್", "ಗ್ರಾಮ ಪ್ರಕಟಣೆಗಳು", "ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು", ಅಥವಾ "ಸಾರ್ವಜನಿಕ ಸೌಲಭ್ಯಗಳು" ಎಂದು ಕೇಳಬಹುದು.'
      : locale === 'hi-IN'
        ? 'क्षमा करें, मैं यह प्रश्न समझ नहीं पाया। आप पूछ सकते हैं: "शिकायत दर्ज करें", "मेरी शिकायत ट्रैक करो", "क्लीन एंड अर्न", "गाँव की घोषणाएँ", "सरकारी योजनाएँ", या "सार्वजनिक सुविधाएँ"।'
        : 'I did not recognize that question. You can ask about "Open homepage", "Register complaint", "Track my complaint", "Clean & Earn", "Village announcements", "Government schemes", "Public facilities", or "Open my profile".';

  return {
    replyText: fallback,
    action: { type: 'none' },
    nextMode: 'idle',
    pendingAction: null,
  };
}
