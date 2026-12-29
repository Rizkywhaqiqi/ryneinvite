import {bundled} from "@/features/media/bundled";
import { useEffect, useState } from "react";

export async function song(
  key: string,
  file?: File,
): Promise<Blob | undefined> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("ryne-songs", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("tracks");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  });
  try {
    return await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction("tracks", file ? "readwrite" : "readonly");
      const store = tx.objectStore("tracks");
      const request = file ? store.put(file, key) : store.get(key);
      tx.oncomplete = () => resolve(file || request.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export function useSong(key: string) {
  const [local, set] = useState({ key: "", url: "" });
  useEffect(() => {
    if (!key.startsWith("song:")) return;
    let closed = false,
      url = "";
    song(key)
      .then((blob) => {
        if (!closed && blob) {
          url = URL.createObjectURL(blob);
          set({ key, url });
        }
      })
      .catch(() => {
        /* Use the bundled track on another device. */
      });
    return () => {
      closed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [key]);
  return (local.key === key && local.url) || bundled("/taman.mp3");
}
