import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { AddToEncounterDialog } from "@/app/monsters/AddToEncounterDialog";
import { MonsterDetailActions } from "@/app/monsters/MonsterDetailActions";
import { MonsterRemixes } from "@/app/monsters/MonsterRemixes";
import { AddToCollectionDialog } from "@/components/collection/AddToCollectionDialog";
import { DetailActionBar } from "@/components/DetailActionBar";
import { HydratedEntityDetail } from "@/components/HydratedEntityDetail";
import { Card } from "@/components/monster/Card";
import { MonsterCollections } from "@/components/monster/MonsterCollections";
import { auth } from "@/lib/auth";
import { getEntityImageVersion } from "@/lib/entity-image-version";
import { isPrivateImageRender } from "@/lib/private-image-render";
import { monstersService } from "@/lib/services/monsters";
import { cn } from "@/lib/utils";
import { SITE_NAME } from "@/lib/utils/branding";
import { deslugify, slugify } from "@/lib/utils/slug";
import { getMonsterImageUrl, getMonsterUrl } from "@/lib/utils/url";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id: monsterId } = await params;
  const uid = deslugify(monsterId);
  if (!uid) return {};
  const monster = await monstersService.getMonster(uid);

  if (monster?.visibility !== "public") return {};

  if (monster.hazard) {
    return permanentRedirect(getMonsterUrl(monster));
  }

  if (monsterId !== slugify(monster)) {
    return permanentRedirect(getMonsterUrl(monster));
  }

  const creatorText = monster.creator
    ? ` by ${monster.creator.displayName}`
    : "";
  const monsterInfo = [monster.legendary ? "Legendary" : "", monster.kind || ""]
    .filter(Boolean)
    .join(" ");
  const imageUrl = `${getMonsterImageUrl(monster)}?${getEntityImageVersion(monster)}`;

  return {
    title: monster.name,
    description: `${monster.name} - ${monsterInfo}${creatorText} | ${SITE_NAME}`,
    openGraph: {
      title: monster.name,
      description: `${monsterInfo}${creatorText}`,
      type: "article",
      url: getMonsterUrl(monster),
      images: [
        {
          url: imageUrl,
          alt: monster.name,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: monster.name,
      description: `${monsterInfo}${creatorText}`,
      images: [imageUrl],
    },
  };
}

export default async function MonsterPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  const { id: monsterId } = await params;

  const uid = deslugify(monsterId);
  if (!uid) return notFound();
  const monster = await monstersService.getMonster(uid);
  if (!monster) return notFound();

  const viewer = session?.user?.discordId;
  const isOwner = Boolean(viewer && viewer === monster.creator.discordId);
  if (
    monster.visibility !== "public" &&
    !isOwner &&
    !(await isPrivateImageRender(getMonsterUrl(monster)))
  ) {
    return notFound();
  }

  if (monster.hazard) {
    return permanentRedirect(getMonsterUrl(monster));
  }

  if (monsterId !== slugify(monster)) {
    return permanentRedirect(getMonsterUrl(monster));
  }

  const collections = await monstersService.getMonsterCollections(uid);
  const remixes = await monstersService.getMonsterRemixes(uid);

  return (
    <HydratedEntityDetail
      authenticated={Boolean(session?.user?.id)}
      entityType="monster"
      entityId={monster.id}
      creatorDiscordId={monster.creator?.discordId}
      viewerDiscordId={session?.user?.discordId}
      includeEncounters
    >
      <DetailActionBar>
        {session?.user && (
          <>
            <MonsterDetailActions monster={monster} isOwner={isOwner} />
            <AddToCollectionDialog type="monster" monsterId={monster.id} />
            <AddToEncounterDialog
              monsterId={monster.id}
              legendary={monster.legendary}
            />
          </>
        )}
      </DetailActionBar>
      <div
        className={cn(
          "mx-auto flex w-full flex-col items-center gap-12",
          monster.legendary || (monster.members?.length ?? 0) > 0
            ? "max-w-2xl"
            : "max-w-md"
        )}
      >
        <Card
          monster={monster}
          creator={monster.creator}
          link={false}
          showEncounterGuidelines
        />
        <MonsterCollections collections={collections} />
        <MonsterRemixes remixes={remixes} />
      </div>
    </HydratedEntityDetail>
  );
}
