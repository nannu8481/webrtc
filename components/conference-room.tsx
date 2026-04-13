"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { findRoom, getHost } from "@/lib/demo-store";
import {
  createPeerConnection,
  Participant,
  SignalMessage,
} from "@/lib/conference";

type RemoteStream = {
  participantId: string;
  stream: MediaStream;
};

const demoGuests: Participant[] = [
  {
    id: "guest-ana",
    name: "Ana Guest",
    role: "guest",
    audioEnabled: true,
    videoEnabled: false,
    connectionState: "connected",
  },
  {
    id: "guest-ravi",
    name: "Ravi Guest",
    role: "guest",
    audioEnabled: false,
    videoEnabled: true,
    connectionState: "connecting",
  },
];

export function ConferenceRoom({ roomId }: { roomId: string }) {
  const searchParams = useSearchParams();
  const isHost = searchParams.get("role") === "host";
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const [localId] = useState(() => `participant-${crypto.randomUUID().slice(0, 8)}`);

  const [roomName] = useState(() =>
    typeof window === "undefined"
      ? "Demo Conference Room"
      : (findRoom(roomId)?.name ?? "Demo Conference Room"),
  );
  const [displayName, setDisplayName] = useState(() =>
    typeof window === "undefined" || !isHost
      ? ""
      : (getHost()?.name ?? "Room Host"),
  );
  const [hasJoined, setHasJoined] = useState(false);
  const [permissionState, setPermissionState] = useState<
    "idle" | "requesting" | "granted" | "blocked"
  >("idle");
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<RemoteStream[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [status, setStatus] = useState("");
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);

  const localParticipant = useMemo<Participant>(
    () => ({
      id: localId,
      name: displayName || (isHost ? "Room Host" : "Guest"),
      role: isHost ? "host" : "guest",
      audioEnabled,
      videoEnabled,
      isLocal: true,
      connectionState: "connected",
    }),
    [audioEnabled, displayName, isHost, localId, videoEnabled],
  );

  const sendSignal = useCallback((message: SignalMessage) => {
    const socket = socketRef.current;
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
    }
  }, []);

  const upsertParticipant = useCallback((participant: Participant) => {
    setParticipants((current) => {
      const withoutParticipant = current.filter(
        (item) => item.id !== participant.id,
      );
      return [participant, ...withoutParticipant];
    });
  }, []);

  const removeParticipant = useCallback((participantId: string) => {
    setParticipants((current) =>
      current.filter((participant) => participant.id !== participantId),
    );
    setRemoteStreams((current) =>
      current.filter((stream) => stream.participantId !== participantId),
    );
    peersRef.current.get(participantId)?.close();
    peersRef.current.delete(participantId);
  }, []);

  const updateLocalAudio = useCallback((enabled: boolean) => {
    setAudioEnabled(enabled);
    setParticipants((current) =>
      current.map((participant) =>
        participant.isLocal
          ? { ...participant, audioEnabled: enabled }
          : participant,
      ),
    );
  }, []);

  const updateLocalVideo = useCallback((enabled: boolean) => {
    setVideoEnabled(enabled);
    setParticipants((current) =>
      current.map((participant) =>
        participant.isLocal
          ? { ...participant, videoEnabled: enabled }
          : participant,
      ),
    );
  }, []);

  const getPeer = useCallback(
    (participantId: string) => {
      if (!localStream) {
        return null;
      }

      const existingPeer = peersRef.current.get(participantId);
      if (existingPeer) {
        return existingPeer;
      }

      // A peer connection is created per remote participant. The Spring
      // WebSocket service only carries SDP and ICE messages; media remains
      // browser-to-browser over WebRTC.
      const peer = createPeerConnection(
        localStream,
        (candidate) =>
          sendSignal({
            type: "ice-candidate",
            roomId,
            from: localParticipant.id,
            to: participantId,
            candidate: candidate.toJSON(),
          }),
        (stream) =>
          setRemoteStreams((current) => [
            ...current.filter((item) => item.participantId !== participantId),
            { participantId, stream },
          ]),
      );

      peersRef.current.set(participantId, peer);
      return peer;
    },
    [localParticipant.id, localStream, roomId, sendSignal],
  );

  const leaveRoom = useCallback(
    (reason = "You left the room.") => {
      sendSignal({
        type: "leave",
        roomId,
        participantId: localParticipant.id,
      });
      socketRef.current?.close();
      peersRef.current.forEach((peer) => peer.close());
      peersRef.current.clear();
      localStream?.getTracks().forEach((track) => track.stop());
      setLocalStream(null);
      setRemoteStreams([]);
      setParticipants([]);
      setHasJoined(false);
      setStatus(reason);
    },
    [localParticipant.id, localStream, roomId, sendSignal],
  );

  const handleSignal = useCallback(
    async (message: SignalMessage) => {
      if (message.type === "join") {
        upsertParticipant(message.participant);
        const peer = getPeer(message.participant.id);
        if (!peer) {
          return;
        }
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);
        sendSignal({
          type: "offer",
          roomId,
          from: localParticipant.id,
          to: message.participant.id,
          description: offer,
        });
      }

      if (message.type === "leave") {
        removeParticipant(message.participantId);
      }

      if (message.type === "offer" && message.to === localParticipant.id) {
        const peer = getPeer(message.from);
        if (!peer) {
          return;
        }
        await peer.setRemoteDescription(message.description);
        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);
        sendSignal({
          type: "answer",
          roomId,
          from: localParticipant.id,
          to: message.from,
          description: answer,
        });
      }

      if (message.type === "answer" && message.to === localParticipant.id) {
        await getPeer(message.from)?.setRemoteDescription(message.description);
      }

      if (
        message.type === "ice-candidate" &&
        message.to === localParticipant.id
      ) {
        await getPeer(message.from)?.addIceCandidate(message.candidate);
      }

      if (message.type === "media-state") {
        setParticipants((current) =>
          current.map((participant) =>
            participant.id === message.from
              ? {
                  ...participant,
                  audioEnabled: message.audioEnabled ?? participant.audioEnabled,
                  videoEnabled: message.videoEnabled ?? participant.videoEnabled,
                }
              : participant,
          ),
        );
      }

      if (message.type === "host-action" && message.to === localParticipant.id) {
        if (message.action === "kick") {
          leaveRoom("The host removed you from the room.");
        }
        if (message.action === "mute") {
          updateLocalAudio(false);
        }
        if (message.action === "unmute") {
          updateLocalAudio(true);
        }
      }
    },
    [
      getPeer,
      localParticipant.id,
      leaveRoom,
      removeParticipant,
      roomId,
      sendSignal,
      updateLocalAudio,
      upsertParticipant,
    ],
  );

  useEffect(() => {
    if (!localVideoRef.current || !localStream) {
      return;
    }
    localVideoRef.current.srcObject = localStream;
  }, [localStream]);

  useEffect(() => {
    localStream?.getAudioTracks().forEach((track) => {
      track.enabled = audioEnabled;
    });
    localStream?.getVideoTracks().forEach((track) => {
      track.enabled = videoEnabled;
    });

    if (hasJoined) {
      sendSignal({
        type: "media-state",
        roomId,
        from: localParticipant.id,
        audioEnabled,
        videoEnabled,
      });
    }
  }, [
    audioEnabled,
    hasJoined,
    localParticipant,
    localStream,
    roomId,
    sendSignal,
    videoEnabled,
  ]);

  useEffect(() => {
    const peers = peersRef.current;

    return () => {
      socketRef.current?.close();
      peers.forEach((peer) => peer.close());
      localStream?.getTracks().forEach((track) => track.stop());
    };
  }, [localStream]);

  async function joinRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("");
    setPermissionState("requesting");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: true,
      });
      setLocalStream(stream);
      setPermissionState("granted");
      setHasJoined(true);
      setParticipants([localParticipant, ...(isHost ? demoGuests : [])]);

      const signalingUrl = process.env.NEXT_PUBLIC_SIGNALING_URL;
      if (signalingUrl) {
        const socket = new WebSocket(signalingUrl);
        socketRef.current = socket;
        socket.onopen = () => {
          sendSignal({ type: "join", roomId, participant: localParticipant });
          setStatus("Connected to signaling server.");
        };
        socket.onmessage = (messageEvent) => {
          void handleSignal(JSON.parse(messageEvent.data) as SignalMessage);
        };
        socket.onerror = () => {
          setStatus("Signaling server is unavailable. Demo room is still open.");
        };
      } else {
        setStatus("Demo mode: set NEXT_PUBLIC_SIGNALING_URL for Spring WebSocket signaling.");
      }
    } catch {
      setPermissionState("blocked");
      setStatus("Camera or microphone permission was blocked.");
    }
  }

  function moderateParticipant(
    participant: Participant,
    action: "mute" | "unmute" | "kick",
  ) {
    if (!isHost || participant.isLocal) {
      return;
    }

    sendSignal({
      type: "host-action",
      roomId,
      from: localParticipant.id,
      to: participant.id,
      action,
    });

    if (action === "kick") {
      removeParticipant(participant.id);
      setStatus(`${participant.name} was removed.`);
      return;
    }

    setParticipants((current) =>
      current.map((item) =>
        item.id === participant.id
          ? { ...item, audioEnabled: action === "unmute" }
          : item,
      ),
    );
  }

  return (
    <main className="min-h-screen bg-[#101820] text-white">
      <header className="border-b border-white/10 bg-[#101820]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between md:px-8">
          <div>
            <p className="text-sm font-semibold text-[#5bd1c7]">{roomId}</p>
            <h1 className="text-2xl font-bold">{roomName}</h1>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              className="inline-flex h-10 items-center rounded-lg border border-white/20 px-4 text-sm font-semibold hover:bg-white/10"
              href={isHost ? "/dashboard" : "/"}
            >
              {isHost ? "Dashboard" : "Home"}
            </Link>
            {hasJoined ? (
              <button
                className="h-10 rounded-lg bg-[#c73d4a] px-4 text-sm font-semibold hover:bg-[#ad3340]"
                onClick={() => leaveRoom()}
                type="button"
              >
                Leave room
              </button>
            ) : null}
          </div>
        </div>
      </header>

      {!hasJoined ? (
        <section className="mx-auto grid min-h-[calc(100vh-73px)] max-w-6xl gap-8 px-5 py-8 md:grid-cols-[1fr_420px] md:items-center md:px-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-normal text-[#5bd1c7]">
              Public invite
            </p>
            <h2 className="mt-4 max-w-2xl text-4xl font-bold leading-tight md:text-6xl">
              Join the room when your camera is ready.
            </h2>
            <p className="mt-5 max-w-xl text-lg leading-8 text-[#c6d2df]">
              Guests do not need an account. Your browser will ask for camera
              and microphone access before the call starts.
            </p>
          </div>

          <form
            className="rounded-lg border border-white/10 bg-white p-6 text-[#162033] shadow-sm"
            onSubmit={joinRoom}
          >
            <h3 className="text-2xl font-bold">Ready to join?</h3>
            <label className="mt-5 block text-sm font-semibold text-[#303b4f]">
              Display name
              <input
                className="mt-2 h-11 w-full rounded-lg border border-[#cad3df] px-3 outline-none focus:border-[#287d73]"
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder={isHost ? "Room Host" : "Your name"}
                value={displayName}
              />
            </label>
            <button
              className="mt-5 h-12 w-full rounded-lg bg-[#287d73] px-4 font-semibold text-white hover:bg-[#226b62] disabled:cursor-not-allowed disabled:opacity-60"
              disabled={permissionState === "requesting"}
            >
              {permissionState === "requesting"
                ? "Requesting permissions"
                : "Join Room"}
            </button>
            {status ? (
              <p className="mt-4 text-sm leading-6 text-[#516074]">{status}</p>
            ) : null}
          </form>
        </section>
      ) : (
        <section className="mx-auto grid max-w-7xl gap-5 px-5 py-5 lg:grid-cols-[1fr_320px] md:px-8">
          <div className="grid min-h-[620px] gap-4 md:grid-cols-2">
            <div className="relative overflow-hidden rounded-lg bg-[#1f2b36]">
              <video
                autoPlay
                className="h-full min-h-72 w-full object-cover"
                muted
                playsInline
                ref={localVideoRef}
              />
              {!videoEnabled ? (
                <div className="absolute inset-0 flex items-center justify-center bg-[#263543]">
                  <div className="grid h-24 w-24 place-items-center rounded-lg bg-[#5bd1c7] text-4xl font-bold text-[#101820]">
                    {localParticipant.name.charAt(0).toUpperCase()}
                  </div>
                </div>
              ) : null}
              <TileLabel participant={localParticipant} />
            </div>

            {participants
              .filter((participant) => !participant.isLocal)
              .map((participant) => {
                const stream = remoteStreams.find(
                  (item) => item.participantId === participant.id,
                )?.stream;
                return (
                  <RemoteTile
                    key={participant.id}
                    participant={participant}
                    stream={stream}
                  />
                );
              })}
          </div>

          <aside className="flex flex-col gap-4">
            <div className="rounded-lg border border-white/10 bg-white/5 p-4">
              <h2 className="text-lg font-bold">Controls</h2>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  className="h-11 rounded-lg bg-white px-3 text-sm font-semibold text-[#162033] hover:bg-[#e9eef5]"
                  onClick={() => updateLocalAudio(!audioEnabled)}
                  type="button"
                >
                  {audioEnabled ? "Mute" : "Unmute"}
                </button>
                <button
                  className="h-11 rounded-lg bg-white px-3 text-sm font-semibold text-[#162033] hover:bg-[#e9eef5]"
                  onClick={() => updateLocalVideo(!videoEnabled)}
                  type="button"
                >
                  {videoEnabled ? "Video off" : "Video on"}
                </button>
              </div>
              {status ? (
                <p className="mt-4 rounded-lg bg-white/10 px-3 py-2 text-sm text-[#c6d2df]">
                  {status}
                </p>
              ) : null}
            </div>

            <div className="rounded-lg border border-white/10 bg-white/5 p-4">
              <h2 className="text-lg font-bold">
                Participants ({participants.length})
              </h2>
              <div className="mt-4 flex flex-col gap-3">
                {participants.map((participant) => (
                  <div
                    className="rounded-lg border border-white/10 bg-[#17232d] p-3"
                    key={participant.id}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{participant.name}</p>
                        <p className="mt-1 text-xs uppercase tracking-normal text-[#9fb0c2]">
                          {participant.role}
                          {participant.isLocal ? " / you" : ""}
                        </p>
                      </div>
                      <div className="flex gap-1 text-xs">
                        <span>{participant.audioEnabled ? "Mic on" : "Muted"}</span>
                        <span>{participant.videoEnabled ? "Cam on" : "Cam off"}</span>
                      </div>
                    </div>

                    {isHost && !participant.isLocal ? (
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                          className="h-9 rounded-lg border border-white/15 px-2 text-xs font-semibold hover:bg-white/10"
                          onClick={() =>
                            moderateParticipant(
                              participant,
                              participant.audioEnabled ? "mute" : "unmute",
                            )
                          }
                          type="button"
                        >
                          {participant.audioEnabled ? "Mute" : "Unmute"}
                        </button>
                        <button
                          className="h-9 rounded-lg border border-[#c73d4a] px-2 text-xs font-semibold text-[#ffb6bf] hover:bg-[#c73d4a]/20"
                          onClick={() => moderateParticipant(participant, "kick")}
                          type="button"
                        >
                          Kick
                        </button>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </section>
      )}
    </main>
  );
}

function RemoteTile({
  participant,
  stream,
}: {
  participant: Participant;
  stream?: MediaStream;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="relative overflow-hidden rounded-lg bg-[#1f2b36]">
      {stream && participant.videoEnabled ? (
        <video
          autoPlay
          className="h-full min-h-72 w-full object-cover"
          playsInline
          ref={videoRef}
        />
      ) : (
        <div className="grid h-full min-h-72 place-items-center bg-[#263543]">
          <div className="grid h-24 w-24 place-items-center rounded-lg bg-[#f3c969] text-4xl font-bold text-[#101820]">
            {participant.name.charAt(0).toUpperCase()}
          </div>
        </div>
      )}
      <TileLabel participant={participant} />
    </div>
  );
}

function TileLabel({ participant }: { participant: Participant }) {
  return (
    <div className="absolute bottom-3 left-3 rounded-lg bg-black/55 px-3 py-2 text-sm font-semibold text-white">
      {participant.name} · {participant.audioEnabled ? "mic on" : "muted"}
    </div>
  );
}
