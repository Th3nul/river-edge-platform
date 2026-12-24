export type PropertyImage = {
  readonly src: string;
  readonly alt: string;
};

export type RoomCategory = {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly roomCount: number;
  readonly capacity: number;
  readonly bedDescription: string;
  readonly features: readonly string[];
  readonly image?: PropertyImage;
};

export type PropertyAmenity = {
  readonly id: string;
  readonly name: string;
};

export type PropertyContent = {
  readonly introduction: string;
  readonly description: string;
  readonly rooms: readonly RoomCategory[];
  readonly amenities: readonly PropertyAmenity[];
  readonly gallery: readonly PropertyImage[];
  readonly introductionImage?: PropertyImage;
  readonly checkIn?: string;
  readonly checkOut?: string;
  readonly address?: string;
  readonly directionsUrl?: string;
};

export const property = {
  country: "Sri Lanka",
  roomCount: 7,
  categoryCount: 5,
  currency: "LKR",
  language: "en",
  timeZone: "Asia/Colombo",
} as const;

export const verifiedContent: PropertyContent = {
  introduction: "River Edge Bungalow",
  description:
    "Discover seven rooms across five accommodation categories at River Edge Bungalow in Sri Lanka.",
  rooms: [],
  amenities: [],
  gallery: [],
};
