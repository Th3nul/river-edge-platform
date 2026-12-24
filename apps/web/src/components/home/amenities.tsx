import type { PropertyAmenity } from "@/config/property";

const paths: Record<string, string> = {
  wifi:
    "M3 9a14 14 0 0 1 18 0M6 13a9 9 0 0 1 12 0M9 17a4 4 0 0 1 6 0M12 20h.01",

  "air-conditioning":
    "M12 2v20M3.5 7l17 10M3.5 17l17-10M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4M20 14l-4 1 1 4M4 14l4 1-1 4M20 10l-4-1 1-4",

  bathroom:
    "M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM5 12V5a2 2 0 0 1 4 0v1M7 6h4M6 19l-1 2M18 19l1 2",

  parking:
    "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM10 17V7h3a3 3 0 0 1 0 6h-3",

  outdoor:
    "M4 4h4l3 10h9M6 14h14M8 14l-2 7M18 14l2 7M6 10h11",

  garden:
    "M20 3C8 3 4 8 4 14a6 6 0 0 0 6 6c7 0 10-8 10-17zM3 21 15 9M10 14v-4M10 14h5",

  breakfast:
    "M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 9h2a3 3 0 0 1 0 6h-2M3 22h17M7 2v3M11 2v3M15 2v3",

  river:
    "M2 7c3 0 3-2 6-2s3 2 6 2 3-2 8-2M2 13c3 0 3-2 6-2s3 2 6 2 3-2 8-2M2 19c3 0 3-2 6-2s3 2 6 2 3-2 8-2",
};

export function Amenities({
  amenities,
}: {
  amenities: readonly PropertyAmenity[];
}) {
  if (!amenities.length) return null;

  return (
    <section
      id="amenities"
      className="property-amenities"
      aria-labelledby="amenities-heading"
    >
      <div className="property-shell">
        <p className="property-kicker">During your stay</p>

        <h2 id="amenities-heading" className="property-heading">
          Amenities
        </h2>

        <ul className="property-amenities-grid">
          {amenities.map((item) => (
            <li key={item.id}>
              <svg
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.25"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={paths[item.id] ?? "M5 12l4 4L19 6"} />
              </svg>

              <span>{item.name}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
