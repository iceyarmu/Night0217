#!/usr/bin/env python3
"""
Audit a Chinese romantic-suspense VN script for:
1. Banned AI-slop / translationese / regional mismatch / mechanic-jargon phrases.
2. Overlong single dialogue or narration beats (> 48 CJK chars).
3. Basic presence of SFX / pacing / interaction annotations.

Usage:
    python audit_script.py <path-to-script.md>
"""

import re
import sys
from pathlib import Path

BANLIST = {
    "AI耽美套话": [
        "指腹",
        "骨节分明",
        "勾唇轻笑",
        "唇角勾起",
        "眼底闪过一丝",
        "不易察觉",
        "低哑滚烫",
        "眉眼一弯",
        "眼里染上笑意",
        "轰然拼合",
        "轰然合并",
        "瞬间全想通",
        "铁证如山",
        "石锤",
        "破绽锁定",
    ],
    "翻译腔/港台腔/拗口词": [
        "死限",
        "夺命死限",
        "拍贴机",
        "卡死",
        "重机车",
        "倒只放",
    ],
    "策划说明书术语": [
        "死黑暗角",
        "暗角铁证",
        "两重摄影师",
        "高能红峰",
        "双帧刑侦",
        "黄金王牌",
        "镇定加成",
        "透视位移",
        "焦距缩放叠合",
        "待抓拍暗角破绽",
        "放狼入室",
        "终极危机抉择",
    ],
}

CJK_RE = re.compile(r"[\u4e00-\u9fff]")


def count_cjk(text: str) -> int:
    return len(CJK_RE.findall(text))


def is_story_beat_line(line: str) -> bool:
    stripped = line.strip()
    if not stripped:
        return False
    if stripped.startswith(("#", "---", "|", "```", "<!--", "- **", "* **")):
        return False
    # Check dialogue or narration lines formatted as `> ...`
    if stripped.startswith("> "):
        body = stripped[2:].strip()
        # Ignore stage directions, nested bullets, or metadata callouts inside blockquotes
        if body.startswith(("[", "**[", "（", "(", "- ", "* ", "> ")):
            return False
        return True
    return False


def audit(path: Path) -> int:
    text = path.read_text(encoding="utf-8")
    lines = text.splitlines()

    ban_hits = []
    long_hits = []
    sfx_count = 0
    interact_count = 0
    recall_markers = 0

    in_story_section = False
    in_appendix = False

    for idx, raw in enumerate(lines, 1):
        stripped = raw.strip()
        if stripped.startswith("## "):
            if any(k in stripped for k in ("附：", "附一", "附二", "附录", "资产", "改造")):
                in_story_section = False
                in_appendix = True
            elif any(k in stripped for k in ("第一幕", "第二幕", "第三幕", "第四幕", "第五幕", "结局", "正文")):
                in_story_section = True
                in_appendix = False
            else:
                in_appendix = False

        if "[SFX" in stripped or "[声音" in stripped:
            sfx_count += 1
        if "[交互" in stripped or "[玩法" in stripped:
            interact_count += 1
        if "撤回" in stripped and ("秒" in stripped or "s" in stripped.lower()):
            recall_markers += 1

        # Banlist check (check all active story & premise sections; ignore appendix citing removed legacy items)
        skip_ban = in_appendix or any(marker in stripped for marker in ("旧版", "反例", "禁用"))
        if not skip_ban:
            for category, words in BANLIST.items():
                for word in words:
                    if word in stripped:
                        ban_hits.append((idx, category, word, stripped))

        # Length check on story beat lines
        if in_story_section and is_story_beat_line(raw):
            # Strip speaker prefix like `林澈：` or `**林澈**：`
            body = re.sub(r"^>\s*(\*\*[^*]+\*\*|[^：:]{1,8})[：:]\s*", "", stripped)
            body = re.sub(r"^>\s*", "", body)
            cjk_len = count_cjk(body)
            if cjk_len > 48:
                long_hits.append((idx, cjk_len, body))

    print(f"=== Script Audit: {path} ===")
    print(f"SFX/声音标注数: {sfx_count} | 交互设计标注数: {interact_count} | 撤回节奏标注数: {recall_markers}")

    if ban_hits:
        print(f"\n[FAIL] 发现 {len(ban_hits)} 处黑名单/AI味命中:")
        for ln, cat, word, content in ban_hits:
            print(f"  L{ln} [{cat}] '{word}': {content[:80]}")
    else:
        print("\n[PASS] 黑名单/AI味/翻译腔/说明书术语检查: 0 命中")

    if long_hits:
        print(f"\n[WARN] 发现 {len(long_hits)} 处过长单拍台词/旁白 (>48 汉字):")
        for ln, n, body in long_hits:
            print(f"  L{ln} ({n}字): {body[:80]}")
    else:
        print("[PASS] 短句节奏检查: 所有故事拍均 <= 48 汉字")

    if ban_hits:
        return 1
    return 0


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python audit_script.py <script.md>")
        sys.exit(2)
    sys.exit(audit(Path(sys.argv[1])))
