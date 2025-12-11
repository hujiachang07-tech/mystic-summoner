
import * as THREE from 'three';

// --- Procedural Audio Engine ---
// Generates all sounds in real-time using Web Audio API

class AudioEngine {
  ctx: AudioContext | null = null;
  masterGain: GainNode | null = null;
  
  // Ambient Nodes
  droneNodes: OscillatorNode[] = [];
  droneGain: GainNode | null = null;
  
  // Dynamic Interaction Nodes
  humOsc: OscillatorNode | null = null;
  humGain: GainNode | null = null;
  humFilter: BiquadFilterNode | null = null;
  
  isInitialized = false;

  constructor() {
    // Lazy init via user interaction
  }

  init() {
    if (this.isInitialized) return;
    
    try {
      // @ts-ignore
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContext();
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);
      this.masterGain.gain.value = 0.8;
      
      this.startAmbience();
      this.setupHum();
      
      this.isInitialized = true;
    } catch (e) {
      console.warn("Audio Context init failed", e);
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }
  
  setMuted(muted: boolean) {
    if (this.masterGain) {
      const target = muted ? 0 : 0.8;
      this.masterGain.gain.setTargetAtTime(target, this.ctx!.currentTime, 0.1);
    }
  }

  // --- 1. Ambience: Ethereal Drone ---
  startAmbience() {
    if (!this.ctx || !this.masterGain) return;
    
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.2; // 20% volume
    this.droneGain.connect(this.masterGain);
    
    // Create a chord (Root, Fifth, Octave)
    const freqs = [110, 164.81, 220, 130.81]; // A2, E3, A3, C3 (Am7-ish)
    
    freqs.forEach((f, i) => {
        const osc = this.ctx!.createOscillator();
        osc.type = i % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        
        // Slight detune for richness
        osc.detune.value = (Math.random() - 0.5) * 10;
        
        // Individual LFO for movement
        const lfo = this.ctx!.createOscillator();
        lfo.frequency.value = 0.05 + Math.random() * 0.1;
        const lfoGain = this.ctx!.createGain();
        lfoGain.gain.value = 0.1;
        
        const oscGain = this.ctx!.createGain();
        oscGain.gain.value = 0.1;
        
        lfo.connect(lfoGain);
        lfoGain.connect(oscGain.gain);
        osc.connect(oscGain);
        oscGain.connect(this.droneGain!);
        
        osc.start();
        lfo.start();
        this.droneNodes.push(osc);
    });
    
    // Occasional Wind/Bells loop
    setInterval(() => {
        if (Math.random() > 0.7) this.playWind();
        if (Math.random() > 0.8) this.playDistantBell();
    }, 4000);
  }

  // --- 2. Dynamic Interaction: Energy Hum ---
  setupHum() {
      if (!this.ctx || !this.masterGain) return;
      
      this.humOsc = this.ctx.createOscillator();
      this.humOsc.type = 'sawtooth';
      this.humOsc.frequency.value = 100;
      
      this.humFilter = this.ctx.createBiquadFilter();
      this.humFilter.type = 'lowpass';
      this.humFilter.frequency.value = 200;
      
      this.humGain = this.ctx.createGain();
      this.humGain.gain.value = 0;
      
      this.humOsc.connect(this.humFilter);
      this.humFilter.connect(this.humGain);
      this.humGain.connect(this.masterGain);
      
      this.humOsc.start();
  }

  updateHum(intensity: number) {
      if (!this.humGain || !this.humFilter || !this.humOsc || !this.ctx) return;
      
      // Intensity 0.0 to 1.0 (clamped)
      const val = Math.min(Math.max(intensity, 0), 1);
      
      // Volume ramp
      this.humGain.gain.setTargetAtTime(val * 0.15, this.ctx.currentTime, 0.1);
      
      // Filter opening (100Hz -> 800Hz)
      this.humFilter.frequency.setTargetAtTime(100 + val * 700, this.ctx.currentTime, 0.1);
      
      // Pitch wobble (100Hz -> 150Hz)
      this.humOsc.frequency.setTargetAtTime(100 + val * 50, this.ctx.currentTime, 0.1);
  }

  // --- 3. SFX: Procedural ---

  playWind() {
      if (!this.ctx || !this.masterGain) return;
      // Pink Noise + Bandpass sweep
      const bufferSize = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (lastOut + (0.02 * white)) / 1.02;
          lastOut = data[i];
          data[i] *= 3.5; 
      }
      
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 400;
      filter.Q.value = 1;
      
      const gain = this.ctx.createGain();
      gain.gain.value = 0.05;
      
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      
      // Sweep
      filter.frequency.exponentialRampToValueAtTime(800, this.ctx.currentTime + 2);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 2);
      
      noise.start();
  }

  playDistantBell() {
      if (!this.ctx || !this.masterGain) return;
      // FM Synthesis
      const now = this.ctx.currentTime;
      const carrier = this.ctx.createOscillator();
      const modulator = this.ctx.createOscillator();
      const modGain = this.ctx.createGain();
      const master = this.ctx.createGain();
      
      const freq = 500 + Math.random() * 500;
      carrier.frequency.value = freq;
      modulator.frequency.value = freq * 1.4; // Non-integer ratio for bell
      
      modGain.gain.value = 400;
      modGain.gain.exponentialRampToValueAtTime(0.1, now + 2);
      
      master.gain.value = 0.05;
      master.gain.exponentialRampToValueAtTime(0.001, now + 3);
      
      modulator.connect(modGain);
      modGain.connect(carrier.frequency);
      carrier.connect(master);
      master.connect(this.masterGain);
      
      carrier.start();
      modulator.start();
      carrier.stop(now + 3);
      modulator.stop(now + 3);
  }

  playTalismanSpawn(pos: {x: number, y: number, z: number}) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    // Spatial Panner
    const panner = this.ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.positionX.value = pos.x;
    panner.positionY.value = pos.y;
    panner.positionZ.value = pos.z;
    panner.connect(this.masterGain);

    // 1. Paper flutter (Noise)
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer();
    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'highpass';
    noiseFilter.frequency.value = 800;
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.1, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(panner);
    noise.start();

    // 2. Chant snippet (Formant Synth)
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 150; // Low fundamental
    const formant = this.ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.value = 600; // 'Ah' vowel
    formant.Q.value = 4;
    
    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0, now);
    oscGain.gain.linearRampToValueAtTime(0.05, now + 0.05);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    osc.connect(formant);
    formant.connect(oscGain);
    oscGain.connect(panner);
    osc.start();
    osc.stop(now + 0.5);
  }

  playEnergyRelease() {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      
      // Low Boom
      const boom = this.ctx.createOscillator();
      boom.frequency.setValueAtTime(100, now);
      boom.frequency.exponentialRampToValueAtTime(10, now + 0.5);
      const boomGain = this.ctx.createGain();
      boomGain.gain.setValueAtTime(0.5, now);
      boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      
      boom.connect(boomGain);
      boomGain.connect(this.masterGain);
      boom.start();
      
      // High Resonant Ping
      const ping = this.ctx.createOscillator();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(800, now);
      ping.frequency.exponentialRampToValueAtTime(2000, now + 0.1);
      const pingGain = this.ctx.createGain();
      pingGain.gain.setValueAtTime(0.2, now);
      pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      
      ping.connect(pingGain);
      pingGain.connect(this.masterGain);
      ping.start();
  }

  // Util
  createNoiseBuffer() {
      if (!this.ctx) return null;
      const size = this.ctx.sampleRate * 0.5;
      const buffer = this.ctx.createBuffer(1, size, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for(let i=0; i<size; i++) data[i] = Math.random() * 2 - 1;
      return buffer;
  }
}

// Global pink noise var
let lastOut = 0;

export const audio = new AudioEngine();
