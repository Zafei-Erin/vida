import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, MessageCircle } from 'lucide-react';
import { ChatModal } from '@/components/ChatModal';
import { useCardStore } from '@/store/cards';
import { toast } from '@/hooks/use-toast';

export function CardsPage() {
  const affirmations = useCardStore((s) => s.affirmations);
  const images = useCardStore((s) => s.images);

  // 一张图配一句话，按 index 对齐；多出来的那一侧不显示
  const pairCount = Math.min(affirmations.length, images.length);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [liked, setLiked] = useState<Set<string>>(new Set());
  const [isChatOpen, setIsChatOpen] = useState(false);
  const prevPairCountRef = useRef(pairCount);

  // 有新 pair 进来就跳到最新那对
  useEffect(() => {
    if (pairCount > 0) setCurrentIndex(0);
  }, [pairCount]);

  useEffect(() => {
    const prevPairCount = prevPairCountRef.current;
    if (pairCount > prevPairCount && isChatOpen) {
      toast({
        title: '新的情绪卡片已生成',
        duration: 3200,
      });
    }
    prevPairCountRef.current = pairCount;
  }, [isChatOpen, pairCount]);

  const handleChatClose = () => setIsChatOpen(false);

  const prevCard = () => {
    setCurrentIndex((i) => (i > 0 ? i - 1 : pairCount - 1));
  };

  const nextCard = () => {
    setCurrentIndex((i) => (i < pairCount - 1 ? i + 1 : 0));
  };

  const toggleLike = () => {
    const currentCard = affirmations[currentIndex];
    if (!currentCard) return;
    setLiked((prev) => {
      const next = new Set(prev);
      if (next.has(currentCard.id)) next.delete(currentCard.id);
      else next.add(currentCard.id);
      return next;
    });
  };

  // 空状态：没有完整 pair 时展示
  if (pairCount === 0) {
    return (
      <div className="h-full flex flex-col bg-neutral-100">
        <div className="absolute top-4 right-4 z-10">
          <button
            onClick={() => setIsChatOpen(true)}
            className="w-12 h-12 bg-white rounded-full shadow-md flex items-center justify-center hover:shadow-lg transition-shadow"
            aria-label="打开聊天"
          >
            <MessageCircle className="w-6 h-6 text-neutral-600" />
          </button>
        </div>

        <main className="flex-1 flex items-center justify-center p-8">
          <div className="text-center max-w-md">
            <div className="w-16 h-16 bg-neutral-200 rounded-full mx-auto mb-4 flex items-center justify-center">
              <Heart className="w-8 h-8 text-neutral-400" />
            </div>
            <h1 className="text-xl font-medium text-neutral-900 mb-2">
              还没有情绪卡片
            </h1>
            <p className="text-neutral-600 mb-6">
              和 AI 助手聊聊天，当它能感受到你的情绪时，就会为你生成专属的情绪卡片
            </p>
            <button
              onClick={() => setIsChatOpen(true)}
              className="inline-block px-6 py-3 bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 transition-colors"
            >
              去聊天
            </button>
          </div>
        </main>

        <nav className="h-16 bg-white border-t border-neutral-200 flex items-center justify-around">
          <span className="text-sm text-neutral-400">Support</span>
          <span className="text-sm text-neutral-900 font-medium border-t-2 border-neutral-900 pt-3 -mt-3">
            Affirmation
          </span>
          <span className="text-sm text-neutral-400">Profile</span>
        </nav>

        <ChatModal isOpen={isChatOpen} onClose={handleChatClose} />
      </div>
    );
  }

  const currentCard = affirmations[currentIndex];
  const currentImage = images[currentIndex];
  if (!currentCard || !currentImage) return null;

  const isLiked = liked.has(currentCard.id);

  return (
    <div className="h-full flex flex-col bg-neutral-100">
      <div className="absolute top-4 right-4 z-10">
        <button
          onClick={() => setIsChatOpen(true)}
          className="w-12 h-12 bg-white rounded-full shadow-md flex items-center justify-center hover:shadow-lg transition-shadow"
          aria-label="打开聊天"
        >
          <MessageCircle className="w-6 h-6 text-neutral-600" />
        </button>
      </div>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="aspect-square shadow-sm overflow-hidden relative">
            <img
              src={currentImage}
              alt=""
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />

            {pairCount > 1 && (
              <button
                onClick={prevCard}
                className="absolute left-2 top-1/2 z-10 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full bg-black/25 text-white hover:bg-black/35 transition-colors"
                aria-label="上一张"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            {pairCount > 1 && (
              <button
                onClick={nextCard}
                className="absolute right-2 top-1/2 z-10 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full bg-black/25 text-white hover:bg-black/35 transition-colors"
                aria-label="下一张"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}

            <div className="absolute inset-x-0 bottom-0 z-10 p-7 pr-16">
              <p className="text-lg font-serif leading-relaxed text-white drop-shadow-sm">
                {currentCard.text}
              </p>
            </div>

            <button
              onClick={toggleLike}
              className="absolute bottom-4 right-4 z-10 w-10 h-10 flex items-center justify-center rounded-full bg-white/20 backdrop-blur-sm transition-colors"
              aria-label={isLiked ? '取消收藏' : '收藏'}
            >
              <Heart
                className={`w-5 h-5 ${
                  isLiked
                    ? 'fill-red-500 text-red-500'
                    : 'text-white hover:text-white/80'
                } transition-colors`}
              />
            </button>
          </div>
        </div>
      </main>

      <nav className="h-16 bg-white border-t border-neutral-200 flex items-center justify-around">
        <button
          onClick={() => setIsChatOpen(true)}
          className="text-sm text-neutral-400 hover:text-neutral-600 transition-colors"
        >
          Support
        </button>
        <span className="text-sm text-neutral-900 font-medium border-t-2 border-neutral-900 pt-3 -mt-3">
          Affirmation
        </span>
        <span className="text-sm text-neutral-400">Profile</span>
      </nav>

      <ChatModal isOpen={isChatOpen} onClose={handleChatClose} />
    </div>
  );
}
