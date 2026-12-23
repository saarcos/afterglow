export interface PlayerState {
  readonly isAd: boolean;
  readonly isLive: boolean;
  readonly videoId: string | null;
}

const PLAYER = "#movie_player";
const PLAYER_VIDEO = `${PLAYER} video`;

export function findPlayerVideo(): HTMLVideoElement | null {
  return document.querySelector<HTMLVideoElement>(PLAYER_VIDEO);
}

export function readPlayerState(video: HTMLVideoElement): PlayerState {
  const player = video.closest(PLAYER);
  const titleLink = player?.querySelector<HTMLAnchorElement>("a.ytp-title-link[href]");
  return {
    isAd: player?.classList.contains("ad-showing") ?? false,
    isLive: Boolean(player?.querySelector(".ytp-time-display.ytp-live")),
    videoId: readVideoId(titleLink?.href) ?? readVideoId(location.href),
  };
}

export function onPlayerVideoEvent(
  type: "emptied" | "playing" | "ratechange" | "volumechange",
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

export function onPlayerStateChange(listener: (video: HTMLVideoElement) => void): void {
  const observedPlayers = new WeakSet<Element>();
  onPlayerVideoEvent("playing", (playingVideo) => {
    const player = playingVideo.closest(PLAYER);
    if (!player || observedPlayers.has(player)) return;
    observedPlayers.add(player);

    let previous = readPlayerState(playingVideo);
    new MutationObserver(() => {
      const video = findPlayerVideo();
      if (!video) return;
      const current = readPlayerState(video);
      const changed = current.isAd !== previous.isAd || current.isLive !== previous.isLive;
      previous = current;
      if (changed) listener(video);
    }).observe(player, { attributeFilter: ["class"], subtree: true });
  });
}

function readVideoId(url: string | undefined): string | null {
  return url ? new URL(url).searchParams.get("v") : null;
}
