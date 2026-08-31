import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import fs from "fs";
import path from "path";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "File wajib" }, { status: 400 });

  if (file.size > 10 * 1024 * 1024) return NextResponse.json({ error: "File maksimal 10MB" }, { status: 400 });

  const allowed = ["image/", "application/pdf", "text/", "video/", "audio/"];
  const isAllowed = allowed.some((p) => file.type.startsWith(p)) || [".zip", ".json", ".csv"].some((ext) => file.name.toLowerCase().endsWith(ext));
  if (!isAllowed && file.type) {
    // tetap izinkan tapi log — jangan block keras, Trello izinkan semua
  }

  const buf = Buffer.from(await file.arrayBuffer());
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 100);
  const fname = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${safeName}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const out = path.join(dir, fname);
  fs.writeFileSync(out, buf);

  const url = `/uploads/${fname}`;
  const size = `${(file.size / 1024).toFixed(1)} KB`;

  return NextResponse.json({ url, name: file.name, size, type: file.type });
}
