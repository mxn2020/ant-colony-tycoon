export interface Ads {
  showMidgame(breakId: string): Promise<"shown" | "skipped">;
  canShowRewarded(placementId: string): boolean;
  showRewarded(placementId: string): Promise<"rewarded" | "skipped" | "unavailable">;
}

export function nullAds(): Ads {
  return {
    showMidgame: async () => "skipped",
    canShowRewarded: () => false,
    showRewarded: async () => "unavailable",
  };
}
