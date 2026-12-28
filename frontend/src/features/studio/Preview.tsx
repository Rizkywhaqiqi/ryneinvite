import { bundled } from "@/features/media/bundled";
import { useState, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import InvitationRenderer from "../invitation-runtime/InvitationRenderer";
import { demoContentFor } from "../invitation-runtime/demo";
import { variation, type Manifest } from "./manifest";
import type { MotionSlot } from "./motion";
import { slots, type Layers } from "./models";

// Give device previews their own viewport so media queries and vh work as on a phone.
export function Preview({
  design,
  width,
  cover,
  slot,
  sample,
  guest,
  focus,
  height = 640,
}: {
  height?: number;
  focus?: MotionSlot;
  sample: string;
  guest: string;
  design: Manifest;
  width: number;
  cover: boolean;
  slot: keyof Layers;
}) {
  const [body, setBody] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    body?.ownerDocument.defaultView?.scrollTo(0, 0);
    if (cover && !focus)
      body?.ownerDocument.defaultView?.frameElement?.scrollIntoView({
        block: "center",
        inline: "nearest",
      });
  }, [body, cover, focus, design.master, design.scene]);
  useLayoutEffect(() => {
    if (!body || !focus) return;
    const win = body.ownerDocument.defaultView!;
    let frame = 0;
    const jump = () => {
      const el = body.querySelector<HTMLElement>('[data-shot="' + focus + '"]');
      if (!el) return;
      const target = el.closest<HTMLElement>("[data-cine-stop]") ?? el;
      win.scrollTo({
        top:
          focus === "cover" || focus === "header"
            ? 0
            : win.scrollY +
              target.getBoundingClientRect().top -
              (el.closest("[data-cine-stop]")
                ? 110
                : Math.max(0, (win.innerHeight - el.offsetHeight) / 2)),
        behavior: "instant",
      });
      observer.disconnect();
    };
    const observer = new win.MutationObserver(() => {
      win.cancelAnimationFrame(frame);
      frame = win.requestAnimationFrame(jump);
    });
    observer.observe(body, { childList: true, subtree: true });
    frame = win.requestAnimationFrame(jump);
    return () => {
      observer.disconnect();
      win.cancelAnimationFrame(frame);
    };
  }, [body, focus, width, height]);
  const template = variation(design, 0);
  const demo = demoContentFor(template);
  if (sample.trim()) demo.cover.title = sample.trim();
  const scene = design.schema >= 4;
  if (scene) {
    if (focus === "story" && !demo.story.items.length)
      demo.story = {
        enabled: true,
        items: [
          {
            id: "sample",
            title: "Pertemuan pertama",
            date: "Mei 2025",
            text: "Sebuah pertemuan singkat menjadi awal perjalanan kami.",
            image: "",
          },
        ],
      };
    demo.gallery = [
      template.thumbnail,
      bundled("/covers/telaga.svg"),
      bundled("/covers/savana.svg"),
    ];
    demo.dressCode = {
      enabled: true,
      text: "Krem, hijau zaitun atau cokelat muda",
    };
    demo.contact = { enabled: true, phone: "", email: "contoh@example.org" };
    demo.gift.enabled = design.master !== "essential";
    demo.gift.addresses = [
      {
        id: "example",
        recipient: "Keluarga",
        address: "Jalan Melati 12",
        phone: "",
        note: "",
        hidden: false,
      },
    ];
    demo.guestbook.enabled = true;
    if (!demo.sectionsOrder.includes("guestbook"))
      demo.sectionsOrder.push("guestbook");
  }
  const renderer = (
    <InvitationRenderer
      key={design.master + design.scene + cover + design.start}
      content={demo}
      guestName={guest.trim()}
      compact={!scene}
      mode="preview"
      skipCover={!cover}
    />
  );
  if (!scene)
    return (
      <div
        className="relative mx-auto h-[560px] overflow-auto"
        style={{ width }}
      >
        {renderer}
      </div>
    );
  return (
    <>
      {!focus && slot !== "cover" && slot !== "map" && !cover && (
        <button
          className="mb-2 text-xs underline"
          onClick={() => {
            body
              ?.querySelector<HTMLButtonElement>(
                '[data-testid="visit-' + slot + '"]',
              )
              ?.click();
            requestAnimationFrame(() =>
              body
                ?.querySelector('[data-testid="inv-section-' + slot + '"]')
                ?.scrollIntoView(),
            );
          }}
        >
          Lihat bagian {slots[slot]}
        </button>
      )}
      <iframe
        title="Pratinjau undangan"
        className="mx-auto block rounded-xl border-0 bg-white shadow-md"
        style={{
          width,
          height,
          maxWidth: width === 360 ? "100%" : undefined,
        }}
        onLoad={(e) => {
          const d = e.currentTarget.contentDocument!;
          document.head
            .querySelectorAll('link[rel="stylesheet"],style')
            .forEach((el) => d.head.append(el.cloneNode(true)));
          d.documentElement.lang = "id";
          setBody(d.body);
        }}
        srcDoc='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body></body></html>'
      />
      {body && createPortal(renderer, body)}
    </>
  );
}
