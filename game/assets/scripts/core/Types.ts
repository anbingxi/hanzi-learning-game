export interface WordEntry {
    t: string;  // 词
    py: string; // 拼音（带声调符号，空格分隔）
}

export interface CharEntry {
    c: string;
    py: string;
    w: WordEntry[];
}

export type QType = 'mole' | 'pinyin' | 'word' | 'read';

export interface Question {
    type: QType;
    target: CharEntry;
    word?: WordEntry;      // word 题：被挖空的词；read 题可选带词
    options: string[];     // mole/word: 候选字；pinyin: 候选拼音；read: 空
    answer: string;
}
