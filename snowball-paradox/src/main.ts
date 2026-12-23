import Phaser from "phaser";
import "./style.css";
import { TheGame } from "./play.ts";
import { Stage } from "./stage.ts";

class Winter extends Phaser.Scene {
  app?: TheGame;
  preload() {
    const map = (window as any).embedded ?? {};
    const images = [
      "sprigs",
      "clockwork",
      "ledges",
      "mechanisms",
      ...Array.from({ length: 17 }, (_, i) => "winter" + i),
      ...Array.from({ length: 7 }, (_, i) => "orb" + i),
    ];
    for (const k of images)
      this.load.image(
        k,
        map[k] ??
          "./" + k + (k.startsWith("orb") || k === "sprigs" ? ".png" : ".webp"),
      );
    this.load.on(Phaser.Loader.Events.PROGRESS, (n: number) => {
      document.querySelector(".loading")!.textContent =
        "Gathering snow  ·  " + Math.round(n * 100) + "%";
    });
  }
  create() {
    const surface = this.textures.createCanvas("diorama", 1280, 720)!;
    this.add.image(0, 0, "diorama").setOrigin(0);
    this.app = new TheGame(
      new Stage(
        surface.getContext(),
        (k) => this.textures.get(k).getSourceImage() as HTMLImageElement,
      ),
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.app?.destroy());
  }
  update(_t: number, dt: number) {
    this.app?.frame(Math.min(125, dt) / 1000);
  }
}
new Phaser.Game({
  type: Phaser.CANVAS,
  scene: Winter,
  parent: "game",
  width: 1280,
  height: 720,
  scale: { mode: Phaser.Scale.NONE },
  input: false,
  audio: { noAudio: true },
  backgroundColor: "#091733",
  fps: { smoothStep: false },
  banner: false,
});
