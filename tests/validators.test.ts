import { describe, it, expect } from "vitest";
import {
  boardTitleSchema, listTitleSchema, cardTitleSchema,
  labelColorSchema, emailSchema, attachmentUrlSchema, commentTextSchema, idSchema,
} from "@/lib/validators";

describe("validators", () => {
  it("boardTitle: menolak kosong", () => {
    expect(() => boardTitleSchema.parse("")).toThrow();
    expect(() => boardTitleSchema.parse("   ")).toThrow();
  });
  it("boardTitle: menerima judul valid", () => {
    expect(boardTitleSchema.parse("  Rilis v2  ")).toBe("Rilis v2");
  });
  it("listTitle: batas 100", () => {
    expect(() => listTitleSchema.parse("a".repeat(101))).toThrow();
  });
  it("cardTitle: batas 200", () => {
    expect(() => cardTitleSchema.parse("a".repeat(201))).toThrow();
  });
  it("labelColor: hanya hex 6", () => {
    expect(labelColorSchema.parse("#ff0000")).toBe("#ff0000");
    expect(() => labelColorSchema.parse("red")).toThrow();
  });
  it("email: lowercase + format", () => {
    expect(emailSchema.parse("FOO@BAR.COM")).toBe("foo@bar.com");
    expect(() => emailSchema.parse("bukan-email")).toThrow();
  });
  it("attachmentUrl: harus URL", () => {
    expect(() => attachmentUrlSchema.parse("not a url")).toThrow();
  });
  it("comment: menolak kosong", () => {
    expect(() => commentTextSchema.parse("   ")).toThrow();
  });
  it("id: uuid", () => {
    expect(() => idSchema.parse("bukan-uuid")).toThrow();
    expect(idSchema.parse("550e8400-e29b-41d4-a716-446655440000")).toBeTruthy();
  });
});
