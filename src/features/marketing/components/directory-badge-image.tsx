"use client";

import { useEffect, useRef, useState } from "react";
import type { DirectoryBadge } from "../lib/featured-on";

/**
 * A directory's badge picture. Some directories block their picture on
 * other sites (DailyPings, behind a bot check): the badge is then shown as
 * text instead of a broken image. The picture's tag is always in the page's
 * HTML, which is where the directories look for it.
 */
export const DirectoryBadgeImage = ({
  name,
  image,
}: {
  name: string;
  image: NonNullable<DirectoryBadge["image"]>;
}) => {
  const ref = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(false);

  // It can fail before React is listening, and then onError never runs
  useEffect(() => {
    const picture = ref.current;
    if (picture?.complete && picture.naturalWidth === 0) setFailed(true);
  }, []);

  return (
    <>
      {/* biome-ignore lint/performance/noImgElement: the directories check for their own badge address */}
      <img
        ref={ref}
        src={image.src}
        alt={`Featured on ${name}`}
        width={image.width}
        height={image.height}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={failed ? "hidden" : "h-10 w-auto"}
      />
      {failed && (
        <span className="flex h-full items-center rounded-md border border-m-line px-4">
          Featured on&nbsp;<span className="font-semibold text-m-fg">{name}</span>
        </span>
      )}
    </>
  );
};
