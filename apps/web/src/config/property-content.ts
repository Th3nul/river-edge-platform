import { property, verifiedContent } from "./property";
import type { PropertyContent } from "./property";
import { sampleContent } from "./property-samples";

export const usingSampleContent =
  process.env.NODE_ENV === "development" &&
  process.env.SITE_ENV !== "production" &&
  process.env.SITE_ENV !== "staging";

export const propertyContent: PropertyContent =
  usingSampleContent ? sampleContent : verifiedContent;

if (usingSampleContent) {
  const rooms = propertyContent.rooms;

  const totalRooms = rooms.reduce(
    (total, room) => total + room.roomCount,
    0,
  );

  if (totalRooms !== property.roomCount) {
    throw new Error("Sample room allocation does not match property total.");
  }

  if (rooms.length !== property.categoryCount) {
    throw new Error("Sample category count does not match property total.");
  }

  const identifiers = new Set(rooms.map((room) => room.id));

  if (identifiers.size !== rooms.length) {
    throw new Error("Duplicate sample room category identifier.");
  }

  for (const room of rooms) {
    if (
      !Number.isInteger(room.roomCount) ||
      room.roomCount < 1 ||
      !Number.isInteger(room.capacity) ||
      room.capacity < 1
    ) {
      throw new Error("Invalid sample room configuration.");
    }
  }
}
