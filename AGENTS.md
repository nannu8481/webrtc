FRONTEND DOCUMENTATION
ITDA WebRTC Video Conference Application

OVERVIEW
This project contains the frontend implementation of a WebRTC-based video conferencing application built using:
Next.js
React
TypeScript
Tailwind CSS
The application enables hosts to create rooms and allows guests to join via a public link with real-time video communication features.

FEATURES IMPLEMENTED
2.1 HOST AUTHENTICATION
Login and registration UI implemented
Authentication is mocked using browser local storage
Demo JWT-style token is generated locally
Authenticated users are redirected to the dashboard

2.2 HOST DASHBOARD
Hosts can create new video rooms
Each room is assigned a unique room ID
Public invite link is generated automatically
Invite link can be copied easily
Hosts can add guest email invites (demo mode)
Email sending is simulated using an invite list

2.3 PUBLIC ROOM JOIN
Guests can join via: /room/[roomId]
No authentication required for guests
Browser prompts for camera and microphone permissions
Seamless entry into the video room

2.4 VIDEO CONFERENCE ROOM
Local video stream is displayed
Audio controls:
Mute
Unmute
Video controls:
Enable video
Disable video
Users can leave the room anytime
Participant list is visible

2.5 HOST MODERATION
Host can view all participants
Host can:
Mute / unmute participants
Remove (kick) participants
Demo participants are included for UI testing

2.6 WEBRTC & SIGNALING SETUP
WebRTC peer connection configured using RTCPeerConnection
STUN server added for connectivity
Typed signaling message structures implemented
Supported signaling events:
join
leave
offer
answer
ICE candidate
media state
host action
Backend connection configuration:
NEXT_PUBLIC_SIGNALING_URL=ws://localhost:8080/ws

PROJECT STRUCTURE
Key files:
app/page.tsx
→ Login / Register page
app/dashboard/page.tsx
→ Host dashboard
app/room/[roomId]/page.tsx
→ Dynamic room page
components/auth-screen.tsx
→ Authentication UI
components/host-dashboard.tsx
→ Room creation and invite UI
components/conference-room.tsx
→ Video conferencing UI and controls
lib/demo-store.ts
→ Local mock data storage
lib/conference.ts
→ WebRTC logic and signaling helpers

VALIDATION
The following commands were successfully executed:
npm run lint
npm run build

CURRENT STATUS
Frontend is fully functional in demo mode
Ready for backend integration with Spring Boot
Pending backend integrations:
Real authentication
Persistent room storage
Email service
WebSocket signaling server

END OF DOCUMENT
