// expo-audio needs its native module, which Jest doesn't have. Tests pass their own player;
// this stand-in only lets modules that import expo-audio load.
const player = { play() {}, remove() {}, addListener: () => ({ remove() {} }) };

export const createAudioPlayer = () => player;
export const setAudioModeAsync = async () => {};
