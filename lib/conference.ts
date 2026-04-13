"use client";

export type Participant = {
  id: string;
  name: string;
  role: "host" | "guest";
  audioEnabled: boolean;
  videoEnabled: boolean;
  isLocal?: boolean;
  connectionState?: RTCPeerConnectionState;
};

export type SignalMessage =
  | {
      type: "join";
      roomId: string;
      participant: Participant;
    }
  | {
      type: "leave";
      roomId: string;
      participantId: string;
    }
  | {
      type: "offer" | "answer";
      roomId: string;
      from: string;
      to: string;
      description: RTCSessionDescriptionInit;
    }
  | {
      type: "ice-candidate";
      roomId: string;
      from: string;
      to: string;
      candidate: RTCIceCandidateInit;
    }
  | {
      type: "media-state" | "host-action";
      roomId: string;
      from: string;
      to?: string;
      audioEnabled?: boolean;
      videoEnabled?: boolean;
      action?: "mute" | "unmute" | "kick";
    };

export function createPeerConnection(
  localStream: MediaStream,
  onCandidate: (candidate: RTCIceCandidate) => void,
  onRemoteStream: (stream: MediaStream) => void,
) {
  const peer = new RTCPeerConnection({
    iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
  });

  localStream.getTracks().forEach((track) => {
    peer.addTrack(track, localStream);
  });

  peer.onicecandidate = (event) => {
    if (event.candidate) {
      onCandidate(event.candidate);
    }
  };

  peer.ontrack = (event) => {
    const [remoteStream] = event.streams;
    if (remoteStream) {
      onRemoteStream(remoteStream);
    }
  };

  return peer;
}
