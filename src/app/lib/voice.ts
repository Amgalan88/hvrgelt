// Хаягийн дуут тайлбар: бичих, хадгалах, тоглуулах туслахууд.

import { cloudinaryConfigured, uploadAudioToCloudinary } from "./cloudinary";
import { supabase } from "./supabase";

/** Нэг бичлэгийн дээд урт */
export const VOICE_MAX_SEC = 30;

/** Бүх утсанд тоглогддог mp4 (AAC)-ийг эхэлж сонгоно */
const TYPES = ["audio/mp4;codecs=mp4a.40.2", "audio/webm;codecs=opus", "audio/mp4", "audio/webm"];

export function voiceRecordable(): boolean {
  return typeof window !== "undefined" && typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
}

export function voiceMimeType(): string | undefined {
  return TYPES.find((t) => MediaRecorder.isTypeSupported(t));
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = () => reject(new Error("Бичлэгийг уншиж чадсангүй."));
    // "audio/webm;codecs=opus" → "audio/webm": кодекийн тэмдэглэгээг зарим хөтөч ойлгодоггүй
    r.onload = () => resolve((r.result as string).replace(/^data:(audio|video)\/([\w.+-]+)[^,]*,/, "data:audio/$2;base64,"));
    r.readAsDataURL(blob);
  });
}

/** Cloudinary руу байршуулна. Боломжгүй бол null: дуудагч тал data URL-аа үлдээнэ. */
export async function uploadVoice(blob: Blob): Promise<string | null> {
  if (!cloudinaryConfigured()) return null;
  return uploadAudioToCloudinary(blob).catch(() => null);
}

/** Тоглуулах хаяг: Cloudinary дээрх бичлэгийг бүх хөтөч тоглуулдаг mp3 болгож авна */
export function voicePlayUrl(url: string): string {
  return /^https:\/\/res\.cloudinary\.com\/.+\/video\/upload\//.test(url) ? url.replace(/\.\w+$/, ".mp3") : url;
}

let ready: Promise<boolean> | null = null;

/** DB-д дуут тайлбарын багана (migration 27) байгаа эсэх. Байхгүй бол бичих хэсгийг харуулахгүй. */
export function voiceColumnsReady(): Promise<boolean> {
  ready ??= (async () => {
    const { error } = await supabase.from("orders").select("from_voice_url, to_voice_url").limit(1);
    if (error) ready = null; // дараагийн удаа дахин шалгана
    return !error;
  })().catch(() => {
    ready = null;
    return false;
  });
  return ready;
}
