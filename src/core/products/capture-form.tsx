"use client";
// «Capturar producto» (docs/product-capture.md): 1 to 3 photos, reduced in the browser as they are
// chosen, and uploaded together on «Guardar captura». Choosing a photo uploads nothing.

import Image from "next/image";
import { Link } from "@/shared/ui/link";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { finishCapture, startCapture } from "@/core/products/capture-actions";
import {
  CAPTURE_BUCKET,
  type Photo,
  photoName,
  reducePhoto,
} from "@/core/products/capture-photo";
import { captureName } from "@/core/products/captures";
import type { FormState } from "@/shared/forms";
import { fileSize } from "@/shared/format";
import { createClient } from "@/shared/supabase/browser";
import { Button, buttonVariants } from "@/shared/ui/button";
import { ActionForm, Field, Input, SubmitButton } from "@/shared/ui/form";
import {
  CameraIcon,
  DeleteIcon,
  GalleryIcon,
  LoadingIcon,
  SavedIcon,
} from "@/shared/ui/icons";
import { useUnsavedChanges } from "@/shared/ui/unsaved-changes";

type Slot =
  | { state: "empty" }
  | { state: "preparing" }
  | ({ state: "ready"; url: string } & Photo);

const EMPTY: Slot[] = [
  { state: "empty" },
  { state: "empty" },
  { state: "empty" },
];
const free = (slot: Slot | undefined) => {
  if (slot?.state === "ready") URL.revokeObjectURL(slot.url);
};

export function CaptureForm({
  supplierNames,
  nextNumber,
}: Readonly<{ supplierNames: string[]; nextNumber: number }>) {
  const [slots, setSlots] = useState(EMPTY);
  const [saved, setSaved] = useState<string | null>(null);
  const [next, setNext] = useState(nextNumber);
  // Photos prepared and not saved are lost on leaving: they count as unsaved changes (ActionForm
  // cannot see them, files are not in its snapshot). Saved, or «Capturar otro», they stop counting.
  const guard = useUnsavedChanges();
  const guardId = useId();
  const photosBox = useRef<HTMLFieldSetElement>(null);
  const holdsPhotos = saved === null && slots.some((s) => s.state !== "empty");
  useEffect(() => {
    guard.setDirty(
      guardId,
      holdsPhotos,
      () => photosBox.current?.querySelector("button") ?? null,
    );
    return () => guard.setDirty(guardId, false);
  }, [guard, guardId, holdsPhotos]);
  // The save runs after a render: it reads the photos from here.
  const current = useRef(slots);
  useEffect(() => {
    current.current = slots;
  }, [slots]);
  // A capture already created: «Guardar captura» again retries its upload instead of creating another.
  const started = useRef<{
    id: string;
    number: number;
    name: string | null;
    folder: string;
  }>(null);
  // One save at a time (a second Enter while sending would create a second capture).
  const saving = useRef(false);
  // A reduction that finishes after its slot changed (another photo, «Quitar», leaving the page) is dropped.
  const turns = useRef([0, 0, 0]);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      current.current.forEach(free);
    };
  }, []);
  // After saving, the focus goes to the message, so it is read out and the keyboard starts there.
  const savedMessage = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (saved !== null) savedMessage.current?.focus();
  }, [saved]);

  const put = (index: number, slot: Slot) =>
    setSlots((all) => all.map((s, i) => (i === index ? slot : s)));
  const nextTurn = (index: number) => {
    turns.current[index] = (turns.current[index] ?? 0) + 1;
    return turns.current[index];
  };

  async function choose(index: number, file: File | undefined) {
    if (!file) return;
    const turn = nextTurn(index);
    free(current.current[index]);
    put(index, { state: "preparing" });
    const photo = await reducePhoto(file);
    if (!mounted.current || turns.current[index] !== turn) return;
    put(index, {
      state: "ready",
      ...photo,
      url: URL.createObjectURL(photo.blob),
    });
  }

  function remove(index: number) {
    nextTurn(index);
    free(current.current[index]);
    put(index, { state: "empty" });
  }

  function captureAnother() {
    current.current.forEach(free);
    setSlots(EMPTY);
    setSaved(null);
  }

  async function save(previous: FormState, formData: FormData) {
    if (saving.current) return previous;
    saving.current = true;
    try {
      return await upload(formData);
    } finally {
      saving.current = false;
    }
  }

  async function upload(formData: FormData): Promise<FormState> {
    const all = current.current;
    if (all.some((s) => s.state === "preparing"))
      return { error: "Espera a que terminen de prepararse las fotos." };
    const photos = all.flatMap((s, slot) =>
      s.state === "ready"
        ? [{ name: photoName(slot, s.blob.type), blob: s.blob }]
        : [],
    );
    // The button only sends with a photo; this covers one removed while it was sending.
    if (photos.length === 0) return { error: "Añade al menos una foto." };
    if (photos.some((p) => !p.name))
      return {
        error:
          "Una foto tiene un formato que no se admite: usa JPEG, PNG, WebP o HEIC.",
      };

    if (!started.current) {
      const result = await startCapture(formData);
      if (!("id" in result)) return result;
      started.current = result;
    }
    const capture = started.current;
    // shortcut: a photo removed between a failed save and its retry stays in the bucket and is counted; delete the capture from Capturas if that happens.
    const storage = createClient().storage.from(CAPTURE_BUCKET);
    const uploads = await Promise.all(
      photos.map((p) =>
        storage.upload(`${capture.folder}/${p.name}`, p.blob, {
          upsert: true,
          contentType: p.blob.type,
        }),
      ),
    );
    if (uploads.some((u) => u.error))
      return {
        error:
          "No se pudo guardar. Revisa la conexión y vuelve a pulsar «Guardar captura».",
      };

    const done = await finishCapture(capture.id);
    if (done.error) return done;
    started.current = null;
    setNext(capture.number + 1);
    setSaved(captureName(capture));
    // The page says «Guardado como …» itself: no toast on top.
    return { ok: true, message: "" };
  }

  if (saved !== null)
    return (
      <div className="notice space-y-4 border-success bg-success-container text-on-success-container">
        <div className="space-y-1">
          <p
            ref={savedMessage}
            tabIndex={-1}
            className="flex items-center gap-2 text-lg font-semibold focus:outline-none"
          >
            <SavedIcon />
            Guardado como {saved}
          </p>
          <p className="text-sm">Queda pendiente en Capturas.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button type="button" onClick={captureAnother}>
            Capturar otro
          </Button>
          <Link
            href="/products/captures"
            className={buttonVariants({ variant: "secondary" })}
          >
            Ver capturas
          </Link>
        </div>
      </div>
    );

  const ready = slots.flatMap((s) =>
    s.state === "ready" ? [s.blob.size] : [],
  );
  const preparing = slots.some((s) => s.state === "preparing");
  const preparingNames = slots
    .flatMap((s, i) => (s.state === "preparing" ? [`foto ${i + 1}`] : []))
    .join(" y ");
  let help = "Falta una foto";
  if (preparing) help = "Preparando fotos…";
  else if (ready.length > 0)
    help = `Se subirán ${fileSize(ready.reduce((a, b) => a + b, 0))}`;

  return (
    <ActionForm action={save} className="space-y-6">
      <fieldset ref={photosBox} className="space-y-2">
        <legend className="font-semibold">Fotos</legend>
        <p className="muted text-sm">
          De 1 a 3 fotos: el producto, su etiqueta o el precio, lo que tengas.
        </p>
        {/* One region, always there, so a screen reader hears the photo being prepared. */}
        <p role="status" className="sr-only">
          {preparing ? `Preparando ${preparingNames}…` : ""}
        </p>
        <div className="grid max-w-xl grid-cols-3 gap-2 sm:gap-4">
          {slots.map((slot, index) => (
            <PhotoSlot
              // biome-ignore lint/suspicious/noArrayIndexKey: the three slots are fixed and never reordered.
              key={index}
              index={index}
              slot={slot}
              onChoose={(file) => choose(index, file)}
              onRemove={() => remove(index)}
            />
          ))}
        </div>
      </fieldset>

      <div className="card">
        <div className="form-grid">
          <Field
            label="Nombre (opcional)"
            name="name"
            hint={`Si lo dejas vacío, se guarda como Producto ${next}.`}
          >
            <Input name="name" maxLength={120} autoComplete="off" />
          </Field>
          <Field label="Proveedor (opcional)" name="supplier">
            <Input
              name="supplier"
              list="capture-suppliers"
              maxLength={120}
              autoComplete="off"
            />
          </Field>
          <datalist id="capture-suppliers">
            {supplierNames.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
          <Field label="Nota (opcional)" name="notes" wide>
            <Input name="notes" maxLength={500} autoComplete="off" />
          </Field>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {/* Waits, still focusable, until there is a photo ready: its help says why. */}
        <SubmitButton
          disabled={ready.length === 0 || preparing}
          aria-describedby="capture-help"
          className="w-full sm:w-auto"
        >
          Guardar captura
        </SubmitButton>
        <span id="capture-help" className="muted text-sm">
          {help}
        </span>
      </div>
    </ActionForm>
  );
}

const pickButton =
  "flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1 rounded-md border border-outline-variant bg-surface-container-lowest px-1 text-sm font-semibold text-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary";

/** What opens a photo: a label holding its hidden file input. With `camera`, the phone opens its rear camera. */
function PhotoPicker({
  camera,
  label,
  className,
  onChoose,
  children,
}: Readonly<{
  camera?: boolean;
  label: string;
  className: string;
  onChoose: (file: File | undefined) => void;
  children: ReactNode;
}>) {
  return (
    <label className={className}>
      {children}
      <input
        type="file"
        accept="image/*"
        capture={camera ? "environment" : undefined}
        className="sr-only"
        aria-label={label}
        onChange={(event) => {
          onChoose(event.currentTarget.files?.[0]);
          // The same file chosen again still counts as a change.
          event.currentTarget.value = "";
        }}
      />
    </label>
  );
}

function PhotoSlot({
  index,
  slot,
  onChoose,
  onRemove,
}: Readonly<{
  index: number;
  slot: Slot;
  onChoose: (file: File | undefined) => void;
  onRemove: () => void;
}>) {
  const name = `foto ${index + 1}`;
  return (
    <div className="min-w-0 space-y-1">
      <p className="text-sm font-semibold">Foto {index + 1}</p>
      <div className="relative aspect-square">
        {/* Two buttons, not one input: since Android 14, Chrome opens the gallery for `accept="image/*"` and offers no camera (docs/product-capture.md, decision 3). */}
        {slot.state === "empty" && (
          <div className="flex size-full flex-col gap-1 rounded-md border border-dashed border-outline bg-surface-container-low p-1">
            <PhotoPicker
              camera
              label={`Cámara, ${name}`}
              className={pickButton}
              onChoose={onChoose}
            >
              <CameraIcon />
              Cámara
            </PhotoPicker>
            <PhotoPicker
              label={`Galería, ${name}`}
              className={pickButton}
              onChoose={onChoose}
            >
              <GalleryIcon />
              Galería
            </PhotoPicker>
          </div>
        )}
        {slot.state === "preparing" && (
          <p className="flex size-full flex-col items-center justify-center gap-1 rounded-md border border-dashed border-outline bg-surface-container-low text-sm text-on-surface-variant">
            <LoadingIcon className="motion-safe:animate-spin" />
            Preparando…
          </p>
        )}
        {slot.state === "ready" && (
          <>
            <PhotoPicker
              label={`Cambiar ${name}`}
              className="relative flex size-full cursor-pointer overflow-hidden rounded-md border border-outline-variant has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
              onChoose={onChoose}
            >
              <Image
                src={slot.url}
                alt=""
                fill
                unoptimized
                sizes="(min-width: 640px) 12rem, 33vw"
                className="object-cover"
              />
              {/* Says what a tap does; the input's name («Cambiar foto 1») contains it. */}
              <span className="absolute bottom-1 left-1 rounded-sm bg-surface-container-lowest px-1.5 py-0.5 text-xs font-semibold text-primary">
                Cambiar
              </span>
            </PhotoPicker>
            {/* Not DeleteButton: nothing is deleted, the photo only leaves this form (it was never uploaded). */}
            <Button
              type="button"
              variant="danger"
              onClick={onRemove}
              aria-label={`Quitar ${name}`}
              className="absolute top-1 right-1 size-11 p-0"
            >
              <DeleteIcon />
            </Button>
          </>
        )}
      </div>
      {slot.state === "ready" && (
        <p className="muted text-xs">
          {slot.reduced
            ? fileSize(slot.blob.size)
            : `Sin reducir · ${fileSize(slot.blob.size)}`}
        </p>
      )}
    </div>
  );
}
