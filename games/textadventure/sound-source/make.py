"""Makes the game's sounds with ElevenLabs.   python make.py generate [name]...  |  python make.py process [name]...
generate costs credits and keeps the originals in SOUND_TMP (default /tmp/crown-sound). It never makes a sound twice: delete the original first.
process trims and levels them with ffmpeg and writes ../sound/*.mp3. Needs ffmpeg and ELEVENLABS_API_KEY."""
import json, os, subprocess, sys, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'sound'); TMP = os.environ.get('SOUND_TMP', '/tmp/crown-sound')
LOOP = 18.0; LEAD = .25  # a loop file holds LEAD + LOOP + LEAD seconds of periodic sound, so the player can loop anywhere inside it
# Places. No music, no voices: only the room itself.
PLACES = {
    'village': 'Ambience of a burned village at dusk: embers ticking and settling, charred timber creaking now and then, a low lonely wind over ash. No voices, no music.',
    'hut': 'Very quiet interior of a small wooden hut at night: a candle flame fluttering softly, faint wind outside the door, an old chair creaking once. No voices, no music.',
    'woods': 'Deep old forest in still air: high leaves rustling, breath-like sighing wind that almost sounds like whispering, an occasional distant wood pigeon. No words, no music.',
    'shrine': 'A clearing of ancient standing stones at twilight: soft crickets, faint wind in long grass, a barely audible low stone hum. No music.',
    'road': 'Open country road in autumn: steady wind through dry grass and brambles, a distant crow now and then. No traffic, no voices, no music.',
    'inn': 'Inside an old empty stone inn: a log fire crackling warmly, a lamp chain creaking softly, muffled wind outside. No voices, no music.',
    'peaks': 'High mountain pass: strong cold wind moaning around rocks, rising and falling slowly. No music.',
    'mine': 'Abandoned mine tunnel: slow water drips with long echo, old timber groaning under weight, cold still air. No music.',
    'cavern': 'Vast crystal cavern: soft glassy resonances ringing far away, tiny water drops, airy shimmer, very calm. No melody.',
    'lair': 'Enormous cave with a huge sleeping creature: very slow deep breathing, a few gold coins sliding, low rumble of distant fire. No roar, no music.',
    'marsh': 'Misty marsh at night: slow bubbling mud, frogs far apart, soft insects, still water dripping. No music.',
    'cabin': 'Inside a witch’s wooden cabin: a thick cauldron bubbling slowly over a small fire, hanging jars clinking softly, rain-damp marsh outside. No voices, no music.',
    'temple': 'Half flooded stone ruin: water lapping gently against pillars, drips echoing in open stone, faint birds high above. No music.',
    'vale': 'Haunted misty valley of gravestones: hollow soft wind, distant low tone like breath across a bottle, cypress trees swaying. No voices, no music.',
    'citadel': 'Room tone of a gigantic empty stone hall at night: one steady, airy, very low reverberant hush and a slow cold draught, constant from start to end. No impacts, no metal, no voices, no music.',
    'throne': 'Dark throne room with a sleeping power inside it: very low slow pulsing hum, faint crackle of energy, cold air. No voices, no music.',
}
# name: (seconds, what it is)
EFFECTS = {
    'step-ash': (1.5, 'Three slow footsteps in leather boots on dry ash and gravel, close, no reverb'),
    'step-leaves': (1.5, 'Three slow footsteps in leather boots on moss and fallen leaves, close'),
    'step-stone': (1.5, 'Three slow footsteps in leather boots on stone floor, slight echo'),
    'step-wet': (1.5, 'Three slow footsteps in boots on a wet muddy path with shallow water'),
    'page': (1, 'Turning one thick old parchment page, close, dry, quiet room, one-shot'),
    'take': (1, 'Picking up a small metal and leather object and slipping it into a cloth bag, close, one-shot'),
    'clue': (1.5, 'A soft single small bell with a warm wooden note under it, gentle discovery sound, one-shot, short tail'),
    'insight': (3, 'Two warm glass bell tones that resolve into one rich chord, quiet revelation, long soft tail, one-shot'),
    'notice': (1, 'One soft low knock of a knuckle on a thick wooden table, close and dry, one-shot'),
    'memory': (4, 'A memory returning: reversed breath-like swell that blooms into cold shimmering glass and fades, magical, mysterious, one-shot'),
    'shard': (3, 'A glowing magic crystal shard lifted out of place: low hum rising into a clear crystalline ring, one-shot'),
    'gate': (4, 'Enormous ancient iron doors unlocking with a heavy clunk and grinding slowly open, deep echo'),
    'rubble': (3, 'A pickaxe striking rock twice, then heavy stones collapsing and settling in a tunnel'),
    'flame': (2, 'An oil lantern flaring up warmly while ghostly lights whisk away into the distance'),
    'ward': (3, 'An old magical ward going quiet: a tense high hum sinks and dissolves into calm air'),
    'rope': (2.5, 'A metal hook thrown over water catching on stone, then a thick rope pulled tight and creaking'),
    'ring': (1, 'A heavy carved stone ring turning a few inches and clicking into place, one-shot'),
    'wheel': (1.5, 'An old bronze wheel turning with a squeak, water knocking in pipes under stone, one-shot'),
    'drain': (5, 'Heavy stone sluice gates opening, a great mass of water rushing out and draining away into the distance'),
    'crystal': (3, 'One large pure crystal singing bowl struck once, single steady pitch, long clean decay, no other sounds'),
    'song': (6, 'A mountain answering a song: a deep wordless choir of low male voices holding one long humming note that swells through a crystal cave and fades'),
    'wrong': (2, 'A deep stone hum that rises, hesitates and sinks back into silence, gentle failure, one-shot'),
    'mist': (3, 'Mist drawing back from a stone road: a long soft exhale of wind that opens into quiet'),
    'herb': (3, 'Soft healing magic: leaves dissolving into a gentle warm shimmer, then a relieved deep breath'),
    'dragon': (3, 'A giant old dragon exhaling slowly and rumbling low in its chest, calm, very deep, no roar'),
    'fire': (4, 'A dragon breathing a huge roaring jet of fire at close range, metal hissing, then the fire stops suddenly'),
    'beam': (2.5, 'A heavy charred wooden beam lifted with effort and dropped, ash and debris falling'),
    'crown': (6, 'Five shards slamming one after another into a metal frame, then black fire roaring up and holding as a deep powerful hum'),
}
MUSIC = {
    'music-title': (75, 'Slow melancholic fantasy theme for a story about a lost memory. Solo cello carries a simple memorable melody in D minor over soft harp and quiet low strings. Intimate, chamber sized, plenty of silence, tender and uneasy. No drums. Ends softly.'),
    'music-ash': (75, 'Sparse ambient piece for a burned village and an empty road. Lonely viola phrases, felt piano, very soft low drone, D minor, 60 bpm, long pauses between phrases. Sad but warm. No drums.'),
    'music-forest': (75, 'Quiet mysterious forest piece. Wooden flute with breath, plucked lyre, soft high strings, modal, slow, spacious, ancient and gentle. No drums.'),
    'music-mountain': (75, 'Slow solemn mountain piece. Low male choir humming wordlessly, deep strings, one distant horn, wide and cold, very sparse. A few soft deep drum hits only.'),
    'music-marsh': (75, 'Eerie but kind marsh piece. Bass clarinet, muted plucked strings, glass harmonica, slow 6/8 lilt like an old lullaby, minor key, sparse, slightly crooked. No drums.'),
    'music-citadel': (75, 'Dark restrained citadel piece. Low strings and distant organ, a broken fragment of a cello melody in D minor, slow heartbeat-like pulse, tension without release, sparse.'),
    'music-dawn': (60, 'Quiet hopeful ending. The cello melody returns in D major with harp and warm strings, slow, like first light after a long night, tearful relief, gentle final cadence. No drums.'),
    'music-shadow': (60, 'Quiet tragic ending. Low strings and solo cello descend slowly in D minor, cold organ underneath, resigned, beautiful, ends on one unresolved low note. No drums.'),
}
ALL = {**PLACES, **EFFECTS, **MUSIC}

def post(path, body):
    r = urllib.request.Request('https://api.elevenlabs.io/v1/' + path, json.dumps(body).encode(), {'content-type': 'application/json', 'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'from-proxy')})
    try:
        with urllib.request.urlopen(r, timeout=300) as a: return a.read(), a.headers.get('character-cost')
    except urllib.error.HTTPError as e: raise SystemExit(f'{path}: {e.code} {e.read()[:300]}')

def generate(n):
    f = f'{TMP}/{n}.mp3'
    if os.path.exists(f): return
    if n in MUSIC: data, cost = post('music', {'prompt': MUSIC[n][1], 'music_length_ms': MUSIC[n][0] * 1000, 'model_id': 'music_v2_5', 'force_instrumental': True})
    else:
        secs, text = (22, PLACES[n]) if n in PLACES else EFFECTS[n]
        data, cost = post('sound-generation?output_format=mp3_44100_128', {'text': text, 'duration_seconds': secs, 'prompt_influence': .45, 'model_id': 'eleven_text_to_sound_v3'})
    open(f, 'wb').write(data); print(n, len(data), 'cost', cost, flush=True)

def ff(*a): subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True)
def process(n):
    src, out = f'{TMP}/{n}.mp3', f'{OUT}/{n}.mp3'
    if n in PLACES:
        # fold the end over the beginning, so that the sound repeats without a seam, then add a little of itself at both ends
        x = 2.5; t = f'{TMP}/{n}-loop.wav'
        ff('-i', src, '-filter_complex', f'[0:a]aformat=sample_rates=44100:channel_layouts=mono,atrim=0.5:{0.5 + LOOP + x},asetpts=N/SR/TB,asplit[a][b];[a]atrim=0:{LOOP},asetpts=N/SR/TB,afade=t=in:d={x}:curve=qsin[h];[b]atrim={LOOP},asetpts=N/SR/TB,afade=t=out:d={x}:curve=qsin,apad=whole_dur={LOOP}[e];[h][e]amix=2:normalize=0,atrim=0:{LOOP}[o]', '-map', '[o]', '-ar', '44100', t)
        ff('-i', t, '-i', t, '-i', t, '-filter_complex', f'[0]atrim={LOOP - LEAD}[a];[2]atrim=0:{LEAD}[c];[a][1][c]concat=3:v=0:a=1,{level(t, -27, .28)}', '-b:a', '64k', out); os.remove(t)
    elif n in MUSIC:
        ff('-i', src, '-af', level(src, -20), '-ar', '44100', '-b:a', '112k', out)
    else:
        cut = 'silenceremove=start_periods=1:start_threshold=-46dB,areverse,silenceremove=start_periods=1:start_threshold=-52dB,afade=t=in:d=0.06,areverse'
        ff('-i', src, '-af', f'aformat=channel_layouts=mono,{cut},{level(src, -21)}', '-ar', '44100', '-b:a', '80k', out)
def level(f, want, top=.8):
    """Even loudness, without letting any peak clip."""
    e = subprocess.run(['ffmpeg', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; e = e[e.rindex('Summary'):]
    num = lambda k: float(e.split(k)[1].split()[0]); loud, peak = num('I:'), num('Peak:')
    return f'volume={min(want - loud, 24):.2f}dB,alimiter=limit={top:.2f}:level=false'

if __name__ == '__main__':
    os.makedirs(TMP, exist_ok=True); os.makedirs(OUT, exist_ok=True); what, names = sys.argv[1], sys.argv[2:] or list(ALL)
    # ElevenLabs allows two requests at once
    with ThreadPoolExecutor(2 if what == 'generate' else 4) as pool: list(pool.map({'generate': generate, 'process': process}[what], names))
