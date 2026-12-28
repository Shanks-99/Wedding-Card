import type { BaratDetails } from "../event-details";

export interface DriveElements {
  canvas: HTMLCanvasElement;
  probe: HTMLElement;
  controls: HTMLElement;
  track: HTMLElement;
  start: HTMLButtonElement;
  spots: HTMLElement;
  reader: HTMLElement;
}

export interface Drive {
  open(): void;
  /** Fetches the interior pictures. Call it once the cover is showing. */
  load(): void;
  unlockSound(): void;
  destroy(): void;
}

export function mountDrive(
  elements: DriveElements,
  details: BaratDetails,
  images: Record<string, string>,
): Drive;
