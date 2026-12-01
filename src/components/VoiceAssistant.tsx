import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Check,
  ExternalLink,
  Info,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Announcement, Complaint, Language, UserAccount } from '../types/gramconnect';
import { TRANSLATIONS } from '../data/translations';
import { getComplaintArea, getComplaintCross } from '../utils/complaintLocation';
import {
  DEFAULT_VOICE_LOCALE,
  PendingVoiceAction,
  VOICE_LOCALES,
  VOICE_LOCALE_ORDER,
  VOICE_QUICK_COMMANDS,
  VOICE_UI_COPY,
  VoiceActionType,
  VoiceDialogueMode,
  VoiceLocale,
  processVoiceCommand,
} from '../services/voiceAssistantEngine';

// Minimal strongly-typed Web Speech API interfaces for cross-browser TypeScript safety
interface BrowserSpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: BrowserSpeechRecognitionResult;
  };
}

interface BrowserSpeechRecognitionErrorEvent extends Event {
  error: string;
  message?: string;
}

interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

interface ConversationEntry {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  locale: VoiceLocale;
  timestamp: string;
  matchedComplaint?: Complaint | null;
  requiresConfirmation?: boolean;
  isGreeting?: boolean;
  spokenFallback?: string;
}

export interface VoiceAssistantProps {
  appLang: Language;
  complaints: Complaint[];
  announcements: Announcement[];
  currentUser: UserAccount | null;
  onExecuteAction: (action: VoiceActionType) => void;
  onSyncAppLanguage?: (lang: Language) => void;
  mode?: 'floating' | 'embedded';
}

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function formatClockTime(): string {
  try {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

const WAVEFORM_BAR_DELAYS = [0, 110, 220, 70, 290, 150, 40, 210, 120, 260];

function normalizeVoiceLang(lang: string): string {
  return lang.trim().toLowerCase().replace('_', '-');
}

function findBestNativeVoice(
  voices: SpeechSynthesisVoice[],
  targetLocale: VoiceLocale,
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;
  const normalizedTarget = normalizeVoiceLang(targetLocale);
  const prefix = normalizedTarget.split('-')[0];
  const nameHints: Record<VoiceLocale, string[]> = {
    'kn-IN': ['kannada', 'ಕನ್ನಡ', 'kn-in'],
    'hi-IN': ['hindi', 'हिन्दी', 'हिंदी', 'lekha', 'hi-in'],
    'en-IN': ['india', 'indian', 'rishi', 'veena', 'heera', 'en-in'],
  };

  // 1. Exact BCP-47 locale match (e.g. kn-IN, hi-IN, en-IN)
  const exactMatch = voices.find((v) => normalizeVoiceLang(v.lang) === normalizedTarget);
  if (exactMatch) return exactMatch;

  // 2. Language prefix match (e.g. kn, hi, en-GB/en-US for English)
  if (targetLocale !== 'en-IN') {
    const prefixMatch = voices.find((v) => {
      const vl = normalizeVoiceLang(v.lang);
      return vl === prefix || vl.startsWith(`${prefix}-`);
    });
    if (prefixMatch) return prefixMatch;
  }

  // 3. Voice name hint match (e.g. Google Kannada / Google हिन्दी / Rishi Indian English)
  const hints = nameHints[targetLocale];
  const nameMatch = voices.find((v) => {
    const lowerName = v.name.toLowerCase();
    return hints.some((hint) => lowerName.includes(hint));
  });
  if (nameMatch) return nameMatch;

  // 4. For English, fall back to any English voice
  if (targetLocale === 'en-IN') {
    return (
      voices.find((v) => {
        const vl = normalizeVoiceLang(v.lang);
        return vl === 'en' || vl.startsWith('en-');
      }) ?? null
    );
  }

  return null;
}

function findAudibleFallbackVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;
  return (
    findBestNativeVoice(voices, 'en-IN') ??
    voices.find((v) => v.default) ??
    voices[0] ??
    null
  );
}

export const VoiceAssistant: React.FC<VoiceAssistantProps> = ({
  complaints,
  announcements,
  currentUser,
  onExecuteAction,
  onSyncAppLanguage,
  mode = 'floating',
}) => {
  const isEmbedded = mode === 'embedded';
  const [isOpen, setIsOpen] = useState(isEmbedded);
  // Default language is strictly Kannada (kn-IN) as requested
  const [locale, setLocale] = useState<VoiceLocale>(DEFAULT_VOICE_LOCALE);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechEnabled, setSpeechEnabled] = useState(true);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [lastRecognized, setLastRecognized] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const [textInput, setTextInput] = useState('');
  const [dialogueMode, setDialogueMode] = useState<VoiceDialogueMode>('idle');
  const [pendingAction, setPendingAction] = useState<PendingVoiceAction | null>(null);
  const [greetingBubbleDismissed, setGreetingBubbleDismissed] = useState(false);
  const [history, setHistory] = useState<ConversationEntry[]>(() => [
    {
      id: 'welcome-initial',
      sender: 'assistant',
      text: VOICE_UI_COPY[DEFAULT_VOICE_LOCALE].greeting,
      locale: DEFAULT_VOICE_LOCALE,
      timestamp: formatClockTime(),
      isGreeting: true,
      spokenFallback: VOICE_UI_COPY[DEFAULT_VOICE_LOCALE].greetingSpokenFallback,
    },
  ]);

  const sessionGreetedRef = useRef(false);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speakTimeoutRef = useRef<number | null>(null);
  const speakWatchdogRef = useRef<number | null>(null);
  const lastCancelAtRef = useRef(0);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const speechRecognitionSupported = Boolean(getSpeechRecognitionCtor());
  const speechSynthesisSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  // Keep latest mutable values accessible inside SpeechRecognition callbacks
  const latestPropsRef = useRef({
    locale,
    dialogueMode,
    pendingAction,
    complaints,
    announcements,
    currentUser,
    speechEnabled,
    availableVoices,
    onExecuteAction,
  });
  latestPropsRef.current = {
    locale,
    dialogueMode,
    pendingAction,
    complaints,
    announcements,
    currentUser,
    speechEnabled,
    availableVoices,
    onExecuteAction,
  };

  // Load browser speechSynthesis voices asynchronously (required in Chrome/Edge/Safari)
  useEffect(() => {
    if (!speechSynthesisSupported) return;
    const syncVoices = () => {
      try {
        const list = window.speechSynthesis.getVoices();
        if (list.length > 0) {
          setAvailableVoices(list);
        }
      } catch {
        // Ignore voice enumeration errors
      }
    };
    syncVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', syncVoices);
    };
  }, [speechSynthesisSupported]);

  // Auto-scroll conversation history to newest message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [history, interimTranscript, isOpen]);

  // Cleanup recognition, timers, and speech synthesis on unmount
  useEffect(() => {
    return () => {
      if (speakTimeoutRef.current !== null) {
        window.clearTimeout(speakTimeoutRef.current);
      }
      if (speakWatchdogRef.current !== null) {
        window.clearTimeout(speakWatchdogRef.current);
      }
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup errors
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const hasMatchingBrowserVoice = useCallback(
    (targetLocale: VoiceLocale): boolean => {
      if (!speechSynthesisSupported || availableVoices.length === 0) return true;
      return Boolean(findBestNativeVoice(availableVoices, targetLocale));
    },
    [availableVoices, speechSynthesisSupported],
  );

  const clearSpeechTimers = useCallback(() => {
    if (speakTimeoutRef.current !== null) {
      window.clearTimeout(speakTimeoutRef.current);
      speakTimeoutRef.current = null;
    }
    if (speakWatchdogRef.current !== null) {
      window.clearTimeout(speakWatchdogRef.current);
      speakWatchdogRef.current = null;
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    clearSpeechTimers();
    activeUtteranceRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
        lastCancelAtRef.current = Date.now();
      }
    }
    setIsSpeaking(false);
  }, [clearSpeechTimers]);

  const speakResponse = useCallback(
    (
      text: string,
      targetLocale: VoiceLocale,
      options?: { spokenFallbackText?: string; forceSpeak?: boolean },
    ) => {
      if (!speechSynthesisSupported) return;
      if (!options?.forceSpeak && !latestPropsRef.current.speechEnabled) return;

      const trimmedText = text.trim();
      if (!trimmedText) return;

      clearSpeechTimers();

      const synth = window.speechSynthesis;
      const liveVoices = synth.getVoices();
      const voices =
        liveVoices.length > 0 ? liveVoices : latestPropsRef.current.availableVoices;

      const nativeVoice = findBestNativeVoice(voices, targetLocale);
      const fallbackVoice = findAudibleFallbackVoice(voices);
      const fallbackText = options?.spokenFallbackText?.trim();

      // On desktop browsers without a native Kannada/Hindi TTS pack, sending non-Latin
      // Unicode script to an English OS voice produces silence. Use the phonetic greeting
      // fallback with an Indian English / default voice so the greeting is always spoken aloud.
      const shouldUseFallbackImmediately =
        targetLocale !== 'en-IN' &&
        voices.length > 0 &&
        !nativeVoice &&
        Boolean(fallbackText);

      const dispatchUtterance = (
        utteranceText: string,
        utteranceLang: string,
        voice: SpeechSynthesisVoice | null,
        allowRetryWithFallback: boolean,
      ) => {
        try {
          const utterance = new SpeechSynthesisUtterance(utteranceText);
          utterance.lang = voice?.lang || utteranceLang;
          utterance.rate = 0.95;
          utterance.pitch = 1;
          utterance.volume = 1;
          if (voice) {
            utterance.voice = voice;
          }

          let started = false;
          // Retain reference so Chrome/Safari do not garbage-collect utterance mid-speech
          activeUtteranceRef.current = utterance;

          utterance.onstart = () => {
            started = true;
            if (speakWatchdogRef.current !== null) {
              window.clearTimeout(speakWatchdogRef.current);
              speakWatchdogRef.current = null;
            }
            setIsSpeaking(true);
          };

          utterance.onend = () => {
            if (speakWatchdogRef.current !== null) {
              window.clearTimeout(speakWatchdogRef.current);
              speakWatchdogRef.current = null;
            }
            if (activeUtteranceRef.current === utterance) {
              activeUtteranceRef.current = null;
              setIsSpeaking(false);
            }
          };

          utterance.onerror = (event) => {
            if (speakWatchdogRef.current !== null) {
              window.clearTimeout(speakWatchdogRef.current);
              speakWatchdogRef.current = null;
            }
            const errType = event?.error;
            if (errType === 'canceled' || errType === 'interrupted') {
              return;
            }
            if (allowRetryWithFallback && fallbackText) {
              dispatchUtterance(
                fallbackText,
                fallbackVoice?.lang || 'en-IN',
                fallbackVoice,
                false,
              );
              return;
            }
            if (activeUtteranceRef.current === utterance) {
              activeUtteranceRef.current = null;
              setIsSpeaking(false);
            }
          };

          if (synth.paused) {
            synth.resume();
          }
          synth.speak(utterance);

          // Safety watchdog: if browser silently stalls on non-Latin script without firing onstart,
          // automatically retry with audible fallback text so the greeting is actually heard.
          if (allowRetryWithFallback && fallbackText) {
            speakWatchdogRef.current = window.setTimeout(() => {
              if (!started && activeUtteranceRef.current === utterance && !synth.speaking) {
                synth.cancel();
                lastCancelAtRef.current = Date.now();
                speakTimeoutRef.current = window.setTimeout(() => {
                  speakTimeoutRef.current = null;
                  dispatchUtterance(
                    fallbackText,
                    fallbackVoice?.lang || 'en-IN',
                    fallbackVoice,
                    false,
                  );
                }, 70);
              }
            }, 850);
          }
        } catch {
          setIsSpeaking(false);
        }
      };

      const startPlayback = () => {
        if (shouldUseFallbackImmediately && fallbackText) {
          dispatchUtterance(
            fallbackText,
            fallbackVoice?.lang || 'en-IN',
            fallbackVoice,
            false,
          );
        } else {
          dispatchUtterance(
            trimmedText,
            targetLocale,
            nativeVoice,
            targetLocale !== 'en-IN' && Boolean(fallbackText),
          );
        }
      };

      // Avoid calling synth.cancel() synchronously right before speak() without a brief
      // cooldown, as Chromium often silently drops utterances queued right after cancel().
      const recentlyCanceled = Date.now() - lastCancelAtRef.current < 85;
      if (synth.speaking || synth.pending) {
        synth.cancel();
        lastCancelAtRef.current = Date.now();
        speakTimeoutRef.current = window.setTimeout(() => {
          speakTimeoutRef.current = null;
          startPlayback();
        }, 70);
      } else if (recentlyCanceled) {
        speakTimeoutRef.current = window.setTimeout(() => {
          speakTimeoutRef.current = null;
          startPlayback();
        }, 70);
      } else {
        startPlayback();
      }
    },
    [clearSpeechTimers, speechSynthesisSupported],
  );

  const handleUtterance = useCallback(
    (rawTranscript: string) => {
      const trimmed = rawTranscript.trim();
      if (!trimmed) return;

      const {
        locale: activeLocale,
        dialogueMode: activeMode,
        pendingAction: activePending,
        complaints: activeComplaints,
        announcements: activeAnnouncements,
        currentUser: activeUser,
        onExecuteAction: execAction,
      } = latestPropsRef.current;

      setMicError(null);
      setLastRecognized(trimmed);

      const userEntry: ConversationEntry = {
        id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'user',
        text: trimmed,
        locale: activeLocale,
        timestamp: formatClockTime(),
      };

      const resolution = processVoiceCommand({
        transcript: trimmed,
        locale: activeLocale,
        mode: activeMode,
        pendingAction: activePending,
        complaints: activeComplaints,
        announcements: activeAnnouncements,
        currentUser: activeUser,
      });

      const assistantEntry: ConversationEntry = {
        id: `ast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'assistant',
        text: resolution.replyText,
        locale: activeLocale,
        timestamp: formatClockTime(),
        matchedComplaint: resolution.matchedComplaint ?? null,
        requiresConfirmation: resolution.nextMode === 'awaiting_confirmation',
      };

      setDialogueMode(resolution.nextMode);
      setPendingAction(resolution.pendingAction);
      setHistory((prev) => [...prev, userEntry, assistantEntry]);

      if (resolution.action.type !== 'none') {
        execAction(resolution.action);
      }

      speakResponse(resolution.replyText, activeLocale);
    },
    [speakResponse],
  );

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore stop errors if already ended
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(() => {
    setMicError(null);
    const Ctor = getSpeechRecognitionCtor();
    const copy = VOICE_UI_COPY[latestPropsRef.current.locale];

    if (!Ctor) {
      setMicError(copy.unsupportedBrowser);
      return;
    }

    stopSpeaking();

    try {
      recognitionRef.current?.abort();
    } catch {
      // Ignore abort errors
    }

    try {
      const recognition = new Ctor();
      recognition.lang = latestPropsRef.current.locale;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      let finalCaptured = '';

      recognition.onstart = () => {
        setIsListening(true);
        setInterimTranscript('');
      };

      recognition.onresult = (event: BrowserSpeechRecognitionEvent) => {
        let interim = '';
        let finalized = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const segment = result[0]?.transcript ?? '';
          if (result.isFinal) {
            finalized += segment;
          } else {
            interim += segment;
          }
        }
        if (interim) {
          setInterimTranscript(interim.trim());
        }
        if (finalized.trim()) {
          finalCaptured = finalized.trim();
          setInterimTranscript(finalCaptured);
        }
      };

      recognition.onerror = (event: BrowserSpeechRecognitionErrorEvent) => {
        const currentCopy = VOICE_UI_COPY[latestPropsRef.current.locale];
        setIsListening(false);
        setInterimTranscript('');

        switch (event.error) {
          case 'not-allowed':
          case 'service-not-allowed':
            setMicError(currentCopy.permissionDenied);
            break;
          case 'no-speech':
            setMicError(currentCopy.noSpeechError);
            break;
          case 'audio-capture':
            setMicError(currentCopy.audioCaptureError);
            break;
          case 'network':
            setMicError(currentCopy.networkError);
            break;
          case 'aborted':
            break;
          default:
            setMicError(currentCopy.genericMicError);
            break;
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimTranscript('');
        if (finalCaptured) {
          const captured = finalCaptured;
          finalCaptured = '';
          handleUtterance(captured);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      setMicError(copy.genericMicError);
    }
  }, [handleUtterance, stopSpeaking]);

  /**
   * Automatic Greeting Function:
   * Displays the localized welcome message in English, Kannada, or Hindi as text
   * AND speaks it aloud via the Web Speech API when a new assistant session begins.
   */
  const playAutomaticGreeting = useCallback(
    (targetLocale: VoiceLocale) => {
      const localeCopy = VOICE_UI_COPY[targetLocale];
      const greetingText = localeCopy.greeting;
      const greetingSpokenFallback = localeCopy.greetingSpokenFallback;

      sessionGreetedRef.current = true;
      setDialogueMode('idle');
      setPendingAction(null);
      setMicError(null);
      setLastRecognized('');
      setHistory([
        {
          id: `greeting-${Date.now()}`,
          sender: 'assistant',
          text: greetingText,
          locale: targetLocale,
          timestamp: formatClockTime(),
          isGreeting: true,
          spokenFallback: greetingSpokenFallback,
        },
      ]);

      // Trigger speech directly within the user gesture so browser audio playback succeeds
      speakResponse(greetingText, targetLocale, {
        spokenFallbackText: greetingSpokenFallback,
      });
    },
    [speakResponse],
  );

  const handleOpenSession = useCallback(() => {
    setIsOpen(true);

    // Automatically greet once when the assistant panel is first opened in a session
    if (!sessionGreetedRef.current) {
      playAutomaticGreeting(latestPropsRef.current.locale);
    }
  }, [playAutomaticGreeting]);

  const handleLocaleChange = (nextLocale: VoiceLocale) => {
    if (nextLocale === locale) return;
    stopListening();
    stopSpeaking();
    setLocale(nextLocale);
    setMicError(null);
    onSyncAppLanguage?.(VOICE_LOCALES[nextLocale].lang);

    // If only the opening greeting is in the session (no user messages yet),
    // play the localized automatic greeting in the newly selected language.
    // Once a user has sent messages, never repeat the greeting.
    const onlyOpeningGreeting =
      history.length === 1 && history[0].sender === 'assistant' && history[0].isGreeting;
    if (onlyOpeningGreeting) {
      if (isOpen) {
        playAutomaticGreeting(nextLocale);
      } else {
        const nextCopy = VOICE_UI_COPY[nextLocale];
        setHistory([
          {
            id: `greeting-${Date.now()}`,
            sender: 'assistant',
            text: nextCopy.greeting,
            locale: nextLocale,
            timestamp: formatClockTime(),
            isGreeting: true,
            spokenFallback: nextCopy.greetingSpokenFallback,
          },
        ]);
      }
    }
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = textInput.trim();
    if (!cleaned) return;
    setTextInput('');
    handleUtterance(cleaned);
  };

  const handleClearHistory = () => {
    stopListening();
    stopSpeaking();
    playAutomaticGreeting(locale);
  };

  const handleClose = () => {
    stopListening();
    stopSpeaking();
    setIsOpen(false);
    // Closing ends the current session so the next open starts a fresh session with a greeting
    sessionGreetedRef.current = false;
  };

  const ui = VOICE_UI_COPY[locale];
  const currentLangCode = VOICE_LOCALES[locale].lang;
  const nativeVoiceMissing =
    speechSynthesisSupported &&
    availableVoices.length > 0 &&
    !hasMatchingBrowserVoice(locale);

  // Trigger automatic localized greeting on entering the dedicated embedded Voice Assistant page
  useEffect(() => {
    if (isEmbedded && !sessionGreetedRef.current) {
      playAutomaticGreeting(latestPropsRef.current.locale);
    }
  }, [isEmbedded, playAutomaticGreeting]);

  const panelOpen = isEmbedded || isOpen;

  return (
    <>
      {/* Glass-Effect Dark Navy Responsive Voice Assistant Panel */}
      {panelOpen && (
        <section
          role={isEmbedded ? 'region' : 'dialog'}
          aria-label={ui.title}
          className={
            isEmbedded
              ? 'flex min-h-[600px] max-h-[78dvh] w-full flex-col overflow-hidden rounded-2xl border border-[#243958] bg-[#080F1C] text-[#F8FAFC] shadow-[0_24px_60px_-18px_rgba(3,8,20,0.75)]'
              : 'fixed inset-x-3 bottom-22 z-50 flex max-h-[80dvh] flex-col overflow-hidden rounded-2xl border border-[#243958] bg-[#080F1C]/94 text-[#F8FAFC] shadow-[0_28px_70px_-14px_rgba(3,8,20,0.85)] backdrop-blur-xl transition-all sm:inset-x-auto sm:right-6 sm:bottom-24 sm:w-[430px] sm:max-h-[660px]'
          }
        >
          {/* Header: Friendly Assistant Icon + Title + Audio / Clear / Close */}
          <div className="flex items-start justify-between gap-3 border-b border-[#1C2E4A] bg-[#0D1729]/85 px-4 py-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#19C37D]/40 bg-gradient-to-br from-[#19C37D]/25 to-[#38BDF8]/20 text-[#19C37D]">
                <Bot className="h-5 w-5" />
                {isSpeaking && (
                  <span
                    aria-hidden="true"
                    className="voice-ripple-ring pointer-events-none absolute inset-0 rounded-xl border border-[#19C37D]"
                  />
                )}
              </div>
              <div className="min-w-0">
                <h2 className="truncate font-display text-base font-semibold text-[#F8FAFC]">
                  {ui.title}
                </h2>
                <p className="mt-0.5 text-xs text-[#A7B3C5]">{ui.subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {speechSynthesisSupported && (
                <button
                  type="button"
                  onClick={() => {
                    if (speechEnabled) stopSpeaking();
                    setSpeechEnabled((prev) => !prev);
                  }}
                  aria-label={speechEnabled ? ui.muteSpeech : ui.unmuteSpeech}
                  title={speechEnabled ? ui.muteSpeech : ui.unmuteSpeech}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#243958] bg-[#101B2D] text-[#A7B3C5] transition-colors hover:border-[#38BDF8] hover:text-[#38BDF8] cursor-pointer"
                >
                  {speechEnabled ? (
                    <Volume2 className="h-4 w-4" />
                  ) : (
                    <VolumeX className="h-4 w-4" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={handleClearHistory}
                aria-label={ui.clearHistory}
                title={ui.clearHistory}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#243958] bg-[#101B2D] text-[#A7B3C5] transition-colors hover:border-[#38BDF8] hover:text-[#38BDF8] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              {!isEmbedded && (
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label={ui.closePanel}
                  title={ui.closePanel}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#243958] bg-[#101B2D] text-[#A7B3C5] transition-colors hover:border-red-400 hover:text-red-300 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* 3 Clear Language Buttons: ಕನ್ನಡ | हिंदी | English (Default: Kannada) */}
          <div className="border-b border-[#1C2E4A] bg-[#101B2D]/80 px-4 py-2.5">
            <div
              role="group"
              aria-label="Select voice assistant language"
              className="grid w-full grid-cols-3 gap-1 rounded-xl border border-[#1E3250] bg-[#080F1C] p-1"
            >
              {VOICE_LOCALE_ORDER.map((loc) => {
                const active = locale === loc;
                return (
                  <button
                    key={loc}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleLocaleChange(loc)}
                    className={`min-h-9 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#19C37D] text-[#04140D] shadow-xs'
                        : 'text-[#A7B3C5] hover:bg-[#152238] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {VOICE_LOCALES[loc].nativeName}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Conversation History */}
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {!speechRecognitionSupported && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{ui.unsupportedBrowser}</span>
              </div>
            )}

            {nativeVoiceMissing && speechEnabled && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-[#38BDF8]/30 bg-[#0D1E34]/80 p-2.5 text-[11px] leading-relaxed text-[#BAE6FD]"
              >
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
                <span>{ui.noNativeVoiceNotice}</span>
              </div>
            )}

            {micError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-500/12 p-3 text-xs leading-relaxed text-red-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{micError}</span>
              </div>
            )}

            {history.map((entry, idx) => {
              const isUser = entry.sender === 'user';
              const isGreetingEntry = !isUser && Boolean(entry.isGreeting);
              const isLatestAssistant = !isUser && idx === history.length - 1;
              const isLatestAssistantConfirm =
                !isUser &&
                entry.requiresConfirmation &&
                dialogueMode === 'awaiting_confirmation' &&
                idx === history.length - 1;

              return (
                <div
                  key={entry.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} ${
                    isGreetingEntry ? 'voice-greeting-enter' : ''
                  }`}
                >
                  <div
                    className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      isUser
                        ? 'rounded-br-sm bg-[#19C37D] font-medium text-[#04140D]'
                        : isGreetingEntry
                          ? 'rounded-bl-sm border border-[#19C37D]/45 bg-gradient-to-br from-[#13253E] via-[#152238] to-[#0E1C31] text-[#F8FAFC] shadow-[0_10px_28px_-14px_rgba(25,195,125,0.45)]'
                          : 'rounded-bl-sm border border-[#1E3250] bg-[#152238]/95 text-[#F8FAFC]'
                    }`}
                  >
                    {isGreetingEntry && (
                      <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-semibold text-[#19C37D]">
                        <span className="inline-flex items-center gap-1.5">
                          <Sparkles className="h-3.5 w-3.5 shrink-0" />
                          {ui.greetingBadge}
                        </span>
                        {isSpeaking && isLatestAssistant && (
                          <span className="inline-flex items-center gap-1 text-[#38BDF8]">
                            <span className="flex h-3 items-center gap-0.5" aria-hidden="true">
                              {[0, 90, 180, 60].map((d, i) => (
                                <span
                                  key={i}
                                  style={{ animationDelay: `${d}ms` }}
                                  className="voice-wave-bar h-3 w-0.5 rounded-full bg-[#38BDF8]"
                                />
                              ))}
                            </span>
                            <span>{ui.speakingStatus}</span>
                          </span>
                        )}
                      </div>
                    )}

                    <p className={isGreetingEntry ? 'text-[15px] font-medium text-[#F8FAFC]' : ''}>
                      {entry.text}
                    </p>

                    {isGreetingEntry && history.length === 1 && !isListening && !isSpeaking && (
                      <p className="mt-2 border-t border-[#243958]/80 pt-2 text-xs text-[#A7B3C5]">
                        {ui.waitingForUser}
                      </p>
                    )}

                    {/* Verified Complaint Status Card inside Assistant Reply */}
                    {entry.matchedComplaint && (
                      <div className="mt-3 border-t border-[#243958] pt-2.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono font-bold text-[#19C37D] tabular-nums">
                            {entry.matchedComplaint.id}
                          </span>
                          <span className="font-semibold text-[#38BDF8]">
                            {
                              TRANSLATIONS[currentLangCode].statusLabels[
                                entry.matchedComplaint.status
                              ]
                            }
                          </span>
                        </div>
                        <div className="mt-1 space-y-0.5 text-[#A7B3C5]">
                          <div>Area: {getComplaintArea(entry.matchedComplaint)}</div>
                          <div>Cross / Street: {getComplaintCross(entry.matchedComplaint)}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onExecuteAction({
                              type: 'open_track',
                              complaintId: entry.matchedComplaint!.id,
                            })
                          }
                          className="mt-2 inline-flex min-h-8 items-center gap-1.5 text-xs font-semibold text-[#38BDF8] hover:underline cursor-pointer"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          {ui.openInTracker}
                        </button>
                      </div>
                    )}

                    {/* Explicit Safety Confirmation Controls */}
                    {isLatestAssistantConfirm && (
                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#243958] pt-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            handleUtterance(
                              locale === 'kn-IN'
                                ? 'ಹೌದು'
                                : locale === 'hi-IN'
                                  ? 'हाँ'
                                  : 'Yes',
                            )
                          }
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#19C37D] px-3 py-1.5 text-xs font-semibold text-[#04140D] hover:bg-[#16AD6F] whitespace-nowrap cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {ui.confirmButton}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleUtterance(
                              locale === 'kn-IN'
                                ? 'ಬೇಡ'
                                : locale === 'hi-IN'
                                  ? 'नहीं'
                                  : 'Cancel',
                            )
                          }
                          className="inline-flex min-h-9 items-center rounded-lg border border-[#2A4266] bg-[#101B2D] px-3 py-1.5 text-xs font-semibold text-[#CBD5E1] hover:bg-[#192842] whitespace-nowrap cursor-pointer"
                        >
                          {ui.cancelButton}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Quiet unboxed metadata + Replay spoken response */}
                  <div className="mt-1 flex items-center gap-2 px-1 text-[11px] text-[#7E90A8] tabular-nums">
                    <span>{entry.timestamp}</span>
                    {!isUser && speechSynthesisSupported && (
                      <>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() =>
                            speakResponse(entry.text, entry.locale, {
                              spokenFallbackText: entry.spokenFallback,
                              forceSpeak: true,
                            })
                          }
                          className="inline-flex items-center gap-1 font-medium text-[#38BDF8] hover:underline cursor-pointer"
                        >
                          <Volume2 className="h-3 w-3" />
                          {ui.listenAgain}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Live Recognized Interim Speech Preview */}
            {(isListening || interimTranscript) && (
              <div className="rounded-xl border border-[#38BDF8]/40 bg-[#0D1E34] px-3.5 py-2.5 text-xs text-[#F8FAFC]">
                <div className="font-semibold text-[#38BDF8]">{ui.listening}</div>
                {interimTranscript && (
                  <p className="mt-1 text-sm text-[#F8FAFC]">“{interimTranscript}”</p>
                )}
              </div>
            )}

            {/* Live Speaking Status Banner */}
            {isSpeaking && !isListening && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#19C37D]/35 bg-[#0D2132] px-3.5 py-2 text-xs text-[#D1FAE5]">
                <span className="inline-flex items-center gap-2 font-medium text-[#19C37D]">
                  <Volume2 className="h-3.5 w-3.5 shrink-0" />
                  {ui.speakingStatus}
                </span>
                <span className="flex h-4 items-center gap-0.5" aria-hidden="true">
                  {[0, 110, 210, 80, 170].map((d, i) => (
                    <span
                      key={i}
                      style={{ animationDelay: `${d}ms` }}
                      className="voice-wave-bar h-3.5 w-1 rounded-full bg-[#19C37D]"
                    />
                  ))}
                </span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Voice Commands Strip */}
          <div className="border-t border-[#1C2E4A] bg-[#0D1729]/90 px-4 py-2.5">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-[#8A9BB2]">
              <span>{ui.quickCommandsHeading}</span>
              {lastRecognized && (
                <span className="max-w-[205px] truncate">
                  {ui.recognizedLabel}: {lastRecognized}
                </span>
              )}
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {VOICE_QUICK_COMMANDS.map((cmd) => (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => handleUtterance(cmd.utterance[locale])}
                  className="min-h-8 shrink-0 rounded-lg border border-[#243958] bg-[#152238] px-2.5 py-1 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[#19C37D] hover:text-[#19C37D] whitespace-nowrap cursor-pointer"
                >
                  {cmd.label[locale]}
                </button>
              ))}
            </div>
          </div>

          {/* Emerald Microphone Control + Electric Blue Sound-Wave Animation + Text Input */}
          <div className="border-t border-[#1C2E4A] bg-[#080F1C] px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {!isListening ? (
                  <button
                    type="button"
                    onClick={startListening}
                    disabled={!speechRecognitionSupported}
                    className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#19C37D] px-4 py-2 text-xs font-semibold text-[#04140D] transition-colors hover:bg-[#16AD6F] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap cursor-pointer"
                  >
                    <Mic className="h-4 w-4" />
                    {ui.startListening}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopListening}
                    className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700 whitespace-nowrap cursor-pointer"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                    {ui.stopListening}
                  </button>
                )}

                {isSpeaking && (
                  <button
                    type="button"
                    onClick={stopSpeaking}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#243958] bg-[#152238] px-3 py-2 text-xs font-semibold text-[#CBD5E1] hover:border-[#38BDF8] hover:text-[#38BDF8] whitespace-nowrap cursor-pointer"
                  >
                    <VolumeX className="h-3.5 w-3.5" />
                    {ui.stopSpeaking}
                  </button>
                )}
              </div>

              {/* Animated Sound-Wave Bars while Speaking (Emerald) or Listening (Electric Blue) */}
              <div aria-hidden="true" className="flex h-8 items-center gap-1 pr-1">
                {WAVEFORM_BAR_DELAYS.map((delay, idx) => {
                  const isWaveActive = isListening || isSpeaking;
                  return (
                    <span
                      key={delay + idx}
                      style={isWaveActive ? { animationDelay: `${delay}ms` } : undefined}
                      className={`w-1 rounded-full transition-colors ${
                        isListening
                          ? 'voice-wave-bar h-7 bg-[#38BDF8] shadow-[0_0_8px_rgba(56,189,248,0.65)]'
                          : isSpeaking
                            ? 'voice-wave-bar h-7 bg-[#19C37D] shadow-[0_0_8px_rgba(25,195,125,0.65)]'
                            : 'h-2 bg-[#243958]'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Text Question / Complaint ID Input */}
            <form onSubmit={handleTextSubmit} className="mt-2.5 flex items-center gap-2">
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={ui.inputPlaceholder}
                aria-label={ui.inputPlaceholder}
                className="min-h-10 flex-1 rounded-lg border border-[#40516A] bg-[#172235] px-3 py-2 text-xs text-white caret-white placeholder:text-[#AAB6C8] focus:border-[#19C37D] focus:bg-[#1C2B42] dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:caret-white dark:placeholder:text-[#AAB6C8] dark:focus:border-[#19C37D] dark:focus:bg-[#1C2B42]"
              />
              <button
                type="submit"
                aria-label={ui.sendButton}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#38BDF8] text-[#04131E] transition-colors hover:bg-[#7DD3FC] cursor-pointer"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </section>
      )}

      {/* Visible Animated Greeting Bubble Above the Voice Assistant Icon */}
      {!isEmbedded && !isOpen && !greetingBubbleDismissed && (
        <div
          role="region"
          aria-label={ui.greetingBadge}
          className="voice-bubble-float fixed right-4 bottom-21 z-50 w-[min(310px,calc(100vw-2rem))] sm:right-6 sm:bottom-24"
        >
          <div className="relative rounded-2xl border border-[#19C37D]/45 bg-[#0D1729]/95 p-3.5 text-[#F8FAFC] shadow-[0_18px_42px_-12px_rgba(3,8,20,0.9),0_0_24px_-10px_rgba(25,195,125,0.45)] backdrop-blur-xl">
            <button
              type="button"
              onClick={() => setGreetingBubbleDismissed(true)}
              aria-label={ui.dismissGreeting}
              title={ui.dismissGreeting}
              className="absolute top-2 right-2 inline-flex h-6 w-6 items-center justify-center rounded-md text-[#8A9BB2] transition-colors hover:bg-[#152238] hover:text-[#F8FAFC] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={handleOpenSession}
              className="flex w-full items-start gap-2.5 pr-5 text-left cursor-pointer"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#19C37D]/40 bg-gradient-to-br from-[#19C37D]/25 to-[#38BDF8]/20 text-[#19C37D]">
                <Bot className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#19C37D]">
                  <Sparkles className="h-3 w-3 shrink-0" />
                  <span>{ui.greetingBadge}</span>
                </span>
                <span className="mt-1 block text-xs leading-relaxed font-medium text-[#F8FAFC] sm:text-[13px]">
                  {ui.greeting}
                </span>
                <span className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#38BDF8]">
                  <Mic className="h-3 w-3 shrink-0" />
                  <span>{ui.greetingTapHint}</span>
                </span>
              </span>
            </button>

            {/* Downward speech-bubble pointer toward the floating voice assistant icon */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-8 -bottom-2 h-3.5 w-3.5 rotate-45 border-r border-b border-[#19C37D]/45 bg-[#0D1729]"
            />
          </div>
        </div>
      )}

      {/* Clearly Visible Floating Bottom-Right Launcher ("Talk to GramConnect") on Every Page */}
      {!isEmbedded && (
        <button
          type="button"
          onClick={() => {
            if (isOpen) {
              handleClose();
            } else {
              handleOpenSession();
            }
          }}
          aria-label={isOpen ? ui.closePanel : 'Talk to GramConnect — Open Voice Assistant'}
          aria-expanded={isOpen}
          className="group fixed right-4 bottom-4 z-50 inline-flex items-center gap-3 rounded-full border border-[#38BDF8]/40 bg-[#080F1C]/95 py-2 pr-4 pl-2 text-[#F8FAFC] shadow-[0_14px_38px_-10px_rgba(4,10,24,0.85)] backdrop-blur-md transition-transform duration-150 hover:scale-[1.03] hover:border-[#38BDF8]/75 active:scale-95 sm:right-6 sm:bottom-6 cursor-pointer"
        >
          {/* Emerald Green Microphone Icon with Animated Electric-Blue Sound-Wave Ring */}
          <span className="relative flex h-11 w-11 shrink-0 items-center justify-center">
            <span
              aria-hidden="true"
              className={`voice-ripple-ring pointer-events-none absolute inset-0 rounded-full border-2 ${
                isListening
                  ? 'border-red-400'
                  : isSpeaking
                    ? 'border-[#19C37D]'
                    : 'border-[#38BDF8]'
              }`}
            />
            <span
              className={`relative flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                isListening
                  ? 'bg-red-600 text-white'
                  : isOpen
                    ? 'bg-[#152238] text-[#38BDF8] ring-1 ring-[#38BDF8]/50'
                    : 'bg-[#19C37D] text-[#04140D] shadow-[0_0_20px_-4px_rgba(25,195,125,0.75)]'
              }`}
            >
              {isOpen ? (
                isListening ? (
                  <MicOff className="h-5 w-5" />
                ) : (
                  <X className="h-5 w-5" />
                )
              ) : (
                <Mic className="h-5 w-5" />
              )}
            </span>
          </span>

          {/* Visible "Talk to GramConnect" Label + Supported Languages */}
          <span className="flex flex-col items-start text-left">
            <span className="text-xs font-semibold tracking-tight text-[#F8FAFC] whitespace-nowrap sm:text-sm">
              Talk to GramConnect
            </span>
            <span className="text-[11px] text-[#38BDF8] whitespace-nowrap">
              ಕನ್ನಡ · हिंदी · English
            </span>
          </span>
        </button>
      )}
    </>
  );
};
