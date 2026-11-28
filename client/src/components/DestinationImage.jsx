import { useEffect, useState } from "react";
import { createFallbackImageDataUri, getDestinationImage } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function DestinationImage({
  destinationId,
  name,
  src,
  alt,
  className,
  loading = "lazy",
}) {
  const meta = getDestinationImage(destinationId);
  const initialSrc = src || meta.url;
  const [imgSrc, setImgSrc] = useState(initialSrc);

  useEffect(() => {
    setImgSrc(initialSrc);
  }, [initialSrc]);

  return (
    <img
      src={imgSrc}
      alt={alt || meta.alt || name || "Sri Lanka destination"}
      loading={loading}
      onError={() => {
        if (!imgSrc.startsWith("data:image/svg")) {
          setImgSrc(createFallbackImageDataUri(name || destinationId || "CeylonCompass"));
        }
      }}
      className={cn("w-full h-full object-cover", className)}
    />
  );
}
