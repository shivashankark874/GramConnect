import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Globe2, Mic, Sparkles } from 'lucide-react';
import { Announcement, Complaint, Language, UserAccount } from '../types/gramconnect';
import { VoiceAssistant } from '../components/VoiceAssistant';
import { VoiceActionType } from '../services/voiceAssistantEngine';

interface VoiceAssistantPageProps {
  appLang: Language;
  complaints: Complaint[];
  announcements: Announcement[];
  currentUser: UserAccount | null;
  onExecuteAction: (action: VoiceActionType) => void;
  onSyncAppLanguage: (lang: Language) => void;
}

export const VoiceAssistantPage: React.FC<VoiceAssistantPageProps> = ({
  appLang,
  complaints,
  announcements,
  currentUser,
  onExecuteAction,
  onSyncAppLanguage,
}) => {
  return (
    <main className="page-enter min-h-[calc(100vh-4rem)] bg-[#F4F7FB] px-4 py-10 sm:px-6 lg:px-8 dark:bg-[#080F1C]">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Page Header with Back to Home */}
        <div className="border-b border-[#D8E2EE] pb-6 dark:border-[#1C2E4A]">
          <Link
            to="/"
            className="inline-flex min-h-9 items-center gap-2 text-xs font-semibold text-[#0E9F6E] transition-colors hover:underline dark:text-[#19C37D]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#0B172A] sm:text-4xl dark:text-[#F8FAFC]">
            GramConnect Multilingual Voice Assistant
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#475569] sm:text-base dark:text-[#A7B3C5]">
            Speak or type in Kannada (default), Hindi, or English to navigate GramConnect, track a
            complaint ID aloud, or learn about village schemes and Clean & Earn rewards.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Embedded Full Multilingual Voice Assistant */}
          <div className="lg:col-span-8">
            <VoiceAssistant
              mode="embedded"
              appLang={appLang}
              complaints={complaints}
              announcements={announcements}
              currentUser={currentUser}
              onExecuteAction={onExecuteAction}
              onSyncAppLanguage={onSyncAppLanguage}
            />
          </div>

          {/* Helpful Voice Commands Guide */}
          <aside className="space-y-4 lg:col-span-4">
            <div className="rounded-2xl border border-[#D8E2EE] bg-white p-5 shadow-xs dark:border-[#1E3250] dark:bg-[#152238] dark:shadow-none">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                <Globe2 className="h-4 w-4 text-[#0E9F6E] dark:text-[#19C37D]" />
                Supported Languages
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                Switch anytime between <strong>ಕನ್ನಡ (Kannada)</strong>,{' '}
                <strong>हिंदी (Hindi)</strong>, and <strong>English</strong>. The assistant greets
                you aloud and answers in your selected language.
              </p>
            </div>

            <div className="rounded-2xl border border-[#D8E2EE] bg-white p-5 shadow-xs dark:border-[#1E3250] dark:bg-[#152238] dark:shadow-none">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                <Mic className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
                Example Voice Commands
              </div>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                <li>• “Track my complaint” or speak your Complaint ID</li>
                <li>• “Open complaint registration”</li>
                <li>• “Open Clean and Earn”</li>
                <li>• “Show government schemes”</li>
                <li>• “Show village announcements”</li>
                <li>• “Explain how GramConnect works”</li>
              </ul>
            </div>

            <div className="rounded-2xl border border-[#0E9F6E]/30 bg-[#ECFDF5] p-5 text-xs leading-relaxed text-[#065F46] dark:border-[#19C37D]/30 dark:bg-[#0D2520] dark:text-[#A7F3D0]">
              <div className="flex items-center gap-1.5 font-semibold text-[#0E9F6E] dark:text-[#19C37D]">
                <Sparkles className="h-3.5 w-3.5" />
                Always Available
              </div>
              <p className="mt-1.5">
                On every other page of GramConnect, tap the floating{' '}
                <strong>Talk to GramConnect</strong> microphone button in the bottom-right corner
                for instant voice help.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
};
