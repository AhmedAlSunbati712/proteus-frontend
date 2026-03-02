import { useRef, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import Image from "@/components/Image/Image";
import type { ImageLibraryType } from "./ImageLibraryModal";

const optionalFileSchema = z
  .instanceof(File)
  .optional()
  .refine((file) => !file || file.size > 0, "File must not be empty")
  .refine(
    (file) => !file || file.type.startsWith("image/"),
    "File must be an image"
  );

const createVtonSchema = z
  .object({
    userImage: optionalFileSchema,
    userImageS3Key: z.string().optional(),
    outfitImage: optionalFileSchema,
    outfitImageS3Key: z.string().optional(),
  })
  .refine(
    (data) =>
      (data.userImage?.size && data.userImage.size > 0) ||
      (data.userImageS3Key && data.userImageS3Key.length > 0),
    { message: "Provide a user photo (upload or from library)", path: ["userImage"] }
  )
  .refine(
    (data) =>
      (data.outfitImage?.size && data.outfitImage.size > 0) ||
      (data.outfitImageS3Key && data.outfitImageS3Key.length > 0),
    { message: "Provide an outfit photo (upload or from library)", path: ["outfitImage"] }
  );

export type CreateVTONFormData = z.infer<typeof createVtonSchema>;

interface CreateVTONFormProps {
  onSubmit: (data: CreateVTONFormData) => void | Promise<void>;
  isSubmitting?: boolean;
  onOpenLibrary?: (type: ImageLibraryType) => void;
  librarySelection?: { type: ImageLibraryType; key: string } | null;
  onClearLibrarySelection?: () => void;
}

const uploadAreaClass =
  "aspect-square w-full rounded-xl border-2 border-dashed border-muted-foreground/40 bg-muted/30 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors hover:border-muted-foreground/60 hover:bg-muted/50 disabled:pointer-events-none disabled:opacity-50 overflow-hidden";

export default function CreateVTONForm({
  onSubmit,
  isSubmitting = false,
  onOpenLibrary,
  librarySelection,
  onClearLibrarySelection,
}: CreateVTONFormProps) {
  const userInputRef = useRef<HTMLInputElement>(null);
  const outfitInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<CreateVTONFormData>({
    resolver: zodResolver(createVtonSchema),
    defaultValues: {
      userImage: undefined,
      userImageS3Key: undefined,
      outfitImage: undefined,
      outfitImageS3Key: undefined,
    },
  });

  useEffect(() => {
    if (!librarySelection || !onClearLibrarySelection) return;
    if (librarySelection.type === "user_snap") {
      form.setValue("userImageS3Key", librarySelection.key);
      form.setValue("userImage", undefined);
    } else {
      form.setValue("outfitImageS3Key", librarySelection.key);
      form.setValue("outfitImage", undefined);
    }
    onClearLibrarySelection();
  }, [librarySelection, onClearLibrarySelection, form]);

  const handleSubmit = form.handleSubmit(async (data) => {
    await onSubmit(data);
  });

  const userImage = form.watch("userImage");
  const userImageS3Key = form.watch("userImageS3Key");
  const outfitImage = form.watch("outfitImage");
  const outfitImageS3Key = form.watch("outfitImageS3Key");

  const [userPreviewUrl, setUserPreviewUrl] = useState<string | null>(null);
  const [outfitPreviewUrl, setOutfitPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!userImage?.size) {
      setUserPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(userImage);
    setUserPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [userImage]);

  useEffect(() => {
    if (!outfitImage?.size) {
      setOutfitPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(outfitImage);
    setOutfitPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [outfitImage]);

  const handleUserFileChange = (file: File | undefined) => {
    form.setValue("userImage", file);
    if (file) form.setValue("userImageS3Key", undefined);
  };

  const handleOutfitFileChange = (file: File | undefined) => {
    form.setValue("outfitImage", file);
    if (file) form.setValue("outfitImageS3Key", undefined);
  };

  return (
    <Form {...form}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2 sm:gap-4">
          <FormField
            control={form.control}
            name="userImage"
            render={({ field: { value: _value, onChange, ...field } }) => (
              <FormItem>
                <FormLabel className="text-center sm:text-left">User Photo</FormLabel>
                <FormControl>
                  <>
                    <input
                      {...field}
                      ref={userInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={isSubmitting}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        handleUserFileChange(file);
                        onChange(file);
                      }}
                    />
                    <button
                      type="button"
                      disabled={isSubmitting}
                      className={`${uploadAreaClass} relative`}
                      onClick={() => userInputRef.current?.click()}
                    >
                      {userPreviewUrl ? (
                        <img
                          src={userPreviewUrl}
                          alt="User photo"
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                      ) : userImageS3Key ? (
                        <Image
                          objectKey={userImageS3Key}
                          alt="User photo"
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                      ) : (
                        <Camera className="h-8 w-8 text-muted-foreground" />
                      )}
                    </button>
                    {onOpenLibrary && (
                      <button
                        type="button"
                        className="mt-2 text-xs text-muted-foreground underline hover:text-foreground"
                        onClick={() => onOpenLibrary("user_snap")}
                      >
                        Select from library
                      </button>
                    )}
                  </>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="outfitImage"
            render={({ field: { value: _value, onChange, ...field } }) => (
              <FormItem>
                <FormLabel className="text-center sm:text-left">Outfit Photo</FormLabel>
                <FormControl>
                  <>
                    <input
                      {...field}
                      ref={outfitInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={isSubmitting}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        handleOutfitFileChange(file);
                        onChange(file);
                      }}
                    />
                    <button
                      type="button"
                      disabled={isSubmitting}
                      className={`${uploadAreaClass} relative`}
                      onClick={() => outfitInputRef.current?.click()}
                    >
                      {outfitPreviewUrl ? (
                        <img
                          src={outfitPreviewUrl}
                          alt="Outfit photo"
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                      ) : outfitImageS3Key ? (
                        <Image
                          objectKey={outfitImageS3Key}
                          alt="Outfit photo"
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                      ) : (
                        <Camera className="h-8 w-8 text-muted-foreground" />
                      )}
                    </button>
                    {onOpenLibrary && (
                      <button
                        type="button"
                        className="mt-2 text-xs text-muted-foreground underline hover:text-foreground"
                        onClick={() => onOpenLibrary("uncleaned_outfit")}
                      >
                        Select from library
                      </button>
                    )}
                  </>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? "Submitting..." : "Create Try-On"}
        </Button>
      </form>
    </Form>
  );
}
