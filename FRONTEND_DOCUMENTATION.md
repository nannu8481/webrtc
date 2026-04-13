# Frontend Documentation

## Overview

This project contains the frontend implementation for the ITDA WebRTC video conference assignment using Next.js, React, TypeScript, and Tailwind CSS.

## What Was Implemented

### Host Authentication

- Added login and register UI.
- Host authentication is mocked using browser local storage.
- A demo JWT-style token is generated locally.
- Authenticated hosts are redirected to the dashboard.

### Host Dashboard

- Hosts can create new video rooms.
- Each room gets a unique room ID.
- A public invite link is generated for guests.
- Hosts can copy the invite link.
- Hosts can add guest email invites.
- Email sending is represented as a demo invite list.

### Public Room Join

- Guests can join using `/room/[roomId]`.
- Guest login is not required.
- Browser camera and microphone permissions are requested before joining.

### Video Conference Room

- Local camera stream is displayed.
- Users can mute and unmute audio.
- Users can turn video on and off.
- Users can leave the room.
- Participant list is displayed.

### Host Moderation

- Host can see room participants.
- Host can mute or unmute guests.
- Host can kick guests from the room.
- Demo participants are shown in host mode for UI testing.

### WebRTC and Signaling Preparation

- Added typed WebRTC signaling message structures.
- Added peer connection setup using `RTCPeerConnection`.
- Added STUN server configuration.
- Added support for signaling messages:
  - join
  - leave
  - offer
  - answer
  - ICE candidate
  - media state
  - host action

To connect with a Spring Boot WebSocket backend, set:

```env
NEXT_PUBLIC_SIGNALING_URL=ws://localhost:8080/ws
```

## Important Files

- `app/page.tsx` - Host login/register page.
- `app/dashboard/page.tsx` - Host dashboard route.
- `app/room/[roomId]/page.tsx` - Dynamic room route.
- `components/auth-screen.tsx` - Authentication UI.
- `components/host-dashboard.tsx` - Room creation and invite management UI.
- `components/conference-room.tsx` - Video room UI, media controls, and moderation.
- `lib/demo-store.ts` - Local demo storage for host and room data.
- `lib/conference.ts` - WebRTC peer connection helpers and signaling types.

## Validation

The following commands were run successfully:

```bash
npm run lint
npm run build
```

## Current Status

The frontend works in demo mode and is ready to connect with a Spring Boot backend for real authentication, room persistence, email sending, and WebSocket signaling.
