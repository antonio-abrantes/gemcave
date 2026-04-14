/**
 * SoundManager - GemCave Audio System
 * Uses Web Audio API for procedural 8-bit SFX and Howler.js for music management.
 * All SFX are generated programmatically — no external audio files required.
 */

import { Howler } from 'howler'

// ─────────────────────────────────────────
//  Web Audio helpers for 8-bit SFX
// ─────────────────────────────────────────

function getAudioContext(): AudioContext | null {
  try {
    // @ts-expect-error – webkit prefix
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    if (!(window as any).__gemcave_ac) {
      (window as any).__gemcave_ac = new AC()
    }
    return (window as any).__gemcave_ac as AudioContext
  } catch {
    return null
  }
}

/** Resume AudioContext if suspended (browsers require user gesture) */
function ensureAudioContext(): AudioContext | null {
  const ac = getAudioContext()
  if (ac && ac.state === 'suspended') {
    ac.resume().catch(() => {})
  }
  return ac
}

interface NoteEnvelope {
  attack?: number
  sustain?: number
  release?: number
  volume?: number
}

interface OscNote {
  freq: number
  dur: number
  type?: OscillatorType
  env?: NoteEnvelope
  detune?: number
}

/** Play a sequence of oscillator notes (8-bit style) */
function playNotes(notes: OscNote[], delayStart = 0) {
  const ac = ensureAudioContext()
  if (!ac) return

  let t = ac.currentTime + delayStart
  for (const note of notes) {
    const osc = ac.createOscillator()
    const gain = ac.createGain()

    osc.connect(gain)
    gain.connect(ac.destination)

    osc.type = note.type ?? 'square'
    osc.frequency.setValueAtTime(note.freq, t)
    if (note.detune) osc.detune.setValueAtTime(note.detune, t)

    const vol = (note.env?.volume ?? 0.18)
    const atk = note.env?.attack ?? 0.005
    const sus = note.env?.sustain ?? note.dur * 0.6
    const rel = note.env?.release ?? note.dur * 0.4

    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(vol, t + atk)
    gain.gain.setValueAtTime(vol, t + atk + sus)
    gain.gain.linearRampToValueAtTime(0, t + atk + sus + rel)

    osc.start(t)
    osc.stop(t + note.dur + 0.01)

    t += note.dur
  }
}

/** Play noise burst (for explosions, rock falls) */
function playNoise(
  duration: number,
  filterFreq: number,
  volume: number,
  delayStart = 0
) {
  const ac = ensureAudioContext()
  if (!ac) return

  const bufferSize = Math.ceil(ac.sampleRate * duration)
  const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1)
  }

  const source = ac.createBufferSource()
  source.buffer = buffer

  const filter = ac.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = filterFreq

  const gain = ac.createGain()
  const t = ac.currentTime + delayStart
  gain.gain.setValueAtTime(volume, t)
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration)

  source.connect(filter)
  filter.connect(gain)
  gain.connect(ac.destination)

  source.start(t)
  source.stop(t + duration)
}

// ─────────────────────────────────────────
//  Music generation — chiptune loops via AudioContext
// ─────────────────────────────────────────

const NOTE_FREQ: Record<string, number> = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
  Bb3: 233.08, Bb4: 466.16, F3s: 185.0, G3s: 207.65, C4s: 277.18, D4s: 311.13,
  A3s: 233.08, G4s: 415.3,
  REST: 0,
}

type MusicTrack = 'menu' | 'game' | 'gameOver' | 'levelComplete' | 'none'

interface ScheduledNode {
  osc?: OscillatorNode
  source?: AudioBufferSourceNode
  gain: GainNode
  stopAt: number
}

class ChiptunePlayer {
  private ac: AudioContext | null = null
  private scheduled: ScheduledNode[] = []
  private loopTimeout: ReturnType<typeof setTimeout> | null = null
  private currentTrack: MusicTrack = 'none'
  private volume = 0.175 // half of previous 0.35 — low and discrete
  private stopped = false

  private getMasterVol(): number {
    // Sync with global music volume setting
    return this.volume * (SoundManager.getMusicVolume())
  }

  play(track: MusicTrack) {
    if (this.currentTrack === track) return
    this.stop()
    this.currentTrack = track
    this.stopped = false
    this.scheduleTrack()
  }

  stop() {
    this.stopped = true
    this.currentTrack = 'none'
    if (this.loopTimeout) {
      clearTimeout(this.loopTimeout)
      this.loopTimeout = null
    }
    this.cancelAll()
  }

  setVolume(v: number) {
    this.volume = v
  }

  private cancelAll() {
    const now = this.ac?.currentTime ?? 0
    for (const node of this.scheduled) {
      try {
        node.gain.gain.cancelScheduledValues(now)
        node.gain.gain.setValueAtTime(0, now)
        node.osc?.stop(now)
        node.source?.stop(now)
      } catch { /* ignore */ }
    }
    this.scheduled = []
  }

  private scheduleTrack() {
    this.ac = ensureAudioContext()
    if (!this.ac || this.stopped) return

    switch (this.currentTrack) {
      case 'menu': this.playMenuTheme(); break
      case 'game': this.playGameTheme(); break
      case 'gameOver': this.playGameOverTheme(); break
      case 'levelComplete': this.playVictoryTheme(); break
      default: break
    }
  }

  // ── MENU THEME — Upbeat adventure fanfare, loop 8s ──
  private playMenuTheme() {
    const vol = this.getMasterVol()
    const bpm = 140
    const beat = 60 / bpm

    // Melody line (square wave)
    const melody: Array<[string, number]> = [
      ['E5', 0.5], ['D5', 0.5], ['C5', 0.5], ['D5', 0.5],
      ['E5', 0.5], ['E5', 0.5], ['E5', 1.0],
      ['D5', 0.5], ['D5', 0.5], ['D5', 1.0],
      ['E5', 0.5], ['G5', 0.5], ['G5', 1.0],
      ['E5', 0.5], ['D5', 0.5], ['C5', 0.5], ['D5', 0.5],
      ['E5', 0.5], ['E5', 0.5], ['E5', 0.5], ['E5', 0.5],
      ['D5', 0.5], ['D5', 0.5], ['E5', 0.5], ['D5', 0.5],
      ['C5', 2.0],
    ]

    // Bass line (triangle wave)
    const bass: Array<[string, number]> = [
      ['C3', 1.0], ['G3', 1.0], ['A3', 1.0], ['E3', 1.0],
      ['C3', 1.0], ['G3', 1.0], ['F3', 1.0], ['G3', 1.0],
      ['C3', 1.0], ['G3', 1.0], ['A3', 1.0], ['E3', 1.0],
      ['C3', 1.0], ['F3', 1.0], ['G3', 1.0], ['C3', 1.0],
    ]

    const loopDur = this.scheduleSequence(melody, 'square', vol * 0.5, beat, 0)
    this.scheduleSequence(bass, 'triangle', vol * 0.3, beat, 0)
    this.scheduleArpeggio(['C4', 'E4', 'G4', 'C5'], beat * 0.25, vol * 0.15, loopDur)

    if (!this.stopped) {
      this.loopTimeout = setTimeout(() => {
        this.cancelAll()
        if (!this.stopped && this.currentTrack === 'menu') {
          this.playMenuTheme()
        }
      }, loopDur * 1000 - 80)
    }
  }

  // ── GAME THEME — Tense, mysterious cave adventure, loop ~10s ──
  private playGameTheme() {
    const ac = this.ac!
    if (!ac) return
    const vol = this.getMasterVol()
    const bpm = 120
    const beat = 60 / bpm

    const melody: Array<[string, number]> = [
      ['A4', 0.5], ['G4', 0.25], ['A4', 0.25], ['C5', 0.5], ['REST', 0.5],
      ['G4', 0.5], ['F4', 0.25], ['G4', 0.25], ['A4', 1.0],
      ['E4', 0.5], ['F4', 0.25], ['G4', 0.25], ['A4', 0.5], ['REST', 0.5],
      ['D4', 0.5], ['E4', 0.25], ['F4', 0.25], ['E4', 1.0],
      ['A4', 0.5], ['G4', 0.25], ['F4', 0.25], ['E4', 0.5], ['D4', 0.5],
      ['C4', 0.5], ['D4', 0.25], ['E4', 0.25], ['F4', 1.0],
      ['G4', 0.5], ['F4', 0.5], ['E4', 0.5], ['D4', 0.5],
      ['A3', 2.0],
    ]

    const bass: Array<[string, number]> = [
      ['A3', 1.0], ['C4', 1.0], ['G3', 1.0], ['A3', 1.0],
      ['F3', 1.0], ['A3', 1.0], ['E3', 1.0], ['G3', 1.0],
      ['A3', 1.0], ['C4', 1.0], ['G3', 1.0], ['A3', 1.0],
      ['D3', 1.0], ['F3', 1.0], ['E3', 1.0], ['A3', 1.0],
    ]

    const loopDur = this.scheduleSequence(melody, 'square', vol * 0.4, beat, 0)
    this.scheduleSequence(bass, 'triangle', vol * 0.25, beat, 0)
    // Pulse arpeggio for atmosphere
    this.scheduleArpeggio(['A3', 'E4', 'A4', 'E4'], beat * 0.5, vol * 0.1, loopDur)

    if (!this.stopped) {
      this.loopTimeout = setTimeout(() => {
        this.cancelAll()
        if (!this.stopped && this.currentTrack === 'game') {
          this.playGameTheme()
        }
      }, loopDur * 1000 - 80)
    }
  }

  // ── GAME OVER THEME — Dramatic descending, single play ──
  private playGameOverTheme() {
    const vol = this.getMasterVol()
    const beat = 60 / 80

    const melody: Array<[string, number]> = [
      ['E5', 0.5], ['D5', 0.5], ['C5', 0.5], ['B4', 0.5],
      ['A4', 0.5], ['G4', 0.5], ['F4', 0.5], ['E4', 0.5],
      ['D4', 0.5], ['C4', 0.5], ['B3', 0.5], ['A3', 1.5],
    ]

    this.scheduleSequence(melody, 'square', vol * 0.4, beat, 0)
    this.scheduleSequence(
      [['C3', 1.0], ['G3', 0.5], ['E3', 0.5], ['A3', 0.5], ['F3', 0.5], ['C3', 2.0]],
      'sawtooth', vol * 0.2, beat, 0
    )
  }

  // ── VICTORY THEME — Short jingle, plays once ──
  private playVictoryTheme() {
    const vol = this.getMasterVol()
    const beat = 60 / 160

    const melody: Array<[string, number]> = [
      ['C5', 0.25], ['E5', 0.25], ['G5', 0.25], ['C5', 0.25],
      ['E5', 0.25], ['G5', 0.25], ['C5', 0.5],
      ['G4', 0.25], ['B4', 0.25], ['D5', 0.25], ['G4', 0.25],
      ['B4', 0.25], ['D5', 0.25], ['G4', 0.5],
      ['C5', 0.25], ['D5', 0.25], ['E5', 0.25], ['F5', 0.25],
      ['G5', 0.5], ['A5', 0.5],
      ['G5', 0.5], ['F5', 0.25], ['E5', 0.25], ['D5', 0.25], ['C5', 1.5],
    ]

    this.scheduleSequence(melody, 'square', vol * 0.5, beat, 0)
    this.scheduleSequence(
      [['C3', 0.5], ['E3', 0.5], ['G3', 0.5], ['C4', 0.5],
       ['G3', 0.5], ['B3', 0.5], ['D4', 0.5], ['G3', 0.5],
       ['C3', 0.5], ['G3', 0.5], ['E3', 0.5], ['C3', 1.5]],
      'triangle', vol * 0.3, beat, 0
    )
  }

  // ── Helpers ──

  private scheduleSequence(
    sequence: Array<[string, number]>,
    type: OscillatorType,
    volume: number,
    beatSec: number,
    startOffset: number
  ): number {
    const ac = this.ac!
    let t = ac.currentTime + startOffset
    let totalDur = 0

    for (const [note, beats] of sequence) {
      const dur = beats * beatSec
      const freq = NOTE_FREQ[note] ?? 0

      if (freq > 0) {
        const osc = ac.createOscillator()
        const gain = ac.createGain()
        osc.connect(gain)
        gain.connect(ac.destination)

        osc.type = type
        osc.frequency.setValueAtTime(freq, t)

        gain.gain.setValueAtTime(0, t)
        gain.gain.linearRampToValueAtTime(volume, t + 0.005)
        gain.gain.setValueAtTime(volume, t + dur - 0.04)
        gain.gain.linearRampToValueAtTime(0, t + dur)

        osc.start(t)
        osc.stop(t + dur)

        this.scheduled.push({ osc, gain, stopAt: t + dur })
      }

      t += dur
      totalDur += dur
    }

    return totalDur
  }

  private scheduleArpeggio(
    notes: string[],
    noteDur: number,
    volume: number,
    totalDuration: number
  ) {
    const ac = this.ac!
    let t = ac.currentTime
    let i = 0

    while (t < ac.currentTime + totalDuration) {
      const note = notes[i % notes.length]
      const freq = NOTE_FREQ[note] ?? 0

      if (freq > 0) {
        const osc = ac.createOscillator()
        const gain = ac.createGain()
        osc.connect(gain)
        gain.connect(ac.destination)

        osc.type = 'square'
        osc.frequency.setValueAtTime(freq, t)

        gain.gain.setValueAtTime(0, t)
        gain.gain.linearRampToValueAtTime(volume, t + 0.003)
        gain.gain.setValueAtTime(volume, t + noteDur - 0.01)
        gain.gain.linearRampToValueAtTime(0, t + noteDur)

        osc.start(t)
        osc.stop(t + noteDur)
        this.scheduled.push({ osc, gain, stopAt: t + noteDur })
      }

      t += noteDur
      i++
    }
  }
}

// ─────────────────────────────────────────
//  SFX definitions — all generated procedurally
// ─────────────────────────────────────────

function sfxStep() {
  playNotes([{ freq: 180, dur: 0.04, type: 'square', env: { volume: 0.06, attack: 0.002, sustain: 0.02, release: 0.018 } }])
}

function sfxMineDirt() {
  playNoise(0.12, 300, 0.25)
  playNotes([{ freq: 120, dur: 0.1, type: 'square', env: { volume: 0.08, attack: 0.002, sustain: 0.06, release: 0.038 } }])
}

function sfxPickaxe() {
  // Metal clang: short sharp tone + noise
  playNotes([
    { freq: 880, dur: 0.04, type: 'sawtooth', env: { volume: 0.18, attack: 0.001, sustain: 0.02, release: 0.02 } },
    { freq: 440, dur: 0.06, type: 'sawtooth', env: { volume: 0.1, attack: 0.001, sustain: 0.03, release: 0.029 } },
  ])
  playNoise(0.08, 1200, 0.15)
}

function sfxBreakRock() {
  playNoise(0.2, 600, 0.4)
  playNotes([
    { freq: 200, dur: 0.08, type: 'sawtooth', env: { volume: 0.15, attack: 0.001, sustain: 0.04, release: 0.04 } },
    { freq: 150, dur: 0.1, type: 'sawtooth', env: { volume: 0.12, attack: 0.001, sustain: 0.05, release: 0.05 } },
  ])
}

function sfxPushRock() {
  playNoise(0.1, 250, 0.2)
  playNotes([{ freq: 160, dur: 0.1, type: 'square', env: { volume: 0.1, attack: 0.002, sustain: 0.05, release: 0.048 } }])
}

function sfxRockFall() {
  playNoise(0.15, 400, 0.35)
  playNotes([{ freq: 90, dur: 0.12, type: 'sawtooth', env: { volume: 0.14, attack: 0.001, sustain: 0.07, release: 0.05 } }])
}

function sfxCollectDiamond() {
  playNotes([
    { freq: 880, dur: 0.06, type: 'square', env: { volume: 0.15, attack: 0.002, sustain: 0.04, release: 0.02 } },
    { freq: 1046, dur: 0.06, type: 'square', env: { volume: 0.15, attack: 0.002, sustain: 0.04, release: 0.02 } },
    { freq: 1318, dur: 0.1, type: 'square', env: { volume: 0.18, attack: 0.002, sustain: 0.06, release: 0.04 } },
  ])
}

function sfxCollectEmerald() {
  playNotes([
    { freq: 659, dur: 0.06, type: 'square', env: { volume: 0.15, attack: 0.002, sustain: 0.04, release: 0.02 } },
    { freq: 783, dur: 0.06, type: 'square', env: { volume: 0.15, attack: 0.002, sustain: 0.04, release: 0.02 } },
    { freq: 987, dur: 0.1, type: 'square', env: { volume: 0.18, attack: 0.002, sustain: 0.06, release: 0.04 } },
  ])
}

function sfxCollectRuby() {
  playNotes([
    { freq: 523, dur: 0.06, type: 'square', env: { volume: 0.15, attack: 0.002, sustain: 0.04, release: 0.02 } },
    { freq: 659, dur: 0.06, type: 'square', env: { volume: 0.15, attack: 0.002, sustain: 0.04, release: 0.02 } },
    { freq: 880, dur: 0.1, type: 'square', env: { volume: 0.18, attack: 0.002, sustain: 0.06, release: 0.04 } },
  ])
}

function sfxCollectLife() {
  playNotes([
    { freq: 523, dur: 0.08, type: 'square', env: { volume: 0.18, attack: 0.003, sustain: 0.05, release: 0.03 } },
    { freq: 659, dur: 0.08, type: 'square', env: { volume: 0.18, attack: 0.003, sustain: 0.05, release: 0.03 } },
    { freq: 784, dur: 0.08, type: 'square', env: { volume: 0.18, attack: 0.003, sustain: 0.05, release: 0.03 } },
    { freq: 1047, dur: 0.15, type: 'square', env: { volume: 0.22, attack: 0.003, sustain: 0.1, release: 0.05 } },
  ])
}

function sfxCollectDynamite() {
  playNotes([
    { freq: 400, dur: 0.06, type: 'sawtooth', env: { volume: 0.14, attack: 0.002, sustain: 0.03, release: 0.028 } },
    { freq: 500, dur: 0.1, type: 'sawtooth', env: { volume: 0.16, attack: 0.002, sustain: 0.06, release: 0.04 } },
  ])
}

function sfxCollectGoldenPickaxe() {
  playNotes([
    { freq: 784, dur: 0.07, type: 'square', env: { volume: 0.2, attack: 0.002, sustain: 0.04, release: 0.03 } },
    { freq: 987, dur: 0.07, type: 'square', env: { volume: 0.2, attack: 0.002, sustain: 0.04, release: 0.03 } },
    { freq: 1174, dur: 0.07, type: 'square', env: { volume: 0.2, attack: 0.002, sustain: 0.04, release: 0.03 } },
    { freq: 1567, dur: 0.12, type: 'square', env: { volume: 0.25, attack: 0.002, sustain: 0.07, release: 0.05 } },
  ])
}

function sfxDynamitePlace() {
  playNotes([
    { freq: 300, dur: 0.08, type: 'square', env: { volume: 0.12, attack: 0.003, sustain: 0.04, release: 0.037 } },
    { freq: 200, dur: 0.12, type: 'square', env: { volume: 0.1, attack: 0.003, sustain: 0.08, release: 0.04 } },
  ])
}

function sfxExplosion() {
  playNoise(0.6, 800, 0.7)
  playNoise(0.4, 200, 0.5, 0.05)
  playNotes([
    { freq: 80, dur: 0.3, type: 'sawtooth', env: { volume: 0.22, attack: 0.001, sustain: 0.15, release: 0.149 } },
    { freq: 50, dur: 0.35, type: 'sawtooth', env: { volume: 0.18, attack: 0.001, sustain: 0.2, release: 0.15 } },
  ])
}

function sfxPlayerDeath() {
  // Descending "death" sfx
  playNotes([
    { freq: 500, dur: 0.08, type: 'square', env: { volume: 0.2, attack: 0.001, sustain: 0.05, release: 0.029 } },
    { freq: 400, dur: 0.08, type: 'square', env: { volume: 0.2, attack: 0.001, sustain: 0.05, release: 0.029 } },
    { freq: 300, dur: 0.08, type: 'square', env: { volume: 0.2, attack: 0.001, sustain: 0.05, release: 0.029 } },
    { freq: 200, dur: 0.12, type: 'square', env: { volume: 0.2, attack: 0.001, sustain: 0.08, release: 0.04 } },
    { freq: 150, dur: 0.15, type: 'square', env: { volume: 0.18, attack: 0.001, sustain: 0.1, release: 0.05 } },
    { freq: 100, dur: 0.25, type: 'sawtooth', env: { volume: 0.15, attack: 0.001, sustain: 0.15, release: 0.1 } },
  ])
  playNoise(0.5, 400, 0.3)
}

function sfxMonsterSpawn() {
  playNotes([
    { freq: 80, dur: 0.1, type: 'sawtooth', env: { volume: 0.18, attack: 0.001, sustain: 0.06, release: 0.04 } },
    { freq: 120, dur: 0.1, type: 'sawtooth', env: { volume: 0.18, attack: 0.001, sustain: 0.06, release: 0.04 } },
    { freq: 160, dur: 0.15, type: 'sawtooth', env: { volume: 0.22, attack: 0.001, sustain: 0.1, release: 0.05 } },
  ])
}

function sfxMonsterNearby() {
  playNotes([
    { freq: 100, dur: 0.12, type: 'sawtooth', env: { volume: 0.1, attack: 0.002, sustain: 0.07, release: 0.05 } },
    { freq: 90, dur: 0.12, type: 'sawtooth', env: { volume: 0.1, attack: 0.002, sustain: 0.07, release: 0.05 } },
  ])
}

function sfxExitOpen() {
  playNotes([
    { freq: 523, dur: 0.1, type: 'square', env: { volume: 0.2, attack: 0.003, sustain: 0.06, release: 0.04 } },
    { freq: 659, dur: 0.1, type: 'square', env: { volume: 0.2, attack: 0.003, sustain: 0.06, release: 0.04 } },
    { freq: 784, dur: 0.1, type: 'square', env: { volume: 0.2, attack: 0.003, sustain: 0.06, release: 0.04 } },
    { freq: 1047, dur: 0.2, type: 'square', env: { volume: 0.25, attack: 0.003, sustain: 0.12, release: 0.08 } },
  ])
}

function sfxMenuClick() {
  playNotes([{ freq: 440, dur: 0.05, type: 'square', env: { volume: 0.1, attack: 0.001, sustain: 0.03, release: 0.019 } }])
}

function sfxMenuSelect() {
  playNotes([
    { freq: 523, dur: 0.05, type: 'square', env: { volume: 0.12, attack: 0.001, sustain: 0.03, release: 0.019 } },
    { freq: 659, dur: 0.08, type: 'square', env: { volume: 0.14, attack: 0.001, sustain: 0.05, release: 0.029 } },
  ])
}

function sfxTimerWarning() {
  playNotes([
    { freq: 880, dur: 0.07, type: 'square', env: { volume: 0.15, attack: 0.001, sustain: 0.04, release: 0.029 } },
    { freq: 660, dur: 0.07, type: 'square', env: { volume: 0.12, attack: 0.001, sustain: 0.04, release: 0.029 } },
  ])
}

function sfxPause() {
  playNotes([
    { freq: 659, dur: 0.08, type: 'square', env: { volume: 0.12, attack: 0.002, sustain: 0.05, release: 0.029 } },
    { freq: 523, dur: 0.1, type: 'square', env: { volume: 0.1, attack: 0.002, sustain: 0.06, release: 0.04 } },
  ])
}

function sfxResume() {
  playNotes([
    { freq: 523, dur: 0.08, type: 'square', env: { volume: 0.1, attack: 0.002, sustain: 0.05, release: 0.029 } },
    { freq: 659, dur: 0.1, type: 'square', env: { volume: 0.12, attack: 0.002, sustain: 0.06, release: 0.04 } },
  ])
}

// ─────────────────────────────────────────
//  SoundManager — public API
// ─────────────────────────────────────────

const chiptunePlayer = new ChiptunePlayer()

// ── Persistence helpers ──
const STORAGE_KEY = 'gemcave_audio_prefs'

interface AudioPrefs {
  musicEnabled: boolean
  sfxEnabled: boolean
}

function loadAudioPrefs(): AudioPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AudioPrefs>
      return {
        musicEnabled: parsed.musicEnabled === true,   // default false
        sfxEnabled:   parsed.sfxEnabled   !== false,  // default true
      }
    }
  } catch { /* ignore parse errors */ }
  return { musicEnabled: false, sfxEnabled: true }
}

function saveAudioPrefs() {
  try {
    const prefs: AudioPrefs = { musicEnabled: _musicEnabled, sfxEnabled: _sfxEnabled }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
  } catch { /* ignore storage errors (private browsing, quota, etc.) */ }
}

// Initialise flags from persisted prefs immediately on module load
const _initialPrefs = loadAudioPrefs()

let _sfxVolume = 1.0
let _musicVolume = 0.7
let _musicEnabled = _initialPrefs.musicEnabled   // Music group: menu + game music
let _sfxEnabled   = _initialPrefs.sfxEnabled     // SFX group:  all action/game sounds

// Throttle for footstep sounds
let _lastStepTime = 0
const STEP_THROTTLE_MS = 150

// Throttle for rock fall (multiple simultaneous)
let _lastRockFallTime = 0
const ROCK_FALL_THROTTLE_MS = 100

export const SoundManager = {
  /** Call after first user interaction to unlock Web Audio */
  init() {
    ensureAudioContext()
    Howler.volume(_sfxEnabled ? _sfxVolume : 0)
  },

  getMusicVolume(): number {
    return _musicEnabled ? _musicVolume : 0
  },

  setSfxVolume(v: number) {
    _sfxVolume = Math.max(0, Math.min(1, v))
    Howler.volume(_sfxEnabled ? _sfxVolume : 0)
  },

  setMusicVolume(v: number) {
    _musicVolume = Math.max(0, Math.min(1, v))
  },

  // ── Group toggles ──

  isMusicEnabled(): boolean { return _musicEnabled },
  isSfxEnabled():   boolean { return _sfxEnabled },

  setMusicEnabled(enabled: boolean) {
    _musicEnabled = enabled
    saveAudioPrefs()
    if (!enabled) {
      chiptunePlayer.stop()
    }
  },

  setSfxEnabled(enabled: boolean) {
    _sfxEnabled = enabled
    saveAudioPrefs()
    Howler.volume(_sfxEnabled ? _sfxVolume : 0)
  },

  toggleMusic() {
    SoundManager.setMusicEnabled(!_musicEnabled)
  },

  toggleSfx() {
    SoundManager.setSfxEnabled(!_sfxEnabled)
  },

  /** Legacy: mute everything at once */
  setMuted(muted: boolean) {
    _musicEnabled = !muted
    _sfxEnabled   = !muted
    Howler.volume(muted ? 0 : _sfxVolume)
    if (muted) chiptunePlayer.stop()
  },

  isMuted(): boolean {
    return !_musicEnabled && !_sfxEnabled
  },

  // ── Music ──

  playMenuMusic() {
    if (!_musicEnabled) return
    chiptunePlayer.play('menu')
  },

  playGameMusic() {
    if (!_musicEnabled) return
    chiptunePlayer.play('game')
  },

  playGameOverMusic() {
    if (!_sfxEnabled) return   // game over sting is SFX group
    chiptunePlayer.play('gameOver')
  },

  playLevelCompleteMusic() {
    if (!_sfxEnabled) return   // victory fanfare is SFX group
    chiptunePlayer.play('levelComplete')
  },

  stopMusic() {
    chiptunePlayer.stop()
  },

  // ── SFX ──

  playStep() {
    if (!_sfxEnabled) return
    const now = Date.now()
    if (now - _lastStepTime < STEP_THROTTLE_MS) return
    _lastStepTime = now
    sfxStep()
  },

  playMineDirt() {
    if (!_sfxEnabled) return
    sfxMineDirt()
  },

  playPickaxe() {
    if (!_sfxEnabled) return
    sfxPickaxe()
  },

  playBreakRock() {
    if (!_sfxEnabled) return
    sfxBreakRock()
  },

  playPushRock() {
    if (!_sfxEnabled) return
    sfxPushRock()
  },

  playRockFall() {
    if (!_sfxEnabled) return
    const now = Date.now()
    if (now - _lastRockFallTime < ROCK_FALL_THROTTLE_MS) return
    _lastRockFallTime = now
    sfxRockFall()
  },

  playCollectDiamond() {
    if (!_sfxEnabled) return
    sfxCollectDiamond()
  },

  playCollectEmerald() {
    if (!_sfxEnabled) return
    sfxCollectEmerald()
  },

  playCollectRuby() {
    if (!_sfxEnabled) return
    sfxCollectRuby()
  },

  playCollectLife() {
    if (!_sfxEnabled) return
    sfxCollectLife()
  },

  playCollectDynamite() {
    if (!_sfxEnabled) return
    sfxCollectDynamite()
  },

  playCollectGoldenPickaxe() {
    if (!_sfxEnabled) return
    sfxCollectGoldenPickaxe()
  },

  playDynamitePlace() {
    if (!_sfxEnabled) return
    sfxDynamitePlace()
  },

  playExplosion() {
    if (!_sfxEnabled) return
    sfxExplosion()
  },

  playPlayerDeath() {
    if (!_sfxEnabled) return
    sfxPlayerDeath()
  },

  playMonsterSpawn() {
    if (!_sfxEnabled) return
    sfxMonsterSpawn()
  },

  playMonsterNearby() {
    if (!_sfxEnabled) return
    sfxMonsterNearby()
  },

  playExitOpen() {
    if (!_sfxEnabled) return
    sfxExitOpen()
  },

  playMenuClick() {
    if (!_sfxEnabled) return
    sfxMenuClick()
  },

  playMenuSelect() {
    if (!_sfxEnabled) return
    sfxMenuSelect()
  },

  playTimerWarning() {
    if (!_sfxEnabled) return
    sfxTimerWarning()
  },

  playPause() {
    if (!_sfxEnabled) return
    sfxPause()
  },

  playResume() {
    if (!_sfxEnabled) return
    sfxResume()
  },
}
