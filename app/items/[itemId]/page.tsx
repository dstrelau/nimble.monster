import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { ItemCollections } from "@/app/items/ItemCollections";
import { ItemDetailActions } from "@/app/items/ItemDetailActions";
import { ItemRemixes } from "@/app/items/ItemRemixes";
import { AddToCollectionDialog } from "@/components/collection/AddToCollectionDialog";
import { DetailActionBar } from "@/components/DetailActionBar";
import { HydratedEntityDetail } from "@/components/HydratedEntityDetail";
import { Card } from "@/components/item/Card";
import { auth } from "@/lib/auth";
import { getEntityImageVersion } from "@/lib/entity-image-version";
import { isPrivateImageRender } from "@/lib/private-image-render";
import { itemsService } from "@/lib/services/items";
import { SITE_NAME } from "@/lib/utils/branding";
import { deslugify, slugify } from "@/lib/utils/slug";
import { getItemImageUrl, getItemUrl } from "@/lib/utils/url";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ itemId: string }>;
}): Promise<Metadata> {
  const { itemId } = await params;
  const uid = deslugify(itemId);
  if (!uid) return {};
  const item = await itemsService.getPublicItem(uid);
  if (!item) return {};

  if (itemId !== slugify(item)) {
    return permanentRedirect(getItemUrl(item));
  }

  const creatorText = item.creator ? ` by ${item.creator.displayName}` : "";
  const itemInfo = item.kind || "Item";
  const imageUrl = `${getItemImageUrl(item)}?${getEntityImageVersion(item)}`;

  return {
    title: item.name,
    description: `${item.name} - ${itemInfo}${creatorText} | ${SITE_NAME}`,
    openGraph: {
      title: item.name,
      description: `${itemInfo}${creatorText}`,
      type: "article",
      url: getItemUrl(item),
      images: [
        {
          url: imageUrl,
          alt: item.name,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: item.name,
      description: `${itemInfo}${creatorText}`,
      images: [imageUrl],
    },
  };
}

export default async function ItemPage({
  params,
}: {
  params: Promise<{ itemId: string }>;
}) {
  const session = await auth();
  const { itemId } = await params;

  const uid = deslugify(itemId);
  if (!uid) return notFound();
  const item = await itemsService.getItem(uid);
  if (!item) return notFound();

  const viewer = session?.user?.discordId;
  const isOwner = Boolean(viewer && viewer === item.creator.discordId);
  if (
    item.visibility !== "public" &&
    !isOwner &&
    !(await isPrivateImageRender(getItemUrl(item)))
  ) {
    return notFound();
  }

  if (itemId !== slugify(item)) {
    return permanentRedirect(getItemUrl(item));
  }

  const collections = await itemsService.getItemCollections(uid);
  const remixes = await itemsService.getItemRemixes(uid);

  return (
    <HydratedEntityDetail
      authenticated={Boolean(session?.user?.id)}
      entityType="item"
      entityId={item.id}
      creatorDiscordId={item.creator?.discordId}
      viewerDiscordId={session?.user?.discordId}
    >
      <div>
        <DetailActionBar>
          {session?.user && (
            <>
              <ItemDetailActions item={item} isOwner={isOwner} />
              <AddToCollectionDialog type="item" itemId={item.id} />
            </>
          )}
        </DetailActionBar>
        <div className="flex justify-center">
          <div className="flex flex-col items-center gap-12 max-w-sm w-full">
            <Card item={item} creator={item.creator} link={false} />
            <ItemCollections collections={collections} />
            <ItemRemixes remixes={remixes} />
          </div>
        </div>
      </div>
    </HydratedEntityDetail>
  );
}
