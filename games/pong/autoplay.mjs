import { Combos, starsFor } from './combos.mjs?v=stage-5';
import { PongMatch, STEP, heatOf } from './engine.mjs?v=stage-5';

// Plays whole matches against the CPU, so difficulty can be measured. A player
// has a steady hand (units of error) that gets shakier as the ball speeds up.
export const PLAYERS = {
    beginner: { hand: 24, pace: 34, reaction: .28, speed: 420 },
    regular: { hand: 15, pace: 24, reaction: .2, speed: 700 },
    expert: { hand: 9, pace: 15, reaction: .14, speed: 1000 },
};

export function seeded(seed) {
    return () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export function playMatch({ player, difficulty, foe, relief, powers, across, seed, maxSeconds = 900 }) {
    const random = seeded(seed), match = new PongMatch(random), combos = new Combos();
    const normal = () => (random() + random() + random() + random() - 2) * 1.732;
    if (across) match.resize(across);
    match.start({ difficulty, foe, relief, powers });
    let seconds = 0, seen = 0, mistake = 0, hits = 0, points = 0, incoming = null;
    let centre = match.height / 2;
    while (match.phase !== 'over' && seconds < maxSeconds) {
        const threat = match.threat(0), ball = threat?.ball, path = threat?.arrival, coming = Boolean(threat);
        if (coming && incoming !== ball) {
            seen = 0;
            // Skilled players try to place the ball with the end of the paddle.
            mistake = normal() * (player.hand + player.pace * heatOf(ball) + (foe?.things.length ? 7 * Math.min(path.bounces, 3) : 0)
                + Math.abs(ball.curve || 0) * .022) + (random() < .5 ? -1 : 1) * 20;
        }
        incoming = coming ? ball : null;
        seen += STEP;
        let goal = match.height / 2;
        if (coming) goal = seen < player.reaction ? centre : path.y + mistake;
        // Step out of the way of a boss's shot when the ball leaves time for it.
        const you = match.paddles[0], shot = match.boss.shots.find(one => one.x > 30 && (one.x - 40) / -one.vx < .5 && Math.abs(one.y - goal) < you.height / 2 + 14);
        if (shot && (!coming || path.at - match.time > (shot.x - 40) / -shot.vx + .22)) {
            const aside = you.height / 2 + 22;
            goal = shot.y + (goal >= shot.y && shot.y + aside < match.height - 20 || shot.y - aside < 20 ? aside : -aside);
        }
        const reach = player.speed * STEP;
        centre += Math.max(-reach, Math.min(reach, goal - centre));
        match.step([{ target: centre, smash: true }]);
        combos.read(match.events);
        for (const event of match.events) {
            if (event.type === 'hit') hits++;
            if (event.type === 'point') points++;
            // After a deflection the shot has to be read again.
            if (['bump', 'shatter', 'portal'].includes(event.type)) incoming = null;
        }
        seconds += STEP;
    }
    return { won: match.winner === 0, finished: match.phase === 'over', seconds, hits, points,
        combo: combos.best[0], stars: starsFor(match, combos), style: combos.points[0], scores: match.scores, bestRally: match.bestRally };
}
