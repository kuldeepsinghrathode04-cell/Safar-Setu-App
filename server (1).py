"""SafarSetu RAG bot backend (sirf Python standard library).
Chalane ke liye:
  export ANTHROPIC_API_KEY=...      # key kabhi GitHub par mat daalein
  export ALLOWED_ORIGIN=https://<username>.github.io
  python3 server.py
"""
import json, os, re, time, urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

raw = Path(__file__).with_name("kb.js").read_text(encoding="utf-8")
KB = json.loads(raw[raw.index("{"):raw.rindex("}") + 1])
ORIGIN = os.environ.get("ALLOWED_ORIGIN", "http://localhost:8000")
hits = []

def retrieve(q):
    """Sawal se jude records dhoondo."""
    q = q.lower()
    words = set(re.split(r"[^a-z]+", q))
    docs = []
    today = time.strftime("%Y-%m-%d")
    for city in sorted({v["city"] for v in KB["vehicles"]}):
        if city.lower() in q or (city == "Delhi" and "dilli" in q):
            on = [v["cat"] for v in KB["vehicles"] if v["city"] == city and v["online"]
                  and v["kyc"] == "APPROVED" and v["docsValidTill"] >= today]
            docs.append(f"{city} available cabs: " + (", ".join(f"{c}={on.count(c)}" for c in sorted(set(on))) or "koi nahi"))
    scored = sorted(((len(words & set(f["k"])), f["a"]) for f in KB["faq"]), reverse=True)
    docs += [a for n, a in scored[:2] if n]
    return docs

def generate(q, docs):
    body = {
        "model": "claude-haiku-5-5",
        "max_tokens": 300,
        "system": "Tum SafarSetu taxi ke assistant ho. Chhota jawab Hinglish mein do. "
                  "Sirf diye gaye DATA se jawab do. Data mein na ho to saaf bolo ki jankari nahi hai. "
                  "Shehar na bataya ho to shehar poochho. Booking confirm karne ka dawa mat karo.\n"
                  "DATA:\n" + ("\n".join(docs) or "koi record nahi mila"),
        "messages": [{"role": "user", "content": q}],
    }
    req = urllib.request.Request(
        "https://api.anthropic.com/v1/messages", data=json.dumps(body).encode(),
        headers={"x-api-key": os.environ["ANTHROPIC_API_KEY"],
                 "anthropic-version": "2023-06-01", "content-type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        data = json.load(r)
    return "".join(b.get("text", "") for b in data["content"])

class Handler(BaseHTTPRequestHandler):
    def send(self, code, obj=None):
        self.send_response(code)
        self.send_header("Access-Control-Allow-Origin", ORIGIN)
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        if obj is not None:
            self.wfile.write(json.dumps(obj).encode())

    def do_OPTIONS(self):
        self.send(204)

    def do_POST(self):
        if self.path != "/ask":
            return self.send(404, {"error": "not found"})
        now = time.time()
        hits[:] = [t for t in hits if now - t < 60]
        if len(hits) >= 20:  # kharcha bachane ke liye: 20 sawal per minute
            return self.send(429, {"error": "thodi der baad poochhein"})
        hits.append(now)
        try:
            n = int(self.headers.get("Content-Length", 0))
            if not 0 < n <= 2000:
                raise ValueError
            q = str(json.loads(self.rfile.read(n))["question"])[:200]
        except (ValueError, KeyError, TypeError):
            return self.send(400, {"error": "galat request"})
        try:
            self.send(200, {"answer": generate(q, retrieve(q))})
        except Exception as e:
            print("error:", e)
            self.send(502, {"error": "AI se jawab nahi mila"})

if __name__ == "__main__":
    HTTPServer(("0.0.0.0", int(os.environ.get("PORT", 8787))), Handler).serve_forever()
