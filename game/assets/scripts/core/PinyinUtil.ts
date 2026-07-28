// 声调符号拼音 -> {base, tone}，用于跟读纠正的声调判断
const TONE_MAP: Record<string, [string, number]> = {
    'ā': ['a', 1], 'á': ['a', 2], 'ǎ': ['a', 3], 'à': ['a', 4],
    'ē': ['e', 1], 'é': ['e', 2], 'ě': ['e', 3], 'è': ['e', 4],
    'ī': ['i', 1], 'í': ['i', 2], 'ǐ': ['i', 3], 'ì': ['i', 4],
    'ō': ['o', 1], 'ó': ['o', 2], 'ǒ': ['o', 3], 'ò': ['o', 4],
    'ū': ['u', 1], 'ú': ['u', 2], 'ǔ': ['u', 3], 'ù': ['u', 4],
    'ǖ': ['v', 1], 'ǘ': ['v', 2], 'ǚ': ['v', 3], 'ǜ': ['v', 4],
    'ü': ['v', 0],
    'ń': ['n', 2], 'ň': ['n', 3], 'ǹ': ['n', 4],
    'ḿ': ['m', 2],
};

export function parseSyllable(py: string): { base: string; tone: number } {
    let base = '';
    let tone = 0;
    for (const ch of py) {
        const m = TONE_MAP[ch];
        if (m) { base += m[0]; if (m[1]) tone = m[1]; }
        else base += ch;
    }
    return { base, tone };
}

// 比较目标拼音与实际拼音：'ok' 全对 | 'tone' 仅声调错 | 'no' 不对
export function comparePinyin(target: string, actual: string): 'ok' | 'tone' | 'no' {
    const t = parseSyllable(target.trim().toLowerCase());
    const a = parseSyllable(actual.trim().toLowerCase());
    if (t.base !== a.base) return 'no';
    return t.tone === a.tone ? 'ok' : 'tone';
}
