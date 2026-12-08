/** Types for @geenius/shell (geenius-hub/shell), used by the hub build only (src/platform/hub.ts). */
declare module "@geenius/shell" {
  interface Shell {
    init(o: { gameId: string; version: string }): Shell;
    loading: { done(): void };
    gameplay: { start(): void; stop(): void };
    onPause(cb: (why: string) => void): void;
    onResume(cb: (why: string) => void): void;
    milestone(id: string, value?: number | string): void;
  }
  const shell: Shell;
  export default shell;
}
