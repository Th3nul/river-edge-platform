import type { PropertyContent } from "./property";

/**
 * Local development content only.
 *
 * Replace with verified property information before publication.
 * These values must never seed operational records or determine
 * availability, occupancy, invoices or financial calculations.
 */
export const sampleContent: PropertyContent = {
  introduction: "A slower rhythm of life.",

  description:
    "Wake to the quiet of the river, take your time over breakfast and spend the afternoon surrounded by greenery. River Edge Bungalow is a place to settle in and enjoy the slower moments of the day.",

  rooms: [
    {
      id: "standard-double",
      name: "Standard Double Room",
      description:
        "A simple, comfortable space for two, with natural light and a quiet atmosphere.",
      roomCount: 2,
      capacity: 2,
      bedDescription: "One double bed",
      features: [
        "Air conditioning",
        "Private bathroom",
        "Complimentary Wi-Fi",
      ],
    },
    {
      id: "deluxe-double",
      name: "Deluxe Double Room",
      description:
        "A little more room to unwind, with warm interiors and a comfortable seating area.",
      roomCount: 2,
      capacity: 2,
      bedDescription: "One queen bed",
      features: [
        "Air conditioning",
        "Private bathroom",
        "Seating area",
      ],
    },
    {
      id: "superior-river-view",
      name: "Superior River View Room",
      description:
        "Enjoy a peaceful morning overlooking the river from your own private space.",
      roomCount: 1,
      capacity: 2,
      bedDescription: "One king bed",
      features: [
        "River view",
        "Private bathroom",
        "Air conditioning",
      ],
    },
    {
      id: "triple",
      name: "Triple Room",
      description:
        "A relaxed space for friends or small families travelling together.",
      roomCount: 1,
      capacity: 3,
      bedDescription: "One double and one single bed",
      features: [
        "Air conditioning",
        "Private bathroom",
        "Complimentary Wi-Fi",
      ],
    },
    {
      id: "family",
      name: "Family Room",
      description:
        "A spacious setting for families to spend time together and rest comfortably.",
      roomCount: 1,
      capacity: 4,
      bedDescription: "Two double beds",
      features: [
        "Family seating area",
        "Private bathroom",
        "Air conditioning",
      ],
    },
  ],

  amenities: [
    { id: "wifi", name: "Complimentary Wi-Fi" },
    { id: "air-conditioning", name: "Air conditioning" },
    { id: "bathroom", name: "Private bathrooms" },
    { id: "parking", name: "Free parking" },
    { id: "outdoor", name: "Outdoor seating" },
    { id: "garden", name: "Garden access" },
    { id: "breakfast", name: "Breakfast service" },
    { id: "river", name: "River views" },
  ],

  gallery: [
    {
      src: "/images/preview/bungalow.jpg",
      alt: "The shaded bungalow veranda",
    },
    {
      src: "/images/preview/superior-river-view.jpg",
      alt: "Superior river-view room",
    },
    {
      src: "/images/preview/deluxe-double.jpg",
      alt: "Deluxe double room",
    },
    {
      src: "/images/preview/standard-double.jpg",
      alt: "Standard double room",
    },
    {
      src: "/images/preview/triple.jpg",
      alt: "Triple room",
    },
    {
      src: "/images/preview/family.jpg",
      alt: "Family room",
    },
  ],

  checkIn: "2:00 PM",
  checkOut: "11:00 AM",
};
