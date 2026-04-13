"use client";

export type HostUser = {
  id: string;
  name: string;
  email: string;
  token: string;
};

export type RoomRecord = {
  id: string;
  name: string;
  hostId: string;
  joinUrl: string;
  invitedEmails: string[];
  createdAt: string;
};

const hostKey = "itda-meet:host";
const roomsKey = "itda-meet:rooms";

export function getHost(): HostUser | null {
  const raw = window.localStorage.getItem(hostKey);
  return raw ? (JSON.parse(raw) as HostUser) : null;
}

export function saveHost(host: HostUser) {
  window.localStorage.setItem(hostKey, JSON.stringify(host));
}

export function clearHost() {
  window.localStorage.removeItem(hostKey);
}

export function getRooms(): RoomRecord[] {
  const raw = window.localStorage.getItem(roomsKey);
  return raw ? (JSON.parse(raw) as RoomRecord[]) : [];
}

export function saveRoom(room: RoomRecord) {
  const rooms = getRooms();
  const nextRooms = [room, ...rooms.filter((item) => item.id !== room.id)];
  window.localStorage.setItem(roomsKey, JSON.stringify(nextRooms));
}

export function findRoom(roomId: string): RoomRecord | null {
  return getRooms().find((room) => room.id === roomId) ?? null;
}

export function updateRoomInvites(roomId: string, invitedEmails: string[]) {
  const rooms = getRooms().map((room) =>
    room.id === roomId ? { ...room, invitedEmails } : room,
  );
  window.localStorage.setItem(roomsKey, JSON.stringify(rooms));
}

export function makeId(prefix: string) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}
