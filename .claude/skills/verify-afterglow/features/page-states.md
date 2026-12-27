# Page states

The effect follows what happens in the player, and the popup says why it cannot be used.

## Sub-features

- `ad`: ads play without the effect, which returns afterwards.
- `new-video`: the effect continues when YouTube replaces the video.
- `no-video`, `not-youtube`: the popup explains what to do.

## How to get to it (user POV)

- Watch a video that has an ad.
- Move to another video without reloading.
- Open the popup on a page without a video or outside YouTube.

## Driving it with Playwright

Preconditions: the baseline. Run `<verify> page-states`.

- **Ad.** Add the class `ad-showing` to `#movie_player`. The video goes to 1x. Remove it: 0.85x again.
- **New video.** Replace the `<video>` element and play it. It goes to 0.85x.
- **No video.** Remove the element. The popup reads `Open a video to use Afterglow.` and the switch is disabled.
- **Outside YouTube.** Go to `about:blank`. The popup reads `Open a YouTube video. If it is already open, reload the page.`
- **Proof.** `evidence/page-states/` has five steps, from `01-ad-plays-untouched` to `05-not-youtube`.

## Gotchas

- These are the marks YouTube uses today. If YouTube changes them, this journey stays green and the extension fails. Only a manual check on YouTube shows it.
- The popup reads the status when it opens. Use `expectPopupStatus`, which reopens it over the page.
- Not in this journey, but in `tests/e2e`: live streams, the miniplayer, speeds chosen in YouTube's menu and a video already used by another audio graph.
