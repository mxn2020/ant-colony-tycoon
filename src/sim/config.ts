import ants from "../../config/ants.json";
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
export type RoomId = keyof typeof rooms;
