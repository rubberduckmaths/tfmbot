#!/usr/bin/env python3
"""A small bot for the TFMBot ladder: standard library only. It plays the dearest card it can, else a card action, else passes.
   python3 example_bot.py https://tfmbot.com my-bot 1.0     (the key of the first sign-up is kept in my-bot.key: do not lose it)"""
import json, os, random, sys, time, urllib.error, urllib.request

SITE, NAME, VERSION = sys.argv[1].rstrip("/"), sys.argv[2], sys.argv[3]
KEYFILE, token, cards = f"{NAME}.key", None, {}


def call(path, data=None):
    req = urllib.request.Request(f"{SITE}/api/ladder/{path}", data=None if data is None else json.dumps(data).encode())
    req.add_header("User-Agent", f"{NAME}/{VERSION}")                  # (say who you are: the default one of Python is refused)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def sign_in():
    global token
    key = open(KEYFILE).read().strip() if os.path.exists(KEYFILE) else None
    r = call("hello", {"name": NAME, "version": VERSION, "key": key, "games": 4,
                       "modes": {"players": [2, 3], "expansions": ["colonies"]}})
    if "key" in r:
        with open(KEYFILE, "w") as f:
            f.write(r["key"])
    token = r["token"]


def think(e):
    """e: what the server asks. e["choices"] = complete answers, e["legal"] = the moves of a turn, e["example"] = an answer that is always legal"""
    me = e["view"]["players"][e["you"]]
    if e["kind"] == "setup":                                           # the first corporation, two preludes, three cheap cards
        return {**e["example"], "buys": sorted(me["dproj"], key=lambda c: cards[c]["cost"])[:3]}
    if e["kind"] == "research":
        return {"a": "research", "cards": e["view"]["pending"]["cards"][:2] if me["res"][0] >= 20 else []}
    if "legal" in e:
        play = [i for i, m in enumerate(e["legal"]) if m["k"] == 0]    # k 0 = play a card, 4 = a card's action, 7 = pass, 8 = end the turn
        act = [i for i, m in enumerate(e["legal"]) if m["k"] in (2, 4, 5, 6)]
        if play:
            return {"a": "action", "idx": max(play, key=lambda i: cards[e["legal"][i]["card"]]["cost"])}
        return {"a": "action", "idx": random.choice(act)} if act else e["example"]
    return random.choice(e["choices"]) if e.get("choices") else e["example"]


while True:
    try:
        if token is None:
            cards = call("static")["cards"]
            sign_in()
        e = call("next")
        while e["type"] == "move":                                     # "wait": the answer to a move is the next event
            e = call("move", {"game": e["game"], "n": e["n"], "answer": think(e), "wait": True})
        if e["type"] != "wait":                                        # a result, a challenge, ...
            print(json.dumps(e), flush=True)
    except urllib.error.HTTPError as x:
        print(x.code, x.read().decode()[:200], flush=True)
        token = None if x.code == 401 else token
        time.sleep(5)
    except OSError as x:                                               # the net or the server was away: again
        print(x, flush=True)
        time.sleep(5)
