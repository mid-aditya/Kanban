import { describe, it, expect } from "vitest";
import {
  boardTitleSchema,
  boardBackgroundColorSchema,
  listTitleSchema,
  wipLimitSchema,
  cardTitleSchema,
  cardPrioritySchema,
  labelColorSchema,
  emailSchema,
  attachmentUrlSchema,
  commentTextSchema,
  idSchema,
} from "@/lib/validators";
import { BOARD_TEMPLATES } from "@/lib/templates";

describe("validators", () => {
  it("boardTitle: menolak kosong", () => {
    expect(() => boardTitleSchema.parse("")).toThrow();
    expect(() => boardTitleSchema.parse("   ")).toThrow();
  });
  it("boardTitle: menerima judul valid", () => {
    expect(boardTitleSchema.parse("  Rilis v2  ")).toBe("Rilis v2");
  });
  it("boardBackgroundColor: hex valid atau null", () => {
    expect(boardBackgroundColorSchema.parse("#2C3E35")).toBe("#2C3E35");
    expect(boardBackgroundColorSchema.parse(null)).toBeNull();
    expect(() => boardBackgroundColorSchema.parse("blue")).toThrow();
  });
  it("listTitle: batas 100", () => {
    expect(() => listTitleSchema.parse("a".repeat(101))).toThrow();
  });
  it("wipLimit: integer 1..100 atau null", () => {
    expect(wipLimitSchema.parse(null)).toBeNull();
    expect(wipLimitSchema.parse(3)).toBe(3);
    expect(() => wipLimitSchema.parse(0)).toThrow();
    expect(() => wipLimitSchema.parse(101)).toThrow();
    expect(() => wipLimitSchema.parse(2.5)).toThrow();
  });
  it("cardTitle: batas 200", () => {
    expect(() => cardTitleSchema.parse("a".repeat(201))).toThrow();
  });
  it("cardPriority: menerima nilai enum", () => {
    expect(cardPrioritySchema.parse("urgent")).toBe("urgent");
    expect(cardPrioritySchema.parse("none")).toBe("none");
    expect(() => cardPrioritySchema.parse("super")).toThrow();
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
  it("templates: semua template memiliki daftar dan warna hex valid", () => {
    expect(BOARD_TEMPLATES.length).toBeGreaterThanOrEqual(5);
    for (const tpl of BOARD_TEMPLATES) {
      expect(boardBackgroundColorSchema.parse(tpl.backgroundColor)).toBe(tpl.backgroundColor);
      expect(tpl.lists.length).toBeGreaterThan(0);
    }
  });
});
