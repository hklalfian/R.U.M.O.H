import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 20, ...rest }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    focusable: false,
    ...rest,
  };
}

/** Door: floor / unit count and "masuk" actions. */
export function IconDoor(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 21V5.5L12 3v18" />
      <path d="M12 21h7V9l-7-2.5" />
      <path d="M8.6 12.2h.1" />
    </svg>
  );
}

/** Bed: capacity and bedroom facts. */
export function IconBed(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3 18v-8a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v8" />
      <path d="M3 14h18" />
      <path d="M6 9V6h5v3" />
      <path d="M3 18v2M21 18v2" />
    </svg>
  );
}

/** Key: rent, deposit, and lease dates. */
export function IconKey(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="8" cy="8" r="4" />
      <path d="M11 11l9 9M16 16l2-2M19 19l2-2" />
    </svg>
  );
}

/** Map pin: gampong and location facts. */
export function IconPin(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 21s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12z" />
      <circle cx="12" cy="9" r="2.5" />
    </svg>
  );
}

/** Ruler: room size. */
export function IconRuler(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3 16.5L16.5 3 21 7.5 7.5 21 3 16.5z" />
      <path d="M7 12.5l1.5 1.5M10 9.5l1.5 1.5M13 6.5l1.5 1.5" />
    </svg>
  );
}

/** Shower head: bathroom type. */
export function IconShower(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 20V9a5 5 0 0 1 10 0" />
      <path d="M15 9h5l-2.5 3H15z" />
      <path d="M17 15v2M14 16v2M20 16v2" />
    </svg>
  );
}

/** Home: property type and gampong pages. */
export function IconHome(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3 11.5L12 4l9 7.5" />
      <path d="M5.5 10.5V20h13v-9.5" />
      <path d="M10 20v-5h4v5" />
    </svg>
  );
}

/** Seal: verified owner, Cap Gampong, and freshness. */
export function IconSeal(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3l2.2 1.8 2.8-.3 1 2.6 2.4 1.5-.8 2.7.8 2.7-2.4 1.5-1 2.6-2.8-.3L12 21l-2.2-1.8-2.8.3-1-2.6L3.6 15l.8-2.7-.8-2.7 2.4-1.5 1-2.6 2.8.3L12 3z" />
      <path d="M8.8 12.2l2.2 2.2 4.2-4.4" />
    </svg>
  );
}

/** Message bubble: questions and surveys. */
export function IconMessage(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 5h16v11H9l-5 4V5z" />
      <path d="M8 9h8M8 12h5" />
    </svg>
  );
}

/** WhatsApp glyph (official shape, simplified). */
export function IconWhatsApp(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 20l1.3-4A8 8 0 1 1 8 18.7L4 20z" />
      <path d="M9 8.8c.2 2.7 2.5 5 5.2 5.2.7 0 1.4-.4 1.4-1.1l-1.8-.9-.9.8c-1-.5-1.8-1.3-2.3-2.3l.8-.9-.9-1.8c-.7 0-1.1.7-1.1 1.4z" />
    </svg>
  );
}

/** Warning triangle: stale listing, conflict, and error states. */
export function IconWarning(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 4l9 16H3L12 4z" />
      <path d="M12 10v4M12 17h.01" />
    </svg>
  );
}

/** Check: success feedback and confirmed facts. */
export function IconCheck(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 12.5l4.5 4.5L19 7" />
    </svg>
  );
}

/** Close: dialog dismiss. */
export function IconClose(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

/** Menu: mobile navigation trigger. */
export function IconMenu(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

/** Search: query submission. */
export function IconSearch(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </svg>
  );
}

/** Calendar: stay dates. */
export function IconCalendar(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="4" y="5.5" width="16" height="14" rx="2" />
      <path d="M4 10h16M8 3.5v4M16 3.5v4" />
    </svg>
  );
}

/** Sun: day theme. */
export function IconSun(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8" />
    </svg>
  );
}

/** Moon: night theme. */
export function IconMoon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8.2 8.2 0 1 0 10.5 10.5z" />
    </svg>
  );
}

/** Chevron: expandable detail rows. */
export function IconChevron(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

/** Plus: add unit or entry. */
export function IconPlus(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

/** Trash: remove an owner-managed record. */
export function IconTrash(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  );
}

/** Shield: syariah and privacy facts. */
export function IconShield(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}

/** Copy: share link and brochure. */
export function IconCopy(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </svg>
  );
}

/** External: open public page in a new context. */
export function IconExternal(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M14 4h6v6M20 4l-9 9" />
      <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </svg>
  );
}
