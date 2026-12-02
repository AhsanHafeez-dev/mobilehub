import { v2 as cloudinary } from "cloudinary";

type UploadResult = {
  url: string;
  publicId: string;
};

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET,
  );
}

function configureCloudinary() {
  if (!isCloudinaryConfigured()) {
    throw new Error("Cloudinary is not configured. Check your environment variables.");
  }

  cloudinary.config({
    cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export async function uploadCloudinaryImage(
  file: File,
  folder = "mobile-store/products",
): Promise<UploadResult> {
  configureCloudinary();

  const bytes = await file.arrayBuffer();
  const dataUri = `data:${file.type || "image/jpeg"};base64,${Buffer.from(bytes).toString("base64")}`;

  const result = await cloudinary.uploader.upload(dataUri, {
    folder,
    resource_type: "image",
    overwrite: false,
  });

  return {
    url: result.secure_url,
    publicId: result.public_id,
  };
}

export async function deleteCloudinaryImage(publicId?: string | null): Promise<void> {
  if (!publicId || !isCloudinaryConfigured()) return;

  configureCloudinary();
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
  } catch (error) {
    console.error("Cloudinary delete failed", error);
  }
}
