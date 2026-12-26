import type { ReactNode } from "react";

/*
  The two at the fire. Both are drawn facing right, on a sheet of 130 x 150
  with the ground at 140; the one across the fire is turned round by the
  stylesheet. Each is a few sheets laid on one another, so a head can nod or
  an arm reach by itself. Flat colour, one shade and one light, no outlines.
*/
function Sheet({ part, lit, children }: { part: string; lit?: boolean; children: ReactNode }) {
  return (
    <svg viewBox="0 0 130 150" fill="none" strokeLinecap="round" strokeLinejoin="round" className={`camper__sheet camper__${part}`} data-lit={lit ? "" : undefined}>
      {children}
    </svg>
  );
}

const Seat = () => (
  <>
    <path d="M22 122c0-7 5-11 12-11h42c7 0 11 5 11 13s-4 15-11 15H34c-7 0-12-6-12-17z" fill="#3a2130" />
    <path d="M30 139c12 2 34 2 46 0 6-1 10-5 11-11-14 5-46 6-64 1 1 5 3 9 7 10z" fill="#26141f" />
    <ellipse cx="78" cy="125" rx="8.5" ry="13.5" fill="#8a5138" />
    <ellipse cx="78.5" cy="125" rx="5" ry="8.6" stroke="#5e3428" strokeWidth="1.6" />
    <ellipse cx="79" cy="125" rx="1.5" ry="3" fill="#5e3428" />
  </>
);

/* in a hooded cape, warming both hands */
export function Hooded() {
  return (
    <>
      <Sheet part="still">
        <Seat />
        <path d="M60 111 92 106 95 128" stroke="#2c2260" strokeWidth="16" />
        <path d="M66 107 92 102" stroke="#40338a" strokeWidth="7" />
        <path d="M87 126h15v5c7 0 11 3 11 9H88c-2 0-3-1-3-3z" fill="#7a4632" />
        <path d="M85 137h28v3H87c-1 0-2-1-2-3z" fill="#4a2820" />
      </Sheet>
      <Sheet part="body">
        <path d="M58 58C38 66 25 92 20 124c-1 6 3 8 8 9 14 3 34 2 44-3 5-3 7-8 7-14 0-20-2-42-9-58z" fill="#6a48cf" />
        <path d="M58 58C38 66 25 92 20 124c-1 6 3 8 8 9 5 1 11 2 17 1-6-24-2-54 19-75z" fill="#4a2fa0" />
        <path d="M45 134c9 0 21-1 27-4 5-3 7-8 7-14l-1-12c-4 12-15 22-33 30z" fill="#5539b4" />
      </Sheet>
      <Sheet part="arm">
        <path d="M66 82 84 93 108 85" stroke="#4a2fa0" strokeWidth="11" />
        <path d="M106 85.500 114 82" stroke="#e79d74" strokeWidth="8.500" />
        <path d="M63 76 80 90 104 78" stroke="#7d5be0" strokeWidth="12" />
        <path d="M103 78.500 112 74.500" stroke="#ffc49a" strokeWidth="9" />
      </Sheet>
      <Sheet part="head">
        {/* the hood behind, the face in it, its edge in front */}
        <path d="M66 12C44 10 33 26 36 46c2 13 10 21 22 23 12 2 25-2 31-10 3-5 3-10 2-16C88 24 82 13 66 12z" fill="#6a48cf" />
        <path d="M66 12C44 10 33 26 36 46c2 13 10 21 22 23 3 0 6 1 9 0-14-7-20-21-17-36 2-10 8-17 16-21z" fill="#4a2fa0" />
        <path d="M60 41c0-12 8-19 18-18 8 1 12 9 12 19 0 13-6 21-16 21-9 0-14-10-14-22z" fill="#ffc49a" />
        <path d="M60 41c0-12 8-19 18-18-8 5-11 12-10 21 1 8 3 14 7 19-10 1-15-10-15-22z" fill="#ea9f78" />
        <path d="M61 40c-1-12 7-19 17-18 7 1 11 6 12 13-6 1-11-1-14-5-3 5-8 9-15 10z" fill="#3a1f33" />
        <path d="M74.500 45c1.500-2.600 4.500-2.600 6 0" stroke="#3a1f33" strokeWidth="2" className="camper__eye" />
        <path d="M86.500 45c.7-2 2-2.400 3-1.500" stroke="#3a1f33" strokeWidth="2" className="camper__eye" />
        <ellipse cx="76" cy="50.500" rx="3.600" ry="2.200" fill="#ff8a72" opacity=".75" />
        <path d="M81 53.500c1.500 1.700 4 1.700 5.500 0" stroke="#8c3b35" strokeWidth="1.700" />
        <path d="M66 12c16-1 22 9 25 24-4-9-10-13-17-12-9 1-14 9-13 20 1 10 5 17 12 20 6 2 12 0 16-6-2 9-12 14-24 12-3-1-5-1-7-2-8-8-10-20-8-33 1-11 6-20 16-23z" fill="#7d5be0" />
        <circle cx="70" cy="70" r="4" fill="#ffc53d" />
      </Sheet>
      <Sheet part="light" lit>
        <path d="M76 15c8 4 13 12 15 23M91 56c-3 5-8 8-13 9.500" stroke="#ffb45e" strokeWidth="2.600" />
        <path d="M103 124v7c5 0 8 2 9 5" stroke="#ffa552" strokeWidth="2.200" />
      </Sheet>
    </>
  );
}

/* in a woolly hat and a scarf, seeing to a marshmallow */
export function Toaster() {
  return (
    <>
      <Sheet part="still">
        <Seat />
        <path d="M58 112 90 114 104 130" stroke="#1d3350" strokeWidth="15" />
        <path d="M60 110 88 97 92 126" stroke="#2b4a70" strokeWidth="16" />
        <path d="M64 104 86 94" stroke="#3d6590" strokeWidth="6" />
        <path d="M99 127h12v5c6 0 9 3 9 8h-22z" fill="#54304a" />
        <path d="M84 125h15v6c7 0 11 3 11 9H85c-2 0-3-1-3-3z" fill="#744060" />
        <path d="M82 137h28v3H84c-1 0-2-1-2-3z" fill="#432338" />
      </Sheet>
      <Sheet part="body">
        <path d="M54 64c-11 4-18 16-21 34-1 8-1 15 1 19 8 5 32 5 41-1 4-15 5-36-1-50-4-4-13-5-20-2z" fill="#d9506f" />
        <path d="M54 64c-11 4-18 16-21 34-1 8-1 15 1 19 4 2 10 3 17 3-7-18-6-38 6-57z" fill="#a83460" />
        <path d="M35 111c10 5 29 5 41 0l-1 6c-9 5-33 5-41 0z" fill="#8f2a56" />
      </Sheet>
      <Sheet part="head">
        <path d="M44 42c0-15 10-24 24-23 14 0 22 10 22 23 0 15-8 25-22 25S44 57 44 42z" fill="#e8a27a" />
        <path d="M56 42c0-13 5-20 14-23 13 1 20 10 20 23 0 15-8 25-22 25-8-4-12-14-12-25z" fill="#ffc9a0" />
        {/* an ear, hair under the hat, a nose */}
        <path d="M45 38c-3 9-2 17 3 24 4-1 6-4 6-9 4-2 6-7 5-14z" fill="#4a2338" />
        <ellipse cx="58" cy="48" rx="4.200" ry="5" fill="#ffc9a0" />
        <path d="M58 46c1.500.7 1.800 2.600.8 4" stroke="#d98a68" strokeWidth="1.500" />
        <path d="M89 42c4 1 5 5 1 6z" fill="#ffc9a0" />
        <path d="M73 40.500v4M84 40.500v4" stroke="#3a1f33" strokeWidth="3" className="camper__eye" />
        <ellipse cx="71" cy="50.500" rx="3.800" ry="2.300" fill="#ff8a72" opacity=".7" />
        <path d="M76 53.500c2 2.600 6 2.600 8 0z" fill="#8c3b35" stroke="#8c3b35" strokeWidth="1.500" />
        <path d="M44 34C42 16 54 6 68 7c15 0 24 11 23 26-14-4-32-4-47 1z" fill="#ffc53d" />
        <path d="M44 34C42 16 54 6 68 7c-9 5-14 14-14 25z" fill="#e2952c" />
        <path d="M42 33c14-6 36-7 50-1 2 1 2 8 0 8-15-4-34-4-49 1-3 0-3-7-1-8z" fill="#ffd976" />
        <path d="M42 33c4-2 8-3 13-4v10c-4 0-8 1-12 2-3 0-3-7-1-8z" fill="#eaa93a" />
        <circle cx="66" cy="6" r="6" fill="#ffe9b8" />
        {/* the scarf, and its tail */}
        <path d="M49 60c10 7 26 8 35 2 3 3 3 8 0 11-10 6-26 5-36-1-3-4-2-10 1-12z" fill="#38b6a4" />
        <path d="M49 60c3 2 6 3 9 5-1 4-1 8 0 11-4-1-7-2-10-4-3-4-2-10 1-12z" fill="#23867f" />
      </Sheet>
      <Sheet part="tail">
        <path d="M52 68c-7 4-14 5-21 3-1 5 0 9 2 12 9 1 18-2 25-8z" fill="#2c9c90" />
      </Sheet>
      <Sheet part="arm">
        <path d="M100 88 138 97" stroke="#a87448" strokeWidth="2.400" />
        <rect x="131" y="90" width="12" height="10" rx="4" fill="#fff4dd" transform="rotate(13 137 95)" />
        <path d="M134 98.500c3 1.500 6 2 9 1.200" stroke="#e8b06c" strokeWidth="2.400" />
        <path d="M60 80 78 96 98 88" stroke="#ea6a80" strokeWidth="12.500" />
        <circle cx="101" cy="87.500" r="5.600" fill="#ffc9a0" />
      </Sheet>
      <Sheet part="light" lit>
        <path d="M84 13c4 4 6 9 6.500 15M90 52c-1.500 4-3.500 7-6 9.500" stroke="#ffe3ad" strokeWidth="2.200" />
      </Sheet>
    </>
  );
}
