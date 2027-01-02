import { PongMatch, COURT, STEP } from './engine.mjs?v=stage-1';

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

export function playMatch({ player, difficulty, across, seed, maxSeconds = 900 }) {
    const random = seeded(seed), match = new PongMatch(random);
    const normal = () => (random() + random() + random() + random() - 2) * 1.732;
    if (across) match.resize(across);
    match.start({ difficulty });
    let seconds = 0, seen = 0, mistake = 0, hits = 0, points = 0, incoming = false;
    let centre = match.height / 2;
    while (match.phase !== 'over' && seconds < maxSeconds) {
        const ball = match.ball, coming = match.phase === 'playing' && ball.vx < 0;
        if (coming && !incoming) {
            seen = 0;
            const haste = (ball.speed - COURT.ballSpeed) / (COURT.maxBallSpeed - COURT.ballSpeed);
            // Skilled players try to place the ball with the end of the paddle.
            mistake = normal() * (player.hand + player.pace * haste) + (random() < .5 ? -1 : 1) * 20;
        }
        incoming = coming;
        seen += STEP;
        let goal = match.height / 2;
        if (coming) goal = seen < player.reaction ? centre : match.arrival(0).y + mistake;
        const reach = player.speed * STEP;
        centre += Math.max(-reach, Math.min(reach, goal - centre));
        match.step([{ target: centre }]);
        for (const event of match.events) {
            if (event.type === 'hit') hits++;
            if (event.type === 'point') points++;
        }
        seconds += STEP;
    }
    return { won: match.winner === 0, finished: match.phase === 'over', seconds, hits, points,
        scores: match.scores, bestRally: match.bestRally };
}
