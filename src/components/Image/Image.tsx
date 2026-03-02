import { useState, useEffect } from "react";
import { getPresignedDownloadUrl } from "@/api/image";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ImageProps {
  objectKey: string;
  alt?: string;
  className?: string;
}

export default function Image({
  objectKey,
  alt = "image",
  className,
}: ImageProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  useEffect(() => {
    if (objectKey) {
      getPresignedDownloadUrl(objectKey).then((data) => {
        const url = typeof data === "string" ? data : data?.url;
        setImageUrl(url ?? null);
      });
    }
  }, [objectKey]);

  return imageUrl ? (
    <img src={imageUrl} alt={alt} className={className} />
  ) : (
    <div
      className={cn(
        "flex min-h-0 items-center justify-center bg-muted/20",
        className
      )}
      aria-label="Loading image"
    >
      <Loader2 className="h-5 w-5 shrink-0 animate-spin text-muted-foreground" />
    </div>
  );
}
