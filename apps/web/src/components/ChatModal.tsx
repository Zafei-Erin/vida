import { X } from 'lucide-react';
import { AssistantRuntimeProvider, useLocalRuntime } from '@assistant-ui/react';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Thread } from '@/components/assistant-ui/thread';
import { chatAdapter } from '@/lib/chat-adapter';

interface ChatModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function ChatModalContent({ onClose }: { onClose: () => void }) {
  const runtime = useLocalRuntime(chatAdapter);

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <ChatModalContentInner onClose={onClose} />
    </AssistantRuntimeProvider>
  );
}

function ChatModalContentInner({ onClose }: { onClose: () => void }) {
  return (
    <TooltipProvider>
      <div className="relative w-full h-full bg-background flex flex-col">
        {/* 顶部栏 */}
        <div className="h-14 border-b border-neutral-200 flex items-center justify-between px-4 bg-white shrink-0">
          <h2 className="text-sm font-medium text-neutral-900">聊天</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-neutral-100 flex items-center justify-center transition-colors"
            aria-label="关闭聊天"
          >
            <X className="w-4 h-4 text-neutral-600" />
          </button>
        </div>

        {/* 聊天内容 */}
        <div className="flex-1 overflow-hidden">
          <Thread />
        </div>
      </div>
    </TooltipProvider>
  );
}

export function ChatModal({ isOpen, onClose }: ChatModalProps) {
  return (
    <div
      className={`absolute inset-0 z-50 bg-white transition-all duration-200 ${
        isOpen
          ? 'pointer-events-auto opacity-100'
          : 'pointer-events-none opacity-0'
      }`}
      aria-hidden={!isOpen}
    >
      <Toaster />
      <ChatModalContent onClose={onClose} />
    </div>
  );
}
