import { slugify } from "./slug";

export function getBaseUrl(request?: Request): string {
  if (request) {
    const host = request.headers.get("host");
    if (host) {
      const protocol = request.headers.get("x-forwarded-proto") || "http";
      return `${protocol}://${host}`;
    }
  }

  return process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000";
}

// Monster URLs
export function getMonsterUrl(monster: {
  name: string;
  id: string;
  hazard?: boolean;
}): string {
  return `/${monster.hazard ? "hazards" : "monsters"}/${slugify(monster)}`;
}

export function getMonsterEditUrl(monster: {
  name: string;
  id: string;
  hazard?: boolean;
}): string {
  return `/${monster.hazard ? "hazards" : "monsters"}/${slugify(monster)}/edit`;
}

export function getMonsterImageUrl(monster: {
  name: string;
  id: string;
}): string {
  return `/monsters/${slugify(monster)}/image`;
}

export function getMonsterMarkdownUrl(
  monster: { name: string; id: string },
  options?: { format?: string }
): string {
  const path = `/monsters/${slugify(monster)}/markdown`;
  if (options?.format) {
    const params = new URLSearchParams({ format: options.format });
    return `${path}?${params.toString()}`;
  }
  return path;
}

// Item URLs
export function getItemUrl(item: { name: string; id: string }): string {
  return `/items/${slugify(item)}`;
}

export function getItemEditUrl(item: { name: string; id: string }): string {
  return `/items/${slugify(item)}/edit`;
}

export function getItemImageUrl(item: { name: string; id: string }): string {
  return `/items/${slugify(item)}/image`;
}

export function getItemMarkdownUrl(item: { name: string; id: string }): string {
  return `/items/${slugify(item)}/markdown`;
}

// Companion URLs
export function getCompanionUrl(companion: {
  id: string;
  name: string;
}): string {
  return `/companions/${slugify(companion)}`;
}

export function getCompanionEditUrl(companion: {
  id: string;
  name: string;
}): string {
  return `/companions/${slugify(companion)}/edit`;
}

export function getCompanionImageUrl(companion: {
  id: string;
  name: string;
}): string {
  return `/companions/${slugify(companion)}/image`;
}

// Collection URLs
export function getCollectionUrl(collection: {
  name: string;
  id: string;
}): string {
  return `/collections/${slugify(collection)}`;
}

export function getCollectionImageUrl(collection: {
  name: string;
  id: string;
}): string {
  return `/collections/${slugify(collection)}/image`;
}

export function getCollectionEditUrl(collection: {
  name: string;
  id: string;
}): string {
  return `/collections/${slugify(collection)}/edit`;
}

export function getCollectionExportUrl(collection: {
  name: string;
  id: string;
}): string {
  return `/collections/${slugify(collection)}/export`;
}

// Encounter URLs
export function getEncounterUrl(encounter: {
  name: string;
  id: string;
}): string {
  return `/encounters/${slugify(encounter)}`;
}

export function getEncounterEditUrl(encounter: {
  name: string;
  id: string;
}): string {
  return `/encounters/${slugify(encounter)}/edit`;
}

// Adventure URLs
export function getAdventureUrl(adventure: {
  name: string;
  id: string;
}): string {
  return `/adventures/${slugify(adventure)}`;
}

export function getAdventureEditUrl(adventure: {
  name: string;
  id: string;
}): string {
  return `/adventures/${slugify(adventure)}/edit`;
}

// Random table URLs
export function getRandomTableUrl(table: { name: string; id: string }): string {
  return `/tables/${slugify(table)}`;
}

export function getRandomTableEditUrl(table: {
  name: string;
  id: string;
}): string {
  return `/tables/${slugify(table)}/edit`;
}

// Custom rule URLs
export function getCustomRuleUrl(rule: { name: string; id: string }): string {
  return `/custom-rules/${slugify(rule)}`;
}

export function getCustomRuleEditUrl(rule: {
  name: string;
  id: string;
}): string {
  return `/custom-rules/${slugify(rule)}/edit`;
}

export function getFamilyUrl(family: { name: string; id: string }): string {
  return `/families/${slugify(family)}`;
}

export function getFamilyImageUrl(family: {
  name: string;
  id: string;
}): string {
  return `/families/${slugify(family)}/image`;
}

export function getFamilyEditUrl(family: { name: string; id: string }): string {
  return `/families/${slugify(family)}/edit`;
}

export function getSpellSchoolUrl(spellSchool: {
  name: string;
  id: string;
}): string {
  return `/spell-schools/${slugify(spellSchool)}`;
}

export function getSpellSchoolImageUrl(spellSchool: {
  name: string;
  id: string;
}): string {
  return `/spell-schools/${slugify(spellSchool)}/image`;
}

export function getSpellSchoolEditUrl(spellSchool: {
  name: string;
  id: string;
}): string {
  return `/spell-schools/${slugify(spellSchool)}/edit`;
}

// Subclass URLs
export function getSubclassSlug(subclass: {
  namePreface?: string;
  name: string;
  id: string;
}): string {
  return slugify({
    id: subclass.id,
    name: subclass.namePreface
      ? `${subclass.namePreface} ${subclass.name}`
      : subclass.name,
  });
}
export function getSubclassUrl(subclass: {
  namePreface?: string;
  name: string;
  id: string;
}): string {
  return `/subclasses/${getSubclassSlug(subclass)}`;
}

export function getSubclassEditUrl(subclass: {
  namePreface?: string;
  name: string;
  id: string;
}): string {
  return `${getSubclassUrl(subclass)}/edit`;
}

// Background URLs
export function getBackgroundUrl(background: {
  name: string;
  id: string;
}): string {
  return `/backgrounds/${slugify(background)}`;
}

export function getBackgroundEditUrl(background: {
  name: string;
  id: string;
}): string {
  return `/backgrounds/${slugify(background)}/edit`;
}

// Ancestry URLs
export function getAncestryUrl(ancestry: { name: string; id: string }): string {
  return `/ancestries/${slugify(ancestry)}`;
}

export function getAncestryEditUrl(ancestry: {
  name: string;
  id: string;
}): string {
  return `/ancestries/${slugify(ancestry)}/edit`;
}

// User URLs
export function getUserUrl(user: { username: string }): string {
  return `/u/${user.username}`;
}

// Award URLs
export function getAwardUrl(award: { slug: string }): string {
  return `/awards/${award.slug}`;
}

// Class URLs
export function getClassSlug(classEntity: {
  name: string;
  id: string;
}): string {
  return slugify(classEntity);
}

export function getClassUrl(classEntity: { name: string; id: string }): string {
  return `/classes/${getClassSlug(classEntity)}`;
}

export function getClassEditUrl(classEntity: {
  name: string;
  id: string;
}): string {
  return `/classes/${getClassSlug(classEntity)}/edit`;
}
