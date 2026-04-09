'use client';

import dynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';

const GroupRoomClient = dynamic(
  () => import('@/components/group/GroupRoomClient'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[calc(100vh-10rem)] w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    ),
  }
);

export default function GroupRoom({ roomId }: { roomId: string }) {
  return <GroupRoomClient roomId={roomId} />;
}
