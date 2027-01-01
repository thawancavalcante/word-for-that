/** What the page needs before any script runs. */
export interface DemoMeta {
  alt: string; // what the figure shows, for screen readers
  replay?: string; // 'Replay', or 'Play with sound'; the README says when it may be something else. Leave out when nothing moves
  toggle?: string; // text of the on/off switch: needed without a control, or when the control's label does not name the effect
  hint?: string; // short line inside the figure
  playable?: boolean; // keyboard and on-screen buttons
  autoplay?: false; // never starts by itself
  stillWhenCalm?: true; // with reduced motion there is no replay at all
}

export interface DemoOptions {
  value: number; // the control's default, or 0
  calm: boolean; // reduced motion is on
  stage: HTMLElement; // the box around the canvas
  pads: HTMLElement[]; // on-screen buttons of a playable demo
  say(text: string): void; // the line under the figure: say it in create, and again with each new value or on/off state
}

/** The page owns the value and the on/off state. A demo only draws what it is told. */
export interface Demo {
  replay(byClick: boolean): void; // sound may start only when byClick is true
  set?(value: number): void;
  toggle?(on: boolean): void;
  stop(): void; // ends animation and sound and shows the still; the demo keeps working
}

export interface DemoModule {
  meta: DemoMeta;
  create(canvas: HTMLCanvasElement, options: DemoOptions): Demo;
}
