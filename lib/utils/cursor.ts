import { decode, encode } from "@msgpack/msgpack";

export type CursorData =
  | { sort: "name" | "-name"; value: string; id: string }
  | { sort: "createdAt" | "-createdAt"; value: string; id: string }
  | { sort: "level" | "-level"; value: number; id: string }
  | { sort: "-likes"; value: number; id: string };

export function encodeCursor(data: CursorData): string {
  const packed = encode(data);
  return Buffer.from(packed).toString("base64url");
}

export function decodeCursor(
  cursor: string | null | undefined,
  sort?: string
): CursorData | null {
  if (!cursor) return null;
  let data: CursorData;
  try {
    const buffer = Buffer.from(cursor, "base64url");
    data = decode(buffer) as CursorData;

    if (!data.sort || !data.id) {
      return null;
    }
  } catch {
    return null;
  }
  if (sort !== undefined && data.sort !== sort) {
    throw new Error(
      `Cursor sort mismatch: cursor has '${data.sort}' but request has '${sort}'`
    );
  }
  return data;
}
