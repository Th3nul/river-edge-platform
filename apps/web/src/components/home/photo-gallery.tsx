"use client";

import Image from "next/image";
import { useRef, useState } from "react";

type Photo = {
  readonly src: string;
  readonly alt: string;
};

type GalleryProps = {
  readonly photos: readonly Photo[];
  readonly preview: boolean;
};

export function PhotoGallery({ photos, preview }: GalleryProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const [index, setIndex] = useState(0);
  const [opened, setOpened] = useState(false);

  const current = photos[index];

  if (!photos.length) return null;

  function move(direction: number) {
    setIndex((previous) =>
      (previous + direction + photos.length) % photos.length
    );
  }

  function openPhoto(position: number, button: HTMLButtonElement) {
    opener.current = button;
    setIndex(position);
    setOpened(true);
    dialog.current?.showModal();
  }

  return (
    <section
      id="gallery"
      className="stay-gallery"
      aria-labelledby="gallery-heading"
    >
      <div className="property-shell">
        <div className="stay-gallery-heading">
          <div>
            <p className="property-kicker">Gallery</p>
            <h2 id="gallery-heading" className="property-heading">
              A closer look.
            </h2>
          </div>

          <button
            type="button"
            className="stay-text-action"
            aria-haspopup="dialog"
            onClick={(event) => openPhoto(0, event.currentTarget)}
          >
            View all {photos.length} photos
            <span aria-hidden="true">&#8599;</span>
          </button>
        </div>

        <div className="stay-photo-grid">
          {photos.slice(0, 3).map((photo, position) => (
            <button
              key={photo.src}
              type="button"
              className="stay-photo"
              aria-label={`Open photo ${position + 1}: ${photo.alt}`}
              aria-haspopup="dialog"
              onClick={(event) =>
                openPhoto(position, event.currentTarget)
              }
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes={
                  position === 0
                    ? "(max-width: 700px) 100vw, 58vw"
                    : "(max-width: 700px) 50vw, 35vw"
                }
              />
            </button>
          ))}
        </div>

        {preview && (
          <p className="stay-preview-note">
            Sample photography for design preview.
          </p>
        )}
      </div>

      <dialog
        ref={dialog}
        className="stay-lightbox"
        aria-label="Property photo gallery"
        onClose={() => {
          setOpened(false);
          touch.current = null;
          opener.current?.focus();
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") {
            event.preventDefault();
            move(1);
          }

          if (event.key === "ArrowLeft") {
            event.preventDefault();
            move(-1);
          }
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            dialog.current?.close();
          }
        }}
      >
        <div className="stay-lightbox-content">
          <div className="stay-lightbox-top">
            <span aria-live="polite" aria-atomic="true">
              {String(index + 1).padStart(2, "0")}
              {" / "}
              {String(photos.length).padStart(2, "0")}
            </span>

            <button
              type="button"
              aria-label="Close gallery"
              onClick={() => dialog.current?.close()}
            >
              <span aria-hidden="true">&#215;</span>
            </button>
          </div>

          {opened && current && (
            <div
              className="stay-lightbox-image"
              onTouchStart={(event) => {
                const point = event.touches[0];

                touch.current =
                  event.touches.length === 1 && point
                    ? { x: point.clientX, y: point.clientY }
                    : null;
              }}
              onTouchCancel={() => {
                touch.current = null;
              }}
              onTouchEnd={(event) => {
                const start = touch.current;
                const end = event.changedTouches[0];

                touch.current = null;

                if (!start || !end) return;

                const dx = end.clientX - start.x;
                const dy = end.clientY - start.y;

                if (
                  Math.abs(dx) > 55 &&
                  Math.abs(dx) > Math.abs(dy) * 1.5
                ) {
                  move(dx < 0 ? 1 : -1);
                }
              }}
            >
              <Image
                key={current.src}
                src={current.src}
                alt={current.alt}
                fill
                sizes="100vw"
              />
            </div>
          )}

          <div className="stay-lightbox-bottom">
            <button
              type="button"
              aria-label="Previous photo"
              disabled={photos.length < 2}
              onClick={() => move(-1)}
            >
              <span aria-hidden="true">&#8592;</span>
            </button>

            <p aria-live="polite">{current?.alt}</p>

            <button
              type="button"
              aria-label="Next photo"
              disabled={photos.length < 2}
              onClick={() => move(1)}
            >
              <span aria-hidden="true">&#8594;</span>
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}
