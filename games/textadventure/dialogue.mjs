// Everything the characters say. What they say, and what can be asked, depends on what the traveller has done.
// This file only reads the journey. A reply returns { text, set, clear, learn, spend, leave, go, ending } and the engine applies it.
import { ALDRIC_DEDUCTIONS } from "./story.mjs";

const knows = (s, id) => s.evidence.includes(id);
export const caseAgainstAldric = (s) => ALDRIC_DEDUCTIONS.filter((id) => s.flags[id]);
const wronged = (f) => f.mira_left && !f.mira_amends;

export const GREETINGS = {
  aldric_village(s) {
    const f = s.flags;
    if (f.opening)
      return f.told_nothing || f.told_fire || f.told_enough
        ? "“Can you walk?” Aldric holds out a hand. “My hut is close. It isn’t safe to stay here.”"
        : "“You live. Thank the stars.” An old man in grey robes leans on a staff. “I am Aldric, last scholar of the Court of Aethermoor. Tell me, friend. What do you remember?”";
    if (f.aldric_questioned) return "Aldric’s hands are folded in his lap. “More questions,” he says. The smile is a moment late.";
    if (s.shards.length === 5) return "Aldric is on his feet before you are through the door. “All five. I can feel them from here. Go to the King’s Road, friend. Don’t stop to rest.”";
    if (s.shards.length > 2) return `“${s.shards.length} already.” Aldric counts them twice. “You are quicker than I dared hope.”`;
    if (f.mira_saved && s.visited.length < 4) return "“You have a good heart,” Aldric says. “I saw you with that beam. Be careful it doesn’t slow you down.”";
    return "“The realm is waiting,” Aldric says. “But ask, if you must, before you go.” His eyes keep returning to the shard in your hand.";
  },
  mira(s) {
    const f = s.flags;
    if (f.opening) return "“Hello? Is somebody there?” A young woman lies under the fallen beams. One arm is free. “Please. It’s getting hotter.”";
    if (wronged(f)) return "She sees you and gets up, so that the table is between you. “I called to you,” she says. “You heard me. You looked right at me.”";
    if (f.mira_told) return "“I still wake up smelling it,” Mira says. “But I’d rather talk to you than to someone who lies about it.”";
    if (f.mira_left) return "“I haven’t forgiven you,” Mira says. “But you came back and said it. So ask.”";
    if (f.mira_met) return "“You again.” Mira moves her cup to make room. It is almost a welcome.";
    return "“It’s you.” She looks at your wrist first, and then makes herself look at your face. “I’m Mira. I never thanked you. I ran.”";
  },
  wounded_knight(s) {
    const f = s.flags;
    if (!f.knight_healed) return "The knight lifts his head. Ash and blood have dried on the royal crest. “If you’ve come to finish it,” he says, “be quick.”";
    if (f.knight_honest) return "“I’ve thought about that mark all day,” the knight says. “I keep coming back to the herb. You could have walked past.”";
    if (f.knight_deceived) return "The knight is sitting up. “My friend with the bandaged wrist,” he says. He is smiling, but it is also a question.";
    return "The knight is sitting up, and there is colour in his face. “There’s the hand that saved me,” he says, and looks at your sleeve.";
  },
  innkeeper(s) {
    const f = s.flags;
    if (f.inn_lied) return "The innkeeper keeps polishing. “Still nobody you know, on that poster?”";
    if (f.yarrow_intimidated) return "“Word came up from the marsh.” The innkeeper does not reach for a cup. “You frightened Yarrow. She delivered half the children on this road.”";
    if (f.dragon_intimidated) return "“They say you made the dragon bow.” The innkeeper wipes the same spot twice. “I liked it better when things on that mountain couldn’t be bullied.”";
    if (f.mira_saved && f.knight_healed) return "“Mira, and now the knight.” The innkeeper sets a cup in front of you. “That’s two more than anyone else has managed. No charge.”";
    if (wronged(f)) return "“Somebody was calling from those ruins all morning,” the innkeeper says. “You came from that way. Did you hear it?”";
    if (f.knight_healed) return "“The knight’s on his feet. He told me who to thank.” The innkeeper’s shoulders have come down an inch.";
    if (f.mira_saved) return "“Mira told me about the beam.” The innkeeper fills a cup without being asked. “She told me about your wrist, too. I haven’t decided about that.”";
    return "“A traveller,” the innkeeper says. “From the south? There’s nothing left to the south.” He looks at your face a little too long.";
  },
  yarrow(s) {
    const f = s.flags;
    if (f.yarrow_intimidated) return "Yarrow has moved to the far side of the cauldron. “Take what you came for,” she says.";
    if (wronged(f)) return "“I pulled her out with my hands and a soup ladle,” Yarrow says. She nods toward Mira. “She says you were there first.”";
    if (f.yarrow_trust) return f.unbinding_known ? "“Root, star, flame,” Yarrow says. “I’ve been practising. My voice isn’t what it was.”" : "Yarrow makes room at the fire. “Well? Did you find Elara’s book?”";
    return "Yarrow’s spoon stops. “I know that face,” she says. “I don’t know who’s behind it today.”";
  },
  pyraxis(s) {
    const f = s.flags;
    if (f.dragon_intimidated) return "Pyraxis does not lift his head. “You have what you demanded,” he says. “Go.”";
    if (f.dragon_permission) return "“You came back without wanting anything,” Pyraxis says. “That is new.”";
    if (f.dragon_asked) return ASKS[nextQuestion(f)];
    if (f.dragon_dismissed) return "“You came back up,” says Pyraxis. “Did you bring a better answer, or only better boots?”";
    if (wronged(f)) return "Pyraxis breathes in slowly. “Ash,” he says. “And fear, not your own. Someone called out to you, little one, and you went on walking.”";
    return "“You climb like someone who has been here before,” Pyraxis rumbles. “Have you come with a burden, or a promise?”";
  },
  aldric_throne(s) {
    const f = s.flags;
    if (f.aldric_broken) return "Aldric no longer smiles. It makes him look younger. “Well,” he says. “Choose.”";
    if (f.aldric_gone) return "“You walked here anyway,” Aldric says. “I told you that you would. You were always going to finish it.”";
    if (caseAgainstAldric(s).length >= 2) return "“We are so close,” Aldric says. He has stopped where the light from the Crown does not reach his hands.";
    return "“You did it.” Aldric’s eyes are wet. “By the stars, you did it. Let an old man take the last of the weight.”";
  },
};

// Pyraxis asks three things, and then a fourth that has no wrong answer. A bad answer to the first three sends the traveller back down the path.
const ASKS = {
  dragon_q1: "“First,” says Pyraxis. “A king stood in this place and swore me an oath. What did he swear?”",
  dragon_q2: "“Second. That oath was broken. Who broke it?”",
  dragon_q3: "“Third. The old man who gave me this shard to keep had cold hands. What did he wear on one of them?”",
  last: "“That is all three,” says Pyraxis. He sounds almost sorry. “This one is not a test. When you have it, what will you do with it?”",
};
const nextQuestion = (f) => ["dragon_q1", "dragon_q2", "dragon_q3"].find((q) => !f[q]) || "last";
const asking = (q) => ({ flags: f }) => f.dragon_asked && !f.dragon_permission && nextQuestion(f) === q;
const right = (q, text) => ({ flags: f }) => ({ set: [q], text: `${text}\n\n${ASKS[nextQuestion({ ...f, [q]: true })]}` });
const wrong = (text) => ({ flags: f }) => ({
  set: ["dragon_dismissed"], clear: ["dragon_asked", "dragon_q2", "dragon_q3", ...(f.dragon_repaid ? [] : ["dragon_q1"])], go: "dragons_pass",
  text: `${text}\n\nHe breathes out. It is not fire. It is only breath, but when it stops you are sitting on the mountain path with gravel in your palms.`,
});

const ALDRIC_ANSWERS = {
  d_face: "“I wanted to spare you that poster.”",
  d_expected: "“I chalk my door every autumn. For the ants.”",
  d_served: "“Many of us served at court. We did not all have a choice.”",
  d_hid: "“I put them where they would be safe. I meant to tell you.”",
  d_forgot: "“Elara’s work, not mine. I only copied it out.”",
  d_wearer: "“Somebody must wear it. Would you trust yourself?”",
};
const CHARGES = {
  d_face: "the poster he tore",
  d_expected: "the chalk he drew before the fire",
  d_served: "the hand with the silver star behind the throne",
  d_hid: "the shards he set down one by one",
  d_forgot: "the forgetting he wrote",
  d_wearer: "the Crown he measured for his own head",
};
const list = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1));
const charges = (s) => list(caseAgainstAldric(s).map((id) => CHARGES[id]));

// [id, label, when it can be asked, what happens]
const TALK = {
  aldric_village: [
    ["rem_nothing", "“Nothing.”", ({ flags: f }) => f.opening && !f.told_nothing && !f.told_fire && !f.told_enough, () => ({
      set: ["told_nothing"],
      text: "“Nothing at all?” The old man’s shoulders drop. It looks like relief. “Then let me tell you who you are. You are the last of the King’s champions. And you are not too late.”",
    })],
    ["rem_fire", "“Fire. And my own hands.”", ({ flags: f }) => f.opening && !f.told_nothing && !f.told_fire && !f.told_enough, () => ({
      set: ["told_fire", "aldric_careful"],
      text: "He is silent for a moment too long. “Smoke does strange things to a mind,” he says. “You are the last of the King’s champions. That is what you should hold on to. And I would not tell anyone else about the hands.”",
    })],
    ["rem_enough", "“Enough.” (It is a lie.)", ({ flags: f }) => f.opening && !f.told_nothing && !f.told_fire && !f.told_enough, () => ({
      set: ["told_enough", "aldric_careful"],
      text: "“Enough for what?” he asks, very softly. Then the kindness comes back, like a lamp being turned up. “Forgive me. You are the last of the King’s champions, and I am a frightened old man.”",
    })],
    ["rem_again", "“We have done this before.”", ({ flags: f }) => f.opening && f.again && !f.told_nothing && !f.told_fire && !f.told_enough, () => ({
      set: ["told_enough", "aldric_careful", "scene_again"],
      text: "The staff stops moving. For the length of one breath there is nobody kind in that face at all.\n\n“No,” Aldric says. “We have not.” He bends down and looks into your eyes, first the left and then the right, the way one checks a lock. “I would remember,” he says. “That is rather the point.” Then somebody turns the lamp back up. “You are the last of the King’s champions, friend. You have had a knock on the head.”",
    })],
    ["under_beam", "Point to the woman under the beams", ({ flags: f }) => f.opening && !f.mira_saved && !f.mira_left, () => ({
      text: "“That roof is about to come down, and the realm with it.” He does not look at her. “One life, friend, or all of them. We have to go.”",
    })],
    ["what_happened", "Ask what happened here", ({ flags: f }) => f.opening && (f.told_nothing || f.told_fire || f.told_enough), () => ({
      text: "“Malachar. The Dark Lord. He burned this village, and he broke the Crown that kept the realm safe. Five shards, scattered. Bring them to the frame on the citadel’s throne, and the protection returns.” He says it well. He might have practised it.",
    })],
    ["follow", ({ flags: f }) => (f.mira_saved || f.mira_left ? "Go with him" : "Go with him, and leave her"), ({ flags: f }) => f.opening && (f.told_nothing || f.told_fire || f.told_enough), ({ flags: f }) => ({
      ...(f.mira_saved || f.mira_left ? {} : { set: ["mira_left"] }),
      leave: "elders_hut",
      text: f.mira_saved || f.mira_left ? "“This way. Watch the embers.”" : "She calls after you twice. Then the smoke closes, and you cannot hear her any more. “You did right,” Aldric says.",
    })],
    ["quest", "Ask where the shards are", ({ flags: f }) => !f.opening, () => ({
      text: "“One is under the forest stones. One is in the dwarven mountain. The dragon has another, and the last lies in the sunken temple. When all five are together, go to the King’s Road. They will show you the way.” He has not looked at a map.",
    })],
    ["ring", "Look at the ring he keeps turning", (s) => !s.flags.opening && !knows(s, "ring"), () => ({
      learn: ["ring"],
      text: "A thin silver star, worn smooth. He sees you looking and folds his other hand over it. “A scholar’s ring. We all had them, once.”",
    })],
    ["mark", "Show him your rune, and ask about the burn marks", (s) => !s.flags.opening && knows(s, "wrist") && knows(s, "burns"), () => ({
      set: ["aldric_questioned"],
      text: "“Magic leaves echoes,” Aldric says. “You stood too close to it, that’s all.” He has answered before you finished asking.",
    })],
    ["plans", "Ask why his charts go back years", (s) => !s.flags.opening && knows(s, "charts"), () => ({
      set: ["aldric_questioned"],
      text: "“I am a scholar. Scholars prepare.” He gets up, slowly, and turns the oldest chart to face the wall.",
    })],
    ["accuse", "Tell him what you have worked out", (s) => !s.flags.opening && caseAgainstAldric(s).length > 0, (s) => {
      const found = caseAgainstAldric(s);
      if (found.length < 3)
        return {
          set: ["aldric_questioned"],
          text: `You name it: ${charges(s)}. ${found.map((id) => ALDRIC_ANSWERS[id]).join(" ")} Each answer is reasonable. He gives them without blinking. You will need more than this.`,
        };
      return {
        set: ["aldric_questioned", "aldric_confronted", "aldric_gone"],
        learn: ["aldric"],
        text: `You lay it out: ${charges(s)}. He lets you finish. “I did hope you’d be slower,” Aldric says.\n\nHe takes his staff from the wall. “Every word of it is true. And you will still bring me the shards, because the realm will still be dying, and you will still want to be the one who saved it.” He steps over the chalk line and is gone into the smoke. His chair is warm.`,
      };
    }],
  ],
  mira: [
    ["lift", "Get your shoulder under the beam", ({ flags: f }) => f.opening, () => ({
      set: ["mira_saved", "aldric_here"],
      text: "It should take three people. It moves. She drags herself clear and grabs your wrist to stand, and then she sees the mark on it. She lets go as if it had burned her.\n\n“Thank you,” she says, backing away. “Thank you. I have to—” She runs, north, toward the road.\n\nAn old man is standing in the smoke, leaning on a staff. You do not know how long he has been watching.",
    })],
    ["who", "Ask what happened", ({ flags: f }) => f.opening, () => ({
      text: "“It came down the street like it was walking,” she says. “Like it knew where it was going.” She coughs. “Please. The beam.”",
    })],
    ["leave", "Tell her you can’t", ({ flags: f }) => f.opening, () => ({
      set: ["mira_left", "aldric_here"],
      text: "“You can’t?” She stares at you. “You’re standing right there.”\n\nA hand closes on your shoulder. An old man has come out of the smoke, leaning on a staff. “Come away, friend,” he says. “There is nothing you can do for them.”",
    })],
    ["sorry", "“I heard you, and I walked away. I’m sorry.”", ({ flags: f }) => !f.opening && wronged(f), () => ({
      set: ["mira_amends", "mira_met"],
      text: "She does not answer for a long time. The fire shifts. “All right,” Mira says at last. “That’s the first true thing anyone’s said to me since it happened. It doesn’t fix it.” She sits down again. “What do you want to know?”",
    })],
    ["night", "Ask about the day before the fire", ({ flags: f }) => !f.opening && !wronged(f), () => ({
      set: ["mira_met"],
      learn: ["mira"],
      text: "“It was ordinary. That’s what I can’t get past.” She thinks. “The old man was out early, on his knees, drawing round his hut with chalk. I brought him a loaf. I asked what it was for. He said, ants.”",
    })],
    ["saw", "Ask what she saw on your wrist", (s) => !s.flags.opening && !wronged(s.flags) && knows(s, "wrist"), ({ flags: f }) => ({
      set: ["mira_met"],
      text: `“The same shape was in the fire. As tall as the mill.” She turns her cup round. “${f.mira_saved ? "And then you lifted that beam. I’ve been trying to make those two things fit." : "And then you walked past me. That fits better than I’d like."}”`,
    })],
    ["poster", "Ask who put up the poster", (s) => s.flags.mira_saved && knows(s, "portrait") && !knows(s, "pinned"), () => ({
      learn: ["pinned"],
      text: "“Old Aldric did. I was here with the bread. He pinned it up, looked at it, and tore the face off himself.” She frowns. “I thought he was being kind to somebody.”",
    })],
    ["truth", "Tell her the fire was yours", ({ flags: f }) => !f.opening && !wronged(f) && f.d_fire && !f.mira_told, ({ flags: f }) => ({
      set: ["mira_told", "mira_met"],
      text: f.mira_saved
        ? "“I know,” Mira says. “I knew when I had hold of your wrist.” Her voice is quite steady. “I wanted to see if you’d say it. My father was the miller. His name was Tam. You should have that, if you’re collecting things you’ve lost.”"
        : "Mira puts her cup down very carefully. “My father was the miller,” she says. “His name was Tam. You don’t get to forget that one.”",
    })],
  ],
  wounded_knight: [
    ["help", "Ask what he needs", ({ flags: f }) => !f.knight_healed, () => ({
      text: "“Blue leaves. They grow in the forest, west of here.” He tries to laugh. “I got as far as this milestone. It says forty-seven leagues. I don’t think I’ll manage all of them.”",
    })],
    ["beware", "Ask about the word scratched on his crest", ({ flags: f }) => !f.knight_healed, () => ({
      text: "“I scratched it for whoever found me. I meant to write who.” He shuts his eyes. “I didn’t see a face. Only a mark, in the middle of the fire.”",
    })],
    ["show", ({ flags: f }) => (f.knight_deceived ? "Show him the mark after all" : "Pull back your sleeve and show him the mark"), ({ flags: f }) => f.knight_healed && !f.knight_honest, ({ flags: f }) => ({
      set: ["knight_honest"], clear: ["knight_deceived"], learn: ["wrist"],
      text: f.knight_deceived
        ? "He looks at it, and at you. “I wondered how long you’d carry that by yourself,” he says. “I’m glad it was before the citadel, and not after.”"
        : "His hand goes to a sword that isn’t there. Then it stops. “You didn’t have to show me,” the knight says slowly. “I’d have thanked you and never known.” He breathes out. “All right. Then I’ll be the first person who knows both things about you.”",
    })],
    ["hide", "Say you hurt your wrist in the fire", ({ flags: f }) => f.knight_healed && !f.knight_honest && !f.knight_deceived, () => ({
      set: ["knight_deceived"],
      text: "“You should have that seen to,” he says. He seems relieved. You pull the sleeve down another inch.",
    })],
    ["testimony", "Ask what he remembers", ({ flags: f }) => f.knight_healed, () => ({
      learn: ["knight"],
      text: "“A shape, burning in the air, as if someone had signed it. A line, and two branches.” He draws it in the dust with one finger. “And afterwards, somebody weeping. I’ve never known who.”",
    })],
    ["name", "Ask him his name", ({ flags: f }) => f.knight_honest && !f.scene_name, () => ({
      set: ["scene_name"],
      text: "He has to think about it, which makes both of you smile. “Corin,” he says. “Nobody’s asked me that in a year. It’s been ‘Knight’, and ‘you there’, and ‘please, sir’.”\n\nHe takes a flat stone out of his glove. There are eleven scratches on it. “My company. I was the one who was sent to fetch water.” He turns it over, to the clean side. “I’ve been wondering what I’d put here, if there was ever something to put.” He scratches one short line, and does not tell you what it stands for.",
    })],
    ["pledge", "Ask for his help at the citadel", ({ flags: f }) => f.knight_healed, () => ({
      set: ["knight_pledged"],
      text: "“My seal opens the King’s gates, and the citadel was the King’s once. I’ll meet you there.” He tries standing, and nearly manages it. “I’ll need a head start.”",
    })],
  ],
  innkeeper: [
    ["roads", "Ask about the roads", null, () => ({
      text: "“Forest to the west. Mine to the east, if you’ve a key. Marsh to the south, if you’ve a good lamp. The rope’s been on that wall for years, if you need one. It’s no use without a hook.”",
    })],
    ["face", "Ask about the face on the poster", (s) => knows(s, "portrait") && !s.flags.face_asked, () => ({
      set: ["face_asked"],
      text: "He looks at the torn paper, and then at you, and then he puts down the cloth. “Funny thing,” he says. “They only left the eyes. Do you know anybody with eyes like that?”",
    })],
    ["admit", ({ flags: f }) => (f.inn_lied ? "Tell him the truth about the poster" : "“I think they’re mine.”"), ({ flags: f }) => f.face_asked && !f.inn_honest, () => ({
      set: ["inn_honest"], clear: ["inn_lied"],
      text: "“I think so too.” He lets out a breath. “I’ve had soldiers in here, and priests, and thieves. You’re the first who has owned up to anything. Take what you need.”",
    })],
    ["deny", "“Nobody I know.”", ({ flags: f }) => f.face_asked && !f.inn_honest && !f.inn_lied, ({ flags: f }) => ({
      set: ["inn_lied"],
      text: f.mira_saved
        ? "“No,” says the innkeeper. “I didn’t suppose so.” Mira looks up from her cup, and shakes her head at you, very slightly."
        : "“No,” says the innkeeper. “I didn’t suppose so.” He reaches over and moves the coil of rope behind the bar.",
    })],
    ["pinned", "Ask who put it up", (s) => knows(s, "portrait"), ({ flags: f }) => f.inn_lied
      ? { text: "“Nobody I know,” says the innkeeper." }
      : { learn: ["pinned"], text: "“Old man in grey, a week or so before the fire. He paid for the space. Then he tore the face off himself, before I’d had a proper look.” He scratches his beard. “Who pays to hang up half a poster?”" }],
    ["rumors", "Ask about the dragon", null, () => ({
      learn: ["promise"],
      text: "“My gran had a rhyme for it. No fire from the mountain, no fire from the king. Some king gave his word on that, no more burning villages, and had it put in bronze, big as a plate.” He shrugs. “Then the dwarves went up and stole the thing, and they never came home. I’d look in the mine, if I wanted to be friends with a dragon.”",
    })],
    ["stay", "Ask if he has a room", ({ flags: f }) => f.inn_honest && !f.stay_asked, () => ({
      set: ["stay_asked"],
      text: "“There’s one over the bar. Nobody’s slept in it since the autumn.” He looks you over. “Is that for tonight,” he says, “or for good? I could use somebody who can carry a barrel and doesn’t mind being looked at.”",
    })],
    ["tonight", "“Just for tonight.”", ({ flags: f }) => f.stay_asked && !f.scene_dream, (s) => ({
      set: ["scene_dream"],
      text: `You sleep, and you dream of a kitchen. Somebody small is standing on a chair to reach the table. There is flour everywhere. A woman says a name, twice, laughing, and the child turns round.\n\n${s.flags.d_name ? "It is not the name on the banners. It is shorter, and it was there first. You lie awake holding on to it until it is light." : "You wake with your mouth already open to answer. The name is gone. But there was one, before all the others, and somebody was glad to say it."}\n\nWhen you come down, the innkeeper has left an egg on the bar. He does not mention it.`,
    })],
    ["for_good", "“For good.” (This ends the journey.)", ({ flags: f }) => f.stay_asked && !f.crown_assembled, () => ({
      ending: "inn", text: "“Well,” says the innkeeper. “You’d better learn where things are.”",
    })],
    ["five", "Ask what he would do with five shards", (s) => s.shards.length === 5 && !s.flags.crown_assembled && !s.flags.keepers_idea, () => ({
      set: ["keepers_idea"],
      text: "“Me?” He puts the cup down. “I’ve run a bar for thirty years. You never leave all the keys with one man. Doesn’t matter how good he is. It’s not fair on him.” He shrugs. “But you’d need five people who’d take one from your hand, knowing whose hand it is.”",
    })],
    ["gather", "“Send for them. All of them.” (This ends the journey.)", (s) => s.flags.keepers_idea && !s.flags.crown_assembled && !missingKeepers(s).length, () => ({
      set: ["gathered"], ending: "keepers", text: "The innkeeper wipes his hands, slowly, one finger at a time. “All of them,” he says. “Even him on the mountain?” He looks up at his roof. “I’ll move the carts.”",
    })],
    ["who_would", "Ask who would come, if you called", (s) => s.flags.keepers_idea && !s.flags.crown_assembled && missingKeepers(s).length > 0, (s) => ({
      text: `“Honestly? Not all of them.” He counts on his fingers. ${missingKeepers(s).join(" ")}`,
    })],
  ],
  yarrow: [
    ["warning", "Ask why she knows your face", null, () => ({
      learn: ["yarrow"],
      text: "“I saw it over a burning village. Mine. The winter after the dwarves stopped singing.” She stirs. “I saw another one, too. There was always somebody standing behind that chair. He never raised his voice. But the orders only came after he’d leaned down and spoken.”",
    })],
    ["honest", "Tell her you are afraid of the answer", ({ flags: f }) => !f.yarrow_trust && !f.yarrow_intimidated, ({ flags: f }) => wronged(f)
      ? { text: "“Don’t tell me,” Yarrow says. She points the spoon at Mira. “Tell her. Then come and be afraid at my fire.”" }
      : { set: ["yarrow_trust"], learn: ["yarrow"], text: "“Good,” says Yarrow. “The other one never was.” She puts a bowl in your hands. “Elara left a book in the temple, east of here. And the forest shrine has words older than any crown. Bring me both, and I’ll tell you what I think they’re for.”" }],
    ["threaten", "Demand that she tell you everything", ({ flags: f }) => !f.yarrow_trust && !f.yarrow_intimidated, () => ({
      set: ["yarrow_intimidated"], learn: ["yarrow"],
      text: "She steps back until she is against the wall. “There he is,” she says quietly. “Elara’s book is in the temple. Take the shield, take the compass. Take it all. That’s how it always went.”",
    })],
    ["unbinding", "Ask her to help you unbind the Crown", (s) => s.flags.yarrow_trust && knows(s, "shrine") && knows(s, "ritual"), () => ({
      set: ["unbinding_known", "yarrow_witness"],
      text: "She reads Elara’s page twice, with her lips moving. “Root to remember. Star to witness. Flame to let go. It was never a spell for one person.” She looks up. “Say it at the empty frame. I’ll say it here, at the same time. Then nobody has to wear the thing, and nobody has to break it.”",
    })],
    ["directions", "Ask about the shield and the compass", null, () => ({
      text: "“The shield’s for heat. Dragon heat, if you’re going up there. The compass points at whatever’s darkest, so don’t hold it near yourself just now. Set it down and step away. And for the temple, find the old sluices, or bring a rope with something on the end that bites.”",
    })],
  ],
  pyraxis: [
    ["burden", "Ask why he guards the shard", ({ flags: f }) => !f.dragon_asked, () => ({
      text: "“A king stood where you stand, and set his seal in bronze, and swore me an oath.” The great eye does not move from you. “I kept my half. Later, an old man with cold hands gave me this to hold. He said the king would come for it one day, and would not know me.”",
    })],
    ["ask", "Ask him for the shard", ({ flags: f }) => !f.dragon_permission && !f.dragon_asked, ({ flags: f }) => ({
      set: ["dragon_asked"],
      text: `“Three questions,” says Pyraxis. “I have had a long time to choose them. Answer me badly and you may think about it on the walk down.”${f.dragon_q1 ? " He looks at the bronze seal between his claws. “You have answered the first already.”" : ""}\n\n${ASKS[nextQuestion(f)]}`,
    })],
    ["q1_crown", "“To restore the Crown.”", asking("dragon_q1"), wrong("“That is what the old man said you would say,” says Pyraxis.")],
    ["q1_villages", "“No more burning villages.”", (s) => asking("dragon_q1")(s) && knows(s, "promise"), right("dragon_q1", "“No more burning villages,” Pyraxis repeats, slowly, like someone putting a foot on old ice. “Yes. Those were the words.”")],
    ["q1_guard", "“To keep the dwarves off your mountain.”", asking("dragon_q1"), wrong("“I liked the dwarves,” says Pyraxis. “They sang.”")],
    ["q1_forgot", "“I don’t remember.”", asking("dragon_q1"), wrong("“No,” says Pyraxis. “But it was cut in bronze, and people make rhymes. Somebody remembers it for you. Go and find them.”")],
    ["q2_me", "“I did.”", (s) => asking("dragon_q2")(s) && (s.flags.d_fire || s.flags.d_oath || s.flags.d_name), right("dragon_q2", "He is silent for so long that the coins stop sliding.\n\n“He never once said that,” says Pyraxis. “In all those years. Not even here.”")],
    ["q2_malachar", "“Malachar. The Dark Lord.”", asking("dragon_q2"), wrong("“You say that name as if it belonged to somebody who is not in the room,” says Pyraxis.")],
    ["q2_adviser", "“The man who stood behind his throne.”", (s) => asking("dragon_q2")(s) && knows(s, "yarrow"), wrong("“He spoke,” says Pyraxis. “He never burned so much as a letter. Come back when you have finished pointing.”")],
    ["q2_unknown", "“I don’t know.”", asking("dragon_q2"), wrong("“Then look at your wrist,” says Pyraxis, “and look at the wall it was burned into, and put the two together. I can wait. I am very good at it.”")],
    ["q3_crown", "“A signet, with a crown on it.”", asking("dragon_q3"), wrong("“You are thinking of your own hand,” says Pyraxis.")],
    ["q3_mark", "“A line with two branches.”", asking("dragon_q3"), wrong("“You are thinking of your own hand,” says Pyraxis.")],
    ["q3_star", "“A silver star.”", asking("dragon_q3"), right("dragon_q3", "“A silver star,” Pyraxis agrees. “He turned it round and round. I have wondered ever since what he was so afraid of.”")],
    ["q3_bare", "“Nothing. His hands were bare.”", asking("dragon_q3"), wrong("“Then you were not looking,” says Pyraxis. “He has been counting on that.”")],
    ["vow", "“There will be no more villages. I promise.”", (s) => asking("last")(s) && !s.flags.vow_refused, ({ flags: f }) => wronged(f) || f.yarrow_intimidated
      ? { set: ["vow_refused"], text: `“A promise,” says Pyraxis. “I had one of those.” Smoke curls from his jaw. “${f.yarrow_intimidated ? "There is a witch in the marsh who is afraid of you tonight." : "There is a woman who called out to you from under a roof."} Begin there. Do not swear to me about the realm. Tell me something smaller, and true.”` }
      : { set: ["dragon_permission", "dragon_vow"], text: `“I have heard that before, in a better voice.” The eye narrows. “But ${f.mira_saved ? "there is brick dust on your shoulder, and somebody else’s soot on your hands" : "you say it as if it might be refused"}. Take the shard. I will be watching the roads.”` }],
    ["memory", "“I don’t know yet. I’m afraid of it.”", asking("last"), () => ({
      set: ["dragon_permission", "dragon_truth"],
      text: "“Good,” says Pyraxis. The claw lifts. “Take it. Not because you are forgiven. Because you have stood here all this time and not told me one comfortable thing.”",
    })],
    ["return_relic", "Return the stolen dragon seal", (s) => !s.flags.dragon_permission && s.inventory.includes("dragon_relic"), ({ flags: f }) => ({
      set: ["dragon_repaid", "dragon_q1"], spend: ["dragon_relic"], learn: ["promise"],
      text: `He turns the bronze over with one claw, so gently that it does not ring. “My seal,” says Pyraxis. “Everyone who comes here takes something. You are the first to carry something up.” He reads the back of it for a long time.${f.dragon_asked ? ` “I will let this answer for the oath.”\n\n${ASKS[nextQuestion({ ...f, dragon_q1: true })]}` : ""}`,
    })],
    ["demand", "Raise the shield and demand the shard", (s) => !s.flags.dragon_permission && s.inventory.includes("shield"), (s) => knows(s, "shrine")
      ? {
          set: ["dragon_permission", "dragon_intimidated"], clear: ["dragon_asked"], spend: ["shield"],
          text: "This time it is fire. The shield goes red, then white, and then it begins to run. You shout the word from the shrine into the middle of it: “Hearth!” The fire stops as if it had been slapped.\n\n“There,” says Pyraxis, very quietly. “That is the voice.” He lifts the claw. “Take it. I will not burn a valley to win an argument with you. One of us should have learned something.” What is left of the shield drips between your feet.",
        }
      : {
          set: ["dragon_dismissed"], clear: ["dragon_asked", "dragon_q2", "dragon_q3", ...(s.flags.dragon_repaid ? [] : ["dragon_q1"])], spend: ["shield"], go: "dragons_pass",
          text: "This time it is fire. The shield goes red, then white, and then it begins to run. You throw it away and yourself after it, and you do not stop until you are out on the path, with your sleeves smoking. You will not frighten him like that again. You will have to talk to him.",
        }],
    ["sit", "Sit down for a while", ({ flags: f }) => f.dragon_permission && !f.dragon_intimidated && !f.scene_dragon, () => ({
      set: ["scene_dragon"],
      text: "You sit down with your back against a shield. Neither of you says anything for about an hour.\n\n“They sang in the evenings,” says Pyraxis at last. “The dwarves. It came up through the floor. I never told them that I listened. I thought there would be time.” A coin slides down the heap and rings on the stone. “If you should ever meet somebody you are pleased about, little one, I would mention it.”\n\nYou stay until your legs go to sleep. When you stand up, he has moved one wing, a little, to keep the draught off you.",
    })],
    ["farewell", "Ask what he hopes you will do", ({ flags: f }) => f.dragon_permission && !f.dragon_intimidated, () => ({
      text: "“I hope to be surprised,” says Pyraxis. “It has been a long time.”",
    })],
  ],
  aldric_throne: [
    ["ring", "Look at his hand", (s) => !knows(s, "ring"), () => ({
      learn: ["ring"],
      text: "There is a silver star on his finger. He is not hiding it any more. He is holding that hand out to you.",
    })],
    ["ritual", "Ask what completing the ritual means", null, (s) => ({
      text: caseAgainstAldric(s).length >= 2 ? "“The frame holds it. A wearer commands it. I should have thought that was plain.” He looks at the Crown the way other people look at bread." : "“Only a few old words, and a steady hand to lift it. You have done the hard part. You have earned your rest.”",
    })],
    ["confront", "Tell him what you have worked out", (s) => caseAgainstAldric(s).length >= 2 && !s.flags.aldric_broken, (s) => {
      const n = caseAgainstAldric(s).length;
      return {
        set: ["aldric_confronted", ...(n >= 4 ? ["aldric_broken"] : [])],
        learn: ["aldric"],
        text: n >= 4
          ? `You tell him: ${charges(s)}. With each one, a little more of the old man goes out of his face.\n\n“Twenty years behind that chair,” Aldric says. “I chose the words, and you had the crown, and they were afraid of you. I made you forget because you had begun to be sorry. You were no use to me sorry.” He opens his hand. The silver star catches the light. “There. Now you have all of it.”`
          : `You tell him: ${charges(s)}. “Yes,” says Aldric, pleasantly. “And who will hold the realm together, if not one of us? You have seen what is left of it.” It is not an answer. He knows it isn’t.`,
      };
    }],
    ["remember", "Tell him you know your name", ({ flags: f, evidence }) => f.d_name || evidence.includes("banners"), () => ({
      set: ["identity_accepted"],
      text: "“Malachar.” He says it like someone testing a floorboard. “I wondered if you would say it aloud. And are you him?” For once, he seems not to know the answer.",
    })],
    ["time", "Tell him you need time", null, () => ({
      text: "“I have waited years,” Aldric says. “I can wait until morning.” The doors behind you are still open.",
    })],
  ],
};
// Replies that end the journey. They cannot be typed, so that nobody ends one by accident.
export const ENDS_JOURNEY = ["for_good", "gather"];
// Who would not take a shard from this traveller's hand, and why.
export function missingKeepers({ flags: f }) {
  return [
    f.mira_told ? "" : f.mira_saved || f.mira_amends ? "“Mira likes you. But she doesn’t know it was your fire, does she? Or she’s waiting for you to say so.”" : "“Mira wouldn’t cross the road for you. You know why.”",
    f.knight_honest ? "" : f.knight_healed ? "“The knight thinks you hurt your wrist.”" : "“There’s a man dying by the milestone, and you walked past him.”",
    f.yarrow_trust ? "" : "“Yarrow won’t. Not until you’ve been straight with her.”",
    f.dragon_intimidated ? "“And that dragon has met you.”" : "",
    f.inn_honest ? "" : "“And I’d want to hear about that poster first.”",
  ].filter(Boolean);
}
const value = (v, s) => (typeof v === "function" ? v(s) : v);
export const topicsFor = (s, id) =>
  (TALK[id] || []).filter(([, , when]) => !when || when(s)).map(([key, label]) => ({ id: key, label: value(label, s) }));
export const replyFor = (s, id, topic) => TALK[id].find(([key]) => key === topic)[3](s);
