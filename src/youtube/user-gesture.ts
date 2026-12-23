export function onUserGesture(listener: () => void): void {
  for (const type of ["click", "keydown"]) {
    document.addEventListener(type, listener, { capture: true });
  }
}

export function canStartAudio(video: HTMLVideoElement): boolean {
  const isPlayingAloud = !video.paused && !video.muted;
  return navigator.userActivation.hasBeenActive || isPlayingAloud;
}
