import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddToCollectionDialog } from "@/components/collection/AddToCollectionDialog";
import { DetailActionBar } from "@/components/DetailActionBar";
import { HydratedEntityDetail } from "@/components/HydratedEntityDetail";
import { MonsterCollections } from "@/components/monster/MonsterCollections";
import { ReportEntityDialog } from "@/components/ReportEntityDialog";
import { Card } from "@/components/school/Card";
import { SchoolActions } from "@/components/school/SchoolActions";
import { SchoolImagePreview } from "@/components/school/SchoolImagePreview";
import { auth } from "@/lib/auth";
import { findSpellSchool, findSpellSchoolCollections } from "@/lib/db";
import { findPublicSpellSchoolById } from "@/lib/db/school";
import { getEntityImageVersion } from "@/lib/entity-image-version";
import { SITE_NAME } from "@/lib/utils/branding";
import { deslugify } from "@/lib/utils/slug";
import { getSpellSchoolImageUrl, getSpellSchoolUrl } from "@/lib/utils/url";

interface SchoolPageProps {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{ imagePreview?: string }>;
}

export async function generateMetadata({
  params,
}: SchoolPageProps): Promise<Metadata> {
  const { id } = await params;
  const uid = deslugify(id);
  if (!uid) return {};
  const spellSchool = await findPublicSpellSchoolById(uid);
  if (!spellSchool) return {};

  const description = `Spell school by ${spellSchool.creator.displayName}`;
  // Like counts change often and aren't part of the image.
  const imageUrl = `${getSpellSchoolImageUrl(spellSchool)}?${getEntityImageVersion({ ...spellSchool, likeCount: undefined })}`;

  return {
    title: spellSchool.name,
    description: `${spellSchool.name} - ${description} | ${SITE_NAME}`,
    openGraph: {
      title: spellSchool.name,
      description,
      type: "article",
      url: getSpellSchoolUrl(spellSchool),
      images: [{ url: imageUrl, alt: spellSchool.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: spellSchool.name,
      description,
      images: [imageUrl],
    },
  };
}

export default async function SchoolPage({
  params,
  searchParams,
}: SchoolPageProps) {
  const { id } = await params;
  const { imagePreview } = await searchParams;
  const uid = deslugify(id);
  if (!uid) return notFound();
  const session = await auth();

  const spellSchool = await findSpellSchool(uid);
  if (!spellSchool) {
    notFound();
  }
  if (imagePreview === "mini") {
    if (spellSchool.visibility !== "public") return notFound();
    return <SchoolImagePreview spellSchool={spellSchool} />;
  }
  const isOwner = session?.user?.id === spellSchool.creator.id;
  if (!isOwner && spellSchool.visibility !== "public") {
    notFound();
  }

  const collections = await findSpellSchoolCollections(uid);

  return (
    <HydratedEntityDetail
      authenticated={Boolean(session?.user?.id)}
      entityType="spellSchool"
      entityId={spellSchool.id}
      viewerDiscordId={session?.user?.discordId}
    >
      <div>
        <DetailActionBar>
          {isOwner && <SchoolActions spellSchool={spellSchool} />}
          {session?.user && (
            <AddToCollectionDialog
              type="spellSchool"
              spellSchoolId={spellSchool.id}
            />
          )}
          {session?.user && (
            <ReportEntityDialog
              entityType="spellSchool"
              entityId={spellSchool.id}
              entityLabel="Spell School"
            />
          )}
        </DetailActionBar>

        <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-12">
          <Card spellSchool={spellSchool} link={false} />
          <MonsterCollections collections={collections} />
        </div>
      </div>
    </HydratedEntityDetail>
  );
}
