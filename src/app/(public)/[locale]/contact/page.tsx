import { redirect } from "next/navigation";

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const lang = locale === "en" ? "en" : "id";
  redirect(`https://studio.iqbalabs.id/?lang=${lang}#mulai`);
}
