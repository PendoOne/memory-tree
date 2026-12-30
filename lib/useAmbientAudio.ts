"use client";

import { useCallback, useEffect, useRef } from "react";

type AudioGraph = {
  ctx: AudioContext;
  master: GainNode;
  pad: GainNode;
  started: boolean;
};

const PAD_NOTES = [
  { freq: 73.42, gain: 0.055, type: "sine" as OscillatorType }, // D2
  { freq: 110.0, gain: 0.04, type: "sine" as OscillatorType }, // A2
  { freq: 146.83, gain: 0.03, type: "triangle" as OscillatorType }, // D3
  { freq: 185.0, gain: 0.016, type: "sine" as OscillatorType }, // F#3
  { freq: 293.66, gain: 0.008, type: "sine" as OscillatorType }, // D4
];

/**
 * A tiny generative soundscape — no audio files needed.
 * A warm D-major pad hums under the scene, with glassy chimes for interactions.
 * Audio only starts after a user gesture, as browsers require.
 */
export function useAmbientAudio() {
  const graphRef = useRef<AudioGraph | null>(null);
  const enabledRef = useRef(false);

  const build = useCallback((): AudioGraph | null => {
    if (typeof window === "undefined") return null;
    if (graphRef.current) return graphRef.current;
    try {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      const ctx = new Ctor();

      const master = ctx.createGain();
      master.gain.value = 0.0001;
      master.connect(ctx.destination);

      // Gentle stereo-ish warmth using a low-pass filter and slow swell.
      const pad = ctx.createGain();
      pad.gain.value = 0.85;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 760;
      filter.Q.value = 0.4;
      pad.connect(filter);
      filter.connect(master);

      PAD_NOTES.forEach(({ freq, gain, type }, index) => {
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.value = freq;
        osc.detune.value = (index % 2 === 0 ? -1 : 1) * 4;

        const noteGain = ctx.createGain();
        noteGain.gain.value = gain;

        // Slow breathing motion per voice.
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.055 + index * 0.017;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = gain * 0.4;
        lfo.connect(lfoGain);
        lfoGain.connect(noteGain.gain);

        osc.connect(noteGain);
        noteGain.connect(pad);
        osc.start();
        lfo.start();
      });

      const graph: AudioGraph = { ctx, master, pad, started: false };
      graphRef.current = graph;
      return graph;
    } catch {
      return null;
    }
  }, []);

  const start = useCallback(() => {
    const graph = build();
    if (!graph) return;
    enabledRef.current = true;
    if (graph.ctx.state === "suspended") void graph.ctx.resume();
    const now = graph.ctx.currentTime;
    graph.master.gain.cancelScheduledValues(now);
    graph.master.gain.setValueAtTime(
      Math.max(graph.master.gain.value, 0.0001),
      now,
    );
    graph.master.gain.exponentialRampToValueAtTime(0.15, now + 2.8);
    graph.started = true;
  }, [build]);

  const stop = useCallback(() => {
    enabledRef.current = false;
    const graph = graphRef.current;
    if (!graph) return;
    const now = graph.ctx.currentTime;
    graph.master.gain.cancelScheduledValues(now);
    graph.master.gain.setValueAtTime(
      Math.max(graph.master.gain.value, 0.0001),
      now,
    );
    graph.master.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
  }, []);

  /** Play a soft glass-like chime. Frequencies are in Hz. */
  const chime = useCallback(
    (notes: number[] = [587.33, 880], volume = 0.075) => {
      if (!enabledRef.current) return;
      const graph = graphRef.current ?? build();
      if (!graph) return;
      const { ctx, master } = graph;
      if (ctx.state === "suspended") void ctx.resume();
      const now = ctx.currentTime;
      notes.forEach((freq, i) => {
        const startAt = now + i * 0.085;
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = freq;
        const osc2 = ctx.createOscillator();
        osc2.type = "sine";
        osc2.frequency.value = freq * 2.004;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 2.6);
        const gain2 = ctx.createGain();
        gain2.gain.value = 0.22;
        osc.connect(gain);
        osc2.connect(gain2);
        gain2.connect(gain);
        gain.connect(master);
        osc.start(startAt);
        osc2.start(startAt);
        osc.stop(startAt + 2.8);
        osc2.stop(startAt + 2.8);
      });
    },
    [build],
  );

  useEffect(() => {
    return () => {
      const graph = graphRef.current;
      if (graph) void graph.ctx.close().catch(() => undefined);
      graphRef.current = null;
    };
  }, []);

  return { start, stop, chime };
}