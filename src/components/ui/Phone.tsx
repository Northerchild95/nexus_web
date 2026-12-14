import type { ReactNode } from "react";

const SIZES = {
  default: "h-[460px] w-[230px] rounded-[36px] border-[8px] p-4",
  hero: "h-[540px] w-[270px] rounded-[42px] border-[9px] p-4 sm:h-[600px] sm:w-[300px] sm:rounded-[46px] sm:border-[10px] sm:p-5",
} as const;

export default function Phone({ children, size = "default" }: { children: ReactNode; size?: keyof typeof SIZES }) {
  return (
    <div
      aria-hidden="true"
      className={`${SIZES[size]} shrink-0 overflow-hidden border-frame bg-surfaceSoft shadow-lift`}
    >
      {children}
    </div>
  );
}
