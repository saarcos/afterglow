import { expect, test, type Page } from "@playwright/test";
import { build } from "esbuild";
import type { EffectSettings } from "@/core/effect-settings";
import { NEUTRAL_SETTINGS } from "@/core/effect-settings";
import { BUILT_IN_PRESETS } from "@/core/presets";
import type { PlayerEffect } from "@/youtube/player-effect";
import { createToneWav, PLAYER_PAGE } from "./extension-fixture";

interface BundledPlayer {
  Afterglow: { PlayerEffect: new (settings: EffectSettings) => PlayerEffect };
  effect: PlayerEffect;
  output: AnalyserNode;
}

const QUIET: EffectSettings = { ...NEUTRAL_SETTINGS, outputGainDb: -24 };

function outputPeak(page: Page): Promise<number> {
  return page.evaluate(() => {
    const { output } = globalThis as unknown as BundledPlayer;
    const samples = new Float32Array(output.fftSize);
    output.getFloatTimeDomainData(samples);
    return Math.max(...samples.map(Math.abs));
  });
}

async function startEffect(page: Page, startSettings: EffectSettings): Promise<void> {
  const bundle = await build({
    entryPoints: ["src/youtube/player-effect.ts"],
    bundle: true,
    format: "iife",
    globalName: "Afterglow",
    write: false,
  });
  const wav = createToneWav();
  await page.route("https://www.youtube.com/**", (route) =>
    route.request().url().endsWith(".wav")
      ? route.fulfill({ contentType: "audio/wav", body: wav })
      : route.fulfill({ contentType: "text/html", body: PLAYER_PAGE }),
  );
  await page.goto("https://www.youtube.com/watch?v=first");
  await page.addScriptTag({ content: bundle.outputFiles[0]?.text ?? "" });
  await page.evaluate(() => {
    const connect = Reflect.get(AudioNode.prototype, "connect") as (
      this: AudioNode,
      target: AudioNode,
    ) => AudioNode;
    AudioNode.prototype.connect = function (this: AudioNode, target: AudioNode) {
      if (target === this.context.destination) {
        const player = globalThis as unknown as Partial<BundledPlayer>;
        player.output ??= new AnalyserNode(this.context, { fftSize: 4096 });
        connect.call(this, player.output);
      }
      return connect.call(this, target);
    } as AudioNode["connect"];
  });
  await page.getByRole("button", { name: "Play" }).click();
  await page.evaluate(async (settings) => {
    const player = globalThis as unknown as BundledPlayer;
    const video = document.querySelector("video");
    if (!video) return;
    player.effect = new player.Afterglow.PlayerEffect(settings);
    await player.effect.setEnabled(true, video);
  }, startSettings);
}

test("sends ads through the original path", async ({ page }) => {
  await startEffect(page, QUIET);

  const setAd = (isAd: boolean) =>
    page.evaluate((showing) => {
      const player = document.querySelector("#movie_player");
      const video = player?.querySelector("video");
      if (!player || !video) return;
      player.classList.toggle("ad-showing", showing);
      (globalThis as unknown as BundledPlayer).effect.handleStateChange(video);
    }, isAd);

  await expect.poll(() => outputPeak(page)).toBeCloseTo(0.015, 2);
  await setAd(true);
  await expect.poll(() => outputPeak(page)).toBeGreaterThan(0.2);
  await setAd(false);
  await expect.poll(() => outputPeak(page)).toBeLessThan(0.03);
});

test("follows the volume of the player while saturated", async ({ page }) => {
  await startEffect(page, BUILT_IN_PRESETS.saturated.settings);
  const setVolume = (volume: number) =>
    page.evaluate((level) => {
      const video = document.querySelector("video");
      if (!video) return;
      video.volume = level;
      (globalThis as unknown as BundledPlayer).effect.handleVolumeChange(video);
    }, volume);

  await expect.poll(() => outputPeak(page)).toBeCloseTo(0.48, 1);
  await setVolume(0.2);
  await expect.poll(() => outputPeak(page)).toBeCloseTo(0.1, 2);
  await setVolume(1);
  await expect.poll(() => outputPeak(page)).toBeGreaterThan(0.4);
});
