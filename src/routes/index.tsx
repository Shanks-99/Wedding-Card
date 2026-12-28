import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CoverCard } from "@/components/invitation/CoverCard";
import { BaratDrive, type BaratDriveHandle } from "@/components/invitation/barat-drive/BaratDrive";

const title = "Lt. Umar & Dr. Zunaira — Barat Invitation";
const description =
  "Mr. and Mrs. Tariq Samar warmly invite you to grace the wedding ceremony of their beloved son Lt. Umar Abdullah Samar with Dr. Zunaira Malik on Friday, 8 January 2027.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
    ],
    links: [
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Mea+Culpa&family=EB+Garamond:ital,wght@0,500;1,500&family=Noto+Nastaliq+Urdu&display=swap",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const [opened, setOpened] = useState(false);
  const [coverReady, setCoverReady] = useState(false);
  const drive = useRef<BaratDriveHandle>(null);
  const cover = useRef<HTMLDivElement>(null);

  // Show the cover only when all of its pictures can be painted together, then
  // fetch the interior behind it.
  useEffect(() => {
    let left = false;
    const pictures = [...(cover.current?.querySelectorAll("img") ?? [])];
    void Promise.allSettled(pictures.map((picture) => picture.decode())).then(() => {
      if (left) return;
      setCoverReady(true);
      drive.current?.load();
    });
    return () => {
      left = true;
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = opened ? "" : "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [opened]);

  const handleOpen = () => {
    setOpened(true);
    drive.current?.open();
  };

  return (
    <div className="relative min-h-screen">
      <BaratDrive ref={drive} opened={opened} />

      {/* The tap that opens the cover is also the one that allows sound */}
      {!opened && (
        <div
          ref={cover}
          className={coverReady ? "cover-gate" : "cover-gate cover-waiting"}
          aria-busy={!coverReady}
          onClickCapture={() => drive.current?.unlockSound()}
        >
          <CoverCard onOpen={handleOpen} />
        </div>
      )}
    </div>
  );
}
