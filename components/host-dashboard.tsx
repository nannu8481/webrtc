"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  clearHost,
  getHost,
  getRooms,
  makeId,
  RoomRecord,
  saveRoom,
  updateRoomInvites,
} from "@/lib/demo-store";

export function HostDashboard() {
  const router = useRouter();
  const [hostName] = useState(() =>
    typeof window === "undefined" ? "" : (getHost()?.name ?? ""),
  );
  const [roomName, setRoomName] = useState("Weekly Standup");
  const [inviteEmail, setInviteEmail] = useState("");
  const [rooms, setRooms] = useState<RoomRecord[]>(() =>
    typeof window === "undefined" ? [] : getRooms(),
  );
  const [activeRoomId, setActiveRoomId] = useState(() =>
    typeof window === "undefined" ? "" : (getRooms()[0]?.id ?? ""),
  );
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!getHost()) {
      router.replace("/");
    }
  }, [router]);

  const activeRoom = useMemo(
    () => rooms.find((room) => room.id === activeRoomId) ?? null,
    [activeRoomId, rooms],
  );

  function createRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const host = getHost();
    if (!host) {
      router.replace("/");
      return;
    }

    const id = makeId("room");
    const joinUrl = `${window.location.origin}/room/${id}`;
    const room: RoomRecord = {
      id,
      name: roomName.trim() || "Untitled Room",
      hostId: host.id,
      joinUrl,
      invitedEmails: [],
      createdAt: new Date().toISOString(),
    };

    saveRoom(room);
    setRooms([room, ...rooms]);
    setActiveRoomId(room.id);
    setStatus("Room created. Invite link is ready.");
  }

  async function copyInvite() {
    if (!activeRoom) {
      return;
    }
    await navigator.clipboard.writeText(activeRoom.joinUrl);
    setStatus("Invite link copied.");
  }

  function inviteGuest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeRoom || !inviteEmail.includes("@")) {
      setStatus("Choose a room and enter a valid guest email.");
      return;
    }

    const invitedEmails = Array.from(
      new Set([...activeRoom.invitedEmails, inviteEmail.trim().toLowerCase()]),
    );
    updateRoomInvites(activeRoom.id, invitedEmails);
    setRooms((currentRooms) =>
      currentRooms.map((room) =>
        room.id === activeRoom.id ? { ...room, invitedEmails } : room,
      ),
    );
    setInviteEmail("");
    setStatus("Guest added to the invite list.");
  }

  function signOut() {
    clearHost();
    router.replace("/");
  }

  return (
    <main className="min-h-screen bg-[#f7f8fb]">
      <header className="border-b border-[#d7dee8] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between md:px-8">
          <div>
            <p className="text-sm font-semibold text-[#287d73]">ITDA Meet</p>
            <h1 className="text-2xl font-bold text-[#162033]">
              Host dashboard
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-[#516074]">{hostName}</span>
            <button
              className="h-10 rounded-lg border border-[#cad3df] px-4 text-sm font-semibold text-[#303b4f] hover:bg-[#edf2f7]"
              onClick={signOut}
              type="button"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl gap-6 px-5 py-8 md:grid-cols-[360px_1fr] md:px-8">
        <aside className="flex flex-col gap-6">
          <form
            className="rounded-lg border border-[#d7dee8] bg-white p-5 shadow-sm"
            onSubmit={createRoom}
          >
            <h2 className="text-xl font-bold text-[#162033]">Create room</h2>
            <label className="mt-5 block text-sm font-semibold text-[#303b4f]">
              Room name
              <input
                className="mt-2 h-11 w-full rounded-lg border border-[#cad3df] px-3 text-[#162033] outline-none focus:border-[#287d73]"
                onChange={(event) => setRoomName(event.target.value)}
                value={roomName}
              />
            </label>
            <button className="mt-5 h-11 w-full rounded-lg bg-[#287d73] px-4 font-semibold text-white hover:bg-[#226b62]">
              Create Room
            </button>
          </form>

          <div className="rounded-lg border border-[#d7dee8] bg-white p-5 shadow-sm">
            <h2 className="text-xl font-bold text-[#162033]">Rooms</h2>
            <div className="mt-4 flex flex-col gap-2">
              {rooms.length ? (
                rooms.map((room) => (
                  <button
                    className={`rounded-lg border p-3 text-left ${
                      activeRoomId === room.id
                        ? "border-[#287d73] bg-[#e6f4f1]"
                        : "border-[#d7dee8] bg-white hover:bg-[#f7f8fb]"
                    }`}
                    key={room.id}
                    onClick={() => setActiveRoomId(room.id)}
                    type="button"
                  >
                    <span className="block font-semibold text-[#162033]">
                      {room.name}
                    </span>
                    <span className="mt-1 block text-xs text-[#516074]">
                      {new Date(room.createdAt).toLocaleString()}
                    </span>
                  </button>
                ))
              ) : (
                <p className="text-sm leading-6 text-[#516074]">
                  Create your first room to generate a public guest link.
                </p>
              )}
            </div>
          </div>
        </aside>

        <section className="rounded-lg border border-[#d7dee8] bg-white p-5 shadow-sm">
          {activeRoom ? (
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <p className="text-sm font-semibold text-[#287d73]">
                    Live room
                  </p>
                  <h2 className="mt-1 text-3xl font-bold text-[#162033]">
                    {activeRoom.name}
                  </h2>
                  <p className="mt-2 text-sm text-[#516074]">
                    Anyone with this link can join as a guest.
                  </p>
                </div>
                <Link
                  className="inline-flex h-11 items-center justify-center rounded-lg bg-[#162033] px-5 font-semibold text-white hover:bg-[#253246]"
                  href={`/room/${activeRoom.id}?role=host`}
                >
                  Enter room
                </Link>
              </div>

              <div className="rounded-lg border border-[#d7dee8] bg-[#f7f8fb] p-4">
                <p className="text-sm font-semibold text-[#303b4f]">
                  Invite URL
                </p>
                <div className="mt-3 flex flex-col gap-3 lg:flex-row">
                  <input
                    className="h-11 flex-1 rounded-lg border border-[#cad3df] bg-white px-3 text-sm text-[#162033]"
                    readOnly
                    value={activeRoom.joinUrl}
                  />
                  <button
                    className="h-11 rounded-lg border border-[#287d73] px-4 font-semibold text-[#287d73] hover:bg-[#e6f4f1]"
                    onClick={copyInvite}
                    type="button"
                  >
                    Copy link
                  </button>
                </div>
              </div>

              <form
                className="rounded-lg border border-[#d7dee8] p-4"
                onSubmit={inviteGuest}
              >
                <p className="text-sm font-semibold text-[#303b4f]">
                  Invite by email
                </p>
                <div className="mt-3 flex flex-col gap-3 lg:flex-row">
                  <input
                    className="h-11 flex-1 rounded-lg border border-[#cad3df] px-3 text-[#162033] outline-none focus:border-[#287d73]"
                    onChange={(event) => setInviteEmail(event.target.value)}
                    placeholder="guest@example.com"
                    type="email"
                    value={inviteEmail}
                  />
                  <button className="h-11 rounded-lg bg-[#287d73] px-5 font-semibold text-white hover:bg-[#226b62]">
                    Add invite
                  </button>
                </div>
                <p className="mt-3 text-xs leading-5 text-[#516074]">
                  Email delivery is represented as an invite list for the demo.
                  The backend can send the same join URL with Spring Boot Mail.
                </p>
              </form>

              <div>
                <h3 className="text-lg font-bold text-[#162033]">
                  Invited guests
                </h3>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {activeRoom.invitedEmails.length ? (
                    activeRoom.invitedEmails.map((email) => (
                      <div
                        className="rounded-lg border border-[#d7dee8] px-3 py-2 text-sm text-[#303b4f]"
                        key={email}
                      >
                        {email}
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-[#516074]">
                      No guest emails added yet.
                    </p>
                  )}
                </div>
              </div>

              {status ? (
                <p className="rounded-lg bg-[#e6f4f1] px-4 py-3 text-sm font-semibold text-[#226b62]">
                  {status}
                </p>
              ) : null}
            </div>
          ) : (
            <div className="flex min-h-96 flex-col items-center justify-center text-center">
              <h2 className="text-3xl font-bold text-[#162033]">
                Create a room to start.
              </h2>
              <p className="mt-3 max-w-md text-[#516074]">
                Authenticated hosts generate hard-to-guess invite links and
                manage guest access from here.
              </p>
            </div>
          )}
        </section>
      </section>
    </main>
  );
}
