import test from "node:test"; import assert from "node:assert/strict";
import { norm, parseSay, spoken, align, findSpoken, worthHearing } from "../scripts/lib/text.mjs";
const hear = (s) => s.split(" ").map((text, i) => ({ text, start: i, end: i + 0.8 }));

test("numbers, signs and spelling compare equal", () => {
  assert.deepEqual(norm("72%"), norm("seventy-two percent")); assert.deepEqual(norm("$1,200"), norm("one thousand two hundred dollars"));
  assert.deepEqual(norm("It’s"), norm("it's")); assert.deepEqual(norm("3.5"), norm("three point five")); assert.deepEqual(norm("shop.example"), norm("shop dot example"));
});
test("marks are removed from speech and remembered", () => {
  const p = parseSay("First cut it, [2] then bag it. [3]Freeze it"); assert.deepEqual(p.words, ["First", "cut", "it,", "then", "bag", "it.", "Freeze", "it"]); assert.deepEqual(p.marks, { 2: 3, 3: 6 }); assert.deepEqual(parseSay("So *stop* it").words, ["So", "stop", "it"]);
});
test("the spelling list keeps one entry per shown word", () => {
  assert.deepEqual(spoken(["Visit", "ab.example", "now."], { "ab.example": "A B dot example" }), ["Visit", "A B dot example", "now."]);
  assert.deepEqual(spoken(["The", "St", "Ives", "bus."], { "St Ives": "Saint Ives" }), ["The", "Saint Ives", "", "bus."]);
});
test("script words take the times of the heard words", () => {
  const r = align(["Keep", "bread", "dry"], hear("keep bread dry")); assert.equal(r.matched, 3); assert.equal(r.differences.length, 0); assert.equal(r.times[2].start, 2);
});
test("a missed word is placed between its neighbours and reported", () => {
  const r = align(["Keep", "your", "bread", "dry"], [{ text: "keep", start: 0, end: 1 }, { text: "bread", start: 2, end: 3 }, { text: "dry", start: 3, end: 4 }]);
  assert.equal(r.matched, 3); assert.equal(r.differences[0].word, "your"); assert.ok(r.times[1].start >= 1 && r.times[1].end <= 2);
});
test("joined and split words count as the same", () => { const r = align(["loaf keeper dot example"], hear("loafkeeper.example")); assert.equal(r.matched, r.total); assert.equal(r.differences.length, 0); });
test("extra and wrong words are reported", () => { const r = align(["move", "it"], hear("leave it now")); assert.ok(r.differences.some((d) => d.word === "move" && d.heard === "leave")); assert.ok(r.differences.some((d) => d.heard === "now")); });
test("silence does not break the timing", () => { const r = align(["Hello", "there"], [{ text: "", start: 1, end: 3 }]); assert.ok(r.times.every((t) => Number.isFinite(t.start))); });
test("items are found where they are spoken", () => {
  const w = parseSay("Here's how. Slice the loaf, press out the air, and freeze it flat.").words; assert.equal(findSpoken(w, "Slice the loaf"), 2); assert.equal(findSpoken(w, "Freeze it flat", 5), 10); assert.equal(findSpoken(w, "Something else entirely"), -1);
});
test("small slips of the word finder are not reported, real ones are", () => { const w = (word, heard) => worthHearing({ word, heard }); assert.deepEqual([w("a", "the"), w("(not in the script)", "a"), w("and", "(nothing)")], [false, false, false]); assert.deepEqual([w("scald", "scold"), w("not", "(nothing)"), w("six", "a"), w("(not in the script)", "seven")], [true, true, true, true]); });
