import { NextRequest, NextResponse } from "next/server";
import { uploadCloudinaryImage } from "@/lib/cloudinary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const UPLOAD_FOLDER = "mobile-store/payment-proofs";

export async function POST(request: NextRequest) {
  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected a multipart form upload." },
      { status: 400 },
    );
  }

  const file = formData.get("file");

  if (!file || typeof file === "string") {
    return NextResponse.json(
      { error: "Please attach a payment proof image." },
      { status: 400 },
    );
  }

  // The Cloudinary helper uploads with resource_type "image", so only image
  // MIME types are accepted here.
  if (!file.type.startsWith("image/")) {
    return NextResponse.json(
      { error: "Payment proof must be an image (JPG, PNG, WEBP)." },
      { status: 400 },
    );
  }

  if (file.size === 0) {
    return NextResponse.json(
      { error: "The selected file is empty." },
      { status: 400 },
    );
  }

  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: "Payment proof must be 5MB or smaller." },
      { status: 400 },
    );
  }

  try {
    const uploaded = await uploadCloudinaryImage(file, UPLOAD_FOLDER);

    return NextResponse.json({
      url: uploaded.url,
      publicId: uploaded.publicId,
    });
  } catch (error) {
    console.error("Payment proof upload failed", error);
    return NextResponse.json(
      { error: "Upload failed. Please try again." },
      { status: 500 },
    );
  }
}
