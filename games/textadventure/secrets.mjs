// What a traveller can find across many journeys: hidden scenes, achievements and endings.
// A journey only stores flags. What has been found is kept in the book, in this browser.
import { ALDRIC_DEDUCTIONS, ENDINGS } from "./story.mjs";
export const SCENES = {
  scene_again: { title: "We have done this before", hint: "Something is different in the ash, once you have seen how a journey ends." },
  scene_song: { title: "The gate sings back", hint: "The dwarves sang to somebody. When the mountain has answered, go and read their door again." },
  scene_portrait: { title: "Tam, with flour on his hands", hint: "Yarrow keeps a small picture among the jars. Somebody would like to have it." },
  scene_whispers: { title: "What the trees were saying", hint: "The woods whisper to everyone. They are clearer to somebody who knows his own name." },
  scene_dream: { title: "A room above the bar", hint: "Even travellers sleep. The innkeeper gives a bed to people who are honest with him." },
  scene_name: { title: "The knight’s name", hint: "He owes you his life, and he knows what you are. Ask him who he is." },
  scene_dragon: { title: "Sitting with a dragon", hint: "Pyraxis has given you what you came for. Do not go just yet." },
  scene_feast: { title: "The thirteenth place", hint: "The table in the citadel was laid for somebody. Look under the glasses." },
  scene_chalk: { title: "What he left behind", hint: "When Aldric’s chair is empty, search the line he was so careful not to break." },
};
const finished = (s) => s.ending && s.ending !== "inn";
export const ACHIEVEMENTS = {
  shoulder: { title: "A good shoulder", text: "Lift the beam off Mira.", when: (s) => s.flags.mira_saved },
  first_true: { title: "The first true thing", text: "Leave Mira, and go back to say you are sorry.", when: (s) => s.flags.mira_amends },
  nothing_hidden: { title: "Nothing hidden", text: "In one journey, tell the truth to Mira, the knight, the innkeeper and Pyraxis.", when: ({ flags: f }) => f.mira_told && f.knight_honest && f.inn_honest && f.dragon_q2 },
  answers: { title: "Three good answers", text: "Answer the dragon without being sent back down.", when: ({ flags: f }) => f.dragon_q2 && f.dragon_q3 && f.dragon_permission && !f.dragon_dismissed && !f.dragon_intimidated },
  pitch: { title: "Perfect pitch", text: "Sing the dwarves’ song right the first time.", when: ({ flags: f }) => f.cavern_quiet && !f.wrong_crystal_cavern },
  chair: { title: "The empty chair", text: "Face Aldric before he expects it.", when: (s) => s.flags.aldric_gone },
  whole_case: { title: "The whole case", text: "Draw every conclusion about Aldric in one journey.", when: (s) => ALDRIC_DEDUCTIONS.every((id) => s.flags[id]) },
  clues: { title: "Nothing overlooked", text: "Record 25 clues in one journey.", when: (s) => s.evidence.length >= 25 },
  everywhere: { title: "Every road", text: "Visit all 18 places in one journey.", when: (s) => s.visited.length === 18 },
  unaided: { title: "Without a hint", text: "Bring a journey to its end without asking for a hint.", when: (s) => finished(s) && !Object.keys(s.hints).length },
  brisk: { title: "A brisk walk", text: "Bring a journey to its end in 130 actions or fewer.", when: (s) => finished(s) && s.actions <= 130 },
  again: { title: "Not the first time", text: "Finish two journeys.", when: (s, book) => s.ending && book.finished >= 2 },
  corners: { title: "Every quiet corner", text: "Find all the hidden scenes.", when: (s, book) => Object.keys(SCENES).every((id) => book.scenes.includes(id)) },
  all_ends: { title: "Seven ways to end", text: "Reach every ending.", when: (s, book) => Object.keys(ENDINGS).every((id) => book.endings.includes(id)) },
};
export const endingOf = (s) => (s.ending === "true" && s.flags.unbound ? "unbound" : s.ending);

const list = (v, table) => (Array.isArray(v) ? [...new Set(v)].filter((id) => typeof id === "string" && Object.hasOwn(table, id)) : []);
// Journeys finished before there was a book are in the chronicle, so nobody has to earn an ending twice.
export function openBook(saved, chronicle = []) {
  const past = chronicle.map((r) => (r.ending === "true" && r.unbound ? "unbound" : r.ending));
  return {
    scenes: list(saved?.scenes, SCENES),
    awards: list(saved?.awards, ACHIEVEMENTS),
    endings: list([...(Array.isArray(saved?.endings) ? saved.endings : []), ...past], ENDINGS),
    finished: Math.max(Number.isSafeInteger(saved?.finished) && saved.finished > 0 ? saved.finished : 0, chronicle.length),
  };
}
// Writes what this journey has reached into the book, and returns what is new in it.
export function note(book, s) {
  const news = [];
  for (const id of Object.keys(SCENES))
    if (s.flags[id] && !book.scenes.includes(id)) {
      book.scenes.push(id);
      news.push({ kind: "Hidden scene", title: SCENES[id].title });
    }
  if (s.ending && !book.endings.includes(endingOf(s))) book.endings.push(endingOf(s));
  for (const [id, a] of Object.entries(ACHIEVEMENTS))
    if (!book.awards.includes(id) && a.when(s, book)) {
      book.awards.push(id);
      news.push({ kind: "Achievement", title: a.title });
    }
  return news;
}
