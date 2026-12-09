import { CheckCircle2, Loader2, Moon, ShieldCheck, Sun, Sunrise, Sparkles } from 'lucide-react';
import { AvailabilitySettings, EnergyProfile } from '../types';
import { DAY_FULL_NAMES } from '../utils/planner';

interface AvailabilityViewProps {
  availability: AvailabilitySettings;
  aiGenerating?: boolean;
  onUpdateAvailability: (next: AvailabilitySettings) => void;
  onApplyToSchedule: () => void;
}

const ENERGY_PROFILES: Array<{
  id: EnergyProfile;
  label: string;
  window: string;
  desc: string;
  icon: typeof Sunrise;
}> = [
  {
    id: 'morning',
    label: 'Morning Bird',
    window: '06:00 AM – 11:00 AM',
    desc: 'Maps heavy Calculus, Physics, and C Pointers to crisp early morning slots.',
    icon: Sunrise,
  },
  {
    id: 'afternoon',
    label: 'Afternoon Grinder',
    window: '01:00 PM – 06:00 PM',
    desc: 'Schedules complex numerical problem sets after morning classes wrap up.',
    icon: Sun,
  },
  {
    id: 'night',
    label: 'Night Owl',
    window: '08:00 PM – 01:00 AM',
    desc: 'Reserves quiet late-evening deep work blocks for coding labs and derivations.',
    icon: Moon,
  },
];

export function AvailabilityView({
  availability,
  aiGenerating = false,
  onUpdateAvailability,
  onApplyToSchedule,
}: AvailabilityViewProps) {
  const totalWeeklyHours = Object.values(availability.dailyHours).reduce(
    (sum, h) => sum + h,
    0
  );

  const setDayHours = (dayIdx: number, hours: number) => {
    const clamped = Math.min(10, Math.max(1, hours));
    onUpdateAvailability({
      ...availability,
      dailyHours: {
        ...availability.dailyHours,
        [dayIdx]: clamped,
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="sp-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
            Availability & Study Preferences
          </h1>
          <p className="mt-1 text-sm text-[#664851] dark:text-[#C4AAB2]">
            Set realistic daily hour caps, peak cognitive windows, and burnout guardrails.
          </p>
        </div>

        <button
          type="button"
          disabled={aiGenerating}
          onClick={onApplyToSchedule}
          className="inline-flex items-center gap-2 rounded-xl bg-[#7C1D35] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#641529] dark:bg-[#E06B88] dark:text-[#160D11] dark:hover:bg-[#EA849D] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
        >
          {aiGenerating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          <span>{aiGenerating ? 'Generating AI Plan...' : 'Sync & AI Optimize Plan'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 sp-card p-6">
          <div className="flex items-center justify-between pb-4 border-b border-[#E6D4CB] dark:border-[#3E262F]">
            <div>
              <h2 className="text-base font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
                Weekly Hour Budget
              </h2>
              <p className="text-xs text-[#664851] dark:text-[#C4AAB2]">
                Free study hours outside college lectures & labs
              </p>
            </div>
            <span className="rounded-full border border-[#E8C2CC] bg-[#FBEFF2] px-3 py-1 text-xs font-semibold font-mono-tabular text-[#7C1D35] dark:border-[#E06B88]/35 dark:bg-[#E06B88]/15 dark:text-[#E06B88]">
              {totalWeeklyHours} hrs / week
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {[0, 1, 2, 3, 4, 5, 6].map((dayIdx) => {
              const hrs = availability.dailyHours[dayIdx] ?? 3;
              return (
                <div
                  key={dayIdx}
                  className="flex items-center justify-between gap-4 rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-4 py-3 dark:border-[#3E262F] dark:bg-[#160D11]"
                >
                  <span className="w-24 text-sm font-medium text-[#2A1219] dark:text-[#FBF5EE]">
                    {DAY_FULL_NAMES[dayIdx]}
                  </span>

                  <input
                    type="range"
                    min={1}
                    max={10}
                    step={1}
                    value={hrs}
                    onChange={(e) => setDayHours(dayIdx, Number(e.target.value))}
                    aria-label={`${DAY_FULL_NAMES[dayIdx]} study hours`}
                    className="flex-1 accent-[#7C1D35] dark:accent-[#E06B88] cursor-pointer"
                  />

                  <span className="w-16 text-right font-mono-tabular text-sm font-semibold text-[#7C1D35] dark:text-[#E06B88]">
                    {hrs}h / day
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="sp-card p-6">
            <h2 className="text-base font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
              Peak Energy Window
            </h2>
            <p className="mt-1 text-xs text-[#664851] dark:text-[#C4AAB2]">
              Hard subjects (MAT101, PHY101) are automatically placed in your peak focus zone.
            </p>

            <div className="mt-4 space-y-3">
              {ENERGY_PROFILES.map((profile) => {
                const Icon = profile.icon;
                const active = availability.peakEnergy === profile.id;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() =>
                      onUpdateAvailability({ ...availability, peakEnergy: profile.id })
                    }
                    className={`w-full text-left flex items-start gap-3.5 rounded-xl border p-4 transition-colors cursor-pointer ${
                      active
                        ? 'border-[#7C1D35] bg-[#FBEFF2]/70 dark:border-[#E06B88] dark:bg-[#E06B88]/10'
                        : 'border-[#E6D4CB] bg-[#FAF5EE] hover:border-[#7C1D35]/50 dark:border-[#3E262F] dark:bg-[#160D11] dark:hover:border-[#E06B88]/50'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                        active
                          ? 'border-[#E8C2CC] bg-[#FBEFF2] text-[#7C1D35] dark:border-[#E06B88]/50 dark:bg-[#E06B88]/20 dark:text-[#E06B88]'
                          : 'border-[#E6D4CB] bg-[#FFFDF9] text-[#664851] dark:border-[#3E262F] dark:bg-[#211419] dark:text-[#C4AAB2]'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
                          {profile.label}
                        </span>
                        <span className="font-mono-tabular text-xs font-medium text-[#7C1D35] dark:text-[#E06B88]">
                          {profile.window}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#664851] dark:text-[#C4AAB2] leading-relaxed">
                        {profile.desc}
                      </p>
                    </div>
                    {active && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#7C1D35] dark:text-[#E06B88] mt-1" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sp-card p-6 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#C8E6D3] bg-[#EBF5EE] text-[#2F6B4B] dark:border-[#4ADE80]/30 dark:bg-[#4ADE80]/15 dark:text-[#4ADE80]">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
                    Burnout Guardrail
                  </h2>
                  <p className="text-xs text-[#664851] dark:text-[#C4AAB2]">
                    Caps continuous focus blocks & enforces recovery breaks
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={availability.burnoutGuardrail}
                onClick={() =>
                  onUpdateAvailability({
                    ...availability,
                    burnoutGuardrail: !availability.burnoutGuardrail,
                  })
                }
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border transition-colors cursor-pointer ${
                  availability.burnoutGuardrail
                    ? 'border-[#7C1D35] bg-[#7C1D35] dark:border-[#E06B88] dark:bg-[#E06B88]'
                    : 'border-[#D5BEC2] bg-[#FAF5EE] dark:border-[#3E262F] dark:bg-[#160D11]'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full transition-transform ${
                    availability.burnoutGuardrail
                      ? 'translate-x-5 bg-white dark:bg-[#160D11]'
                      : 'translate-x-0.5 bg-[#664851] dark:bg-[#C4AAB2]'
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#664851] dark:text-[#C4AAB2] mb-2">
                  Max Continuous Session
                </label>
                <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] p-1 dark:border-[#3E262F] dark:bg-[#160D11]">
                  {([25, 45, 60] as const).map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() =>
                        onUpdateAvailability({ ...availability, maxSessionMinutes: mins })
                      }
                      className={`rounded-lg py-1.5 text-xs font-mono-tabular font-medium transition-colors cursor-pointer ${
                        availability.maxSessionMinutes === mins
                          ? 'bg-[#7C1D35] text-white font-semibold dark:bg-[#E06B88] dark:text-[#160D11]'
                          : 'text-[#664851] hover:text-[#2A1219] dark:text-[#C4AAB2] dark:hover:text-[#FBF5EE]'
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#664851] dark:text-[#C4AAB2] mb-2">
                  Mandatory Break Duration
                </label>
                <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] p-1 dark:border-[#3E262F] dark:bg-[#160D11]">
                  {([5, 10, 15] as const).map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() =>
                        onUpdateAvailability({ ...availability, breakMinutes: mins })
                      }
                      className={`rounded-lg py-1.5 text-xs font-mono-tabular font-medium transition-colors cursor-pointer ${
                        availability.breakMinutes === mins
                          ? 'bg-[#7C1D35] text-white font-semibold dark:bg-[#E06B88] dark:text-[#160D11]'
                          : 'text-[#664851] hover:text-[#2A1219] dark:text-[#C4AAB2] dark:hover:text-[#FBF5EE]'
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
