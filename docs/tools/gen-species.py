"""Builds mods/company-agents/species-plus.js: one pixel pet per agent harness Herdr knows,
Run from the repo root:  npm pack @lobehub/icons-static-svg && tar xzf lobehub-icons-static-svg-*.tgz
  LOBE_ICONS=package/icons python3 docs/tools/gen-species.py   (needs: pip install cairosvg pillow)
then copy species-plus.js into mods/company-pane and mods/harness-hub too.
each drawn from its own logo (the chest emblem and the laptop lid are the logo, pixelated)."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from emblem import grid, rects

H = os.environ.get("HERDR_ICONS", os.path.expanduser("~/.config/herdr-app/icons")) + "/"
L = os.environ.get("LOBE_ICONS", "node_modules/@lobehub/icons-static-svg/icons") + "/"

CHEST = (60, 98, 12, 6)   # x, y, grid, cell -> 72 x 72, left of the badge, under the eyes
LID = (107, 124, 9, 4)    # the MacBook lid, where the apple goes


def emb(src, where, mode="tint", color="#FFFFFF", k=4, thresh=0.42, drop_white=False):
    x, y, n, c = where
    return rects(grid(src, n, mode, color, k, thresh, drop_white), x, y, c)


def R(*a):
    return list(a)


def ramp_rows(c0, c1, y0, y1, x=25, w=200, step=8):
    def mix(a, b, t):
        a = [int(a[i:i + 2], 16) for i in (1, 3, 5)]; b = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
        return "#%02X%02X%02X" % tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
    out = []
    for y in range(y0, y1, step):
        out.append([x, y, w, step + 0.4, mix(c0, c1, (y - y0) / max(1, y1 - y0 - step))])
    return out


S = {}
A = []


def pet(key, keys, role, name, **sp):
    S[key] = sp
    A.append({"keys": keys, "species": key, "role": role, "name": name})


# --- Herdr's built-in agents -------------------------------------------------------------
pet("pi", ["pi", "pi-coding-agent"], "Minimalist Engineer", "Pi",
    body="#2E3038", shade="#4A4D57", eye="#F5F5F5", badge="#E6E6E6",
    sig=[R(5, -14, 240, 14, "#F5F5F5"), R(5, -14, 240, 4, "#FFFFFF")],
    emblem=emb(H + "pi.svg", CHEST), lid=emb(H + "pi.svg", LID, color="#2A2C33"))

pet("pig", ["pig"], "Growth Hacker", "PiG",
    body="#4FAE82", shade="#2F7D5B", eye="#12301F", badge="#E8F6EE",
    sig=[R(28, -22, 44, 24, "#2F7D5B"), R(178, -22, 44, 24, "#2F7D5B"), R(38, -12, 24, 12, "#F49AA8"), R(188, -12, 24, 12, "#F49AA8")],
    over=[R(92, 78, 66, 38, "#7CCBA4"), R(92, 78, 66, 6, "#9ADBB8"), R(104, 90, 12, 14, "#2F7D5B"), R(134, 90, 12, 14, "#2F7D5B")],
    lid=emb(H + "pig.svg", LID, mode="color", k=4))

pet("copilot", ["copilot", "github-copilot"], "Pair Navigator", "Copilot",
    body="#24292F", shade="#3D444D", eye="#FFFFFF", badge="#F0F6FC",
    sig=[R(25, 54, 200, 10, "#8957E5"), R(38, 28, 76, 60, "#F0F6FC"), R(48, 38, 56, 40, "#0D1117"),
         R(136, 28, 76, 60, "#F0F6FC"), R(146, 38, 56, 40, "#0D1117"), R(114, 50, 22, 10, "#F0F6FC")],
    eyes=[R(60, 46, 14, 22, "#FFFFFF"), R(168, 46, 14, 22, "#FFFFFF")],
    emblem=emb(L + "copilot-color.svg", CHEST, mode="color", k=4),
    lid=emb(H + "copilot.svg", LID, color="#24292F"))

pet("amp", ["amp"], "Speed Engineer", "Amp",
    body="#F34E3F", shade="#C23A2E", eye="#2A0F0B", badge="#FFE8E4",
    emblem=emb(H + "amp.svg", CHEST, color="#FFFFFF"), lid=emb(H + "amp.svg", LID, color="#F34E3F"))

pet("grok", ["grok", "grok-build"], "Contrarian", "Grok",
    body="#1C1C1C", shade="#3E3E3E", eye="#FFFFFF", badge="#E6E6E6",
    emblem=emb(H + "grok.svg", CHEST), lid=emb(H + "grok.svg", LID, color="#141414"))

pet("deepseek", ["dsh-tui", "deepseek", "dsh"], "Deep Researcher", "DeepSeek Harness",
    body="#4D6BFE", shade="#3A55D9", eye="#0E1A4F", badge="#E6ECFF",
    sig=[*ramp_rows("#4D6BFE", "#8FA4FF", 140, 200),
         R(168, -14, 20, 16, "#3A55D9"), R(150, -28, 30, 14, "#3A55D9"), R(186, -28, 30, 14, "#3A55D9"),
         R(60, -30, 8, 22, "#8FD0FF"), R(48, -40, 8, 12, "#8FD0FF"), R(72, -40, 8, 12, "#8FD0FF")],
    emblem=emb(H + "dsh-tui.svg", CHEST), lid=emb(L + "deepseek-color.svg", LID, mode="color", k=2))

pet("goose", ["goose"], "Ops Engineer", "goose",
    body="#F4F2EC", shade="#F2A33A", eye="#111111", badge="#F2A33A",
    sig=[R(25, 0, 200, 26, "#2B2B2B"), R(40, 112, 96, 52, "#D9D5CB"), R(40, 112, 96, 6, "#E8E4DA")],
    over=[R(200, 58, 48, 20, "#F2A33A"), R(200, 72, 40, 8, "#D9861E")],
    lid=emb(H + "goose.svg", LID, color="#2B2B2B"))

pet("kimi", ["kimi", "kimi-code", "kimicodecli"], "Long-Context Lead", "Kimi",
    body="#1A1C22", shade="#3A3F4A", eye="#FFFFFF", badge="#DCE6F5",
    blink=[R(198, -26, 26, 26, "#1783FF"), R(204, -20, 10, 10, "#7DB8FF")],
    emblem=emb(H + "kimi.svg", CHEST, mode="color", k=2),
    lid=emb(L + "kimi-color.svg", LID, mode="color", k=2))

pet("kiro", ["kiro", "kiro-cli"], "Spec Writer", "Kiro",
    body="#F7F4FF", shade="#C9B8FF", eye="#2A1458", badge="#9046FF", custom=True, hem=True,
    sig=[R(55, 0, 140, 12, "#F7F4FF"), R(37, 8, 176, 16, "#F7F4FF"), R(25, 20, 200, 180, "#F7F4FF"),
         R(25, 150, 200, 50, "#EDE6FF"), R(190, 30, 14, 60, "#FFFFFF")],
    lid=emb(L + "kiro-color.svg", LID, mode="color", k=2))

pet("mastra", ["mastracode", "mastra", "mastra-code"], "Workflow Engineer", "Mastra Code",
    body="#1A1A1A", shade="#3E3E3E", eye="#FFFFFF", badge="#E6E6E6",
    emblem=emb(H + "mastracode.svg", CHEST), lid=emb(H + "mastracode.svg", LID, color="#121212"))

pet("qoder", ["qoder", "qodercli"], "Quest Runner", "Qoder",
    body="#1C1C1C", shade="#3A3A3A", eye="#FFFFFF", badge="#E9FFF0",
    sig=[R(150, 0, 75, 200, "#2ADB5C"), R(150, 0, 6, 200, "#1FB34A")],
    eyes=[R(55, 42, 20, 30, "#FFFFFF"), R(164, 42, 20, 30, "#0B3B19")],
    emblem=emb(L + "qoder-color.svg", CHEST, mode="color", k=2, drop_white=True),
    lid=emb(L + "qoder-color.svg", LID, mode="color", k=2))

pet("muse", ["muse"], "Creative Director", "Muse",
    body="#1E2A5A", shade="#141C3D", eye="#FFFFFF", badge="#DDE4FF",
    emblem=emb(H + "muse.svg", CHEST), lid=emb(H + "muse.svg", LID, color="#1E2A5A"))

pet("crush", ["crush"], "Charm Engineer", "Crush",
    body="#FF6DAA", shade="#E0458A", eye="#3B0A20", badge="#FFE1EE", custom=True, nobadge=True, legs=[94, 134], legW=22,
    sig=[R(35, 0, 75, 18, "#FF6DAA"), R(140, 0, 75, 18, "#FF6DAA"), R(25, 14, 200, 122, "#FF6DAA"),
         R(45, 136, 160, 28, "#FF6DAA"), R(70, 164, 110, 20, "#FF6DAA"), R(95, 184, 60, 16, "#FF6DAA"),
         R(50, 8, 24, 16, "#FFB3D2"), R(60, 90, 22, 12, "#FFB3D2"), R(168, 90, 22, 12, "#FFB3D2")],
    lid=emb(H + "crush.svg", LID, mode="color", k=3))

pet("command", ["command-code", "commandcode", "cmd-code"], "Shortcut Specialist", "Command Code",
    body="#2B2D33", shade="#4A4D57", eye="#FFFFFF", badge="#E6E6E6",
    sig=[R(10, -10, 34, 34, "#4A4D57"), R(206, -10, 34, 34, "#4A4D57")],
    emblem=emb(H + "command-code.svg", CHEST), lid=emb(H + "command-code.svg", LID, color="#2B2D33"))

pet("prime", ["prime-agent", "prime"], "Prime Mover", "Prime",
    body="#1A1A1C", shade="#3E3E42", eye="#FFFFFF", badge="#E6E6E6",
    emblem=emb(H + "prime-agent.svg", CHEST), lid=emb(H + "prime-agent.svg", LID, color="#0F0F10"))

pet("gemini", ["gemini", "gemini-cli"], "Multimodal Lead", "Gemini",
    body="#4E7DF2", shade="#3B5FC4", eye="#0E1430", badge="#EAF0FF",
    sig=[*ramp_rows("#4E7DF2", "#9B72CB", 0, 200, step=10),
         R(119, -44, 12, 48, "#D9CCFF"), R(101, -26, 48, 12, "#D9CCFF"), R(113, -32, 24, 24, "#F2EDFF")],
    emblem=emb(H + "gemini.svg", CHEST),
    lid=emb(L + "gemini-color.svg", LID, mode="color", k=3))

pet("ollama", ["ollama"], "Local Model Wrangler", "Ollama",
    body="#F4F1EA", shade="#CFC8BA", eye="#1A1A1A", badge="#2B2B2B",
    sig=[R(40, -46, 30, 50, "#F4F1EA"), R(48, -36, 14, 34, "#F4B8C0"), R(180, -46, 30, 50, "#F4F1EA"), R(188, -36, 14, 34, "#F4B8C0")],
    over=[R(86, 76, 78, 40, "#FFFFFF"), R(114, 82, 22, 10, "#1A1A1A"), R(124, 92, 2, 12, "#1A1A1A")],
    lid=emb(H + "ollama.svg", LID, color="#1A1A1A"))

pet("omp", ["omp", "oh-my-pi"], "Plugin Tinkerer", "oh-my-pi",
    body="#24252B", shade="#45474F", eye="#FFFFFF", badge="#E6E6E6",
    sig=[R(5, -14, 240, 14, "#F5F5F5"), R(60, -30, 18, 18, "#F5F5F5"), R(172, -30, 18, 18, "#F5F5F5")],
    emblem=emb(H + "omp.svg", CHEST), lid=emb(H + "omp.svg", LID, color="#1C1D21"))

# --- More harnesses (added to programs.json by the installer) ------------------------------
pet("qwen", ["qwen", "qwen-code"], "Polyglot Engineer", "Qwen Code",
    body="#615CED", shade="#4B46C9", eye="#FFFFFF", badge="#ECEBFF",
    emblem=emb(L + "qwen.svg", CHEST), lid=emb(L + "qwen-color.svg", LID, mode="color", k=2))

pet("cline", ["cline"], "Plan & Act Engineer", "Cline",
    body="#262626", shade="#4A4A4A", eye="#FFFFFF", badge="#E6E6E6",
    sig=[R(116, -26, 18, 28, "#4A4A4A"), R(104, -46, 42, 24, "#F0F0F0"), R(112, -40, 10, 8, "#262626")],
    eyes=[R(60, 40, 26, 40, "#FFFFFF"), R(164, 40, 26, 40, "#FFFFFF")],
    lid=emb(L + "cline.svg", LID, color="#1A1A1A"))

pet("kilo", ["kilocode", "kilo", "kilo-code"], "Mode Switcher", "Kilo Code",
    body="#F8F675", shade="#CFCB3A", eye="#1A1A1A", badge="#1A1A1A",
    emblem=emb(L + "kilocode.svg", CHEST, color="#1A1A1A"), lid=emb(L + "kilocode.svg", LID, color="#1A1A1A"))

pet("junie", ["junie"], "IDE Whisperer", "Junie",
    body="#47E54A", shade="#2EB531", eye="#0B2A0C", badge="#E9FCE9",
    emblem=emb(L + "junie.svg", CHEST, color="#0B2A0C"), lid=emb(L + "junie-color.svg", LID, mode="color", k=2))

pet("openhands", ["openhands"], "Open Agent", "OpenHands",
    body="#FFE165", shade="#E0B830", eye="#3A2A00", badge="#FFF6CC",
    sig=[R(-4, -30, 34, 40, "#FFE165"), R(-4, -44, 7, 16, "#FFE165"), R(5, -48, 7, 20, "#FFE165"), R(14, -48, 7, 20, "#FFE165"), R(23, -44, 7, 16, "#FFE165"),
         R(220, -30, 34, 40, "#FFE165"), R(220, -44, 7, 16, "#FFE165"), R(229, -48, 7, 20, "#FFE165"), R(238, -48, 7, 20, "#FFE165"), R(247, -44, 7, 16, "#FFE165")],
    lid=emb(L + "openhands-color.svg", LID, mode="color", k=3))

pet("codebuddy", ["codebuddy", "codebuddy-code"], "Pair Buddy", "CodeBuddy",
    body="#6C5CE7", shade="#5146C2", eye="#FFFFFF", badge="#EDEBFF",
    sig=[*ramp_rows("#6C5CE7", "#3FA9F5", 0, 200, step=10), R(25, -24, 44, 26, "#6C5CE7"), R(181, -24, 44, 26, "#6C5CE7"), R(35, -14, 22, 14, "#9D8BFF"), R(193, -14, 22, 14, "#9D8BFF")],
    lid=emb(L + "codebuddy-color.svg", LID, mode="color", k=3))

pet("trae", ["trae", "trae-cli", "trae-agent"], "Builder", "Trae",
    body="#161616", shade="#2E4A3A", eye="#32F08C", badge="#32F08C",
    sig=[R(36, 26, 178, 8, "#32F08C"), R(36, 82, 178, 8, "#32F08C"), R(36, 26, 8, 64, "#32F08C"), R(206, 26, 8, 64, "#32F08C")],
    lid=emb(L + "trae-color.svg", LID, mode="color", k=2))

pet("aider", ["aider", "aider-chat"], "Pair Programmer", "Aider",
    body="#1E1E1E", shade="#2F4A2F", eye="#14B014", badge="#14B014",
    sig=[R(54, 110, 12, 12, "#14B014"), R(66, 122, 12, 12, "#14B014"), R(54, 134, 12, 12, "#14B014"), R(88, 140, 40, 8, "#14B014")],
    lid=[R(109, 132, 8, 8, "#14B014"), R(117, 140, 8, 8, "#14B014"), R(109, 148, 8, 8, "#14B014"), R(129, 152, 16, 5, "#14B014")])

pet("droid", ["droid", "factory", "factory-droid"], "Autonomous Droid", "Droid",
    body="#D9D9D9", shade="#A8A8A8", eye="#EF6F2E", badge="#EF6F2E",
    sig=[R(40, 32, 170, 48, "#1A1A1A"), R(118, -26, 14, 28, "#A8A8A8"), R(110, -40, 30, 16, "#EF6F2E")],
    lid=[R(107, 130, 36, 8, "#EF6F2E"), R(121, 122, 8, 36, "#EF6F2E"), R(111, 126, 8, 8, "#EF6F2E"), R(131, 146, 8, 8, "#EF6F2E")])

pet("roo", ["roo", "roocode", "roo-code"], "Hop Engineer", "Roo Code",
    body="#C28A57", shade="#8E5E35", eye="#2A1A0E", badge="#F4E9DC",
    sig=[R(44, -42, 28, 46, "#C28A57"), R(52, -32, 12, 30, "#E8B98A"), R(178, -42, 28, 46, "#C28A57"), R(186, -32, 12, 30, "#E8B98A"), R(60, 104, 80, 80, "#E0B88F")],
    lid=emb(L + "roocode.svg", LID, color="#2A1A0E"))

pet("windsurf", ["windsurf", "devin"], "Flow Engineer", "Windsurf",
    body="#101816", shade="#2A3F3A", eye="#58E5BB", badge="#58E5BB",
    emblem=emb(L + "windsurf.svg", CHEST, color="#58E5BB"), lid=emb(L + "windsurf.svg", LID, color="#0B100F"))

out = os.environ.get("OUT", "mods/company-agents/species-plus.js")
with open(out, "w") as f:
    f.write("// Pixel pets for every agent harness Herdr knows, plus a few more. Generated by\n")
    f.write("// docs/tools/gen-species.py from each harness's own logo: `emblem` (chest) and `lid` (the\n")
    f.write("// laptop lid while typing) are the logo pixelated; `sig` is drawn on the body, `over` on the face,\n")
    f.write("// `blink` pulses. `custom` replaces the square body, `hem` replaces the legs with a ghost's hem.\n")
    f.write("// Same 250 x 240 unit space as duck.js. Logos are the programs' own marks, used only to label them.\n\n")
    f.write("export const PLUS_SPECIES = " + json.dumps(S, separators=(",", ":")) + ";\n\n")
    f.write("export const PLUS_AGENTS = " + json.dumps(A, indent=1) + ";\n")
print("species:", len(S), "bytes:", len(open(out).read()))
