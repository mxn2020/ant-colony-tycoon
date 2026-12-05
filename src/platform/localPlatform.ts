export interface Platform {
  name: "local";
}

export function localPlatform(): Platform {
  return { name: "local" };
}
