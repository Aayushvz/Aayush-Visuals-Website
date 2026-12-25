import type { GameId } from "../../world";
import type { GameDef } from "../kit";
import { brickfall } from "./brickfall.view";
import { golf } from "./golf.view";
import { nightlines } from "./metro.view";
import { skyward } from "./skyward.view";
import { swingline } from "./swingline.view";
import { undercity } from "./undercity.view";
import { webline } from "./webline.view";

export const GAMES: Record<GameId, GameDef> = { webline, brickfall, skyward, swing: swingline, metro: nightlines, undercity, golf };
