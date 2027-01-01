import { SKINS, PLAYER_SKINS, paintSnake } from './snake-art.js';
import { OPPONENTS } from './versus.js';

// Cards with a painted snake, for choosing a skin or an opponent. Built on first use.
function cards(container, entries, onPick) {
    const list = entries.map(entry => {
        const button = document.createElement('button'), art = document.createElement('canvas'), name = document.createElement('strong'), note = document.createElement('small');
        button.className = 'snake-card'; art.setAttribute('aria-hidden', 'true'); name.textContent = entry.name;
        button.append(art, name, note);
        button.addEventListener('click', () => onPick(entry));
        container.append(button);
        paintSnake(art, entry.look);
        return { entry, button, note };
    });
    return describe => { for (const { entry, button, note } of list) describe(entry, button, note); };
}
export function createSkinPicker(container, progress, chosen, onPick) {
    let refresh;
    return {
        show() {
            refresh ||= cards(container, PLAYER_SKINS.map(id => ({ id, ...SKINS[id], look: SKINS[id] })), ({ id }) => { onPick(id); this.show(); });
            refresh(({ id, name, stars }, button, note) => {
                const open = progress.reached(stars), worn = open && chosen() === id;
                button.disabled = !open;
                button.setAttribute('aria-pressed', String(worn));
                note.textContent = worn ? 'Wearing it' : open ? 'Wear it' : `★ ${stars} stars`;
                button.setAttribute('aria-label', `${name}. ${worn ? 'Wearing it' : open ? 'Unlocked' : `Needs ${stars} stars`}`);
            });
            (container.querySelector('[aria-pressed="true"]') || container.firstElementChild).focus({ preventScroll: true });
        },
    };
}
export function createOpponentPicker(container, record, onPick) {
    let refresh;
    return {
        show() {
            refresh ||= cards(container, OPPONENTS.map(opponent => ({ ...opponent, look: SKINS[opponent.skin] })), ({ id }) => onPick(OPPONENTS.find(opponent => opponent.id === id)));
            refresh(({ id, note: text }, button, note) => { const wins = record.wins(id); note.textContent = text + (wins ? ` · Beaten ${wins === 1 ? 'once' : wins + ' times'}` : ''); });
            container.firstElementChild.focus({ preventScroll: true });
        },
    };
}
