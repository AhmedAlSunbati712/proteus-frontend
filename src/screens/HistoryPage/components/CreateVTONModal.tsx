import { useState } from "react";
import { toast } from "react-toastify";
import { createVTON } from "@/api/vton";
import { queueWeaverJob } from "@/api/jobs";
import { uploadImage } from "@/utils/s3";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import CreateVTONForm, { type CreateVTONFormData } from "./CreateVTONForm";
import ImageLibraryModal, { type ImageLibraryType } from "./ImageLibraryModal";

interface CreateVTONModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return fallback;
}

export default function CreateVTONModal({
  open,
  onOpenChange,
}: CreateVTONModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [libraryModalOpen, setLibraryModalOpen] = useState(false);
  const [libraryType, setLibraryType] = useState<ImageLibraryType>("user_snap");
  const [librarySelection, setLibrarySelection] = useState<{
    type: ImageLibraryType;
    key: string;
  } | null>(null);

  const { mutateAsync: createVtonAsync } = createVTON();
  const { mutateAsync: queueWeaverAsync } = queueWeaverJob();

  const handleOpenLibrary = (type: ImageLibraryType) => {
    onOpenChange(false);
    setLibraryType(type);
    setLibraryModalOpen(true);
  };

  const handleLibrarySelect = (key: string) => {
    setLibrarySelection({ type: libraryType, key });
    setLibraryModalOpen(false);
    onOpenChange(true);
  };

  const resolveUserSnapKey = async (data: CreateVTONFormData): Promise<string> => {
    if (data.userImageS3Key) return data.userImageS3Key;
    const key = await uploadImage(data.userImage!);
    if (!key) throw new Error("User image upload failed.");
    return key;
  };

  const resolveOutfitKey = async (data: CreateVTONFormData): Promise<string> => {
    if (data.outfitImageS3Key) return data.outfitImageS3Key;
    const key = await uploadImage(data.outfitImage!);
    if (!key) throw new Error("Outfit image upload failed.");
    return key;
  };

  const handleSubmit = async (data: CreateVTONFormData) => {
    setIsSubmitting(true);
    try {
      const userSnapKey = await resolveUserSnapKey(data);
      const outfitKey = await resolveOutfitKey(data);

      const createdVton = (await createVtonAsync({
        user_snap: userSnapKey,
        uncleaned_outfit: outfitKey,
      })) as { id?: string };

      if (!createdVton?.id) {
        throw new Error("Failed to create VTON record.");
      }

      await queueWeaverAsync({
        vton_id: createdVton.id,
        user_snap_s3: userSnapKey,
        uncleaned_outfit_s3: outfitKey,
      });

      toast.success("Try-on submitted. It will appear in your history once processed.");
      onOpenChange(false);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to submit try-on request."));
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto p-4 sm:max-w-[520px] sm:p-6">
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-xl">Create New Try-On</DialogTitle>
            <DialogDescription>
              Upload one user photo and one outfit photo to start a new VTON job, or
              select from your previous attempts.
            </DialogDescription>
          </DialogHeader>
          <CreateVTONForm
            onSubmit={handleSubmit}
            isSubmitting={isSubmitting}
            onOpenLibrary={handleOpenLibrary}
            librarySelection={librarySelection}
            onClearLibrarySelection={() => setLibrarySelection(null)}
          />
        </DialogContent>
      </Dialog>

      <ImageLibraryModal
        open={libraryModalOpen}
        onOpenChange={setLibraryModalOpen}
        type={libraryType}
        onSelect={handleLibrarySelect}
      />
    </>
  );
}
