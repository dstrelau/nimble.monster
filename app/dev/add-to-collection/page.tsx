import type { Metadata } from "next";
import { AddToCollectionLab } from "./AddToCollectionLab";

export const metadata: Metadata = {
  title: "Add to Collection Lab",
  robots: { index: false, follow: false },
};

export default function AddToCollectionLabPage() {
  return <AddToCollectionLab />;
}
