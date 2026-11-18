import { cn } from "@/lib/utils";

type TrazoProps = {
  className?: string;
};

/**
 * Trazo de pincel bermellón: el único gesto decorativo del mundo visual.
 * Va solo en la marca y en los estados vacíos, nunca en pantallas de trabajo.
 */
export function Trazo({ className }: TrazoProps) {
  return (
    <svg
      viewBox="0 0 240 22"
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="none"
      className={cn("h-3 w-28 text-marca", className)}
    >
      <path
        fill="currentColor"
        d="M3 12.4c9-3.6 21-6.1 36-7.2 19-1.5 38-1.1 57-.2 22 1 43 1.2 64 .4 20-.8 38-2.6 56-3.1 7-.2 13 .4 19 1.9 2.6.7 3.6 2.3 2.4 4.3-1.4 2.2-4.6 3.4-8.3 3.9-11 1.5-23 1.3-35 1.9-23 1.1-46 3.2-69 4.1-21 .8-42 .3-63 .9-17 .5-34 2.4-51 2.6-4.7 0-8.7-.7-10.3-2.6-1.4-1.7-.6-3.7 2.2-6.9Zm23 4.2c6-.6 12-.9 18-1.6-6 0-12 .4-18 1.6Zm150-9.3c8 .1 16-.3 24-.9-8-.2-16 .2-24 .9Z"
      />
    </svg>
  );
}
