"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MUSIC_ARCHIVE, type MusicTrack } from "@/data/curiosity-stack";
import type { TrackInfo } from "@/lib/covers/providers";

/*
  Everything a record player does, without how it looks: finding the
  preview, playing it, moving between records. The phone's sheet and the
  desktop's deck both sit on this.

  Each record streams Apple's official 30-second preview (looked up by
  /api/track, played straight from Apple's CDN).
*/

export const tracks = MUSIC_ARCHIVE.currentRotation;

const askFor = (t: MusicTrack) => (t.appleId ? `id=${t.appleId}` : `q=${encodeURIComponent(`${t.artist} ${t.title}`)}`);

/* one lookup per song per page load */
const infoCache = new Map<string, TrackInfo | null>();

function useTrackInfo(track: MusicTrack) {
  const key = askFor(track);
  const [info, setInfo] = useState<TrackInfo | null | undefined>(() => infoCache.get(key));

  useEffect(() => {
    if (infoCache.has(key)) {
      setInfo(infoCache.get(key));
      return;
    }
    setInfo(undefined);
    const ac = new AbortController();
    fetch(`/api/track?${key}`, { signal: ac.signal })
      .then((r) => {
        /* a failed request is not an answer — do not cache it */
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then((b: { track: TrackInfo | null }) => {
        infoCache.set(key, b.track ?? null);
        setInfo(b.track ?? null);
      })
      .catch((e: Error) => {
        /* offline or a server error: show the drawn sleeve, not a spinner */
        if (e.name !== "AbortError") setInfo(null);
      });
    return () => ac.abort();
  }, [key]);

  return info;
}

/* prefetch sleeves for the crate so flicking through it is instant */
function useCrateArt() {
  const [art, setArt] = useState<Record<string, string | null>>({});
  useEffect(() => {
    let live = true;
    tracks.forEach((t) => {
      const key = askFor(t);
      const done = (i: TrackInfo | null | undefined) =>
        live && setArt((a) => ({ ...a, [t.id]: i?.art ?? null }));
      if (infoCache.has(key)) return done(infoCache.get(key));
      fetch(`/api/track?${key}`)
        .then((r) => {
        /* a failed request is not an answer — do not cache it */
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
        .then((b: { track: TrackInfo | null }) => {
          infoCache.set(key, b.track ?? null);
          done(b.track);
        })
        .catch(() => {});
    });
    return () => {
      live = false;
    };
  }, []);
  return art;
}

export const fmt = (s: number) => {
  if (!Number.isFinite(s) || s < 0) s = 0;
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};

/** @param stage the desktop scene: the page still scrolls behind it */
export function useDeck(stage = false) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(30);
  const [volume, setVolume] = useState(0.8);

  const track = tracks[index];
  const info = useTrackInfo(track);
  const crateArt = useCrateArt();

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const crateRef = useRef<HTMLDivElement | null>(null);
  const wantPlay = useRef(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  /* on the stage the page still scrolls: a record playing in a room you
     have scrolled away from should stop, not keep going unseen */
  useEffect(() => {
    if (!stage) return;
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.intersectionRatio < 0.15 && audioRef.current && !audioRef.current.paused) {
          wantPlay.current = false;
          audioRef.current.pause();
        }
      },
      { threshold: [0, 0.15] }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [stage]);

  /* one audio element for the life of the overlay */
  useEffect(() => {
    const a = new Audio();
    a.crossOrigin = "anonymous";
    a.preload = "auto";
    audioRef.current = a;
    const onTime = () => setTime(a.currentTime);
    const onMeta = () => setDuration(a.duration || 30);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("loadedmetadata", onMeta);
    a.addEventListener("play", onPlay);
    a.addEventListener("pause", onPause);
    return () => {
      a.pause();
      a.removeAttribute("src");
      a.load();
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("loadedmetadata", onMeta);
      a.removeEventListener("play", onPlay);
      a.removeEventListener("pause", onPause);
      ctxRef.current?.close().catch(() => {});
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  /* when the record changes, load its preview; keep playing if we were */
  useEffect(() => {
    const a = audioRef.current;
    if (!a || info === undefined) return;
    setTime(0);
    if (!info?.preview) {
      a.pause();
      a.removeAttribute("src");
      return;
    }
    if (a.src !== info.preview) {
      a.src = info.preview;
      a.load();
    }
    if (wantPlay.current) a.play().catch(() => setPlaying(false));
  }, [info]);

  const go = useCallback((dir: 1 | -1) => {
    setIndex((i) => (i + dir + tracks.length) % tracks.length);
  }, []);

  /* end of a preview drops the needle on the next record */
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onEnd = () => {
      wantPlay.current = true;
      go(1);
    };
    a.addEventListener("ended", onEnd);
    return () => a.removeEventListener("ended", onEnd);
  }, [go]);

  /* keep the active sleeve in view in the crate */
  useEffect(() => {
    /* horizontal only — scrollIntoView would also jerk the sheet vertically */
    const row = crateRef.current;
    const el = row?.querySelector<HTMLElement>(`[data-i="${index}"]`);
    if (row && el) {
      row.scrollTo({
        left: el.offsetLeft - (row.clientWidth - el.clientWidth) / 2,
        behavior: "smooth",
      });
    }
  }, [index]);

  const ensureGraph = () => {
    const a = audioRef.current;
    if (!a || ctxRef.current) return;
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const src = ctx.createMediaElementSource(a);
      const an = ctx.createAnalyser();
      an.fftSize = 128;
      an.smoothingTimeConstant = 0.78;
      src.connect(an);
      an.connect(ctx.destination);
      ctxRef.current = ctx;
      analyserRef.current = an;
    } catch {
      /* no Web Audio — the record still plays, the meter idles */
    }
  };

  const toggle = () => {
    const a = audioRef.current;
    if (!a || !info?.preview) return;
    if (a.paused) {
      ensureGraph();
      ctxRef.current?.resume().catch(() => {});
      wantPlay.current = true;
      a.play().catch(() => setPlaying(false));
    } else {
      wantPlay.current = false;
      a.pause();
    }
  };

  const pick = (i: number) => {
    if (i === index) return toggle();
    wantPlay.current = playing || wantPlay.current;
    setIndex(i);
  };

  const loading = info === undefined;
  const noPreview = info === null || (info && !info.preview);
  const art = info?.art ?? null;
  const spotify = `https://open.spotify.com/search/${encodeURIComponent(`${track.artist} ${track.title}`)}`;

  const seek = (t: number) => {
    const a = audioRef.current;
    if (a) a.currentTime = t;
  };

  return {
    index, track, info, crateArt, playing, time, duration, volume, setVolume,
    go, toggle, pick, seek, loading, noPreview, art, spotify,
    rootRef, crateRef, analyserRef,
  };
}
