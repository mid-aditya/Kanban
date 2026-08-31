import { NextResponse } from "next/server";
import { fetchUnsplashImages } from "@/lib/unsplash";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "workspace minimal";
  const images = await fetchUnsplashImages(q);
  return NextResponse.json({ images });
}
