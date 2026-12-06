/** Types for @geenius/shell (geenius-hub/shell): the one portal API this game uses. */
declare module "@geenius/shell" {
  interface Shell {
    init(o: { gameId: string; version: string }): Shell;
    loading: { progress(p: number): void; done(): void };
    gameplay: { start(): void; stop(): void };
    onPause(cb: (why: string) => void): void;
    onResume(cb: (why: string) => void): void;
    track(name: string, props?: Record<string, unknown>): void;
    milestone(id: string, value?: number | string): void;
    adBreak(o: { type: "next" | "reward"; name?: string }): Promise<{ shown: boolean; rewarded?: boolean; reason?: string }>;
    i18n: { locale(): string; t(k: string, v?: Record<string, unknown>): string; set(c: string): void; onChange(cb: (c: string) => void): void };
  }
  const shell: Shell;
  export default shell;
}
