import { initial, remaining } from "./game/state";
import { schedule } from "./game/schedule";

const start = initial(schedule(1));
document.querySelector("#app")!.textContent = "Checkfall · " + remaining(start);
