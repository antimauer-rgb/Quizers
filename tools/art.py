"""Generates the category illustrations (SVG). Run: python3 tools/art.py"""
from pathlib import Path
OUT = Path(__file__).resolve().parent.parent / "assets" / "categories"

DEFS = """<defs>
<radialGradient id="bg" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></radialGradient>
<linearGradient id="y" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#ffe98a"/><stop offset=".55" stop-color="#ffc93c"/><stop offset="1" stop-color="#f08a24"/></linearGradient>
<linearGradient id="c" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#ffa595"/><stop offset=".5" stop-color="#ff6f61"/><stop offset="1" stop-color="#c93a56"/></linearGradient>
<linearGradient id="t" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#8ff5e4"/><stop offset=".5" stop-color="#2ec4b6"/><stop offset="1" stop-color="#127c86"/></linearGradient>
<linearGradient id="w" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#e6e0ff"/><stop offset="1" stop-color="#a99ce0"/></linearGradient>
<linearGradient id="v" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#b9a4ff"/><stop offset=".5" stop-color="#7a5cf0"/><stop offset="1" stop-color="#4527a8"/></linearGradient>
<linearGradient id="d" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#4a3f8f"/><stop offset="1" stop-color="#191140"/></linearGradient>
<filter id="s" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="7" stdDeviation="7" flood-color="#0a0524" flood-opacity=".5"/></filter>
</defs>"""
STARS = """<g fill="#fff"><circle cx="38" cy="52" r="3" opacity=".5"/><circle cx="352" cy="40" r="4" opacity=".4"/><circle cx="372" cy="150" r="2.5" opacity=".5"/><circle cx="26" cy="170" r="4" opacity=".3"/><circle cx="96" cy="26" r="2" opacity=".6"/><circle cx="290" cy="22" r="2.5" opacity=".5"/></g>
<circle cx="200" cy="150" r="118" fill="#fff" opacity=".06"/><circle cx="200" cy="150" r="88" fill="#fff" opacity=".06"/>
<ellipse cx="200" cy="262" rx="140" ry="13" fill="#0a0524" opacity=".4"/>"""
g = lambda body, t="": f'<g filter="url(#s)"' + (f' transform="{t}"' if t else "") + f">{body}</g>"
shine = lambda d, w=6: f'<path d="{d}" fill="none" stroke="#fff" stroke-width="{w}" stroke-linecap="round" opacity=".6"/>'

ART = {
"history": ("#8a4fd0", "#2b1160",
  g('<rect x="62" y="236" width="104" height="22" rx="6" fill="url(#w)"/><rect x="74" y="98" width="80" height="140" fill="url(#w)"/>'
    '<g stroke="#8f80cf" stroke-width="5" stroke-linecap="round" opacity=".7"><path d="M90 112v112M106 112v112M122 112v112M138 112v112"/></g>'
    '<rect x="60" y="76" width="108" height="24" rx="6" fill="url(#w)"/><circle cx="66" cy="96" r="13" fill="url(#w)"/><circle cx="162" cy="96" r="13" fill="url(#w)"/><circle cx="66" cy="96" r="5" fill="#8f80cf"/><circle cx="162" cy="96" r="5" fill="#8f80cf"/>')
  + g('<path d="M262 82c10-46 62-50 80-14-24-8-44 2-52 24z" fill="url(#c)"/>'
      '<path d="M196 178c0-60 32-98 74-98s74 38 74 98v62c0 10-8 18-18 18H214c-10 0-18-8-18-18z" fill="url(#y)"/>'
      '<path d="M214 156h112v24h-44v66h-24v-66h-44z" fill="#22134f"/><path d="M264 82h12v74h-12z" fill="#fff" opacity=".45"/>' + shine("M212 150c3-24 14-42 30-51"))),
"geography": ("#2f7fe0", "#14195c",
  g('<path d="M196 256 290 104l94 152z" fill="url(#v)"/><path d="m290 104 32 52-16 12-14-12-16 14-20-14z" fill="#fff"/>')
  + g('<path d="M150 236v22M108 260h84" stroke="url(#y)" stroke-width="13" stroke-linecap="round"/><path d="M104 66a88 88 0 1 0 122 122" fill="none" stroke="#ffc93c" stroke-width="10" stroke-linecap="round"/>'
      '<circle cx="152" cy="134" r="74" fill="url(#t)"/><g fill="#ffe07a"><path d="M104 96c14-22 40-32 56-28 2 16-16 16-18 30-3 16-22 10-24 24-3 12-20-4-14-26z"/><path d="M160 122c20-10 44-2 52 12-2 24-20 32-26 48-12 6-16-12-14-26-12-6-22-20-12-34z"/><path d="M112 168c12-2 24 8 22 28-12-4-22-14-22-28z"/></g>' + shine("M96 118c5-14 12-24 22-32"))
  + g('<circle cx="296" cy="212" r="42" fill="url(#w)"/><circle cx="296" cy="212" r="32" fill="#241658"/><path d="m296 184 10 28h-20z" fill="#ff6f61"/><path d="m296 240 10-28h-20z" fill="#fff"/>', "rotate(24 296 212)")),
"science": ("#12a594", "#0f2a5c",
  g('<g fill="none" stroke-width="8"><ellipse cx="278" cy="122" rx="82" ry="29" stroke="#ffc93c"/><ellipse cx="278" cy="122" rx="82" ry="29" stroke="#ff8a7c" transform="rotate(60 278 122)"/><ellipse cx="278" cy="122" rx="82" ry="29" stroke="#b9a4ff" transform="rotate(120 278 122)"/></g><circle cx="278" cy="122" r="19" fill="url(#c)"/><circle cx="360" cy="122" r="9" fill="url(#y)"/><circle cx="237" cy="51" r="9" fill="url(#w)"/><circle cx="237" cy="193" r="9" fill="url(#w)"/>')
  + g('<path d="M120 78h52v62l58 92c8 14-2 28-18 28H80c-16 0-26-14-18-28l58-92z" fill="#e9fffb" opacity=".35"/>'
      '<path d="M96 178c22-12 42 10 64 0 14-6 26-4 36 0l34 54c8 14-2 28-18 28H80c-16 0-26-14-18-28z" fill="url(#c)"/>'
      '<rect x="110" y="66" width="72" height="18" rx="9" fill="url(#w)"/><circle cx="118" cy="214" r="11" fill="#fff" opacity=".55"/><circle cx="160" cy="232" r="8" fill="#fff" opacity=".55"/><circle cx="172" cy="204" r="6" fill="#fff" opacity=".55"/><circle cx="146" cy="46" r="9" fill="url(#y)"/><circle cx="166" cy="26" r="6" fill="url(#c)"/>' + shine("M130 96v46l-20 32"))),
"nature": ("#3fae5a", "#0c3350",
  g('<path d="M60 250C20 180 50 100 118 74c18 70-2 140-58 176z" fill="url(#t)"/><path d="M62 246c8-60 26-110 52-160" stroke="#0e6b72" stroke-width="5" fill="none"/><path d="M340 250c40-70 10-150-58-176-18 70 2 140 58 176z" fill="url(#t)"/><path d="M338 246c-8-60-26-110-52-160" stroke="#0e6b72" stroke-width="5" fill="none"/>')
  + g('<path d="M128 74c-4-18 6-28 18-20l44 38h20l44-38c12-8 22 2 18 20l-6 66c10 14 16 28 16 40-24 6-50 74-82 74s-58-68-82-74c0-12 6-26 16-40z" fill="url(#c)"/>'
      '<path d="M142 72l30 28-26 26zM258 72l-30 28 26 26z" fill="#5a1838"/><path d="M118 180c26-10 56-2 82 36 26-38 56-46 82-36-24 6-50 74-82 74s-58-68-82-74z" fill="#fff4e8"/>'
      '<ellipse cx="164" cy="166" rx="10" ry="13" fill="#24103a"/><ellipse cx="236" cy="166" rx="10" ry="13" fill="#24103a"/><circle cx="167" cy="161" r="4" fill="#fff"/><circle cx="239" cy="161" r="4" fill="#fff"/><path d="M186 226c0-10 28-10 28 0 0 9-8 16-14 16s-14-7-14-16z" fill="#24103a"/>')),
"technology": ("#3c63e8", "#1a1052",
  g('<g stroke="#ffc93c" stroke-width="8" stroke-linecap="round"><path d="M282 158v-20M306 158v-20M330 158v-20M282 262v-20M306 262v-20M330 262v-20M250 180h-10M250 200h-10M250 220h-10M372 180h-10M372 200h-10M372 220h-10"/></g><rect x="254" y="150" width="104" height="100" rx="14" fill="url(#d)"/><rect x="278" y="172" width="56" height="56" rx="8" fill="url(#t)"/>')
  + g('<path d="M152 62V40" stroke="#e6e0ff" stroke-width="8"/><circle cx="152" cy="34" r="12" fill="url(#c)"/><rect x="62" y="104" width="24" height="44" rx="12" fill="url(#c)"/><rect x="218" y="104" width="24" height="44" rx="12" fill="url(#c)"/>'
      '<rect x="78" y="60" width="148" height="126" rx="38" fill="url(#w)"/><rect x="94" y="84" width="116" height="74" rx="28" fill="#1d1248"/><circle cx="128" cy="116" r="13" fill="#6ff3df"/><circle cx="176" cy="116" r="13" fill="#6ff3df"/><path d="M136 138q16 12 32 0" stroke="#6ff3df" stroke-width="6" fill="none" stroke-linecap="round"/>'
      '<path d="M102 196h100c14 0 22 10 22 24v38H80v-38c0-14 8-24 22-24z" fill="url(#v)"/><circle cx="152" cy="226" r="13" fill="url(#y)"/>' + shine("M96 78c6-6 12-8 20-8"))),
"sport": ("#f0763c", "#571450",
  g('<path d="M132 84H92c0 50 20 74 56 78M268 84h40c0 50-20 74-56 78" fill="none" stroke="#ffc93c" stroke-width="14" stroke-linecap="round"/><path d="M126 58h148c0 78-20 128-60 140v28h-28v-28c-40-12-60-62-60-140z" fill="url(#y)"/><rect x="150" y="224" width="100" height="34" rx="8" fill="url(#d)"/><rect x="116" y="48" width="168" height="20" rx="10" fill="url(#y)"/><path d="m200 88 11 23 25 3-18 17 5 25-23-12-23 12 5-25-18-17 25-3z" fill="#fff" opacity=".9"/>' + shine("M144 84c2 28 8 50 18 66"))
  + g('<circle cx="104" cy="216" r="44" fill="url(#w)"/><path d="m104 196 19 14-7 22H92l-7-22z" fill="#24103a"/><path d="M104 196v-22M123 210l20-7M116 232l13 18M92 232l-13 18M85 210l-20-7" stroke="#24103a" stroke-width="5"/>')
  + g('<circle cx="298" cy="216" r="44" fill="url(#c)"/><path d="M254 216h88M298 172v88M268 184c20 18 20 46 0 64M328 184c-20 18-20 46 0 64" stroke="#5a1838" stroke-width="5" fill="none"/>')),
"film": ("#d8436c", "#2e0f55",
  g('<circle cx="122" cy="146" r="78" fill="url(#w)"/><g fill="#2e0f55"><circle cx="122" cy="146" r="12"/><circle cx="122" cy="100" r="19"/><circle cx="122" cy="192" r="19"/><circle cx="82" cy="124" r="19"/><circle cx="162" cy="124" r="19"/><circle cx="82" cy="170" r="19"/><circle cx="162" cy="170" r="19"/></g>')
  + g('<rect x="152" y="138" width="180" height="120" rx="14" fill="url(#d)"/><rect x="172" y="184" width="140" height="8" rx="4" fill="#fff" opacity=".35"/><rect x="172" y="206" width="90" height="8" rx="4" fill="#fff" opacity=".35"/><rect x="152" y="132" width="180" height="32" rx="8" fill="#fff"/><path d="M172 132h26l-16 32h-26zM224 132h26l-16 32h-26zM276 132h26l-16 32h-26z" fill="#24103a"/>'
      '<g transform="rotate(-16 156 128)"><rect x="152" y="94" width="180" height="32" rx="8" fill="url(#y)"/><path d="M172 94h26l16 32h-26zM224 94h26l16 32h-26zM276 94h26l16 32h-26z" fill="#24103a"/></g><path d="m288 204 30 18-30 18z" fill="url(#c)"/>')),
"music": ("#a63fd8", "#1d0f58",
  g('<path d="M98 182v-26a102 102 0 0 1 204 0v26" fill="none" stroke="url(#w)" stroke-width="20" stroke-linecap="round"/><rect x="72" y="164" width="52" height="88" rx="24" fill="url(#c)"/><rect x="276" y="164" width="52" height="88" rx="24" fill="url(#c)"/>' + shine("M86 186v36"))
  + g('<path d="M176 104l82-18v106" fill="none" stroke="#ffc93c" stroke-width="15" stroke-linejoin="round"/><path d="M176 98v118" stroke="#ffc93c" stroke-width="15"/><path d="M169 96l96-21v30l-96 21z" fill="url(#y)"/><ellipse cx="158" cy="222" rx="27" ry="20" fill="url(#y)" transform="rotate(-18 158 222)"/><ellipse cx="240" cy="200" rx="27" ry="20" fill="url(#y)" transform="rotate(-18 240 200)"/>')),
"literature": ("#1f9fb8", "#35105c",
  g('<path d="M246 66c62-12 116 26 110 74-4 30-34 20-46 36-10 14 8 32-16 40-52 14-106-22-108-76-2-38 24-68 60-74z" fill="url(#w)"/><circle cx="238" cy="104" r="14" fill="url(#c)"/><circle cx="278" cy="90" r="14" fill="url(#y)"/><circle cx="318" cy="110" r="14" fill="url(#t)"/><circle cx="224" cy="142" r="14" fill="url(#v)"/>')
  + g('<path d="M56 154c50-18 96-10 134 14v90c-38-22-84-28-134-12z" fill="url(#w)"/><path d="M324 154c-50-18-96-10-134 14v90c38-22 84-28 134-12z" fill="url(#w)"/><path d="M190 168v90" stroke="#8f80cf" stroke-width="5"/><g stroke="#8f80cf" stroke-width="5" stroke-linecap="round" fill="none" opacity=".7"><path d="M78 176c30-6 60-2 90 12M78 198c30-6 60-2 90 12M78 220c30-6 60-2 90 12M302 176c-30-6-60-2-90 12M302 198c-30-6-60-2-90 12"/></g>')
  + g('<path d="M62 52c62 0 106 34 114 104-54 0-96-34-114-104z" fill="url(#c)"/><path d="M76 64c42 30 76 74 116 142" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>')),
"heroes": ("#e2344a", "#2a0d5e",
  g('<path d="M200 18l24 42 44-24-6 50 50 2-32 38 46 20-46 22 28 42-50-4 2 48-44-26-20 46-22-46-42 26 2-48-50 4 28-42-46-22 46-20-32-38 50-2-6-50 44 24z" fill="url(#y)"/>')
  + g('<path d="M146 176 92 262h216l-54-86z" fill="url(#c)"/><path d="M140 262c0-44 16-74 60-74s60 30 60 74z" fill="url(#v)"/><path d="m200 208 30 16-8 30-22 14-22-14-8-30z" fill="url(#y)"/><path d="m206 216-20 26h12l-6 20 22-28h-12z" fill="#fff"/>'
      '<circle cx="200" cy="128" r="54" fill="#ffd9b8"/><path d="M146 126c-4-40 22-62 54-62s58 22 54 62c-14-20-34-26-54-26s-40 6-54 26z" fill="#3a1c6e"/><path d="M148 120c30-10 74-10 104 0 2 22-12 34-28 32-12-2-18-10-24-10s-12 8-24 10c-16 2-30-10-28-32z" fill="url(#t)"/><ellipse cx="176" cy="132" rx="11" ry="8" fill="#fff"/><ellipse cx="224" cy="132" rx="11" ry="8" fill="#fff"/><path d="M184 164q16 12 32 0" stroke="#a8433f" stroke-width="5" fill="none" stroke-linecap="round"/>')),
"brands": ("#2aa7d8", "#2c1470",
  g('<rect x="70" y="60" width="116" height="116" rx="28" fill="url(#c)"/><path d="m108 92 52 26-52 28z" fill="#fff"/>')
  + g('<rect x="214" y="60" width="116" height="116" rx="28" fill="url(#t)"/><circle cx="258" cy="118" r="25" fill="none" stroke="#fff" stroke-width="11"/><circle cx="288" cy="118" r="25" fill="none" stroke="#fff" stroke-width="11"/>')
  + g('<rect x="142" y="146" width="116" height="116" rx="28" fill="url(#y)"/><path d="M180 192c2-30 44-28 42-2 0 16-20 18-22 34" fill="none" stroke="#24103a" stroke-width="13" stroke-linecap="round"/><circle cx="200" cy="244" r="8" fill="#24103a"/>')),
"general": ("#e0a020", "#3c1266",
  g('<g stroke="#ffe98a" stroke-width="10" stroke-linecap="round"><path d="M200 38V20M110 74 96 60M290 74l14-14M76 150H56M324 150h20"/></g><path d="M200 52c-52 0-88 38-88 84 0 34 18 50 32 68 6 8 8 14 8 22h96c0-8 2-14 8-22 14-18 32-34 32-68 0-46-36-84-88-84z" fill="url(#y)"/>'
    '<path d="M182 222v-62l-20-22M218 222v-62l20-22M182 160h36" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><rect x="152" y="224" width="96" height="16" rx="8" fill="url(#w)"/><rect x="160" y="242" width="80" height="16" rx="8" fill="url(#v)"/>' + shine("M132 128c4-24 18-40 38-48", 9))
  + g('<path d="M276 186h28c-8-22 30-22 22 0h28v28c22-8 22 30 0 22v26h-78z" fill="url(#c)"/>')
  + g('<path d="m84 188 11 23 25 3-18 17 5 25-23-12-23 12 5-25-18-17 25-3z" fill="url(#t)"/>')),
}

if __name__ == "__main__":
    for name, (a, b, body) in ART.items():
        svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">'
               + DEFS.replace("{a}", a).replace("{b}", b)
               + '<rect width="400" height="300" fill="url(#bg)"/>' + STARS + body + "</svg>\n")
        (OUT / f"{name}.svg").write_text(svg)
    icon = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">'
            + DEFS.replace("{a}", "#7650f0").replace("{b}", "#1b1046")
            + '<rect width="512" height="512" fill="url(#bg)"/><circle cx="256" cy="246" r="200" fill="#fff" opacity=".06"/>'
            '<g filter="url(#s)"><path d="M344 334 384 384" stroke="url(#c)" stroke-width="62" stroke-linecap="round"/>'
            '<circle cx="248" cy="240" r="122" fill="none" stroke="#f08a24" stroke-width="62"/>'
            '<circle cx="248" cy="236" r="122" fill="none" stroke="url(#y)" stroke-width="58"/></g>'
            '<path d="M214 214c2-46 74-44 72 2-1 26-34 28-36 54" fill="none" stroke="#fff" stroke-width="25" stroke-linecap="round"/><circle cx="250" cy="304" r="15" fill="#fff"/>'
            '<path d="M142 196c12-32 34-54 64-64" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".7"/></svg>\n')
    (OUT.parent / "icons").mkdir(exist_ok=True)
    (OUT.parent / "icons" / "logo.svg").write_text(icon)
