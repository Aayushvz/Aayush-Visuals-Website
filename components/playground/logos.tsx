/*
  Modern, clear product emblems for the playground cards.
  Designed with 24x24 precision geometry, balanced 1.8px stroke weight,
  and smooth continuous radii for instant recognition at small badge sizes.
*/

export function Logo({ id }: { id: string }) {
  switch (id) {
    case "dpl":
      /* Design Premier League: cricket bat & seam ball */
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          {/* Cricket Bat Handle */}
          <path d="M18.5 2.5l-3 3" strokeWidth="2.2" />
          {/* Bat Blade with rounded shoulder and toe */}
          <path d="M15.5 5.5l-8.5 8.5a2 2 0 0 0 0 2.83l1.17 1.17a2 2 0 0 0 2.83 0l8.5-8.5-4-4z" />
          {/* Cricket Ball with Seam */}
          <circle cx="6.5" cy="7.5" r="3.2" />
          <path d="M4.5 6a3.5 3.5 0 0 1 3 3" strokeWidth="1.2" strokeDasharray="1 1" />
        </svg>
      );

    case "cat":
      /* CAT Operator Assistant: modern heavy machinery excavator */
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          {/* Crawler Track Base */}
          <rect x="2" y="16" width="13" height="5" rx="2.5" />
          <circle cx="5.5" cy="18.5" r="1" fill="currentColor" />
          <circle cx="11.5" cy="18.5" r="1" fill="currentColor" />
          {/* Operator Cab & Body */}
          <path d="M4.5 16V10a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6" />
          <path d="M7.5 10h3v3h-3z" />
          {/* Hydraulic Boom & Bucket */}
          <path d="M12.5 12.5l4-5.5 4.5 3.5" />
          <path d="M21 10.5l.8 3.5-3.5 1.2" />
        </svg>
      );

    case "pond":
      /* Lotus Pond: serene lotus blossom on water ripple */
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          {/* Central Petal */}
          <path d="M12 3.5c-2.2 3.5-2.2 7 0 10.5 2.2-3.5 2.2-7 0-10.5z" />
          {/* Left Petal */}
          <path d="M12 14c-3.8 0-6.8-2.2-7.8-5.8 2.5-.5 5.8 1 7.8 5.8z" />
          {/* Right Petal */}
          <path d="M12 14c3.8 0 6.8-2.2 7.8-5.8-2.5-.5-5.8 1-7.8 5.8z" />
          {/* Water Ripples */}
          <path d="M3 18.5c2.5 1 5.5 1 8 0s5.5-1 8 0" />
          <path d="M6 21.5c2 .7 4 .7 6 0s4-.7 6 0" strokeOpacity="0.6" />
        </svg>
      );

    case "invoice":
      /* Invoice Generator: modern receipt with currency emblem */
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          {/* Scalloped Receipt Body */}
          <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
          {/* Currency Symbol */}
          <path d="M15.5 8h-4.5a2 2 0 1 0 0 4h2a2 2 0 1 1 0 4H8" />
          <path d="M12 6v12" />
        </svg>
      );

    case "contract":
      /* Contract Generator Tool: agreement document with clauses and signature line */
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          {/* Document Sheet */}
          <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
          <polyline points="14 2 14 8 20 8" />
          {/* Clauses */}
          <line x1="8" y1="12" x2="16" y2="12" />
          {/* Signature flourish */}
          <path d="M8 16.5c1.5 0 2.5-.8 4-.8s2.5.8 4 .8" />
        </svg>
      );

    default:
      return null;
  }
}
