/** Placeholder silent audio adapter; real cues arrive in M8-03. */

export interface AudioAdapter {
  readonly muted: boolean;
  setMuted(muted: boolean): void;
  play(cue: string): void;
}

export function createSilentAudioAdapter(): AudioAdapter {
  return {
    muted: true,
    setMuted() {},
    play() {},
  };
}
