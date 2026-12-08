export interface HanziBreakdown {
  char: string;
  radical: string;
  radicalMeaning: string;
  strokes: number;
  components: string;
}

export interface ExamQuestion {
  section?: string;
  question: string;
  questionHanzi?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ChineseWord {
  id: string;
  hanzi: string;
  pinyin: string;
  pinyinPlain: string;
  meaning: string;
  hsk: number;
  isAi?: boolean;
  example: string;
  examplePinyin: string;
  exampleMeaning: string;
  breakdown: HanziBreakdown[];
}

export const CHINESE_WORDS: ChineseWord[] = [
  {
    id: "nihao",
    hanzi: "你好",
    pinyin: "nǐ hǎo",
    pinyinPlain: "ni hao",
    meaning: "Xin chào",
    hsk: 1,
    example: "你好，很高兴认识你！",
    examplePinyin: "Nǐ hǎo, hěn gāoxìng rènshi nǐ!",
    exampleMeaning: "Xin chào, rất vui được làm quen với bạn!",
    breakdown: [
      { char: "你", radical: "亻", radicalMeaning: "Nhân đứng (người)", strokes: 7, components: "亻 + 尔" },
      { char: "好", radical: "女", radicalMeaning: "Nữ (phụ nữ)", strokes: 6, components: "女 + 子" },
    ],
  },
  {
    id: "xiexie",
    hanzi: "谢谢",
    pinyin: "xiè xie",
    pinyinPlain: "xie xie",
    meaning: "Cảm ơn",
    hsk: 1,
    example: "谢谢你的帮助！",
    examplePinyin: "Xièxie nǐ de bāngzhù!",
    exampleMeaning: "Cảm ơn sự giúp đỡ của bạn!",
    breakdown: [
      { char: "谢", radical: "讠", radicalMeaning: "Ngôn (lời nói)", strokes: 12, components: "讠 + 射" },
    ],
  },
  {
    id: "xuexi",
    hanzi: "学习",
    pinyin: "xué xí",
    pinyinPlain: "xue xi",
    meaning: "Học tập",
    hsk: 1,
    example: "我每天学习中文。",
    examplePinyin: "Wǒ měitiān xuéxí Zhōngwén.",
    exampleMeaning: "Tôi học tiếng Trung mỗi ngày.",
    breakdown: [
      { char: "学", radical: "子", radicalMeaning: "Tử (con cái)", strokes: 8, components: "⺌ + 冖 + 子" },
      { char: "习", radical: "乙", radicalMeaning: "Ất (cánh chim)", strokes: 3, components: "习 (độc thể)" },
    ],
  },
  {
    id: "zhongguo",
    hanzi: "中国",
    pinyin: "Zhōng guó",
    pinyinPlain: "zhong guo",
    meaning: "Trung Quốc",
    hsk: 1,
    example: "我想去中国旅游。",
    examplePinyin: "Wǒ xiǎng qù Zhōngguó lǚyóu.",
    exampleMeaning: "Tôi muốn đi du lịch Trung Quốc.",
    breakdown: [
      { char: "中", radical: "丨", radicalMeaning: "Cổn (nét sổ)", strokes: 4, components: "口 + 丨" },
      { char: "国", radical: "囗", radicalMeaning: "Vi (bao quanh)", strokes: 8, components: "囗 + 玉" },
    ],
  },
  {
    id: "pengyou",
    hanzi: "朋友",
    pinyin: "péng you",
    pinyinPlain: "peng you",
    meaning: "Bạn bè",
    hsk: 1,
    example: "他是我的好朋友。",
    examplePinyin: "Tā shì wǒ de hǎo péngyou.",
    exampleMeaning: "Anh ấy là bạn tốt của tôi.",
    breakdown: [
      { char: "朋", radical: "月", radicalMeaning: "Nguyệt (trăng)", strokes: 8, components: "月 + 月" },
      { char: "友", radical: "又", radicalMeaning: "Hựu (bàn tay)", strokes: 4, components: "𠂇 + 又" },
    ],
  },
  {
    id: "laoshi",
    hanzi: "老师",
    pinyin: "lǎo shī",
    pinyinPlain: "lao shi",
    meaning: "Giáo viên, thầy/cô giáo",
    hsk: 1,
    example: "王老师教我们汉语。",
    examplePinyin: "Wáng lǎoshī jiāo wǒmen Hànyǔ.",
    exampleMeaning: "Thầy Vương dạy chúng tôi tiếng Hán.",
    breakdown: [
      { char: "老", radical: "耂", radicalMeaning: "Lão (già)", strokes: 6, components: "耂 + 匕" },
      { char: "师", radical: "巾", radicalMeaning: "Cân (khăn)", strokes: 6, components: "刂 + 帀" },
    ],
  },
  {
    id: "xihuan",
    hanzi: "喜欢",
    pinyin: "xǐ huan",
    pinyinPlain: "xi huan",
    meaning: "Thích",
    hsk: 1,
    example: "我很喜欢喝茶。",
    examplePinyin: "Wǒ hěn xǐhuan hē chá.",
    exampleMeaning: "Tôi rất thích uống trà.",
    breakdown: [
      { char: "喜", radical: "口", radicalMeaning: "Khẩu (miệng)", strokes: 12, components: "士 + 口 + 丷 + 口" },
      { char: "欢", radical: "欠", radicalMeaning: "Khiếm (thiếu)", strokes: 6, components: "又 + 欠" },
    ],
  },
  {
    id: "gaoxing",
    hanzi: "高兴",
    pinyin: "gāo xìng",
    pinyinPlain: "gao xing",
    meaning: "Vui vẻ, phấn khởi",
    hsk: 1,
    example: "今天我非常高兴。",
    examplePinyin: "Jīntiān wǒ fēicháng gāoxìng.",
    exampleMeaning: "Hôm nay tôi vô cùng vui vẻ.",
    breakdown: [
      { char: "高", radical: "高", radicalMeaning: "Cao", strokes: 10, components: "亠 + 口 + 冂 + 口" },
      { char: "兴", radical: "八", radicalMeaning: "Bát (tám)", strokes: 6, components: "⺌ + 一 + 八" },
    ],
  },
  {
    id: "shijian",
    hanzi: "时间",
    pinyin: "shí jiān",
    pinyinPlain: "shi jian",
    meaning: "Thời gian",
    hsk: 2,
    example: "现在我没有时间。",
    examplePinyin: "Xiànzài wǒ méiyǒu shíjiān.",
    exampleMeaning: "Bây giờ tôi không có thời gian.",
    breakdown: [
      { char: "时", radical: "日", radicalMeaning: "Nhật (mặt trời)", strokes: 7, components: "日 + 寸" },
      { char: "间", radical: "门", radicalMeaning: "Môn (cửa)", strokes: 7, components: "门 + 日" },
    ],
  },
  {
    id: "nuli",
    hanzi: "努力",
    pinyin: "nǔ lì",
    pinyinPlain: "nu li",
    meaning: "Nỗ lực, cố gắng",
    hsk: 3,
    example: "只要努力，就一定会成功。",
    examplePinyin: "Zhǐyào nǔlì, jiù yīdìng huì chénggōng.",
    exampleMeaning: "Chỉ cần nỗ lực, nhất định sẽ thành công.",
    breakdown: [
      { char: "努", radical: "力", radicalMeaning: "Lực (sức mạnh)", strokes: 7, components: "奴 + 力" },
      { char: "力", radical: "力", radicalMeaning: "Lực (sức mạnh)", strokes: 2, components: "力 (độc thể)" },
    ],
  },
  {
    id: "mingtian",
    hanzi: "明天",
    pinyin: "míng tiān",
    pinyinPlain: "ming tian",
    meaning: "Ngày mai",
    hsk: 1,
    example: "明天我们去图书馆。",
    examplePinyin: "Míngtiān wǒmen qù túshūguǎn.",
    exampleMeaning: "Ngày mai chúng ta đi thư viện.",
    breakdown: [
      { char: "明", radical: "日", radicalMeaning: "Nhật (mặt trời)", strokes: 8, components: "日 + 月" },
      { char: "天", radical: "大", radicalMeaning: "Đại (to lớn)", strokes: 4, components: "一 + 大" },
    ],
  },
  {
    id: "kafei",
    hanzi: "咖啡",
    pinyin: "kā fēi",
    pinyinPlain: "ka fei",
    meaning: "Cà phê",
    hsk: 2,
    example: "早上我喜欢喝一杯咖啡。",
    examplePinyin: "Zǎoshang wǒ xǐhuan hē yī bēi kāfēi.",
    exampleMeaning: "Buổi sáng tôi thích uống một ly cà phê.",
    breakdown: [
      { char: "咖", radical: "口", radicalMeaning: "Khẩu (miệng)", strokes: 8, components: "口 + 加" },
      { char: "啡", radical: "口", radicalMeaning: "Khẩu (miệng)", strokes: 11, components: "口 + 非" },
    ],
  },
  {
    id: "jianchi",
    hanzi: "坚持",
    pinyin: "jiān chí",
    pinyinPlain: "jian chi",
    meaning: "Kiên trì, bền bỉ",
    hsk: 4,
    example: "无论遇到什么困难，都要坚持下去。",
    examplePinyin: "Wúlùn yùdào shénme kùnnan, dōu yào jiānchí xiàqù.",
    exampleMeaning: "Dù gặp khó khăn gì cũng phải kiên trì đi tiếp.",
    breakdown: [
      { char: "坚", radical: "土", radicalMeaning: "Thổ (đất)", strokes: 7, components: "刂 + 又 + 土" },
      { char: "持", radical: "扌", radicalMeaning: "Thủ (tay)", strokes: 9, components: "扌 + 寺" },
    ],
  },
  {
    id: "xiaolv",
    hanzi: "效率",
    pinyin: "xiào lǜ",
    pinyinPlain: "xiao lv",
    meaning: "Hiệu suất, hiệu quả",
    hsk: 5,
    example: "我们需要提高学习效率。",
    examplePinyin: "Wǒmen xūyào tígāo xuéxí xiàolǜ.",
    exampleMeaning: "Chúng ta cần nâng cao hiệu suất học tập.",
    breakdown: [
      { char: "效", radical: "攵", radicalMeaning: "Phộc (đánh khẽ)", strokes: 10, components: "交 + 攵" },
      { char: "率", radical: "玄", radicalMeaning: "Huyền (sâu xa)", strokes: 11, components: "亠 + 玄 + 十" },
    ],
  },
  {
    id: "qianxun",
    hanzi: "谦虚",
    pinyin: "qiān xū",
    pinyinPlain: "qian xu",
    meaning: "Khiêm tốn",
    hsk: 6,
    example: "他虽然成绩很好，但为人非常谦虚。",
    examplePinyin: "Tā suīrán chéngjì hěn hǎo, dàn wéirén fēicháng qiānxū.",
    exampleMeaning: "Tuy thành tích anh ấy rất tốt nhưng cư xử vô cùng khiêm tốn.",
    breakdown: [
      { char: "谦", radical: "讠", radicalMeaning: "Ngôn (lời nói)", strokes: 12, components: "讠 + 兼" },
      { char: "虚", radical: "虍", radicalMeaning: "Hô (vằn hổ)", strokes: 11, components: "虍 + 业" },
    ],
  },
];
