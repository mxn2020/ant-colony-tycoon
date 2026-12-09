import ants from "../../config/ants.json";
import aphids from "../../config/aphids.json";
import economy from "../../config/economy.json";
import palette from "../../config/palette.json";
import queen from "../../config/queen.json";
import quests from "../../config/quests.json";
import raids from "../../config/raids.json";
import rest from "../../config/rest.json";
import rooms from "../../config/rooms.json";
import soil from "../../config/soil.json";
import texts from "../../config/texts_en.json";
import treasures from "../../config/treasures.json";

export const config = {
  ants,
  aphids,
  economy,
  palette,
  queen,
  quests,
  raids,
  rest,
  rooms,
  soil,
  texts,
  treasures,
};

export type QueenId = keyof typeof queen;
/** One ant type: what it costs and takes to hatch, what it does (only the fields its role uses are set), and how it looks. */
export interface AntSpec {
  name: string; level: number; desc: string; color: string; size: number;
  hatchBase: number; hatchGrowth: number; hatchSeconds: number;
  health: number; attack: number;
  food?: number; dig?: number; nurse?: number; farmBoost?: number; farmBoostMax?: number; jellyEvery?: number;
  fighter?: boolean; splash?: boolean; splashTargets?: number; flyer?: boolean;
}
export const ANTS = ants as Record<import("./types").AntType, AntSpec>;
export type RoomId = keyof typeof rooms;
