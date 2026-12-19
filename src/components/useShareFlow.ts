import { useState } from "react";
import { t } from "../i18n";
import type { Tree } from "../types";
import { albumPageStats, renderAlbumPageImage, renderStickerCardImage, stickerCardStats } from "./albumShareImage";
import { cardShareStats, renderCardImage } from "./cardShareImage";
import type { ShareCustom } from "./ShareDialog";
import { shareStats, type ShareStats } from "./shareImage";

type RungName = Parameters<typeof shareStats>[2];
type Tiers = Parameters<typeof stickerCardStats>[3];
type Ratings = Parameters<typeof cardShareStats>[1];
type PlayerCard = Parameters<typeof cardShareStats>[2];

interface ShareFlowOptions {
  tree: Tree;
  done: Set<string>;
  tiers: Tiers;
  playerRungName: RungName;
  streak: number;
}

export function useShareFlow({ tree, done, tiers, playerRungName, streak }: ShareFlowOptions) {
  const [sharing, setSharing] = useState<ShareStats | null>(null);
  const [sharingCard, setSharingCard] = useState<{ stats: ShareStats; custom: ShareCustom } | null>(null);

  function progressStats() {
    return shareStats(tree, done, playerRungName, streak, window.location.host);
  }

  function shareProgress() {
    setSharing(progressStats());
  }

  function shareSticker(id: string) {
    const card = stickerCardStats(tree, done, id, tiers, window.location.host);
    if (!card) return;
    setSharingCard({
      stats: progressStats(),
      custom: {
        title: t.share.cardTitle,
        render: () => renderStickerCardImage(card),
        alt: t.share.cardAlt(card.card.name, card.branchName),
        text: t.share.cardText(card.card.name, card.branchName),
        fileName: "my-card.png",
      },
    });
  }

  function sharePage(branchId: string) {
    const page = albumPageStats(tree, done, branchId, tiers, window.location.host);
    if (!page) return;
    setSharingCard({
      stats: progressStats(),
      custom: {
        title: t.share.pageTitle,
        render: () => renderAlbumPageImage(page),
        alt: t.share.pageAlt(page.branchName, page.done, page.slots.length),
        text: t.share.pageText(page.branchName, page.done, page.slots.length),
        fileName: "my-album-page.png",
      },
    });
  }

  function shareProfileCard(ratings: Ratings, playerCard: PlayerCard) {
    const card = cardShareStats(tree, ratings, playerCard, playerRungName, window.location.host);
    setSharingCard({
      stats: progressStats(),
      custom: {
        title: t.playerCard.share,
        render: () => renderCardImage(card),
        alt: t.playerCard.shareAlt(card.overall),
        text: t.playerCard.shareText(card.overall, card.title),
        fileName: "my-player-card.png",
      },
    });
  }

  return { sharing, setSharing, sharingCard, setSharingCard, shareProgress, shareSticker, sharePage, shareProfileCard };
}
