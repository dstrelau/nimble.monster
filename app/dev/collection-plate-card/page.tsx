import type { Metadata } from "next";
import { CollectionPlateCardLab } from "./CollectionPlateCardLab";

export const metadata: Metadata = {
  title: "Collection Plate Card Lab",
  robots: { index: false, follow: false },
};

export default function CollectionPlateCardLabPage() {
  return <CollectionPlateCardLab />;
}
