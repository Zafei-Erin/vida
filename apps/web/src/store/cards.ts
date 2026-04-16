import { create } from 'zustand';

export type AffirmationData = {
  id: string;
  text: string;
};

export type StreamEvent =
  | { type: 'text'; delta: string }
  | { type: 'card'; card: AffirmationData }
  | { type: 'image'; cardId: string | null; url: string }
  | { type: 'image_error'; message: string };

type CardStore = {
  affirmations: AffirmationData[];
  images: string[];
  addAffirmation: (a: AffirmationData) => void;
  addImage: (url: string) => void;
};

export const useCardStore = create<CardStore>((set) => ({
  affirmations: [],
  images: [],

  addAffirmation: (a) =>
    set((s) =>
      s.affirmations.some((x) => x.id === a.id)
        ? s
        : { affirmations: [a, ...s.affirmations] },
    ),

  addImage: (url) =>
    set((s) =>
      s.images.includes(url)
        ? s
        : { images: [url, ...s.images] },
    ),
}));

export function ingestCardStreamEvent(event: StreamEvent) {
  if (event.type === 'card') {
    useCardStore.getState().addAffirmation(event.card);
    return;
  }
  if (event.type === 'image') {
    useCardStore.getState().addImage(event.url);
    return;
  }
  if (event.type === 'image_error') {
    console.warn('[cards] image gen error:', event.message);
  }
}
