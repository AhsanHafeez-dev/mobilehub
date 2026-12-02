export type ImageOptions = {
  width?: number;
  quality?: "auto" | "good" | "best";
};

function optimizeCloudinaryUrl(src: string, options: ImageOptions): string {
  const { width = 800, quality = "auto" } = options;
  const transform = `f_auto,q_${quality},w_${width},c_limit`;

  if (src.includes("/image/upload/") && !src.includes("f_auto")) {
    return src.replace("/image/upload/", `/image/upload/${transform}/`);
  }

  return src;
}

export function optimizedImageUrl(
  src: string | null | undefined,
  options: ImageOptions = {},
): string {
  if (!src) return "/images/placeholder.svg";
  if (src.startsWith("/") || src.startsWith("data:")) return src;
  if (src.startsWith("http://") || src.startsWith("https://")) {
    return optimizeCloudinaryUrl(src, options);
  }

  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!cloudName) return "/images/placeholder.svg";

  const { width = 800, quality = "auto" } = options;
  return `https://res.cloudinary.com/${cloudName}/image/upload/f_auto,q_${quality},w_${width},c_limit/${src}`;
}

export function brandImage(envUrl: string | undefined, fallback: string): string {
  return envUrl?.trim() || fallback;
}
