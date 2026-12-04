import { describe, expect, it } from "vitest";
import { roomById, rooms } from "@/lib/museum";

describe("index des salles", () => {
  it("retrouve une salle par son id", () => {
    expect(roomById(rooms[0]!.id)).toBe(rooms[0]);
    expect(rooms.every((room) => roomById(room.id) === room)).toBe(true);
  });

  it("garde la salle partagée non modifiable", () => {
    expect(Object.isFrozen(roomById(rooms[0]!.id))).toBe(true);
  });
});
