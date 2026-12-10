import React from 'react';
import { Calendar, Users, ShieldCheck, CheckSquare } from 'lucide-react';
import { GoogleSignInButton } from './GoogleSignInButton';

interface SignInScreenProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  errorMessage: string | null;
}

export const SignInScreen: React.FC<SignInScreenProps> = ({
  onSignIn,
  isSigningIn,
  errorMessage,
}) => {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <header className="w-full border-b border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Discipler
          </span>
          <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
            Personal Evangelism &amp; Follow-Up
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 mb-3">
                Intentional Discipleship Workspace
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance] mb-4">
                Turn every evangelism encounter into consistent follow-up.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed mb-8">
                Keep a private, structured record of the people you meet, what you discussed,
                and what needs prayer, a phone call, or a visit next.
              </p>

              <div className="space-y-4 border-t border-slate-100 pt-6">
                <div className="flex items-start gap-3">
                  <Users className="w-4 h-4 text-slate-700 mt-1 shrink-0" />
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Who have I met, and what did we discuss?
                    </h2>
                    <p className="text-sm text-slate-600 mt-0.5">
                      Record encounter notes, spiritual status, priority urgency, and import contact details from Google Contacts.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckSquare className="w-4 h-4 text-slate-700 mt-1 shrink-0" />
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      What should I do today?
                    </h2>
                    <p className="text-sm text-slate-600 mt-0.5">
                      One-time or recurring tasks carry forward automatically until completed, sorted by disciple priority.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Calendar className="w-4 h-4 text-slate-700 mt-1 shrink-0" />
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Google Calendar reminders
                    </h2>
                    <p className="text-sm text-slate-600 mt-0.5">
                      Schedule follow-up events directly to your Google Calendar with customizable reminders.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-8 flex flex-col justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-900 mb-2">
                Sign in with your Google Account
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-6">
                Discipler uses Google Sign-In to keep your records private to your account and connect Google Calendar and Google Contacts with your permission.
              </p>

              <div className="py-2">
                <GoogleSignInButton
                  onClick={onSignIn}
                  disabled={isSigningIn}
                  label={isSigningIn ? 'Signing in...' : 'Sign in with Google'}
                />
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
                >
                  {errorMessage}
                </div>
              )}
            </div>

            <div className="mt-8 pt-6 border-t border-slate-100 flex items-start gap-2.5 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Your people, encounter notes, and follow-up activities remain private to your account. Please record personal information responsibly and respectfully.
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
