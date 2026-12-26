"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { PERSON_NAME } from "@/lib/site";
import { Hooded, Toaster } from "./footer/Campers";
import useNight from "./footer/useNight";

/*
  The footer: a night by the sea.

  Three kinds of thing move in it, and each is done by whoever is best at it.
  The sky, the water and the fire never repeat, so they are drawn live
  (./footer/night.ts), over a still version that is there from the first
  moment. The people, leaves and grass are the illustration, cut into parts so
  each can sway or breathe about its own hinge; only transforms and opacity
  change, so none of it is ever repainted. The light on the two campers and
  the ground follows the fire itself.
*/

/* the two shore drawings, in their own units */
const SHORE = { L: [650, 450], R: [550, 450] } as const;

/** a piece of a shore drawing that moves by itself; `box` is x, y, w, h in it */
function Part({ of, box: [x, y, w, h], className, children, lit }: { of: "L" | "R"; box: [number, number, number, number]; className: string; children: ReactNode; lit?: boolean }) {
  const [W, H] = SHORE[of];
  const pc = (n: number) => `${+(n * 100).toFixed(3)}%`;
  return (
    <svg
      viewBox={`${x} ${y} ${w} ${h}`}
      fill="none"
      className={`seaFooter__part ${className}`}
      style={{ left: pc(x / W), top: pc(y / H), width: pc(w / W) } as CSSProperties}
      data-lit={lit ? "" : undefined}
    >
      {children}
    </svg>
  );
}

const SOCIALS = [
  {
    label: "Behance",
    href: "https://www.behance.net/AAYUSHVISUALS",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden>
        <g transform="scale(0.86) translate(1.95 2.01)">
          <path d="M16.969 16.927a2.561 2.561 0 0 0 1.901.677 2.501 2.501 0 0 0 1.531-.475c.362-.235.636-.584.779-.99h2.585a5.091 5.091 0 0 1-1.9 2.896 5.292 5.292 0 0 1-3.091.88 5.839 5.839 0 0 1-2.284-.433 4.871 4.871 0 0 1-1.723-1.211 5.657 5.657 0 0 1-1.08-1.874 7.057 7.057 0 0 1-.383-2.393c-.005-.8.129-1.595.396-2.349a5.313 5.313 0 0 1 5.088-3.604 4.87 4.87 0 0 1 2.376.563c.661.362 1.231.87 1.668 1.485a6.2 6.2 0 0 1 .943 2.133c.194.821.263 1.666.205 2.508h-7.699c-.063.79.184 1.574.688 2.187ZM6.947 4.084a8.065 8.065 0 0 1 1.928.198 4.29 4.29 0 0 1 1.49.638c.418.303.748.711.958 1.182.241.579.357 1.203.341 1.83a3.506 3.506 0 0 1-.506 1.961 3.726 3.726 0 0 1-1.503 1.287 3.588 3.588 0 0 1 2.027 1.437c.464.747.697 1.615.67 2.494a4.593 4.593 0 0 1-.423 2.032 3.945 3.945 0 0 1-1.163 1.413 5.114 5.114 0 0 1-1.683.807 7.135 7.135 0 0 1-1.928.259H0V4.084h6.947Zm-.235 12.9c.308.004.616-.029.916-.099a2.18 2.18 0 0 0 .766-.332c.228-.158.411-.371.534-.619.142-.317.208-.663.191-1.009a2.08 2.08 0 0 0-.642-1.715 2.618 2.618 0 0 0-1.696-.505h-3.54v4.279h3.471Zm13.635-5.967a2.13 2.13 0 0 0-1.654-.619 2.336 2.336 0 0 0-1.163.259 2.474 2.474 0 0 0-.738.62 2.359 2.359 0 0 0-.396.792c-.074.239-.12.485-.137.734h4.769a3.239 3.239 0 0 0-.679-1.785l-.002-.001Zm-13.813-.648a2.254 2.254 0 0 0 1.423-.433c.399-.355.607-.88.56-1.413a1.916 1.916 0 0 0-.178-.891 1.298 1.298 0 0 0-.495-.533 1.851 1.851 0 0 0-.711-.274 3.966 3.966 0 0 0-.835-.073H3.241v3.631h3.293v-.014ZM21.62 5.122h-5.976v1.527h5.976V5.122Z" />
        </g>
      </svg>
    ),
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/aayush.visuals",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/aayushvz",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
        <rect x="2" y="9" width="4" height="12" />
        <circle cx="4" cy="4" r="2" />
      </svg>
    ),
  },
  {
    label: "GitHub",
    href: "https://github.com/Aayushvz",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
      </svg>
    ),
  },
  {
    label: "Email",
    href: "mailto:aayushvisuals@gmail.com",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
      </svg>
    ),
  },
];

export default function Footer() {
  const root = useRef<HTMLElement>(null);
  useNight(root);
  return (
    <footer ref={root} className="footer siteFooter seaFooter">
      <div className="seaFooter__scene">
        {/* sky and sea, down to the shore */}
        <canvas className="seaFooter__sea" aria-hidden="true" />

        {/* leaves hanging in from the top corners */}
        <div className="seaFooter__fronds seaFooter__fronds--left" aria-hidden="true">
          <svg viewBox="0 0 280 200" fill="none" className="seaFooter__frond">
            <path d="M0 0V190C22 168 45 145 62 114C78 82 84 50 90 0H0Z" fill="#070b14" />
          </svg>
          <svg viewBox="0 0 280 200" fill="none" className="seaFooter__frond">
            <path d="M42 0C48 42 64 84 96 126C122 158 154 178 190 188C148 168 116 126 100 84C90 52 90 20 95 0H42Z" fill="#0a1220" />
          </svg>
          <svg viewBox="0 0 280 200" fill="none" className="seaFooter__frond">
            <path d="M125 0C130 32 146 64 172 96C198 122 230 142 268 152C230 136 198 106 182 74C172 48 172 20 176 0H125Z" fill="#0d1829" />
          </svg>
        </div>
        <div className="seaFooter__fronds seaFooter__fronds--right" aria-hidden="true">
          <svg viewBox="280 0 270 215" fill="none" className="seaFooter__frond">
            <path d="M550 0 V210 C522 184 500 156 484 122 C468 88 464 50 460 0 H550 Z" fill="#050a12" />
          </svg>
          <svg viewBox="280 0 270 215" fill="none" className="seaFooter__frond">
            <path d="M510 0 C504 42 488 84 458 126 C432 160 396 184 354 198 C394 174 430 134 446 92 C456 58 460 26 456 0 H510 Z" fill="#08111e" />
          </svg>
          <svg viewBox="280 0 270 215" fill="none" className="seaFooter__frond">
            <path d="M438 0 C432 32 418 64 392 98 C366 128 332 152 290 166 C330 146 360 114 376 80 C386 52 386 24 382 0 H438 Z" fill="#0c182a" />
          </svg>
        </div>

        {/* the near shore: two friends at their fire */}
        <div className="seaFooter__cliffLeft" aria-hidden="true">
          <svg viewBox="0 0 650 450" fill="none" className="seaFooter__cliffSvg">
            <defs>
              {/* Radial Campfire Glow on Ground & Rocks */}
              <radialGradient id="campfireGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffaa00" stopOpacity="0.55" />
                <stop offset="35%" stopColor="#ff5500" stopOpacity="0.28" />
                <stop offset="70%" stopColor="#b91c1c" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#b91c1c" stopOpacity="0" />
              </radialGradient>

              {/* Glowing Charcoal Coal Bed */}
              <radialGradient id="coalsGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffdd55" />
                <stop offset="40%" stopColor="#ff6600" />
                <stop offset="80%" stopColor="#cc2200" />
                <stop offset="100%" stopColor="#3d0a04" />
              </radialGradient>

              {/* Flame Gradients */}
              <linearGradient id="outerFlameGrad" x1="0.5" y1="1" x2="0.5" y2="0">
                <stop offset="0%" stopColor="#ff3700" />
                <stop offset="60%" stopColor="#ff7700" />
                <stop offset="100%" stopColor="#ffaa00" stopOpacity="0" />
              </linearGradient>

              <linearGradient id="midFlameGrad" x1="0.5" y1="1" x2="0.5" y2="0">
                <stop offset="0%" stopColor="#e11d48" />
                <stop offset="30%" stopColor="#ea580c" />
                <stop offset="70%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#fbbf24" />
              </linearGradient>

              <linearGradient id="goldFlameGrad" x1="0.5" y1="1" x2="0.5" y2="0">
                <stop offset="0%" stopColor="#f97316" />
                <stop offset="50%" stopColor="#fbbf24" />
                <stop offset="100%" stopColor="#fef08a" />
              </linearGradient>

              {/* Soft Core Radial Glow (pure vector, 0 raster filter) */}
              <radialGradient id="coreGlowGrad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                <stop offset="45%" stopColor="#ffea75" stopOpacity="0.75" />
                <stop offset="100%" stopColor="#ffa500" stopOpacity="0" />
              </radialGradient>
            </defs>
            {/* Background Cliff Silhouette */}
            <path
              d="M0 450V210C45 212 90 228 135 245C180 262 215 278 265 290C315 302 365 330 405 360C455 395 520 420 650 450H0Z"
              fill="#080410"
            />
            {/* Midground Rocky Shelf & Shoreline */}
            <path
              d="M0 450V255C40 256 80 270 120 286C160 302 195 318 240 334C290 352 330 374 380 404C430 430 495 444 600 450H0Z"
              fill="#0f091c"
            />
            {/* Foreground Main Camp Plateau */}
            <path
              d="M0 450V305C35 306 70 320 105 335C140 350 180 366 225 380C270 395 310 415 360 436C400 448 440 450 500 450H0Z"
              fill="#180e2b"
            />
            <path d="M0 145C32 150 64 166 90 192C116 218 132 250 136 282C116 250 84 224 48 208C26 198 10 192 0 192V145Z" fill="#08101a" />
          </svg>
          <Part of="L" box={[60, 195, 300, 300]} className="seaFooter__fireGlow" lit>
            <circle cx="210" cy="345" r="145" fill="url(#campfireGlow)" />
          </Part>
          <Part of="L" box={[160, 325, 104, 60]} className="seaFooter__pit">
            {/* Back Stones (in shadow behind fire) */}
            <ellipse cx="180" cy="344" rx="9" ry="6" fill="#1b1226" stroke="#2d1c40" strokeWidth="0.8" />
            <ellipse cx="196" cy="341" rx="10" ry="6" fill="#1e142b" stroke="#332047" strokeWidth="0.8" />
            <ellipse cx="214" cy="340" rx="11" ry="6.5" fill="#20152e" stroke="#382250" strokeWidth="0.8" />
            <ellipse cx="232" cy="341" rx="10" ry="6" fill="#1e142b" stroke="#332047" strokeWidth="0.8" />
            <ellipse cx="246" cy="345" rx="9" ry="6" fill="#1b1226" stroke="#2d1c40" strokeWidth="0.8" />

            {/* Glowing Charcoal Coal Bed */}
            <ellipse cx="212" cy="350" rx="34" ry="14" fill="#2a0c06" />
            <ellipse cx="212" cy="350" rx="26" ry="9" fill="url(#coalsGlow)" />

            {/* Charred Firewood Logs with Bark & Glowing Ember Ends */}
            <g className="seaFooter__logs">
              {/* Log 1 (Left to Right-Back) */}
              <path d="M174 362 C186 352 230 334 246 330 C250 333 248 338 244 340 C228 344 186 363 176 368 Z" fill="#26140b" stroke="#ff5500" strokeWidth="0.5" strokeOpacity="0.4" />
              <ellipse cx="175" cy="365" rx="3" ry="5" fill="#3d2112" transform="rotate(-25 175 365)" />

              {/* Log 2 (Right to Left-Back) */}
              <path d="M248 362 C236 352 192 334 176 330 C172 333 174 338 178 340 C194 344 236 363 246 368 Z" fill="#2e180d" stroke="#ff7700" strokeWidth="0.5" strokeOpacity="0.5" />
              <ellipse cx="247" cy="365" rx="3" ry="5" fill="#442514" transform="rotate(25 247 365)" />

              {/* Log 3 (Center Front) */}
              <path d="M188 358 C202 355 220 355 234 358 C232 363 204 366 188 363 Z" fill="#1a0d06" />
            </g>
          </Part>
          {/* the flame that is there until the live one is */}
          <Part of="L" box={[165, 195, 92, 165]} className="seaFooter__flameStill">
            {/* Outer Fiery Corona / Heat Haze */}
            <path
              d="M211 352 C178 350 162 316 178 280 C190 250 210 205 211 205 C212 205 232 250 244 280 C260 316 244 350 211 352 Z"
              fill="url(#outerFlameGrad)"
              opacity="0.35"
            />

            {/* Outer Crimson / Deep Orange Tongues */}
            <path
              d="M211 348 C182 346 172 320 183 288 C191 264 205 240 210 218 C213 238 217 252 227 266 C237 280 248 300 246 322 C244 340 232 347 211 348 Z"
              fill="url(#midFlameGrad)"
            />

            {/* Leaping Left Flame Curl */}
            <path
              d="M204 342 C186 338 180 318 189 295 C195 280 199 265 200 250 C202 268 206 282 208 300 C210 322 216 338 204 342 Z"
              fill="#ff8800"
              opacity="0.9"
            />

            {/* Leaping Right Flame Curl */}
            <path
              d="M218 342 C234 338 240 318 232 295 C226 278 221 265 220 250 C219 266 216 282 214 300 C212 322 208 338 218 342 Z"
              fill="#ffa500"
              opacity="0.85"
            />

            {/* Core Golden Flame Spire */}
            <path
              d="M211 345 C194 343 190 324 196 302 C202 280 210 250 211 234 C212 250 220 280 226 302 C232 324 228 343 211 345 Z"
              fill="url(#goldFlameGrad)"
            />

            {/* White-Hot Intense Combustion Core */}
            <path
              d="M211 344 C201 343 198 330 203 314 C207 298 211 275 211 262 C211 275 215 298 219 314 C224 330 221 343 211 344 Z"
              fill="#ffffff"
              opacity="0.95"
            />
            <ellipse cx="211" cy="336" rx="8" ry="14" fill="url(#coreGlowGrad)" />
          </Part>
          <canvas className="seaFooter__fire" />
          <Part of="L" box={[155, 340, 114, 45]} className="seaFooter__stones">
            {/* Front Stones (catching bright amber fire rim light) */}
            <ellipse cx="170" cy="354" rx="10" ry="7" fill="#251636" stroke="#ff9d00" strokeWidth="0.9" strokeOpacity="0.6" />
            <ellipse cx="184" cy="364" rx="11" ry="8" fill="#2a193d" stroke="#ffaa00" strokeWidth="1" strokeOpacity="0.75" />
            <ellipse cx="202" cy="371" rx="13" ry="8.5" fill="#2e1b43" stroke="#ffbb22" strokeWidth="1.2" strokeOpacity="0.85" />
            <ellipse cx="222" cy="371" rx="13" ry="8.5" fill="#2e1b43" stroke="#ffbb22" strokeWidth="1.2" strokeOpacity="0.85" />
            <ellipse cx="240" cy="364" rx="11" ry="8" fill="#2a193d" stroke="#ffaa00" strokeWidth="1" strokeOpacity="0.75" />
            <ellipse cx="254" cy="354" rx="10" ry="7" fill="#251636" stroke="#ff9d00" strokeWidth="0.9" strokeOpacity="0.6" />
          </Part>

          <div className="camper camper--left"><Hooded /></div>
          <div className="camper camper--right"><Toaster /></div>

          <Part of="L" box={[236, 345, 24, 24]} className="seaFooter__kettle">
            <g transform="translate(238, 350)">
              <ellipse cx="6" cy="12" rx="7" ry="3" fill="#0d0716" />
              <path d="M0 11 C0 5 3 2 7 2 C11 2 14 5 14 11 Z" fill="#1b1228" stroke="#ff7700" strokeWidth="0.6" strokeOpacity="0.5" />
              {/* Kettle Handle */}
              <path d="M2 3 C2 -2 12 -2 12 3" stroke="#2c1a40" strokeWidth="1.2" fill="none" />
              {/* Spout */}
              <path d="M12 7 L17 4 L16 9 Z" fill="#1b1228" />
            </g>
          </Part>
          <Part of="L" box={[250, 318, 14, 36]} className="seaFooter__steam seaFooter__steam--1">
            <path d="M256 352 C258 347 254 342 257 337 C260 332 256 327 259 321" stroke="#fff" strokeWidth="1.4" strokeOpacity=".5" strokeLinecap="round" />
          </Part>
          <Part of="L" box={[250, 318, 14, 36]} className="seaFooter__steam seaFooter__steam--2">
            <path d="M256 352 C258 347 254 342 257 337 C260 332 256 327 259 321" stroke="#fff" strokeWidth="1.4" strokeOpacity=".5" strokeLinecap="round" />
          </Part>

          <Part of="L" box={[128, 380, 28, 28]} className="seaFooter__grass">
            <path d="M140 405 C141 395 144 388 147 384 M142 405 C145 397 149 392 153 388 M140 405 C138 396 136 390 132 386" stroke="#25173e" strokeWidth="1.2" strokeLinecap="round" />
          </Part>
          <Part of="L" box={[273, 390, 28, 24]} className="seaFooter__grass">
            <path d="M285 412 C286 403 289 397 292 393 M287 412 C290 405 294 401 298 398 M285 412 C283 404 281 399 277 395" stroke="#201335" strokeWidth="1.2" strokeLinecap="round" />
          </Part>
          <Part of="L" box={[190, 406, 28, 32]} className="seaFooter__grass">
            <path d="M195 435 C197 424 202 416 206 410 M197 435 C201 426 207 420 213 416" stroke="#1d0f30" strokeWidth="1.4" strokeLinecap="round" />
          </Part>
        </div>

        {/* the far shore, and its pine */}
        <div className="seaFooter__cliffRight" aria-hidden="true">
          <svg viewBox="0 0 550 450" fill="none" className="seaFooter__cliffSvg">
            <defs>
              <linearGradient id="rightRockGrad1" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#0c1122" />
                <stop offset="100%" stopColor="#050811" />
              </linearGradient>
              <linearGradient id="rightRockGrad2" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#141c33" />
                <stop offset="100%" stopColor="#080c16" />
              </linearGradient>
            </defs>
            {/* Background Distant Cliff Silhouette */}
            <path
              d="M550 450 V205 C505 218 460 236 415 260 C370 284 330 312 285 344 C240 376 185 410 110 440 C80 448 30 450 0 450 H550 Z"
              fill="#05070f"
            />

            {/* Midground Rocky Promontory with Crags */}
            <path
              d="M550 450 V260 C510 272 475 288 438 310 C402 332 368 356 325 384 C282 412 225 436 150 450 H550 Z"
              fill="url(#rightRockGrad1)"
            />

            {/* Foreground Shoreline Boulders */}
            <path
              d="M550 450 V330 C520 338 490 350 455 370 C420 390 380 415 330 438 C300 448 260 450 220 450 H550 Z"
              fill="url(#rightRockGrad2)"
            />
          </svg>
          <Part of="R" box={[270, 192, 180, 150]} className="seaFooter__pine">
            {/* Twisted Trunk */}
            <path
              d="M440 330 C436 300 422 275 398 255 C378 238 350 230 318 226 C342 234 366 248 382 268 C398 288 406 312 414 336 Z"
              fill="#080d1a"
            />
            {/* Branch Split */}
            <path
              d="M398 255 C388 238 368 222 342 216 C362 224 378 238 388 254 Z"
              fill="#070c18"
            />

            {/* Pine Needle Foliage Tufts (Windswept Coastal Pine Pads) */}
            <ellipse cx="316" cy="222" rx="36" ry="12" fill="#091322" />
            <ellipse cx="312" cy="220" rx="28" ry="9" fill="#0d1b30" />
            <ellipse cx="346" cy="212" rx="32" ry="11" fill="#0a1526" />
            <ellipse cx="378" cy="232" rx="38" ry="13" fill="#081220" />
            <ellipse cx="406" cy="252" rx="34" ry="12" fill="#070f1a" />
            <ellipse cx="360" cy="245" rx="30" ry="10" fill="#0b172a" />
          </Part>
          <Part of="R" box={[410, 145, 142, 150]} className="seaFooter__bough">
            <path d="M550 150 C518 156 488 172 462 198 C436 224 422 254 416 290 C436 260 466 234 502 218 C522 208 538 204 550 204 V150 Z" fill="#070e1a" />
          </Part>
          <Part of="R" box={[346, 352, 28, 32]} className="seaFooter__grass">
            <path d="M370 380 C368 370 364 363 358 358 M368 380 C364 372 358 366 352 362" stroke="#0a1424" strokeWidth="1.2" strokeLinecap="round" />
          </Part>
          <Part of="R" box={[454, 316, 30, 32]} className="seaFooter__grass">
            <path d="M480 345 C478 335 474 328 468 322 M478 345 C474 336 468 330 460 326" stroke="#0d182b" strokeWidth="1.2" strokeLinecap="round" />
          </Part>
        </div>

        {/* ==================== CENTER TYPOGRAPHY & BRANDING ==================== */}
        <div className="seaFooter__center">
          <h2 className="seaFooter__title">
            <span className="seaFooter__titleLine1">aayush</span>
            <span className="seaFooter__titleLine2">visuals</span>
          </h2>

          {/* Floating Shotsu emblem */}
          <div className="seaFooter__emblem" aria-hidden>
            <div className="cbMascot seaFooter__shotsu">
              <span className="cbMascot__ears" />
              <span className="cbMascot__body">
                <span className="cbMascot__eye cbMascot__eye--l" />
                <span className="cbMascot__eye cbMascot__eye--r" />
                <span className="cbMascot__shine" />
              </span>
            </div>
          </div>

          {/* Center Social Buttons in Scene */}
          <div className="seaFooter__centerSocials">
            {SOCIALS.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noreferrer"
                className="seaFooter__socialBtn"
                aria-label={s.label.toLowerCase()}
                title={s.label.toLowerCase()}
              >
                {s.icon}
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* The Colophon Dock */}
      <div className="seaFooter__dockWrapper">
        <div className="seaFooter__dock">
          <p className="seaFooter__colophon">
            &copy; {new Date().getFullYear()} {PERSON_NAME.toLowerCase()}. all rights reserved
          </p>
        </div>
      </div>
    </footer>
  );
}
