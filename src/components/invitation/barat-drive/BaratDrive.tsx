import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { eventDetails } from "@/components/invitation/event-details";
import seal from "@/assets/anchor-seal.png";
import big from "@/assets/barat/big.webp";
import car from "@/assets/barat/car.webp";
import petal from "@/assets/barat/petal.webp";
import w0 from "@/assets/barat/w0.webp";
import w1 from "@/assets/barat/w1.webp";
import w2 from "@/assets/barat/w2.webp";
import w3 from "@/assets/barat/w3.webp";
import w4 from "@/assets/barat/w4.webp";
import w5 from "@/assets/barat/w5.webp";
import { mountDrive, type Drive } from "./engine";
import "./barat-drive.css";

const images = { w0, w1, w2, w3, w4, w5, car, big, petal, seal };

export type BaratDriveHandle = Pick<Drive, "open" | "load" | "unlockSound">;

interface BaratDriveProps {
  opened: boolean;
  ref?: Ref<BaratDriveHandle>;
}

/** The interior of the card: the guest rides with the barat while scrolling. */
export function BaratDrive({ opened, ref }: BaratDriveProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const probe = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLElement>(null);
  const start = useRef<HTMLButtonElement>(null);
  const spots = useRef<HTMLDivElement>(null);
  const reader = useRef<HTMLDivElement>(null);
  const drive = useRef<Drive | null>(null);

  useEffect(() => {
    drive.current = mountDrive(
      {
        canvas: canvas.current!,
        probe: probe.current!,
        controls: controls.current!,
        track: track.current!,
        start: start.current!,
        spots: spots.current!,
        reader: reader.current!,
      },
      eventDetails,
      images,
    );
    return () => {
      drive.current?.destroy();
      drive.current = null;
    };
  }, []);

  useImperativeHandle(ref, () => ({
    open: () => drive.current?.open(),
    load: () => drive.current?.load(),
    unlockSound: () => drive.current?.unlockSound(),
  }));

  return (
    <div className="barat-drive" inert={!opened}>
      <canvas ref={canvas} className="barat-canvas" aria-hidden="true" />
      <div ref={probe} className="barat-probe" />
      <div ref={controls} className="barat-controls" />
      <main ref={track} className="barat-track">
        <button ref={start} type="button" className="barat-start" />
        <div ref={spots} />
        <div ref={reader} className="barat-reader" />
      </main>
    </div>
  );
}
