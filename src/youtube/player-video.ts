const PLAYER_VIDEO = "#movie_player video";

export function findPlayerVideo(): HTMLVideoElement | null {
  return document.querySelector<HTMLVideoElement>(PLAYER_VIDEO);
}

export function onPlayerVideoEvent(
  type: "playing" | "ratechange",
  listener: (video: HTMLVideoElement) => void,
): void {
  document.addEventListener(
    type,
    ({ target }) => {
      if (target instanceof HTMLVideoElement && target.matches(PLAYER_VIDEO)) listener(target);
    },
    { capture: true },
  );
}
