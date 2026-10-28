# 潮汕小星球 · 潮汕话语言调研

> 调研范围：潮州话、汕头话（合称潮汕话），面向游戏内打招呼、家庭称呼、街头叫卖、营老爷/英歌、工夫茶和网络梗。
> 检索时间：2026-10-28。
> 标音：广东省《潮州话拼音方案》（Peng'im，潮拼），音节末数字 1–8 标**本调**；表中不标连读变调。
> 说明：潮汕话没有统一的正字标准，表中用常见写法或借音字，必要时括注正字/异体。标「待核实」的地方，是暂未找到足够可靠的词典或母语者依据，不建议直接写进最终配音台本。

## 0. 先看结论

1. **游戏日常台词建议以潮州府城音为基准，另做一套汕头音替换表。** 汕头市区话和潮州府城话不是两种语言，互通度很高；差别主要在少量韵母（大体上潮州 `-ie/-oi/-ieu` 对汕头 `-io/-ai/-iao`，具体字分布待核实）和个别用词，以及阴去调的连读变调（潮州多变成 53，汕头多变成 55）。不要把大量共通词硬标成「汕头特有」。
2. **潮汕话有 8 个声调，且连读变调非常密集。** 表中标的是字的本调；真正念句子时，前字要按变调规则改调。比如「食茶」本调 `ziah8 dê5`，实际听起来接近 `ziah4 dê5`（8→4）。
3. **潮汕话和台湾闽南语只能部分互通。** 两者同属闽南语支，但通常视为不同语言/方言；台湾闽南语 TTS 只能做音色、韵律的近似参考，不能直接当潮汕话用。
4. **Meta MMS-TTS 的 `nan` 模型不能当作可靠的潮州话 TTS。** 它确实有 `facebook/mms-tts-nan`（标为 Min Nan），但 LREC-COLING 2024 的潮州话 TTS 论文指出：`nan` 覆盖整个闽南语支，训练数据元数据在 Swatow、Taiwan、Penang 之间不一致，实际更像某种福建话/Hokkien，不能拿来合成潮州话。
5. **有公开可用的潮州话 TTS 权重，但授权多为「非商业」。** 目前最直接的是 Magistry 等人 2025 年发布在 Zenodo 的潮州话 TTS 模型（CC BY-NC-SA 4.0，非 OSI 开源许可）；数据方面有 WhatTCSay 3（CC BY-NC 4.0）和 `teochew_wild` / `teochew_gang-gou`（CC BY 4.0，可商用但需先申请访问）。
6. **CC 协议录音主要看三处：** Wikimedia Commons 的 `Teochew pronunciation` 分类（62 个文件，CC BY-SA 4.0）、Lingua Libre 的 Q36759 分类（2076 个文件，CC BY-SA 4.0）、以及 Zenodo/Hugging Face 上的潮州话数据集。具体链接见第 5 节。

## 1. 标音与体例说明

- **声母**：`b/p/bh`、`d/t`、`g/k/gh`、`z/c`、`s/r` 等按潮拼读，不等同普通话拼音。`bh`、`gh` 是浊音；`r` 是 /z/ 或 /dz/ 一类音。
- **韵母**：`ê` 是 /e/ 或 /ɛ/，`e` 是 /ɯ/ 或 /ɤ/；`-n` 表示鼻化韵（不是普通话的 -n 韵尾）；`-b/-d/-g/-h` 是入声韵尾。
- **声调**：数字 1–8 按「阴平、阴上、阴去、阴入、阳平、阳上、阳去、阳入」排列。入声是 4 和 8，不是 7 和 8；有些资料按「阴阳」顺序把入声写成 7/8，引用时要看清。
- **本调 vs 变调**：本表标本调，方便查字典和做字幕；游戏配音应按自然连读变调处理。若不熟悉变调，最稳妥的办法是请潮州/汕头母语者按台本录一遍，再据录音微调拼音。
- **汕头腔一栏**：写「否」表示潮汕普遍能说，不等于「只有潮州这样说」；写「汕头：…；府城：…」表示有可确认的读音差异；写「待核实」表示差异存在但具体分布没有把握。
- **整句的来源**：单词和固定短语尽量用《潮州音字典》、Mogher、`teochew-lexicon`、`teochew_dp_en` 等词条核对；整句是按词拼合，未逐句由母语者审校。凡属模拟叫卖、网络新义、地区歧义的，都在备注里标出。

## 2. 游戏日常短句 90 句

### A. 打招呼与客套（15 句）

| 编号 | 潮汕话汉字 | 潮拼（本调） | 普通话意思 | 使用场景 | 汕头腔特有？ |
|---|---|---|---|---|---|
| A1 | 食未 | ziah8 bhuê7 | 吃了吗（日常问候） | 巷口、饭点遇见 | 否，潮汕通用 |
| A2 | 你食未 | le2 ziah8 bhuê7 | 你吃了吗 | 熟人打招呼 | 否 |
| A3 | 食饱未 | ziah8 ba2 bhuê7 | 吃饱了吗 | 饭后关心 | 否 |
| A4 | 来坐 | lai5 zo6 | 来坐 | 请人进屋、入座 | 否 |
| A5 | 有闲来坐 | u6 oin5 lai5 zo6 | 有空来坐 | 告别时的客套 | 汕头多说 `ain5`；府城多说 `oin5`（待核实） |
| A6 | 好势 | ho2 si3 | 好、顺利、可以 | 答应、称赞 | 待核实（闽南常见，潮汕使用频率待核实） |
| A7 | 家己人 | ga1 gi7 nang5 | 自己人 | 攀关系、安慰 | 否；网络常写「胶己人」 |
| A8 | 多谢 | do1 sia7 | 多谢 | 道谢 | 否 |
| A9 | 感谢 | gam2 sia7 | 感谢 | 正式道谢 | 否 |
| A10 | 慢慢行 | mang7 mang7 gian5 | 慢走 | 送客 | 否 |
| A11 | 你好 | le2 ho2 | 你好 | 通用问候 | 否；更常说「汝好」 |
| A12 | 再见 | zai3 gin3 | 再见 | 告别 | 否；口语更常说「慢慢行」 |
| A13 | 无相干 | bho5 siang1 gang1 | 没关系 | 回应道歉 | 否 |
| A14 | 唔使客气 | m6 sai2 keh4 ki3 | 不用客气 | 回应感谢 | 否 |
| A15 | 请问 | cian2 mung7 | 请问 | 问路、打听 | 否 |

**语感提示**：「食未」不是真的问对方吃没吃，更像「最近好吗 / 嗨」。回答可以就是「食未」或「食了」；不要每次都用普通话的「你好」直译。

### B. 家里人称呼（16 句）

| 编号 | 潮汕话汉字 | 潮拼（本调） | 普通话意思 | 使用场景 | 汕头腔特有？ |
|---|---|---|---|---|---|
| B1 | 阿嬷 | a1 ma2 | 奶奶（祖母） | 家庭称呼 | 否 |
| B2 | 阿公 | a1 gong1 | 爷爷（祖父） | 家庭称呼 | 否 |
| B3 | 阿爸 | a1 ba1 | 爸爸 | 家庭称呼 | 否 |
| B4 | 阿母 | a1 bho2 | 妈妈 | 家庭称呼 | 否；最稳妥的「妈妈」 |
| B5 | 阿妈 | a1 ma2 | 奶奶（多数潮汕地区） | 家庭称呼 | 汕头/潮州多指祖母；当「妈妈」用待核实 |
| B6 | 阿兄 | a1 hian1 | 哥哥 | 家庭称呼 | 否 |
| B7 | 阿姊 | a1 zê2 | 姐姐 | 家庭称呼 | 否；也写「阿姐」，家庭场景建议统一写「阿姊」 |
| B8 | 阿弟 | a1 di6 | 弟弟 | 家庭称呼 | 否 |
| B9 | 阿妹 | a1 muên7 | 妹妹 | 家庭称呼 | 否；单字「妹」常记 `muê7`，鼻化有无待核实 |
| B10 | 阿叔 | a1 zêg4 | 叔叔 | 家庭称呼 | 否 |
| B11 | 阿姆 | a1 m2 | 伯母（父之兄的妻子） | 家庭称呼 | 否 |
| B12 | 孥仔 | nou5 gian2 | 小孩 | 叫小孩、描述孩子 | 否；正字「孥囝」，也见 `nou1`、`noun5` 记法，待核实 |
| B13 | 丈夫囝 | da1 bou1 gian2 | 男孩 | 家庭、街坊 | 否 |
| B14 | 姿娘囝 | ze1 niê5 gian2 | 女孩 | 家庭、街坊 | 汕头读音待核实（`niê5`/`nio5`） |
| B15 | 转来食糜 | deng2 lai5 ziah8 muê5 | 回来吃粥/吃饭 | 妈妈喊孩子 | 否；也可说「转来食饭」`deng2 lai5 ziah8 bung7` |
| B16 | 阿妹，转来食糜啰！ | a1 muên7, deng2 lai5 ziah8 muê5 lo1 | 阿妹，回来吃饭啦！ | 黄昏巷口喊孩子 | 否；把「阿妹」换成「阿弟/阿囝」即可 |

**称呼里的坑**：

- 潮汕话里「阿母」`a1 bho2` 是最稳的妈妈；「阿妈」`a1 ma2` 在汕头、潮州多数地方指**祖母**，不是妈妈。把「阿妈」当母亲用，属于部分家庭或受普通话影响的叫法，写进游戏前最好按角色地域确认（待核实）。
- 「阿嬷」和「阿妈」在不少口音里同音，都是 `a1 ma2`；字幕可写「阿嬷」，口语不必硬分。
- 「阿姊」是姐姐，也常写「阿姐」，读音相同；为避免字幕歧义，家庭场景建议统一写「阿姊」。
- 「孥仔」的声调在不同资料里有 `nou5`、`nou1`、`noun5` 等记法，意思都是小孩；建议先按 `nou5 gian2` 做字幕，再请母语者定音。

### C. 街头叫卖（18 句）

| 编号 | 潮汕话汉字 | 潮拼（本调） | 普通话意思 | 使用场景 | 汕头腔特有？ |
|---|---|---|---|---|---|
| C1 | 草粿 | cao2 guê2 | 仙草冻 | 夏天街头甜品 | 否 |
| C2 | 卖草粿 | bhoi7 cao2 guê2 | 卖仙草冻 | 摊档、骑车叫卖 | 否 |
| C3 | 豆腐草粿啊—— | dao7 hu7 cao2 guê2 a7 | 豆花、草粿啊—— | 巷口喇叭、人声叫卖 | 否；原话见《羊城晚报》 |
| C4 | 草粿哦—— | cao2 guê2 o5 | 草粿哦—— | 拉长尾音的叫卖 | 否；吆喝时「粿」常拉长变调 |
| C5 | 鱼丸 | he5 uan5 | 鱼丸 | 摊档、汤粉店 | 否；也说「鱼圆」`he5 in5`；摊档叫卖可说「卖鱼丸」`bhoi7 he5 uan5` |
| C6 | 粿条 | guê2 diao5 | 粿条 | 粉面店 | 汕头 `diao5`；府城 `diou5`（待核实）；「卖粿条」`bhoi7 guê2 diao5` |
| C7 | 豆花 | dao7 huê1 | 豆花 | 甜品摊 | 否；吆喝中常连读近 `dao7 uê1`；「卖豆花」`bhoi7 dao7 huê1` |
| C8 | 麦芽糖 | bhêh8 ghê5 teng5 | 麦芽糖 | 挑担、校门口 | 否 |
| C9 | 叮叮糖 | deng1 deng1 teng5 | 叮叮糖（敲糖） | 校门口、庙会 | 待核实（潮汕是否通用此名） |
| C10 | 糖葱薄饼 | teng5 cang1 boh8 bian2 | 糖葱薄饼 | 街头叫卖 | 否；原吆喝「糖葱薄饼~~」 |
| C11 | 旧铜沤铁来卖 | gu7 dang5 au3 tih4 lai5 bhoi7 | 旧铜烂铁来卖 | 收废品 | 否；原吆喝；概括说「收旧物」`siu1 gu7 muêh8`，「收破烂」是普通话说法 |
| C12 | 啤酒樽来卖 | bi5 ziu2 zung1 lai5 bhoi7 | 啤酒瓶来卖 | 收废品 | 否；原吆喝 |
| C13 | 纸枋书册纸来卖 | zua2 bang1 ze1 ceh4 zua2 lai5 bhoi7 | 纸皮、旧书报来卖 | 收废品 | 否；原吆喝 |
| C14 | 磨铰刀，补雨伞 | bua5 ga1 do1, bou2 hou6 suan3 | 磨剪刀，补雨伞 | 走街手艺 | 否；原吆喝；单说「磨刀」`bua5 do1` |
| C15 | 橄榄 | gan2 nan2 | 橄榄 | 水果摊、挑担 | 否；「欖」单读 `lam2`，词中常听作 `nan2`；也有记 `gan1-` 的 |
| C16 | 卖橄榄 | bhoi7 gan2 nan2 | 卖橄榄 | 叫卖 | 待核实（原叫卖腔调） |
| C17 | 杨桃 | iên5 do5 | 杨桃 | 水果摊 | 汕头 `ion5 do5`；府城 `iên5 do5` |
| C18 | 卖杨桃 | bhoi7 iên5 do5 | 卖杨桃 | 叫卖 | 汕头 `ion5 do5`；府城 `iên5 do5` |

**补三个「卖 X」说法**：卖鱼丸 `bhoi7 he5 uan5`；卖粿条 `bhoi7 guê2 diao5`；卖豆花 `bhoi7 dao7 huê1`。这三样更多是固定摊档，叫卖腔调不如草粿那样有据可查。

**叫卖的语气不是朗读**：潮汕街头叫卖会把尾字拉得很长，音高滑动，像半唱半喊。草粿常喊成 `cao2 guê2——o5`；吆喝里「粿」被拉长变调后，听感有时接近「瓜」，但仍是「粿」这个词，不是另一样东西。收废品的原话是成串的「来卖」，例如「旧铜沤铁来卖」「啤酒樽来卖」「纸枋书册纸来卖」，不是普通话式的「收破烂」。

**关于「卖鱼丸 / 卖粿条 / 卖豆花」**：这三样在潮汕更多是固定摊档或店铺，不一定像草粿那样骑车穿巷叫卖。表中把它们放在对应词条的备注里，写成「卖 X」即可；若游戏需要原汁原味的穿巷吆喝，建议只用草粿、豆花、糖葱薄饼、收废品、磨铰刀这几条有原话依据的。

### D. 营老爷、拜老爷、英歌舞（13 句）

| 编号 | 潮汕话汉字 | 潮拼（本调） | 普通话意思 | 使用场景 | 汕头腔特有？ |
|---|---|---|---|---|---|
| D1 | 老爷 | lao6 ia5 | 神明/老爷 | 庙里、游神 | 否 |
| D2 | 拜老爷 | bai3 lao6 ia5 | 拜神 | 初一十五、庙会 | 否 |
| D3 | 营老爷 | ian5 lao6 ia5 | 游神 | 正月游神 | 否 |
| D4 | 老爷保佑 | lao6 ia5 bo2 iu6 | 老爷保佑 | 祈福 | 否 |
| D5 | 老爷保贺 | lao6 ia5 bo2 ho7 | 老爷保佑 | 日常祈福 | 否；更口语 |
| D6 | 大吉大利 | dai6 gig4 dai6 li6 | 大吉大利 | 拜年、喜庆 | 否；「大」用文读 `dai6`，不是 `dua7` |
| D7 | 新年发财 | sing1 ni5 huad4 cai5 | 新年发财 | 拜年 | 否；发音待母语者复核 |
| D8 | 好意头 | ho2 i3 tao5 | 好兆头 | 喜庆、送礼 | 否 |
| D9 | 平安顺 | pêng5 an1 sung6 | 平安顺利 | 祝福、告别 | 否 |
| D10 | 英歌 | êng1 go1 | 英歌 | 巡游表演 | 否 |
| D11 | 英歌舞 | êng1 go1 bhu2 | 英歌舞 | 巡游表演 | 否 |
| D12 | 兴啊 | hêng1 a1 | 兴啊！（兴旺） | 英歌队、巡游齐喊 | 否；与「顺啊」连喊 |
| D13 | 顺啊 | sung6 a1 | 顺啊！（顺遂） | 英歌队、巡游齐喊 | 否；与「兴啊」连喊 |

**民俗语感**：「老爷」是潮汕对神明的泛称，不是单指某一位神；「营老爷」是游神，「拜老爷」是祭拜。英歌舞和游神队伍常齐喊「兴啊——顺啊——」，羊城晚报 2024 年潮州青龙庙会的报道明确写作「兴啊」「顺啊」，寓意生活兴旺、心意顺遂。日常祝福里「老爷保贺」比「老爷保佑」更口语，`保贺` 是赐福、保佑的意思。

### E. 工夫茶桌上的话（10 句）

| 编号 | 潮汕话汉字 | 潮拼（本调） | 普通话意思 | 使用场景 | 汕头腔特有？ |
|---|---|---|---|---|---|
| E1 | 食茶 | ziah8 dê5 | 喝茶 | 茶桌、待客 | 否 |
| E2 | 烧滚水 | siê1 gun2 zui2 | 烧开水 | 泡茶前 | 汕头 `sio1`；府城 `siê1` |
| E3 | 再冲一泡 | zai3 cong1 zêg8 pao3 | 再冲一泡 | 茶桌 | 否 |
| E4 | 冲茶 | cong1 dê5 | 泡茶 | 茶桌 | 否 |
| E5 | 茶米 | dê5 bhi2 | 茶叶 | 茶桌 | 否 |
| E6 | 茶盘 | dê5 buan5 | 茶盘 | 茶桌 | 否 |
| E7 | 请食茶 | cian2 ziah8 dê5 | 请喝茶 | 待客 | 否 |
| E8 | 食杯茶 | ziah8 buê1 dê5 | 喝杯茶 | 待客 | 否 |
| E9 | 好茶 | ho2 dê5 | 好茶 | 称赞 | 否 |
| E10 | 回甘 | huê5 gam1 | 回甘 | 品茶 | 否 |

**工夫茶语感**：潮汕人说「食茶」，不说「喝茶」；「茶米」是茶叶，「茶盘」是茶船/茶盘。茶艺表演里的「关公巡城」「韩信点兵」是普通话茶艺术语，潮汕日常口语不一定这么说，游戏里可作旁白，不必硬塞进角色对白。

### F. 有趣的潮汕话梗与网络流行语（18 句）

| 编号 | 潮汕话汉字 | 潮拼（本调） | 普通话意思 | 使用场景 | 汕头腔特有？ |
|---|---|---|---|---|---|
| F1 | 我爱你 | ua2 ain3 le2 | 我爱你（直译） | 网络、表白 | 否；更口语说「我惜汝」 |
| F2 | 我惜汝 | ua2 siêh4 le2 | 我爱你、我疼你 | 表白、亲昵 | 否；潮汕更常用「惜」 |
| F3 | 我唔知 | ua2 m6 zai1 | 我不知道 | 日常 | 否 |
| F4 | 你知唔知 | le2 zai1 m6 zai1 | 你知不知道 | 追问 | 否 |
| F5 | 做呢 | zo3 ni5 | 为什么、怎么 | 日常 | 否 |
| F6 | 无变 | bho5 biêng3 | 没办法 | 无奈 | 否 |
| F7 | 浮浮 | pu5 pu5 | 漂浮、心神不宁 | 网络梗、形容 | 待核实（网络「飘了」义） |
| F8 | 目涩 | mag8 siab4 | 困、想睡 | 日常 | 否 |
| F9 | 肚困 | dou2 kun3 | 饿 | 日常 | 否 |
| F10 | 好食 | ho2 ziah8 | 好吃 | 吃饭 | 否 |
| F11 | 好耍 | ho2 sng2 | 好玩 | 玩耍 | 否 |
| F12 | 够力 | gao3 lag8 | 厉害、给力 | 称赞 | 否 |
| F13 | 激心 | gêg4 sim1 | 闹心、生气 | 抱怨 | 否 |
| F14 | 心适 | sim1 sêg4 | 舒服、惬意 | 日常 | 否 |
| F15 | 呾 | dan3 | 说 | 日常 | 否 |
| F16 | 伊人 | i1 nang5 | 他们 | 日常 | 否 |
| F17 | 恁 | nin2 | 你们 | 日常 | 否 |
| F18 | 潮汕话 | dio5 suan1 uê7 | 潮汕话 | 自我介绍 | 汕头 `dio5`；府城 `diê5` |

**「不是潮汕人没听过」的几个点**：

- **食未**：字面「吃了吗」，实际是万能招呼。它保留的是「未」=「还没」的古汉语用法，不是真的追问。
- **胶己人**：网络谐音写法，正字是「家己人」`ga1 gi7 nang5`，意思是「自己人/老乡」。写成「胶己人」像「橡胶自己人」，是潮汕网友故意玩的字面梗。
- **我惜汝**：比直译「我爱你」更地道。`惜` 是疼爱、珍惜；潮汕话里「惜汝」比「爱你」更像日常情话。
- **目涩 / 肚困**：不是「眼睛涩」「肚子困」，而是「困了」「饿了」。这类身体状态词很能体现潮汕话的构词方式。
- **做呢 / 无变 / 激心 / 心适 / 够力**：都是高频情绪词，适合做角色的短反应。`做呢` 是「为什么/怎么」，`无变` 是「没辙」，`激心` 是「气到心里堵」，`心适` 是「舒服、惬意」，`够力` 是「厉害、给力」。
- **浮浮**：字面是「漂浮着」，也可形容心神不宁（如「心肝浮浮喘」）、牙齿松动（「齿浮浮」）。网络上把它当「飘了/得意」的梗，来源和用法不稳定，**待核实**；游戏里建议只用字面义或「心慌」义，避免用错。

## 3. 潮汕话的 8 个声调

### 3.1 八个调类与调值

潮汕话（潮州府城、汕头市区）的调类、调值大致如下。不同调查、不同发音人会有 ±1 度的差异，尤其是第 7 调。

| 调类 | 调号 | 调值（潮州/汕头） | 例字 | 潮拼 |
|---|---|---|---|---|
| 阴平 | 1 | 33 | 東 | dang1 |
| 阴上 | 2 | 53 | 董 | dang2 |
| 阴去 | 3 | 212（也有记 213） | 凍 | dang3 |
| 阴入 | 4 | 32 | 督 | dog4 |
| 阳平 | 5 | 55 | 同 | dang5 |
| 阳上 | 6 | 35 | 動 | dang6 |
| 阳去 | 7 | 21~22 | 洞 | dang7 |
| 阳入 | 8 | 54 | 毒 | dog8 |

要点：

- **入声**是 4 和 8，特征是韵尾 `-b/-d/-g/-h`，声音短促。普通话没有入声，所以「督/毒」「一/食」这类字要特别练。
- **第 7 调**在潮州、汕头市区常记 21~22，听起来低而平/微降；不同人、不同年龄会有差异。
- **第 3 调**有的资料记 213，本文按常见记法写 212；听感是降后回升。
- 调号顺序是「平上去入」，不是「阴阳各四」；引用其他资料时先确认它用的是哪一种排序。

### 3.2 连读变调（本调 → 前字变调）

潮汕话的变调只影响前面的音节，最后一个音节一般保持本调。下面是北部潮汕话的简化规则：

| 本调 | 变调 | 说明 |
|---|---|---|
| 1 | 1（潮州常读 34） | 基本不变；潮州听起来略升 |
| 2 | 6 | 高降变中升 |
| 3 | 2（潮州/揭阳）或 5（汕头/饶平） | 最大的方言差异之一 |
| 4 | 8 | 入声互换 |
| 5 | 7（潮州常读 23） | 高平变低平/低升 |
| 6 | 7 | 中升变低平 |
| 7 | 7 | 低平基本不变 |
| 8 | 4 | 入声互换 |

例子：

- 「食茶」本调 `ziah8 dê5`；前字 8→4，实际听起来接近 `ziah4 dê5`。
- 「好食」本调 `ho2 ziah8`；前字 2→6，实际接近 `ho6 ziah8`。
- 「有闲来坐」本调 `u6 oin5 lai5 zo6`；前字会按 6→7、5→7 等规则连续变调，不能逐字照本调念。

**给游戏的做法**：字幕/词典标本调，配音按自然变调。不要为了「标音一致」让演员逐字念本调，那样一听就不像潮汕话。

## 4. 和普通话差别最大的几个特点

1. **8 个声调 + 密集连读变调。** 普通话 4 个声调，潮汕话 8 个，而且一句话里前字几乎都要变。听起来像「唱歌」，这不是夸张，是声调系统本身造成的。
2. **保留入声和鼻化韵。** 普通话没有 `-b/-d/-g/-h` 这类入声韵尾，也没有潮汕话那种用 `-n` 标记的鼻化元音。比如「食」`ziah8`、「一」`zêg8`、「敢」`gan2`（鼻化）在普通话里都找不到完全对应的韵母。
3. **声母是「三分」而不是「两分」。** 普通话只有送气/不送气（如 b/p），潮汕话还有浊音 `bh/gh`，形成 `b/p/bh`、`g/k/gh` 三组。普通话没有 `bh`、`gh` 这类音，也没有 `ng` 作声母（潮汕话「黄」`ng5` 可以单独成音节）。
4. **词汇和语法很不一样。** 「吃、喝、抽」都可以说「食」；「走」是「行」`gian5`，「跑」才是「走」`zao2`；「眼睛」是「目」`mag8`，「嘴」是「喙」`cui3`，「房子」是「厝」`cu3`。人称用「我/汝/伊」，复数用「阮/恁/伊人」。否定系统有「唔、无、未、勿、袂」等分工，不是普通话的「不/没」二元对立。
5. **文白异读多。** 同一个字读书音和口语音可能差很远，例如「学」文读 `hag8`、白读 `oh8`；「人」文读 `ring5`、白读 `nang5`。游戏台词应优先用口语音，否则会像念课文。
6. **汕头和潮州还有内部差异。** 最典型的是韵母：潮州府城与汕头、揭阳之间常见 `-ie/-oi/-ieu` 对 `-io/-ai/-iao` 的对应（如 潮 `diê5`/`dio5`、烧 `siê1`/`sio1`、杨 `iên5`/`ion5`；具体字分布待核实）；阴去变调潮州多 53、汕头多 55。这些差异不影响互通，但会影响「像不像本地人」。

## 5. 在线工具、词典与开放授权录音

### 5.1 查字音、查词、学拼音

| 工具/网站 | 用途 | 链接 | 授权/备注 |
|---|---|---|---|
| 潮州母语 Mogher | 查字词、听发音、看潮州/汕头/揭阳等方言点差异 | <https://www.mogher.com> | 网站版权，引用需署名；访问偶有不稳定 |
| 潮州音字典 | 《潮州音字典》在线查字音 | <http://www.czyzd.com> | 出版社/网站版权 |
| 维基词典 Wiktionary | 词条释义、部分 Teochew 读音和音频 | <https://zh.wiktionary.org> | CC BY-SA 4.0 |
| Learn Teochew | 音系、拼音、文白异读、地区差异教程 | <https://github.com/learn-teochew/learn-teochew.github.io> | 仓库未标许可证（待核实） |
| 潮语拼音教程 | 潮拼入门、声韵调练习 | <https://kahaani.github.io/gatian/> | 免费网页 |
| Rime 潮州话输入方案 | 潮拼/白话字输入、词库 | <https://github.com/OpenTeochew/rime-teochew> | Apache-2.0 |
| pyPengIm | 汉字→潮拼、口音转换、多音字消歧、G2P | <https://github.com/p1an-lin-jung/teochew-g2p> | BSD-3-Clause |
| teochew-lexicon | 潮州话字表、词表、对话 CSV | <https://github.com/hokkien-writing/teochew-lexicon> | Apache-2.0 |
| 潮州话怎呢呾 | 普通话—潮州话对照句表 | <https://github.com/hokkien-writing/teochew-mandarin> | 仓库未标许可证（待核实） |

**怎么查一个词的音**：先在 Mogher 搜词，能直接听到潮州/汕头等点的读音；查不到时，用《潮州音字典》查单字音，再按词义和连读规则拼；最后用 Wiktionary 或 `teochew-lexicon` 交叉核对。整句不要只靠单字拼，最好请母语者听一遍。

### 5.2 有 CC 协议的潮汕话录音

| 来源 | 内容 | 授权 | 链接 |
|---|---|---|---|
| Wikimedia Commons `Teochew pronunciation` | 62 个音频文件，以单词/短语为主，另有整段维基百科朗读 | CC BY-SA 4.0 | <https://commons.wikimedia.org/wiki/Category:Teochew_pronunciation> |
| Lingua Libre（Q36759，Teochew） | 2076 个音节/词条录音，多人、多轮 | CC BY-SA 4.0 | <https://commons.wikimedia.org/wiki/Category:Lingua_Libre_pronunciation-other_%28Q36759%29> |
| WhatTCSay 3 | 约 80 分钟、9,146 个音节，词典式单词/短语录音 | CC BY-NC 4.0 | <https://zenodo.org/records/11085623> |
| teochew_wild | 12,500 条音频、20 位发音人，覆盖潮州、汕头、澄海、榕江等口音 | CC BY 4.0 | <https://huggingface.co/datasets/panlr/teochew_wild> |
| teochew_gang-gou | 150+ 小时潮州讲古，弱监督/无监督语料 | CC BY 4.0 | <https://huggingface.co/datasets/panlr/teochew_gang-gou> |

具体文件示例：

- 潮汕话：<https://commons.wikimedia.org/wiki/File:Zh-nan-czhu,_dio5_suan1_u%C3%AA7.ogg>（CC BY-SA 4.0，男声，Puning-Chaoyang 混合口音）
- 汕头：<https://commons.wikimedia.org/wiki/File:Zh-nan-czhu,_suan1_tao5.ogg>（CC BY-SA 4.0，同上）
- Lingua Libre 音节：<https://commons.wikimedia.org/wiki/File:LL-Q36759-Austin_Zhang-a1.wav>（CC BY-SA 4.0）

**授权提醒**：

- CC BY-SA 4.0 要求署名，并以相同方式共享；如果游戏直接播放、剪辑或混音这些录音，可能触发 share-alike 义务。商业项目用之前请让法务确认。
- CC BY 4.0 的 `teochew_wild` / `teochew_gang-gou` 更适合商业训练，但它们是 gated 数据集，需要先在 Hugging Face 申请访问，并以数据集条款为准。
- CC BY-NC 的 WhatTCSay 3 和 Zenodo TTS 模型只能用于非商业原型/研究；不要直接塞进商业发行版。
- Commons 和 Lingua Libre 的文件不一定都是纯潮州/汕头音，有的标注了普宁—潮阳混合口音；做角色语音时要先筛发音人。

## 6. 开源潮汕话 TTS 与语音数据集：结论

### 6.1 一句话结论

**有公开可用的潮州话 TTS 权重，但没有「成熟、商用友好、开箱即用」的端到端模型。** 目前最接近的是 Magistry 等人 2025 年发布的潮州话 VITS 模型（CC BY-NC-SA 4.0，非 OSI 开源许可）；数据方面有可商用的 CC BY 4.0 数据集，但需要自己训练。Meta MMS 的 `nan` 模型和台湾闽南语 TTS 都不能直接当潮州话成品用。

### 6.2 各方案对比

| 方案 | 是否潮汕话 | 授权 | 结论/链接 |
|---|---|---|---|
| Meta MMS-TTS `nan` | 标为 Min Nan，实际不保证 | CC BY-NC 4.0 | **不建议当潮州话用**；见下文本段说明 |
| Magistry et al. Teochew TTS | 是，潮州话 VITS | CC BY-NC-SA 4.0 | 目前最直接的潮州话 TTS，可做非商业原型；<https://zenodo.org/records/15706426> |
| WhatTCSay 3 | 潮州话录音数据 | CC BY-NC 4.0 | 论文同款训练数据；<https://zenodo.org/records/11085623> |
| teochew_wild | 潮州话，12.5k 条 | CC BY 4.0 | 可训练商用模型，需申请；<https://huggingface.co/datasets/panlr/teochew_wild> |
| teochew_gang-gou | 潮州讲古，150+ 小时 | CC BY 4.0 | 大规模预训练/声码器训练，需申请；<https://huggingface.co/datasets/panlr/teochew_gang-gou> |
| BigVGAN / HiFiGAN Teochew | 声码器，不是完整 TTS | HiFiGAN、22k BigVGAN 为 Apache-2.0；24k BigVGAN 为 CC BY 4.0 | 可从梅尔频谱重建潮州话音色；<https://huggingface.co/panlr/BigVGAN_24khz_teochew> |
| pyPengIm | 文本前端/G2P | BSD-3-Clause | 汉字→潮拼、口音转换；<https://github.com/p1an-lin-jung/teochew-g2p> |
| 台湾闽南语 TTS/数据 | 台湾闽南语，不是潮汕话 | 各自不同 | 只能做近似/预训练，不能替代潮州话 |

> 授权以各项目官方页面为准；商用前请逐项确认模型权重、训练数据、声码器和输出音频的条款。

### 6.3 Meta MMS 到底覆不覆盖潮州话？

MMS 确实发布了 `facebook/mms-tts-nan`，模型卡写作 "Chinese, Min Nan (nan)"，授权 CC BY-NC 4.0。但 `nan` 是 ISO 639-3 的「闽南语」大代码，覆盖整个闽南语支，不区分潮州话、台湾闽南语、槟城福建话等。

LREC-COLING 2024 的论文 *Experiments on Speech Synthesis for Teochew, Can Taiwanese Help?* 专门检查了这个模型：作者在原始训练数据里只找到「Swatow、Taiwan、Penang」等不一致或错误的元数据，结论是它对应某种 Hokkien，不能用来合成潮州话。因此：

- **有 `nan` 模型 ≠ 有潮州话 TTS。**
- 可以把 `mms-tts-nan` 当作闽南语研究的基线，但不要拿它生成游戏里的潮汕话台词。

### 6.4 台湾闽南语 TTS 能否近似？

可以「听感上近似」，但不能「语言上替代」。两者同属闽南语支，音系有大量相似处，但潮州话的声调、韵母、词汇和台湾闽南语差异很大，只有部分互通。

论文的实验很能说明问题：作者用 WhatTCSay 的潮州话数据，加上台湾教育部《臺灣閩南語常用詞辭典》的台湾闽南语音档，训练 VITS/Coqui TTS。结果并不稳定：

- 第一轮自动选模型时，混合数据模型 MOS 2.90，高于纯潮州话 2.60；
- 第二轮由母语者手动选最佳 checkpoint 后，纯潮州话模型 MOS 3.66，混合模型反而 3.37，真人 4.57；
- 作者结论：台湾数据没有显著帮上忙，混合训练的效果不确定，不能据此认为台湾闽南语可以替代潮州话。

所以，台湾闽南语 TTS 适合做**音色/韵律的参照、预训练或占位**，不适合做最终潮州话配音。

台湾闽南语的公开资源可参考教育部《臺灣閩南語常用詞辭典》（含词条音档）和社区 TTS 试听页；它们不是潮州话，授权和质量要逐项确认：

- <https://sutian.moe.edu.tw/>
- <https://github.com/CreateIntelligens/ai-voice-studio>

### 6.5 给这个游戏的建议

1. **如果只要几十句角色语音**：最稳的是用表中的潮拼做台本，请一位潮州或汕头母语者录 90 句，再由另一位母语者校对。成本可控，效果远好于现有开源 TTS。
2. **如果要做批量/动态 TTS**：用 `pyPengIm` 做汉字→潮拼/音素前端，在 `teochew_wild`（CC BY 4.0）上微调 VITS，再用 BigVGAN 潮州话声码器；不要把 MMS `nan` 或台湾闽南语模型直接接进游戏。
3. **如果只是原型**：可以用 Zenodo 的潮州话 TTS 模型（CC BY-NC-SA 4.0）快速验证，但上线前必须换掉，除非游戏也是非商业且愿意 share-alike。
4. **字幕策略**：游戏里可以同时显示「汉字 + 潮拼 + 普通话」，潮拼标本调；配音按自然变调。这样既方便玩家学，也避免标音和实际听感打架。

## 7. 可直接拼成场景的短对话

**巷口遇见**

> A：食未？`ziah8 bhuê7?`
> B：食未。有闲来食茶。`ziah8 bhuê7. u6 oin5 lai5 ziah8 dê5.`

**妈妈喊孩子回家**

> 阿妹，转来食糜啰！`a1 muên7, deng2 lai5 ziah8 muê5 lo1!`
> 好，来去。`ho2, lai5 ke3.`

**茶桌**

> 来食茶。`lai5 ziah8 dê5.`
> 好茶，会回甘。`ho2 dê5, oi6 huê5 gam1.`

**营老爷 / 英歌**

> 老爷保贺，平安顺！`lao6 ia5 bo2 ho7, pêng5 an1 sung6!`
> 兴啊——顺啊——`hêng1 a1——sung6 a1——`

**街头**

> 豆腐——草粿啊——`dao7 hu7——cao2 guê2 a7——`

## 8. 待核实清单

以下项目建议在写进最终台本前，请潮州/汕头母语者确认，或补查地方志/方言词典：

- 「阿妈」= 母亲的具体地域分布；多数资料显示它指祖母。
- 「好势」`ho2 si3` 在潮汕话中的使用频率和语义范围（闽南常见，潮汕待确认）。
- 「孥仔」的声调：`nou5`、`nou1`、`noun5` 几种记法并存。
- 「阿妹」是否带鼻化：`muê7` 还是 `muên7`。
- 「叮叮糖」在潮汕是否通用，还是受粤语/普通话影响的叫法。
- 橄榄、杨桃的传统叫卖腔调；表中「卖橄榄/卖杨桃」是模拟，不是田野记录。
- 「浮浮」作为网络梗的准确含义和来源。
- 汕头 `ain5`（有闲）、`diao5`（条）等读音的具体分布。
- 「新年发财」的声调和用字；`发` 有 `huad4`/`huag4` 等记法。
- 所有整句的实际连读变调，尤其是「有闲来坐」「老爷保贺」「平安顺」这类多音节祝福语。
- MMS `nan` 模型具体对应哪一种闽南语（论文已指出元数据不一致，但未定论）。

## 9. 参考链接

### 语音、声调、拼音

- Wikipedia, *Peng'im*：<https://en.wikipedia.org/wiki/Peng%27im>
- Wikipedia, *Teochew Min*（声调表、连读变调、方言差异）：<https://en.wikipedia.org/wiki/Teochew_Min>
- Wikipedia 中文，《潮州话》：<https://zh.wikipedia.org/wiki/%E6%BD%AE%E5%B7%9E%E8%AF%9D>
- Learn Teochew, *Pronunciation and orthography*：<https://github.com/learn-teochew/learn-teochew.github.io/blob/master/pages/pronunciation.md>
- 潮语拼音教程：<https://kahaani.github.io/gatian/>

### 词典、词库、工具

- 潮州母语 Mogher：<https://www.mogher.com>
- 潮州音字典：<http://www.czyzd.com>
- 维基词典：<https://zh.wiktionary.org>
- `hokkien-writing/teochew-lexicon`：<https://github.com/hokkien-writing/teochew-lexicon>
- `OpenTeochew/rime-teochew`：<https://github.com/OpenTeochew/rime-teochew>
- `p1an-lin-jung/teochew-g2p`（pyPengIm）：<https://github.com/p1an-lin-jung/teochew-g2p>
- `hokkien-writing/teochew-mandarin`：<https://github.com/hokkien-writing/teochew-mandarin>
- 《潮州音字典》数字化字表：<https://github.com/hokkien-writing/dataset/blob/main/external/dieghv/dieziu.dict.yaml>
- 潮拼/白话字词典 `teochew_dp_en.dict.yaml`：<https://github.com/hokkien-writing/dataset/blob/main/export/rime/rime-teochew/teochew_dp_en.dict.yaml>

### 开放录音与数据集

- Wikimedia Commons, `Category:Teochew pronunciation`：<https://commons.wikimedia.org/wiki/Category:Teochew_pronunciation>
- Wikimedia Commons, `Category:Lingua Libre pronunciation-other (Q36759)`：<https://commons.wikimedia.org/wiki/Category:Lingua_Libre_pronunciation-other_%28Q36759%29>
- 潮汕话示例音频：<https://commons.wikimedia.org/wiki/File:Zh-nan-czhu,_dio5_suan1_u%C3%AA7.ogg>
- 汕头示例音频：<https://commons.wikimedia.org/wiki/File:Zh-nan-czhu,_suan1_tao5.ogg>
- Zenodo, WhatTCSay 3 audio：<https://zenodo.org/records/11085623>
- Hugging Face, `panlr/teochew_wild`：<https://huggingface.co/datasets/panlr/teochew_wild>
- Hugging Face, `panlr/teochew_gang-gou`：<https://huggingface.co/datasets/panlr/teochew_gang-gou>

### TTS、论文、模型

- Meta MMS-TTS `nan`：<https://huggingface.co/facebook/mms-tts-nan>
- Magistry et al., *Experiments on Speech Synthesis for Teochew, Can Taiwanese Help?*：<https://aclanthology.org/2024.lrec-main.598/>
- Zenodo, Teochew TTS models：<https://zenodo.org/records/15706426>
- 论文代码库（访问待核实）：<https://gitlab.huma-num.fr/ertim/teochew-tts>
- Hugging Face, `panlr/BigVGAN_24khz_teochew`：<https://huggingface.co/panlr/BigVGAN_24khz_teochew>
- Hugging Face, `panlr/hifigan_teochew`：<https://huggingface.co/panlr/hifigan_teochew>
- `p1an-lin-jung/AI_for_Teochew`（潮汕话 AI 语音工作汇总）：<https://github.com/p1an-lin-jung/AI_for_Teochew>
- 台湾闽南语参考：教育部《臺灣閩南語常用詞辭典》<https://sutian.moe.edu.tw/>；社区 TTS 试听 <https://github.com/CreateIntelligens/ai-voice-studio>（非潮州话，授权/质量待核实）

### 民俗、叫卖、文化

- 海墘闽语论坛，《潮语吆喝号子、叫卖调收集帖》：<https://www.ispeakmin.com/bbs/thread-3828-1.html>
- 羊城晚报，《今日广东·乡音——豆腐草粿》：<https://culture.ycwb.com/2018-07/27/content_30054444.htm>
- 羊城晚报，《潮州青龙庙会精彩上演》（「兴啊」「顺啊」）：<https://ep.ycwb.com/epaper/ycwb/h5/html5/2024-03/05/content_7_633062.htm>

---

**一句话总结**：这套 90 句可以直接当游戏台本初稿；标音以本调为准，配音请按潮汕话连读变调处理。开源 TTS 里没有「商用友好、开箱即用」的潮州话模型，最稳的路线仍是母语者录音；数据/模型可用 `teochew_wild`、pyPengIm 和 Zenodo 的潮州话 TTS 做原型与训练。


