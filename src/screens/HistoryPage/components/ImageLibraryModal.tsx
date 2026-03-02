import { useMemo } from "react";
import { Loader2 } from "lucide-react";
import Image from "@/components/Image/Image";
import { getVTONS } from "@/api/vton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { VTON } from "@/types/vton";

export type ImageLibraryType = "user_snap" | "uncleaned_outfit";

interface ImageLibraryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: ImageLibraryType;
  onSelect: (s3Key: string) => void;
}

function normalizeVtons(data: unknown): VTON[] {
  if (Array.isArray(data)) return data as VTON[];
  if (
    data &&
    typeof data === "object" &&
    Array.isArray((data as { data?: unknown[] }).data)
  ) {
    return (data as { data: VTON[] }).data;
  }
  return [];
}

export default function ImageLibraryModal({
  open,
  onOpenChange,
  type,
  onSelect,
}: ImageLibraryModalProps) {
  const { data, isLoading, isError } = getVTONS({});

  const entries = useMemo(() => {
    const vtons = normalizeVtons(data);
    const keyField = type === "user_snap" ? "user_snap" : "uncleaned_outfit";
    const seen = new Set<string>();
    return vtons
      .filter((v) => {
        const key = v[keyField];
        return key && !seen.has(key) && (seen.add(key), true);
      })
      .map((v) => ({ key: v[keyField] as string }));
  }, [data, type]);

  const handleSelect = (key: string) => {
    onSelect(key);
    onOpenChange(false);
  };

  const title =
    type === "user_snap" ? "Select user photo" : "Select outfit from library";
  const description =
    type === "user_snap"
      ? "Choose a photo from your previous try-on attempts."
      : "Choose an outfit image from your previous try-on attempts.";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader className="space-y-1">
          <DialogTitle className="text-xl">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <div className="flex min-h-[200px] items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : isError ? (
          <p className="text-sm text-destructive">Failed to load library.</p>
        ) : entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No images in your library yet. Upload some try-ons first.
          </p>
        ) : (
          <div className="grid max-h-[60vh] grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3 sm:gap-3">
            {entries.map(({ key }) => (
              <button
                key={key}
                type="button"
                className="relative flex aspect-square w-full overflow-hidden rounded-lg border border-muted bg-muted/30 transition-colors hover:border-muted-foreground/40 hover:bg-muted/50 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                onClick={() => handleSelect(key)}
              >
                <Image
                  objectKey={key}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
