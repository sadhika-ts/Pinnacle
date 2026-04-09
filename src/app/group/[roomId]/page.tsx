import GroupRoom from './GroupRoom';

export default async function GroupRoomPage({
  params,
}: {
  params: Promise<{ roomId: string }>;
}) {
  const { roomId } = await params;
  return <GroupRoom roomId={roomId} />;
}
