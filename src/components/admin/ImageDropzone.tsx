"use client";

import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import Image from "next/image";
import { ImagePlus, Trash2, UploadCloud } from "lucide-react";
import { cn } from "@/lib/utils";
import { optimizedImageUrl } from "@/lib/image";

const MAX_FILE_SIZE = 8 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

type ImageDropzoneProps = {
  value?: File | null;
  previewUrl?: string | null;
  onSelect: (file: File | null) => void;
  disabled?: boolean;
  className?: string;
};

export function ImageDropzone({
  value = null,
  previewUrl = null,
  onSelect,
  disabled = false,
  className,
}: ImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!value) {
      setPreview(previewUrl ? optimizedImageUrl(previewUrl, { width: 900 }) : null);
      return;
    }

    const objectUrl = URL.createObjectURL(value);
    setPreview(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [value, previewUrl]);

  const isBlobPreview = preview?.startsWith("blob:") ?? false;

  function applyFile(file: File | null | undefined) {
    if (disabled || !file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file (PNG, JPG or WEBP).");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("That image is larger than 8 MB. Please choose a smaller file.");
      return;
    }

    setError(null);
    onSelect(file);
  }

  function openPicker() {
    if (disabled) return;
    inputRef.current?.click();
  }

  function clearSelection(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    if (disabled) return;
    setError(null);
    onSelect(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    openPicker();
  }

  function handleDragEnter(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (disabled) return;
    dragDepth.current += 1;
    setDragging(true);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!disabled) {
      event.dataTransfer.dropEffect = "copy";
    }
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) {
      setDragging(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    if (disabled) return;
    applyFile(event.dataTransfer.files?.[0]);
  }

  return (
    <div className={className}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        disabled={disabled}
        onChange={(event) => {
          applyFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />

      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={preview ? "Replace product image" : "Upload product image"}
        aria-disabled={disabled}
        onClick={openPicker}
        onKeyDown={handleKeyDown}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "relative w-full overflow-hidden rounded-xl border border-hairline bg-black/[0.03] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent/40",
          dragging && "border-accent bg-accent/10 ring-2 ring-accent/30",
          disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:border-accent/50",
        )}
      >
        {preview ? (
          <>
            <div className="relative h-44 w-full sm:h-52">
              <Image
                src={preview}
                alt="Product image preview"
                fill
                sizes="(max-width: 768px) 100vw, 640px"
                className="object-contain"
                unoptimized={isBlobPreview}
              />
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/70 via-black/35 to-transparent px-3 pb-2.5 pt-10">
              <p className="min-w-0 truncate text-[11px] text-white/90">
                {value ? `${value.name} · ${formatBytes(value.size)}` : "Current image"}
              </p>
              <span className="shrink-0 rounded-full bg-white/20 px-2 py-0.5 text-[10px] text-white/90">
                Click to replace
              </span>
            </div>
            <button
              type="button"
              onClick={clearSelection}
              onKeyDown={(event) => event.stopPropagation()}
              aria-label="Remove image"
              disabled={disabled}
              className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-xl border border-black/15 bg-navy-900/80 text-white backdrop-blur transition hover:border-rose-400/50 hover:bg-rose-500/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/50 disabled:cursor-not-allowed"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2 px-4 py-8 text-center sm:py-10">
            <span
              className={cn(
                "flex h-12 w-12 items-center justify-center rounded-xl border border-accent/20 bg-accent/10 text-accent transition-transform",
                dragging && "scale-110",
              )}
            >
              {dragging ? (
                <ImagePlus className="h-5 w-5" aria-hidden="true" />
              ) : (
                <UploadCloud className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <p className="text-sm font-medium text-black">
              {dragging ? "Drop the image to upload" : "Drag & drop an image"}
            </p>
            <p className="text-xs text-muted">or click to browse your device</p>
            <p className="text-[11px] text-muted/70">PNG, JPG or WEBP · up to 8 MB</p>
          </div>
        )}
      </div>

      {error ? (
        <p role="alert" className="mt-1.5 text-xs text-rose-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}
