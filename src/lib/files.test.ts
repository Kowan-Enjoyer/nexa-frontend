import { describe, expect, it } from "vitest";

import { type FileRules, MB, addFiles, formatBytes, isAccepted } from "./files";

const rules: FileRules = {
  accept: { "image/jpeg": [".jpg", ".jpeg"], "image/png": [".png"] },
  what: "a JPG or PNG image",
  minFiles: 1,
  maxFiles: 3,
  maxFileBytes: 2 * MB,
  maxTotalBytes: 3 * MB,
};

function fakeFile(name: string, size: number, type = "image/png"): File {
  const file = new File(["x"], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

describe("formatBytes", () => {
  it.each([
    [0, "0 B"],
    [1023, "1023 B"],
    [1536, "1.5 KB"],
    [20 * MB, "20 MB"],
    [1.25 * MB, "1.3 MB"],
    [150 * MB, "150 MB"],
  ])("%d → %s", (bytes, text) => {
    expect(formatBytes(bytes)).toBe(text);
  });
});

describe("isAccepted", () => {
  it("accepts by MIME type or by extension", () => {
    expect(isAccepted(fakeFile("a.png", 1), rules)).toBe(true);
    expect(isAccepted(fakeFile("photo.JPG", 1, ""), rules)).toBe(true);
    expect(isAccepted(fakeFile("doc.pdf", 1, "application/pdf"), rules)).toBe(
      false,
    );
  });
});

describe("addFiles", () => {
  it("adds acceptable files in order", () => {
    const a = fakeFile("a.png", MB);
    const b = fakeFile("b.jpg", MB, "image/jpeg");
    expect(addFiles([], [a, b], rules)).toEqual({
      added: [a, b],
      problems: [],
    });
  });

  it("explains each file it leaves out", () => {
    const result = addFiles(
      [],
      [
        fakeFile("notes.txt", 10, "text/plain"),
        fakeFile("empty.png", 0),
        fakeFile("huge.png", 3 * MB),
        fakeFile("ok.png", MB),
      ],
      rules,
    );
    expect(result.added.map((f) => f.name)).toEqual(["ok.png"]);
    expect(result.problems).toEqual([
      "notes.txt isn't a JPG or PNG image.",
      "empty.png is empty.",
      "huge.png is larger than 2.0 MB.",
    ]);
  });

  it("keeps the list within the count limit", () => {
    const existing = [fakeFile("1.png", 10), fakeFile("2.png", 10)];
    const result = addFiles(
      existing,
      [fakeFile("3.png", 10), fakeFile("4.png", 10), fakeFile("5.png", 10)],
      rules,
    );
    expect(result.added.map((f) => f.name)).toEqual(["3.png"]);
    expect(result.problems).toEqual([
      "You can add up to 3 files. 2 files were left out.",
    ]);
  });

  it("keeps the list within the total size limit", () => {
    const result = addFiles(
      [fakeFile("1.png", 2 * MB)],
      [fakeFile("2.png", 1.5 * MB), fakeFile("3.png", 0.5 * MB)],
      rules,
    );
    expect(result.added.map((f) => f.name)).toEqual(["3.png"]);
    expect(result.problems).toEqual([
      "2.png would take the total over 3.0 MB.",
    ]);
  });
});
