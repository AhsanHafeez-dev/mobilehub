import { redirect } from "next/navigation";

export default function OldProductPage({ params }: { params: { slug: string } }) {
  redirect(`/products/${params.slug}`);
}
