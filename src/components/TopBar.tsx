import { Home, LogIn, LogOut, Pencil } from 'lucide-react';
import type { AppScreen, StepNumber, UserAccount, WritingLevel } from '../types.ts';

interface TopBarProps {
  screen: AppScreen;
  step: StepNumber;
  level: WritingLevel;
  user: UserAccount | null;
  onGoHome: () => void;
  onNavigateScreen: (screen: AppScreen) => void;
  onOpenLogin: () => void;
  onLogout: () => void;
}

const STEP_LABELS: { num: Exclude<StepNumber, 0>; label: string }[] = [
  { num: 1, label: 'Plan' },
  { num: 2, label: 'Draft' },
  { num: 3, label: 'Hint' },
  { num: 4, label: 'Rewrite' },
  { num: 5, label: 'Finish' },
];

export function TopBar({
  screen,
  step,
  level,
  user,
  onGoHome,
  onNavigateScreen,
  onOpenLogin,
  onLogout,
}: TopBarProps) {
  const isInSteps = screen === 'workspace' && step > 0;

  return (
    <header className="sticky top-0 z-30 bg-[#F6F0E8]/95 backdrop-blur-sm border-b border-[#D8CCBD]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Home / Brand wordmark */}
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2 text-lg font-bold tracking-tight text-[#2B211A] hover:text-[#1D5B79] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D5B79] rounded-md px-1 py-1"
          aria-label="Go to Write on! home"
        >
          {isInSteps ? (
            <Home className="w-4 h-4 text-[#6B5B4E]" aria-hidden="true" />
          ) : (
            <Pencil className="w-4 h-4 text-[#1D5B79]" aria-hidden="true" />
          )}
          <span>Write on!</span>
        </button>

        {/* Zone 2: Step Bar (during Steps 1-5) OR Primary Navigation Links */}
        {isInSteps ? (
          <div className="flex items-center gap-4 sm:gap-6 min-w-0 overflow-x-auto">
            <nav aria-label="Writing steps" className="flex items-center gap-1 sm:gap-2 shrink-0">
              {STEP_LABELS.map((item, idx) => {
                const isCurrent = step === item.num;
                const isCompleted = step > item.num;
                return (
                  <div key={item.num} className="flex items-center gap-1 sm:gap-2">
                    <span
                      aria-current={isCurrent ? 'step' : undefined}
                      className={`text-xs sm:text-sm whitespace-nowrap shrink-0 transition-colors ${
                        isCurrent
                          ? 'font-semibold text-[#1D5B79] underline underline-offset-4 decoration-2 decoration-[#1D5B79]'
                          : isCompleted
                            ? 'font-medium text-[#4A3B30]'
                            : 'text-[#9A897A]'
                      }`}
                    >
                      <span className="font-mono tabular-nums mr-1">{item.num}.</span>
                      <span className="hidden sm:inline">{item.label}</span>
                    </span>
                    {idx < STEP_LABELS.length - 1 && (
                      <span className="text-[#C7B8A6] text-xs select-none" aria-hidden="true">
                        /
                      </span>
                    )}
                  </div>
                );
              })}
            </nav>
            <span className="hidden md:inline text-[#C7B8A6]" aria-hidden="true">
              ·
            </span>
            <span className="text-xs sm:text-sm font-medium text-[#4A3B30] font-mono tabular-nums whitespace-nowrap shrink-0">
              Level {level}
            </span>
          </div>
        ) : (
          <nav aria-label="Main navigation" className="flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => onNavigateScreen('workspace')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D5B79] rounded ${
                screen === 'workspace'
                  ? 'text-[#2B211A] underline underline-offset-4 decoration-2 decoration-[#1D5B79]'
                  : 'text-[#6B5B4E] hover:text-[#2B211A]'
              }`}
            >
              Write
            </button>
            <button
              type="button"
              onClick={() => onNavigateScreen('records')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D5B79] rounded ${
                screen === 'records'
                  ? 'text-[#2B211A] underline underline-offset-4 decoration-2 decoration-[#1D5B79]'
                  : 'text-[#6B5B4E] hover:text-[#2B211A]'
              }`}
            >
              My Records
            </button>
            {user?.isTeacher && (
              <button
                type="button"
                onClick={() => onNavigateScreen('teacher')}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D5B79] rounded ${
                  screen === 'teacher'
                    ? 'text-[#2B211A] underline underline-offset-4 decoration-2 decoration-[#1D5B79]'
                    : 'text-[#6B5B4E] hover:text-[#2B211A]'
                }`}
              >
                Teacher View
              </button>
            )}
          </nav>
        )}

        {/* Zone 3: Single Primary Account Action */}
        <div className="flex items-center shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onLogout}
              title={`Signed in as ${user.email}. Click to sign out.`}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#3D3027] bg-[#E8DDD0] hover:bg-[#DDD0BF] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D5B79]"
            >
              <span className="max-w-[110px] sm:max-w-[150px] truncate">{user.name}</span>
              <LogOut className="w-3.5 h-3.5 text-[#6B5B4E] shrink-0" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-[#FAF6F0] bg-[#1D5B79] hover:bg-[#16475F] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D5B79]"
            >
              <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Log in with Google</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
