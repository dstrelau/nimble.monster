import { FieldGuideHome } from "@/components/home/FieldGuideHome";
import { auth } from "@/lib/auth";

export default async function HomePage() {
  const session = await auth();
  return <FieldGuideHome signedIn={!!session?.user} />;
}
