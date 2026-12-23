import { z } from "zod";

const trimmed = (min: number, max: number, label: string) =>
  z.string().trim().min(min, `${label} minimal ${min} karakter`).max(max, `${label} maksimal ${max} karakter`);

export const workspaceNameSchema = trimmed(2, 100, "Nama workspace");
export const workspaceDescSchema = z.string().trim().max(500, "Deskripsi maksimal 500 karakter").optional().or(z.literal(""));

export const boardTitleSchema = trimmed(1, 100, "Judul papan");
export const boardImageUrlSchema = z.string().trim().url("URL gambar tidak valid").max(2000).optional().or(z.literal("")).or(z.null());
export const boardBackgroundColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$|^$/, "Warna latar harus hex #rrggbb").nullable().optional();

export const listTitleSchema = trimmed(1, 100, "Judul daftar");
export const wipLimitSchema = z.number().int("WIP limit harus bilangan bulat").min(1, "WIP limit minimal 1").max(100, "WIP limit maksimal 100").nullable();

export const cardTitleSchema = trimmed(1, 200, "Judul kartu");
export const cardPrioritySchema = z.enum(["none", "low", "medium", "high", "urgent"]);
export const cardDescSchema = z.string().trim().max(5000, "Deskripsi maksimal 5000 karakter").nullable().optional();
export const dueDateSchema = z.coerce.date().nullable().optional();
export const coverColorSchema = z.string().regex(/^#[0-9a-fA-F]{3,8}$|^$/, "Warna tidak valid").nullable().optional().or(z.literal(""));

export const labelNameSchema = z.string().trim().max(100).optional().or(z.literal(""));
export const labelColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Warna label harus hex #rrggbb");

export const checklistTitleSchema = trimmed(1, 100, "Judul checklist");
export const checklistItemTitleSchema = trimmed(1, 200, "Item checklist");

export const commentTextSchema = trimmed(1, 2000, "Komentar");

export const attachmentUrlSchema = z.string().trim().url("URL tidak valid").max(2000);
export const attachmentNameSchema = trimmed(1, 255, "Nama lampiran");

export const emailSchema = z.string().trim().toLowerCase().email("Email tidak valid");

export const idSchema = z.string().uuid("ID tidak valid");
