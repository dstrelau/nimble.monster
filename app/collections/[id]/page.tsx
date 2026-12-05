import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import type { ReactNode } from "react";
import { CollectionHeader } from "@/app/collections/CollectionHeader";
import { Card as AncestryCard } from "@/components/ancestry/Card";
import { Card as BackgroundCard } from "@/components/background/Card";
import { ClassMiniCard } from "@/components/class/ClassMiniCard";
import { CollectionImagePreview } from "@/components/collection/CollectionImagePreview";
import { Card as CompanionCard } from "@/components/companion/Card";
import { CustomRuleMiniCard } from "@/components/custom-rule/CustomRuleMiniCard";
import { Card as ItemCard } from "@/components/item/Card";
import { Card as MonsterCard } from "@/components/monster/Card";
import { ReactionsBatch } from "@/components/ReactionsBatch";
import { RandomTableCard } from "@/components/random-table/RandomTableCard";
import { Card as SchoolCard } from "@/components/school/Card";
import { SubclassMiniCard } from "@/components/subclass/SubclassMiniCard";
import { auth } from "@/lib/auth";
import * as db from "@/lib/db";
import { listConditionsForDiscordId, listOfficialConditions } from "@/lib/db";
import { getEntityImageVersion } from "@/lib/entity-image-version";
import { toHazardMonsterView } from "@/lib/services/hazards";
import { SITE_NAME } from "@/lib/utils/branding";
import { deslugify, slugify } from "@/lib/utils/slug";
import { getCollectionImageUrl, getCollectionUrl } from "@/lib/utils/url";

// By Type display order.
const SECTIONS = [
  "Monsters",
  "Hazards",
  "Items",
  "Companions",
  "Ancestries",
  "Backgrounds",
  "Subclasses",
  "Spells",
  "Classes",
  "Rules",
  "Tables",
] as const;

interface CollectionEntry {
  section: (typeof SECTIONS)[number];
  name: string;
  card: ReactNode;
}

const GRID_CLASSES =
  "grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 print:grid-cols-3 items-start";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const uid = deslugify(id);
  if (!uid) return {};
  const collection = await db.getCollection(uid);
  if (!collection) return {};

  if (id !== slugify(collection)) {
    return permanentRedirect(getCollectionUrl(collection));
  }

  const creatorText = collection.creator?.displayName
    ? ` by ${collection.creator.displayName}`
    : "";

  const monsterCount = collection.monsters?.length || 0;
  const itemCount = collection.items?.length || 0;
  const monsterText =
    monsterCount > 0
      ? `${monsterCount} monster${monsterCount !== 1 ? "s" : ""}`
      : "";
  const itemText =
    itemCount > 0 ? `${itemCount} item${itemCount !== 1 ? "s" : ""}` : "";
  const countText = [monsterText, itemText].filter(Boolean).join(", ");
  const description = `${countText}${creatorText}`;
  const imageUrl =
    collection.visibility === "public"
      ? `${getCollectionImageUrl(collection)}?${getEntityImageVersion({ ...collection, likeCount: undefined })}`
      : undefined;

  return {
    title: collection.name,
    description: `${collection.name} - ${countText}${creatorText} | ${SITE_NAME}`,
    openGraph: {
      title: collection.name,
      description: description,
      type: "article",
      url: getCollectionUrl(collection),
      ...(imageUrl
        ? { images: [{ url: imageUrl, alt: collection.name }] }
        : {}),
    },
    twitter: {
      card: imageUrl ? "summary_large_image" : "summary",
      title: collection.name,
      description: description,
      ...(imageUrl ? { images: [imageUrl] } : {}),
    },
  };
}

export default async function ShowCollectionView({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ imagePreview?: string }>;
}) {
  const { id } = await params;
  const { imagePreview } = await searchParams;
  const session = await auth();

  const uid = deslugify(id);
  if (!uid) return notFound();
  const collection = await db.getCollection(uid, session?.user?.discordId);
  if (!collection) return notFound();

  if (id !== slugify(collection)) {
    return permanentRedirect(getCollectionUrl(collection));
  }

  if (imagePreview === "overview") {
    if (collection.visibility !== "public") return notFound();
    return <CollectionImagePreview collection={collection} />;
  }

  const [officialConditions, userConditions] = await Promise.all([
    listOfficialConditions(),
    listConditionsForDiscordId(collection.creator.discordId),
  ]);
  const conditions = [...officialConditions, ...userConditions];
  if (
    collection.visibility === "private" &&
    collection.creator.discordId !== session?.user.discordId
  ) {
    notFound();
  }

  const isCreator = session?.user?.discordId === collection.creator.discordId;
  const isEmpty =
    collection.monsters.length === 0 &&
    collection.items.length === 0 &&
    collection.companions.length === 0 &&
    collection.ancestries.length === 0 &&
    collection.backgrounds.length === 0 &&
    collection.subclasses.length === 0 &&
    collection.spellSchools.length === 0 &&
    collection.classes.length === 0 &&
    collection.customRules.length === 0 &&
    collection.randomTables.length === 0;

  const entries: CollectionEntry[] = [
    ...collection.monsters.map(
      (m): CollectionEntry => ({
        section: m.hazard ? "Hazards" : "Monsters",
        name: m.name,
        card: (
          <MonsterCard
            key={m.id}
            monster={m.hazard ? toHazardMonsterView(m) : m}
            creator={m.creator}
          />
        ),
      })
    ),
    ...collection.items.map((item) => ({
      section: "Items" as const,
      name: item.name,
      card: (
        <ItemCard
          key={item.id}
          item={item}
          creator={item.creator}
          trimDescription
        />
      ),
    })),
    ...collection.companions.map((c) => ({
      section: "Companions" as const,
      name: c.name,
      card: <CompanionCard key={c.id} companion={c} creator={c.creator} />,
    })),
    ...collection.ancestries.map((ancestry) => ({
      section: "Ancestries" as const,
      name: ancestry.name,
      card: <AncestryCard key={ancestry.id} ancestry={ancestry} />,
    })),
    ...collection.backgrounds.map((background) => ({
      section: "Backgrounds" as const,
      name: background.name,
      card: <BackgroundCard key={background.id} background={background} />,
    })),
    ...collection.subclasses.map((subclass) => ({
      section: "Subclasses" as const,
      name: subclass.name,
      card: <SubclassMiniCard key={subclass.id} subclass={subclass} />,
    })),
    ...collection.spellSchools.map((school) => ({
      section: "Spells" as const,
      name: school.name,
      card: <SchoolCard key={school.id} spellSchool={school} mini={true} />,
    })),
    ...collection.classes.map((c) => ({
      section: "Classes" as const,
      name: c.name,
      card: <ClassMiniCard key={c.id} classEntity={c} />,
    })),
    ...collection.customRules.map((rule) => ({
      section: "Rules" as const,
      name: rule.name,
      card: <CustomRuleMiniCard key={rule.id} customRule={rule} />,
    })),
    ...collection.randomTables.map((table) => ({
      section: "Tables" as const,
      name: table.name,
      card: <RandomTableCard key={table.id} randomTable={table} />,
    })),
  ];
  const byName = (a: CollectionEntry, b: CollectionEntry) =>
    a.name.localeCompare(b.name);
  const alphabetical = collection.displayOrder === "alphabetical";
  const sections = alphabetical
    ? []
    : SECTIONS.map((title) => ({
        title,
        cards: entries
          .filter((e) => e.section === title)
          .sort(byName)
          .map((e) => e.card),
      })).filter(({ cards }) => cards.length > 0);

  return (
    <div>
      <CollectionHeader
        collection={collection}
        showEditDeleteButtons={isCreator}
        conditions={conditions}
      />

      {isEmpty ? (
        <p className="text-center text-muted-foreground py-8">
          This collection is empty.
        </p>
      ) : (
        <ReactionsBatch
          pages={[
            {
              entityType: "monster",
              ids: collection.monsters.map(({ id }) => id),
            },
            { entityType: "item", ids: collection.items.map(({ id }) => id) },
            {
              entityType: "companion",
              ids: collection.companions.map(({ id }) => id),
            },
            {
              entityType: "ancestry",
              ids: collection.ancestries.map(({ id }) => id),
            },
            {
              entityType: "background",
              ids: collection.backgrounds.map(({ id }) => id),
            },
            {
              entityType: "subclass",
              ids: collection.subclasses.map(({ id }) => id),
            },
            {
              entityType: "spellSchool",
              ids: collection.spellSchools.map(({ id }) => id),
            },
            {
              entityType: "class",
              ids: collection.classes.map(({ id }) => id),
            },
          ]}
        >
          {!alphabetical ? (
            <div className="flex flex-col gap-8">
              {sections.map(({ title, cards }) => (
                <section key={title}>
                  {sections.length > 1 && (
                    <h2 className="font-slab font-bold text-2xl mb-4">
                      {title}
                    </h2>
                  )}
                  <div className={GRID_CLASSES}>{cards}</div>
                </section>
              ))}
            </div>
          ) : (
            <div className={GRID_CLASSES}>
              {entries.sort(byName).map((e) => e.card)}
            </div>
          )}
        </ReactionsBatch>
      )}
    </div>
  );
}
