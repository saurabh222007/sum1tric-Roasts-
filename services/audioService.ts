let audioContext: AudioContext | null = null;
let isMuted = false;
let masterGain: GainNode | null = null;

const init = () => {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    masterGain = audioContext.createGain();
    masterGain.connect(audioContext.destination);
    masterGain.gain.value = isMuted ? 0 : 1;
  }
  return audioContext;
};

type SoundType = 'start' | 'correct' | 'incorrect' | 'end';

const playSound = (type: SoundType) => {
  const ctx = init();
  if (!ctx || !masterGain) return;

  if (ctx.state === 'suspended') {
    ctx.resume();
  }

  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();
  oscillator.connect(gainNode);
  gainNode.connect(masterGain);

  const now = ctx.currentTime;

  switch (type) {
    case 'start':
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(261.63, now); // C4
      oscillator.frequency.linearRampToValueAtTime(523.25, now + 0.2); // C5
      gainNode.gain.setValueAtTime(0.3, now);
      gainNode.gain.exponentialRampToValueAtTime(0.00001, now + 0.3);
      oscillator.start(now);
      oscillator.stop(now + 0.3);
      break;

    case 'correct':
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(523.25, now); // C5
      oscillator.frequency.setValueAtTime(659.25, now + 0.1); // E5
      gainNode.gain.setValueAtTime(0.3, now);
      gainNode.gain.exponentialRampToValueAtTime(0.00001, now + 0.2);
      oscillator.start(now);
      oscillator.stop(now + 0.2);
      break;

    case 'incorrect':
      oscillator.type = 'square';
      oscillator.frequency.setValueAtTime(130.81, now); // C3
      gainNode.gain.setValueAtTime(0.3, now);
      gainNode.gain.exponentialRampToValueAtTime(0.00001, now + 0.3);
      oscillator.start(now);
      oscillator.stop(now + 0.3);
      break;

    case 'end': // Roast sound
      oscillator.type = 'sawtooth';
      oscillator.frequency.setValueAtTime(349.23, now); // F4
      oscillator.frequency.linearRampToValueAtTime(261.63, now + 0.4); // C4
      gainNode.gain.setValueAtTime(0.4, now);
      gainNode.gain.exponentialRampToValueAtTime(0.00001, now + 0.5);
      oscillator.start(now);
      oscillator.stop(now + 0.5);
      break;
  }
};

const toggleMute = (): boolean => {
  isMuted = !isMuted;
  if (masterGain && audioContext) {
     masterGain.gain.setValueAtTime(isMuted ? 0 : 1, audioContext.currentTime);
  }
  return isMuted;
};

const getIsMuted = (): boolean => {
    return isMuted;
}

export const audioService = {
  init,
  playSound,
  toggleMute,
  getIsMuted,
};
