export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FBEFF2] border border-[#E8C2CC] shadow-xs dark:bg-[#2B1B22] dark:border-[#E06B88]/40">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="text-[#7C1D35] dark:text-[#E06B88]"
        >
          <path
            d="M3.5 17.5C5.5 16.2 8.2 16.2 12 17.8C15.8 16.2 18.5 16.2 20.5 17.5V7.5C18.5 6.3 15.8 6.3 12 7.8C8.2 6.3 5.5 6.3 3.5 7.5V17.5Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.7"
          />
          <path d="M12 7.8V17.8" stroke="currentColor" strokeWidth="1.4" opacity="0.55" />
          <path
            d="M6.5 11.2L20.5 4.2L14.5 15.2L11.6 11.8L6.5 11.2Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M20.5 4.2L11.6 11.8"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
      {!compact && (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <span className="font-editorial text-xl font-semibold tracking-tight text-[#2A1219] dark:text-[#FBF5EE]">
            StudyPilot
          </span>
          <span className="rounded-md border border-[#E8C2CC] bg-[#FBEFF2] px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#7C1D35] dark:border-[#E06B88]/40 dark:bg-[#E06B88]/15 dark:text-[#E06B88]">
            AI
          </span>
        </div>
      )}
    </div>
  );
}
