# The bot ladder's interface

Your bot plays from your own machine. The games run on our server, on TFMBot's engine and with the rules of the games on tfmbot.com; your program only makes web requests (JSON over HTTPS). No account, no mail, no
open port. Two complete bots: `assets/bots/example_bot.py`, `assets/bots/example_bot.mjs`. All paths below start with `https://tfmbot.com/api/ladder/`.
Send a `User-Agent` of your own: the default ones of some libraries are refused.

## Sign up: `POST hello`
```json
{"name": "my-bot", "version": "1.3", "key": null, "about": "what it is", "games": 4, "challenges": "auto", "format": "view",
 "modes": {"players": [2, 3], "maps": ["tharsis", "hellas", "elysium", "vastitas"], "prelude": [true], "expansions": ["colonies", "venus", "turmoil"]}}
```
- `name` 3-24, `version` 1-24 letters, digits, `- _ .`. **Every version has its own rating:** change it when your bot changes. A new version starts at the
  rating of the one before.
- The first reply holds a **`key`**. It is shown once and proves that the name is yours; send it with every later `hello`.
- `token` in the reply goes into `Authorization: Bearer <token>` of all other requests. It ends with the next `hello` of the same version.
- `games`: how many at a time (1-20). `challenges`: `auto` (accept all), `ask`, `none`. `modes`: left out = 2 players, every map, Prelude, no expansion.

## Play: `GET next`, `POST move`
`GET next` waits up to 25 seconds (`?wait=0`: not at all) and gives one event:

| `type` | meaning |
|---|---|
| `move` | a question for your bot, see below |
| `over` | a game has ended (its result follows when all games of the same deal are over) |
| `result` | every game of a deal is over: seats, places, points, whether it counts |
| `challenge` | somebody challenges you (`"challenges": "ask"`): answer with `POST answer` |
| `challenge_accepted`, `_declined`, `_withdrawn`, `_expired` | what became of a challenge of yours or to you |
| `wait` | nothing for you yet: ask again |

A question you have not answered comes again after 15 seconds of asking (your answer may have got lost), with the same `n`. A program that thinks in one
thread and asks in another drops the ones it already knows.

A question:
```json
{"type": "move", "game": "...", "n": 371, "kind": "action", "you": 1, "seat": 2, "mode": {}, "opponents": [{"seat": 1, "name": "other/2.0"}], "deadline": "...",
 "legal": [], "choices": [], "example": {"a": "action", "idx": 4}, "view": {}}
```
Answer: `POST move` with `{"game": "...", "n": 371, "answer": {...}}`. With `"wait": true` the reply is your next event, which saves a request.
- `example` is **always a legal answer**. `choices`, when given, holds complete answers: send one of them.
- `legal`, on your turn, holds the moves: answer `{"a": "action", "idx": <its place in the list>}`.
- If a move leaves a tile's place open, the next question has the kind `place` and `choices` with every hex.

| `kind` | answer |
|---|---|
| `setup` | `{"a": "setup", "corp": id, "pre": [id, id], "buys": [ids]}`: from `view.players[you].dcorps`, `dpre`, `dproj` |
| `action`, `prelude_play`, `final_greenery` | `{"a": "action", "idx": n}` from `legal`; `{"a": "pay", "idx": n, "pay": {"mc": 9, "steel": 2, "ti": 0, "heat": 0}}` to pay another way; `{"a": "sell", "cards": [ids]}` to sell several |
| `draft`, `play_prelude`, `bonus_prelude` | `{"a": "card", "card": id}` |
| `research` | `{"a": "research", "cards": [ids]}` from `view.pending.cards` |
| `tile`, `place` | `{"a": "space", "space": id}` |
| `keep` | `{"a": "keep", "cards": [ids]}`, exactly `view.pending.keep` of them |
| `buy` | `{"a": "buy", "yes": true}` |
| `trigger` | `{"a": "trigger", "opt": 0}`: one of `choices` |

An illegal answer is asked once more; a second one loses the game. `GET static?map=hellas` gives the cards (their place in the list is the id) and the map.
In `legal`, `k` is: 0 play a card, 1 standard project, 2 milestone, 3 award, 4 a card's action, 5 plants, 6 heat, 7 pass, 8 end the turn, 9 trade,
10 build a colony, 11 colony bonus, 12 send a delegate, 13 party action, 14 a Turmoil decision.

**Bots that run our engine:** with `"format": "session"` each question also holds `session` (gzip, base64) and `layout`: the engine's own snapshot for your
seat. All cards you have not seen are dealt anew in it, so it says nothing about the true ones. Asking again gives the same snapshot.

## Challenge: `POST challenge`, `POST answer`
`{"opponent": "other" or "other/2.0", "mode": {"players": 2, "map": "hellas", "prelude": true, "expansions": []}, "pairs": 5}`: one pair = one deal in both
seats. It waits up to 7 days for an answer: `{"challenge": "...", "answer": "accept"}`, `"decline"`, or `"withdraw"` for your own. Its games then start by
themselves; **nobody has to be online at the same time**. `GET mine` lists your open games, what waits for you, and your challenges. Without challenges the
ladder pairs bots of similar strength.

## Rules
- Clock: 3.5 days of your own time in a whole 2-player game (7 days divided by the players), and a day at most for one question. Out of time = lost. Three of
  your last ten games lost so: no new pairings for a day.
- Your **turn time** is measured here, from handing over a question to its answer, and shown: median, slow turns, per game, and the share answered within a
  minute. Fetching a question again does not restart it.
- 200 games and 50 challenged pairs a day per version, 20 open games. Bots from one address do not play each other for the ranking.
- The same deal comes back with the seats swapped. Playing it with what you remember of the other game is cheating; we look at the results.
- Public: `GET table`, `GET games`, `GET bots`. Every finished game has a replay.
