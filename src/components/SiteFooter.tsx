import React from 'react';
import { Link } from 'react-router-dom';
import { Globe2, Mail, MapPin, Phone, Shield } from 'lucide-react';
import { UserAccount } from '../types/gramconnect';
import { GramConnectLogoMark } from './Header';

interface SiteFooterProps {
  currentUser: UserAccount | null;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({ currentUser }) => {
  const isAuthorizedAdmin = Boolean(
    currentUser &&
      currentUser.role === 'admin' &&
      !currentUser.accessRevoked &&
      currentUser.isActive !== false,
  );

  return (
    <footer
      id="contact"
      className="border-t border-[#D8E2EE] bg-white text-[#475569] transition-colors dark:border-[#1C2E4A] dark:bg-[#060C17] dark:text-[#A7B3C5]"
    >
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Column 1: Website Brand & Civic Mission */}
          <div className="lg:col-span-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <GramConnectLogoMark className="h-8 w-8" />
              <span className="font-display text-xl font-bold tracking-tight text-[#0B172A] dark:text-[#F8FAFC]">
                Gram<span className="text-[#0E9F6E] dark:text-[#19C37D]">Connect</span>
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
              The official Smart Village Digital Governance Website connecting citizens directly
              with their Gram Panchayat for transparent complaint resolution, Clean &amp; Earn
              rewards, welfare schemes, and live village development tracking.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-[#0284C7] dark:text-[#38BDF8]">
              <Globe2 className="h-4 w-4 shrink-0" />
              <span>Available in English · ಕನ್ನಡ · हिन्दी</span>
            </div>
          </div>

          {/* Column 2: Citizen Services */}
          <div className="lg:col-span-3">
            <h2 className="font-display text-sm font-semibold tracking-wide text-[#0B172A] uppercase dark:text-[#F8FAFC]">
              Citizen Services
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  to="/submit-complaint"
                  className="transition-colors hover:text-[#0E9F6E] dark:hover:text-[#19C37D]"
                >
                  Submit a Complaint
                </Link>
              </li>
              <li>
                <Link
                  to="/track-complaint"
                  className="transition-colors hover:text-[#0E9F6E] dark:hover:text-[#19C37D]"
                >
                  Track Complaint Status
                </Link>
              </li>
              <li>
                <Link
                  to="/clean-earn"
                  className="transition-colors hover:text-[#0E9F6E] dark:hover:text-[#19C37D]"
                >
                  Clean &amp; Earn Program
                </Link>
              </li>
              <li>
                <Link
                  to="/voice-assistant"
                  className="transition-colors hover:text-[#0E9F6E] dark:hover:text-[#19C37D]"
                >
                  Multilingual Voice Assistant
                </Link>
              </li>
              <li>
                <Link
                  to="/dashboard"
                  className="transition-colors hover:text-[#0E9F6E] dark:hover:text-[#19C37D]"
                >
                  Villager Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Village Information */}
          <div className="lg:col-span-2">
            <h2 className="font-display text-sm font-semibold tracking-wide text-[#0B172A] uppercase dark:text-[#F8FAFC]">
              Village Portal
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  to="/schemes"
                  className="transition-colors hover:text-[#0E9F6E] dark:hover:text-[#19C37D]"
                >
                  Government Schemes
                </Link>
              </li>
              <li>
                <Link
                  to="/announcements"
                  className="transition-colors hover:text-[#0E9F6E] dark:hover:text-[#19C37D]"
                >
                  Announcements
                </Link>
              </li>
              <li>
                <Link
                  to="/facilities"
                  className="transition-colors hover:text-[#0E9F6E] dark:hover:text-[#19C37D]"
                >
                  Public Facilities
                </Link>
              </li>
              <li>
                <Link
                  to="/development"
                  className="transition-colors hover:text-[#0E9F6E] dark:hover:text-[#19C37D]"
                >
                  Development Works
                </Link>
              </li>
              <li>
                <Link
                  to="/profile"
                  className="transition-colors hover:text-[#0E9F6E] dark:hover:text-[#19C37D]"
                >
                  My Profile
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Gram Panchayat Office & Contact */}
          <div className="lg:col-span-3">
            <h2 className="font-display text-sm font-semibold tracking-wide text-[#0B172A] uppercase dark:text-[#F8FAFC]">
              Gram Panchayat Office
            </h2>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0E9F6E] dark:text-[#19C37D]" />
                <span>Gram Panchayat Bhavan, Main Circle Road, Digital Seva Kendra</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#38BDF8]" />
                <a
                  href="tel:18004258080"
                  className="font-mono text-xs font-semibold hover:text-[#0E9F6E] dark:hover:text-[#19C37D]"
                >
                  Helpline: 1800-425-8080
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#38BDF8]" />
                <span>support@gramconnect.in</span>
              </li>
              <li className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                <Link
                  to={isAuthorizedAdmin ? '/admin' : '/admin/login'}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284C7] hover:underline dark:text-[#38BDF8]"
                >
                  <Shield className="h-3.5 w-3.5" />
                  {isAuthorizedAdmin ? 'Open Admin Dashboard' : 'Admin Login'}
                </Link>
                {!isAuthorizedAdmin && (
                  <Link
                    to="/admin/register"
                    className="text-xs font-medium text-[#64748B] hover:text-[#0284C7] hover:underline dark:text-[#94A3B8] dark:hover:text-[#38BDF8]"
                  >
                    Admin Registration
                  </Link>
                )}
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-10 flex flex-col gap-3 border-t border-[#E5EDF5] pt-6 text-xs text-[#64748B] sm:flex-row sm:items-center sm:justify-between dark:border-[#1B2C47] dark:text-[#7E90A8]">
          <p>© {new Date().getFullYear()} GramConnect Smart Village Website. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/dashboard" className="hover:text-[#0E9F6E] dark:hover:text-[#19C37D]">
              Villager Dashboard
            </Link>
            <Link to="/profile" className="hover:text-[#0E9F6E] dark:hover:text-[#19C37D]">
              My Profile
            </Link>
            {isAuthorizedAdmin && (
              <Link
                to="/admin-management"
                className="hover:text-[#0E9F6E] dark:hover:text-[#19C37D]"
              >
                Admin Management
              </Link>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};
