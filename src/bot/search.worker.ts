import { type Request, type Reply } from "./protocol";
import { search } from "./search";

self.onmessage = ({ data }: { data: Request }) => {
  const { position, match, id, difficulty } = data;
  const { move } = search(position, difficulty);
  const response: Reply = { match, id, move };
  self.postMessage(response);
};
self.postMessage("ready");
