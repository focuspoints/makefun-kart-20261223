let audioContext;
let audioEnabled = false;
function tone(frequency, duration, type = 'sine', gainValue = .045) {
  if (!audioEnabled) return;
  try {
    audioContext ||= new AudioContext();
    const oscillator = audioContext.createOscillator(); const gain = audioContext.createGain();
    oscillator.type = type; oscillator.frequency.value = frequency; gain.gain.value = gainValue;
    gain.gain.exponentialRampToValueAtTime(.0001, audioContext.currentTime + duration);
    oscillator.connect(gain).connect(audioContext.destination); oscillator.start(); oscillator.stop(audioContext.currentTime + duration);
  } catch { /* sound is an enhancement */ }
}
export const enableAudio = () => { audioEnabled = true; };
export const sounds = { countdown: () => tone(440, .12, 'square', .03), boost: () => { tone(540, .16, 'sawtooth', .04); setTimeout(() => tone(760, .2, 'sawtooth', .03), 70); }, pickup: () => tone(900, .1, 'triangle', .04), shock: () => tone(150, .28, 'square', .035), finish: () => { tone(660, .16); setTimeout(() => tone(880, .28), 130); } };
