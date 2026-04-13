import { ConferenceRoom } from "@/components/conference-room";

type RoomPageProps = {
  params: Promise<{
    roomId: string;
  }>;
};

export default async function RoomPage({ params }: RoomPageProps) {
  const { roomId } = await params;

  return <ConferenceRoom roomId={roomId} />;
}
