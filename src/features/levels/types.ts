/** Mirrors backend `shop.domain.enumeration.ShopItemType`. */
export type LevelRewardItemType = 'AVATAR_FRAME' | 'CARD_FRAME' | 'XP_BOOSTER' | 'STREAK_FREEZE';

/** A Shop item paid for reaching a level; `imageUrl` is the frame for a frame, otherwise the item's icon. */
export type LevelRewardItem = {
  code: string;
  name: string;
  type: LevelRewardItemType;
  imageUrl: string | null;
};

/** GET /api/gamification/levels */
export type LevelStep = {
  levelNumber: number;
  title: string | null;
  requiredExp: number;
  rewardCoin: number;
  rewardItem: LevelRewardItem | null;
};

export type LevelRoadmap = {
  totalXp: number;
  /** 0 when no level is configured. */
  currentLevel: number;
  levels: LevelStep[];
};

/** GET /api/gamification/level-ups/pending: a level reached and what it paid. */
export type LevelUp = {
  id: number;
  levelNumber: number;
  title: string | null;
  rewardCoin: number;
  rewardItem: LevelRewardItem | null;
  /** 0 when the item became `fallbackCoin` instead (a frame already owned, a booster at its cap). */
  itemGranted: number;
  fallbackCoin: number;
  reachedAt: string;
};
