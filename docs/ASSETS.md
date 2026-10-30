# Assets · 素材来源

Houses, streets, bridges, boats, trees and signs in 潮汕小星球 are modelled in code (`src/world/`); people are built by the
repo's own Blender script (`art/blender/people.py`). Everything below is a shipped media file or a generated model, with
where it came from.

## 1. Sounds — 声音

Everything listed here is also in the machine-readable manifest `public/dev/audio.json` (file, title, where it plays,
source, author, license, kind), which the /dev page reads. All files are mono MP3 (32 kHz, 48–64 kb/s), high-passed,
loudness-normalized to about −20 LUFS; loops are re-cut with an equal-power crossfade at the loop point, and
levels were measured with ffmpeg `volumedetect` (§1d). **Nothing in the game is synthesized**: every
sound is one of these recordings, and code works when any file is missing (that sound is simply silent). Source WAVs are not committed (`art/sound-src/`, ignored); the cut list
is in each table's last column.

### 1a. Chaoshan field recordings (Bilibili, Douyin) and archival records — 潮汕现场录音与老唱片

These come from videos people shared on Bilibili. **None of them declares an open license.** They are used, at the
project owner's request, because nothing comparable exists under an open license (Teochew street calls, yingge drums,
gongfu tea, a grandma singing in Teochew). Before the game is promoted widely, ask the uploaders for permission or
replace the files.

| File | What | Where in the game | Source | Author | License | Cut |
|---|---|---|---|---|---|---|
| `cs/caoguo-a.mp3` | 「豆花——草粿——」叫卖（一） · grass-jelly seller’s call (take 1) | 卖草粿的阿伯沿路叫卖 the caoguo seller’s round | [BV1aa411p7BW](https://www.bilibili.com/video/BV1aa411p7BW) | 伙猴一城一味 | no declared license | 0.35–5.55 s |
| `cs/caoguo-b.mp3` | 「豆花——草粿——」叫卖（二） · grass-jelly seller’s call (take 2) | 同上 same | [BV1aa411p7BW](https://www.bilibili.com/video/BV1aa411p7BW) | 伙猴一城一味 | no declared license | 5.6–10.2 s |
| `cs/douhua-a.mp3` | 「豆花～草粿～」喇叭叫卖（一） · tofu-pudding and grass-jelly loudspeaker call (take 1) | 卖豆花的阿兄（渔村旁的村子） the tofu-pudding seller | [抖音 7619658348031828721](https://www.douyin.com/note/7619658348031828721)（原声：@团子手创作的原声） | 团子手 (sound), 🍓 莓有烦恼 (post) | no declared license | 0.05–1.35 + 2.85–4.25 s |
| `cs/douhua-b.mp3` | 「豆花～草粿～」喇叭叫卖（二） · tofu-pudding and grass-jelly loudspeaker call (take 2) | 卖豆花的阿兄（渔村旁的村子） the tofu-pudding seller | [抖音 7619658348031828721](https://www.douyin.com/note/7619658348031828721)（原声：@团子手创作的原声） | 团子手 (sound), 🍓 莓有烦恼 (post) | no declared license | 2.85–4.25 + 6.15–7.5 s |
| `cs/douhua-c.mp3` | 「豆花～草粿～」喇叭叫卖（三） · tofu-pudding and grass-jelly loudspeaker call (take 3) | 卖豆花的阿兄（渔村旁的村子） the tofu-pudding seller | [抖音 7619658348031828721](https://www.douyin.com/note/7619658348031828721)（原声：@团子手创作的原声） | 团子手 (sound), 🍓 莓有烦恼 (post) | no declared license | 6.15–7.5 + 9.05–10.45 s |
| `cs/douhua-d.mp3` | 「豆花——草粿——」潮汕话街头吆喝 · tofu-pudding call in Teochew | 卖豆花的阿兄 the tofu-pudding seller | [抖音 6960665499290144041](https://www.douyin.com/video/6960665499290144041) | 陈煥通 | no declared license | 0–9 s, loudness-normalized |
| `cs/junk-horn.mp3` | 收旧货的喇叭（普通话） · scrap buyer's loudspeaker (Mandarin) | 收废品的 the junk collector | [抖音 7075179258124963076](https://www.douyin.com/video/7075179258124963076) | 朱哥数码商行 | no declared license | 23.1–31.5 s |
| `cs/dingding.mp3` | 叮叮糖：敲铁片和叫卖 · ding-ding candy: iron plate and call | 村巷里的叮叮糖 the candy man in the lanes | [BV1Ee4y1Z7L4](https://www.bilibili.com/video/BV1Ee4y1Z7L4) | 城子生活 | no declared license | 0–10.5 s |
| `cs/maiya.mp3` | 麦芽糖换旧货 · malt candy for scrap | 后路收旧货的 the scrap man on the back road | [BV1Ae4y1b7eq](https://www.bilibili.com/video/BV1Ae4y1b7eq) | 树妖饮浮生丷 | no declared license | 0–11.5 s |
| `cs/hawker-loop.mp3` | 扩音喇叭里的潮汕话吆喝 · a hawker’s loudspeaker call in Teochew | 老街西头 the west end of the old street | [BV1vJ4m1u7w2](https://www.bilibili.com/video/BV1vJ4m1u7w2) | 爱吃朝天椒的喵酱 | no declared license | 0–14.84 s, loop |
| `cs/drum-hit.mp3` | 英歌大鼓一击 · one stroke of the yingge drum | 打英歌小游戏的鼓点 the band game’s beat | [BV1MC4y1F7eZ](https://www.bilibili.com/video/BV1MC4y1F7eZ) | 普宁水供塘英歌 | no declared license | 8.66–9.28 s |
| `cs/daluogu-loop.mp3` | 潮州大锣鼓《喜乐登楼》 · Chaozhou big gongs and drums | 老爷宫、祠堂落鼓点 temple and hall stations | [BV1zw411o7YL](https://www.bilibili.com/video/BV1zw411o7YL) | 陈优秀记录潮汕 | no declared license | 30–55 s, crossfaded loop |
| `cs/firecracker-loop.mp3` | 营老爷鞭炮 · firecrackers at a 营老爷 | 落鼓点 the parade stations | [BV1pr421s7UR](https://www.bilibili.com/video/BV1pr421s7UR) | JJ_YY__ | no declared license | 20–32 s, crossfaded loop |
| `cs/firecracker-burst.mp3` | 一串鞭炮 · a burst of firecrackers | 游行开始、落鼓点 parade start | [BV1pr421s7UR](https://www.bilibili.com/video/BV1pr421s7UR) | JJ_YY__ | no declared license | 41–44.5 s |
| `cs/tea-a.mp3` | 冲工夫茶（一） · kungfu tea pour (take 1) | 阿嬷的茶桌 granny’s tea table | [BV1ob4y1v7pf](https://www.bilibili.com/video/BV1ob4y1v7pf) | 沐泰山茶空间 | no declared license | 226–236 s |
| `cs/tea-b.mp3` | 冲工夫茶（二） · kungfu tea pour (take 2) | 同上 same | [BV1ob4y1v7pf](https://www.bilibili.com/video/BV1ob4y1v7pf) | 沐泰山茶空间 | no declared license | 99–109 s |
| `cs/grandma-song.mp3` | 潮汕阿嬷唱歌仔给孥仔听 · a Teochew grandma singing to the children | 晚上阿嬷家门口 granny’s door after dark | [BV1Rz4y1P7NM](https://www.bilibili.com/video/BV1Rz4y1P7NM) | 潮奶奶v | no declared license | 0–30 s |
| `cs/opera-loop.mp3` | 潮剧《齐王求将》1965 年丽声唱片 · Teochew opera, 1965 Lisheng record | 戏台 the opera stage | [BV16m421g7Ri](https://www.bilibili.com/video/BV16m421g7Ri) | 银锭观山景（数字化）; 潮安正天香潮剧团 | archival record over 50 years old | p01 160–200 s, crossfaded loop |
| `cs/zheng-loop.mp3` | 郭鹰潮州筝《晓扬州》1956 年 · Chaozhou zheng, Guo Ying, 1956 | 番客楼的收音机 the overseas mansion’s radio | [BV1iT421Q7qq](https://www.bilibili.com/video/BV1iT421Q7qq) | 崧竹斋（数字化）; 郭鹰 | archival record over 50 years old | p01 40–80 s, crossfaded loop |
| `cs/xianshi-loop.mp3` | 潮州弦诗乐《寒鸦戏水》 · Chaozhou string ensemble | 阿嬷的茶桌 granny’s tea table | [BV1qe411A7sr](https://www.bilibili.com/video/BV1qe411A7sr) | 崧竹斋 | no declared license | 52–80 s, crossfaded loop |

The two archival records (1956, 1965) are over 50 years old; under Chinese copyright law the related rights of sound
recordings last 50 years from first publication, so those performances are likely in the public domain in China (the
uploader's digitization is not a new work). This is a note, not legal advice.

### 1b. Openly licensed recordings (Freesound) — 开放授权的真实录音

Everyday sounds: geese, roosters, dogs, woks, frogs, gulls, the harbor, birds of South China (oriental magpie-robin,
bulbul), and a street in Shantou recorded by pcfstnk. CC0 needs no credit; CC BY files are credited here. Nothing on
Freesound is tagged Teochew/Chaozhou except that Shantou street, so the rest are recordings of the same things
elsewhere (the frogs are from Thailand, the fireworks and firecrackers from China).

| File | What | Where in the game | Source | Author | License | Cut |
|---|---|---|---|---|---|---|
| `cs/goose-a.mp3` | 鹅叫（一） · goose honk (1) | 狮头鹅「大头」、阿海家的鹅 the lion-head goose | [740196](https://freesound.org/s/740196/) | el_boss | CC0 1.0 | 0–1.02 s |
| `cs/goose-b.mp3` | 鹅叫（二） · goose honks (2) | 同上 same | [740196](https://freesound.org/s/740196/) | el_boss | CC0 1.0 | 1.06–2.48 s |
| `cs/goose-c.mp3` | 鹅叫（三） · goose honk (3) | 同上 same | [805297](https://freesound.org/s/805297/) | jahjahjahjah | CC0 1.0 | whole |
| `cs/pound.mp3` | 捶肉 · meat pounded on a block | 阿炎家牛肉丸店 Ayan’s beef-ball shop | [871872](https://freesound.org/s/871872/) | HülyeHangok | CC0 1.0 | 5–14 s |
| `cs/wok.mp3` | 猛火炒菜 · wok on a full flame | 各家厨房（傍晚） kitchens at dusk | [194636](https://freesound.org/s/194636/) | martian | CC0 1.0 | 2–9 s |
| `cs/chop.mp3` | 砧板切菜 · chopping on a board | 各家厨房 kitchens | [533241](https://freesound.org/s/533241/) | tosha73 | CC BY 4.0 | 18–28 s |
| `cs/frog.mp3` | 蛙鸣（一阵） · frogs (a burst) | 河边、田里（夜） river and fields at night | [447540](https://freesound.org/s/447540/) | felix.blume | CC0 1.0 | 41–44.5 s |
| `cs/frogs-loop.mp3` | 夜里的蛙和蟾蜍（泰国录音） · toads and frogs at night (Thailand) | 田洋（夜） the fields at night | [447540](https://freesound.org/s/447540/) | felix.blume | CC0 1.0 | 60–84 s, loop |
| `cs/dog-a.mp3` | 小狗叫 · small dog barking | 村里、阿嬷家的狗 village dogs | [242414](https://freesound.org/s/242414/) | noctaro | CC BY 4.0 | whole |
| `cs/dog-b.mp3` | 远处狗叫 · distant dog bark | 村里 villages | [485961](https://freesound.org/s/485961/) | SpaceJoe | CC0 1.0 | 0.3–1.07 s |
| `cs/rooster.mp3` | 公鸡打鸣 · rooster crowing | 各村（上午为主） villages, mornings | [435508](https://freesound.org/s/435508/) | BenjaminNelan | CC0 1.0 | whole |
| `cs/chickens-loop.mp3` | 鸡群咕咕 · hens clucking | 各村巷 village lanes | [810242](https://freesound.org/s/810242/) | SethAuldsAudio | CC0 1.0 | 0–20 s, loop |
| `cs/kids-laugh.mp3` | 一群孩子笑 · a group of children laughing | 村里 villages | [416703](https://freesound.org/s/416703/) | FunWithSound | CC0 1.0 | whole |
| `cs/giggle.mp3` | 孩子咯咯笑 · a child giggling | 找到伙伴时 finding a friend | [203230](https://freesound.org/s/203230/) | RaspberryTickle | CC0 1.0 | 0–1.5 s |
| `cs/clack.mp3` | 木槌对击 · two wooden sticks struck together | 打英歌小游戏 the band game | [367051](https://freesound.org/s/367051/) | TheBuilder15 | CC0 1.0 | 0.035–0.415 s |
| `cs/firework.mp3` | 烟花（中国） · heavy fireworks in China | 夜里放烟花 the night fireworks | [845969](https://freesound.org/s/845969/) | erosax | CC0 1.0 | 0–8 s |
| `cs/firecrackers-far.mp3` | 远处的春节鞭炮（北京） · Spring Festival firecrackers, far off (Beijing) | 游行开始后远处的村子 far villages once the parade is on | [381868](https://freesound.org/s/381868/) | Lenguaverde | CC0 1.0 | 20–44 s, loop |
| `cs/temple-bell.mp3` | 寺庙钟声 · temple bell | 老爷宫（游行前） the temple before the parade | [668647](https://freesound.org/s/668647/) | tec_studio | CC0 1.0 | whole |
| `cs/muyu-knocks.mp3` | 木鱼 · wooden fish knocks | 老爷宫 the temple hall | [607215](https://freesound.org/s/607215/) | jonopodmore | CC0 1.0 | one knock repeated every 0.78 s (16 knocks) |
| `cs/street-loop.mp3` | 汕头街头（实地录音） · a street in Shantou (field recording) | 老街 the old market street | [210148](https://freesound.org/s/210148/) | pcfstnk | CC0 1.0 | 0–22 s, loop |
| `cs/market-loop.mp3` | 春节夜市人声 · Chinese New Year night market crowd | 老街东段 the east of the old street | [66599](https://freesound.org/s/66599/) | GaryBard | CC BY 4.0 | 120–146 s, loop |
| `cs/harbor-loop.mp3` | 港口环境 · harbor ambience | 渔港 the harbor | [254130](https://freesound.org/s/254130/) | clif_creates | CC0 1.0 | 0–22 s, loop |
| `cs/waves-loop.mp3` | 海浪拍岸 · waves lapping the shore | 海湾岸边 the bay shore | [612963](https://freesound.org/s/612963/) | sandralaughs | CC0 1.0 | 4–28 s, loop |
| `cs/engine-loop.mp3` | 渔船柴油机 · diesel fishing boat idling | 码头 the quay | [451458](https://freesound.org/s/451458/) | kyles | CC0 1.0 | 6–20 s, loop |
| `cs/gull-a.mp3` | 黑尾鸥 · black-tailed gull | 渔港上空 over the harbor | [736426](https://freesound.org/s/736426/) | shengjung425 | CC0 1.0 | 15.4–17.7 s |
| `cs/gull-b.mp3` | 海鸥一声 · a single gull call | 同上 same | [263786](https://freesound.org/s/263786/) | steaq | CC0 1.0 | whole |
| `cs/birds-loop.mp3` | 鹊鸲（四喜鸟） · oriental magpie-robin | 田洋、果园（白天） fields and orchards by day | [476338](https://freesound.org/s/476338/) | alexanderweidner | CC0 1.0 | 0–18 s, loop |
| `cs/bulbul-loop.mp3` | 鹎鸟 · bulbul | 同上 same | [608309](https://freesound.org/s/608309/) | electronut | CC BY 3.0 | 0.5–13 s, loop |
| `bicycle-bell-cc0.mp3` | 自行车铃 · bicycle bell | 路上 the roads | [188032](https://freesound.org/people/AntumDeluge/sounds/188032/) | AntumDeluge | CC0 1.0 | whole |
| `cs/mahjong-loop.mp3` | 麻将（浙江上虞乡下的周日下午） · Sunday-afternoon mahjong in a village near Shangyu, Zhejiang | 一半村子的前厅（下午） front rooms in every other village, afternoons | [156668](https://freesound.org/s/156668/) | RTB45 | CC BY 4.0 | 60–100 s, crossfaded loop |
| `cs/liondance-loop.mp3` | 舞狮锣鼓（香港） · lion-dance drums and gongs (Hong Kong) | 远处村子（节日开始后） far villages once the festival is on | [792545](https://freesound.org/s/792545/) | Jor92 | CC0 1.0 | 20–60 s, crossfaded loop |
| `cs/breeze-loop.mp3` | 微风 · a gentle breeze | 茶山 the tea hill | [181250](https://freesound.org/s/181250/) | mario1298 | CC0 1.0 | 30–70 s, crossfaded loop |
| `cs/firecracker-close.mp3` | 近处的一串鞭炮 · a close string of firecrackers | 游行各站、放鞭炮的时候 the parade stations | [867807](https://freesound.org/s/867807/) | CAT-FOX_ALEX | CC0 1.0 | whole, faded |
| `cs/scooter.mp3` | 摩托车经过 · a scooter going by | 村道 the cement roads | [509522](https://freesound.org/s/509522/) | nickpursehouse | CC0 1.0 | whole |
| `cs/step-1.mp3 … step-8.mp3` | 拖鞋踩水泥地（八步） · plastic slippers on concrete (eight single steps) | 玩家的脚步 the player's footsteps | [851644](https://freesound.org/s/851644/) | MattSum03 | CC0 1.0 | 0.3 s each at 0.6, 3.0, 5.6, 18.4, 26.1, 33.3, 36.4, 48.3 s |
| `cs/splash-1.mp3 … splash-3.mp3` | 浅水里走路（三步） · footsteps in shallow water (three steps) | 玩家踩水的脚步 the player's steps in water | [861369](https://freesound.org/s/861369/) | ChristopherJngs | CC0 1.0 | 0.36–0.4 s at 0.70, 1.22, 1.79 s of the HQ preview |
| `cs/ui-tap.mp3` | 轻敲木桌 · a soft knock on a wooden table | 按钮、翻页（音高随动作变化） buttons and pages | [704935](https://freesound.org/s/704935/) | AidanSounds | CC0 1.0 | 0.16 s at 0.84 s of the HQ preview |
| `cs/yingge-loop.mp3` | 英歌锣鼓 · yingge drums and gongs, 48 beats at 0.52 s (a Puning troupe performing in Zhongshan, 2024-10-01) | 祠堂练鼓、营老爷落鼓点 hall practice, parade stations | [File:北门英歌舞 Yingge Dance in Zhongshan.webm](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E9%97%A8%E8%8B%B1%E6%AD%8C%E8%88%9E_Yingge_Dance_in_Zhongshan.webm) | 水餃喵 (Wikimedia Commons, own work) | CC BY-SA 4.0 | audio of 10.0–34.96 s, high-passed at 140 Hz, 0.25 s crossfade loop; replaces the earlier Bilibili yingge loop |
| `cs/yingge-chant.mp3` | 英歌队旁观众齐喊「哈蟹～」 · a crowd chanting along with the yingge troupe | 游行英歌站（不定时） parade yingge stations, now and then | [抖音 7585960650201107771](https://www.douyin.com/video/7585960650201107771) | 潮汕家乡事 | no declared license | 12.5 s from 0.5 s, −20 LUFS |

### 1c. Teochew words spoken by native speakers (Lingua Libre) — 潮州话词语原声

Lingua Libre (Wikimedia) has about 2,000 openly licensed Teochew recordings (Wikidata Q36759, Commons category
"Lingua Libre pronunciation-other (Q36759)"), mostly syllables and single words. The game plays the ones that match a
word chip or a tasted handbook food card when you tap it (`src/audio/words.ts`); words with no real recording stay
silent. No recording exists there yet for most of the story's phrases (食茶, 好食, 多谢, 英歌, 营老爷…).

| File | What | Where in the game | Source | Author | License | Cut |
|---|---|---|---|---|---|---|
| `words/oyster.mp3` | 蚝烙 o5 luah4 · oyster omelette | 对话词卡、手帖美食卡 dialogue chip, handbook card | [File:LL-Q36759-Youvalentine-o5(7)_luah4_](https://commons.wikimedia.org/wiki/File:LL-Q36759-Youvalentine-o5(7)_luah4_%E8%A0%94%E7%83%99_-omelette_aux_hu%C3%AEtres-.wav) | Youvalentine (Lingua Libre) | CC0 1.0 | silence trimmed |
| `words/nougian.mp3` | 孥囝（孥仔）nou5 gian2 · kids | 对话词卡 dialogue chip | [File:LL-Q36759-Kbseah-%E5%AD%A5%E5%9B%9D](https://commons.wikimedia.org/wiki/File:LL-Q36759-Kbseah-%E5%AD%A5%E5%9B%9D.wav) | Kbseah (Lingua Libre) | CC BY-SA 4.0 | silence trimmed |
| `words/beefball.mp3` | 牛肉丸 gu5 bhah4 in5 · beef balls | 手帖美食卡 handbook card | [File:LL-Q36759-Youvalentine-ghu5(7)_bhah](https://commons.wikimedia.org/wiki/File:LL-Q36759-Youvalentine-ghu5(7)_bhah4(8)_in5_%E8%AE%AD,_ghu5(7)_nek8(4)_in5_%E6%96%87_%E7%89%9B%E8%82%89%E4%B8%B8_-boulette_de_b%C5%93uf-.wav) | Youvalentine (Lingua Libre) | CC0 1.0 | silence trimmed |
| `words/goose.mp3` | 卤鹅 lou2 gho5 · braised goose | 手帖美食卡 handbook card | [File:LL-Q36759-Youvalentine-lou2(6)_gho5](https://commons.wikimedia.org/wiki/File:LL-Q36759-Youvalentine-lou2(6)_gho5_%E6%BB%B7%E9%B5%9D_-oie_brais%C3%A9e_(%C3%A0_la_sauce_soja)-.wav) | Youvalentine (Lingua Libre) | CC0 1.0 | silence trimmed |
| `words/hongtaoguo.mp3` | 红桃粿 ang5 to5 gue2 · red peach kueh | 手帖美食卡 handbook card | [File:LL-Q36759-Youvalentine-ang5(7)_to5(](https://commons.wikimedia.org/wiki/File:LL-Q36759-Youvalentine-ang5(7)_to5(7)_gue2_%E7%B4%85%E6%A1%83%E7%B2%BF_-g%C3%A2teau_%27p%C3%AAche_rouge%27-.wav) | Youvalentine (Lingua Libre) | CC0 1.0 | silence trimmed |
| `words/shuquguo.mp3` | 鼠壳粿 cheu2 kak4 gue2 · cudweed kueh | 手帖美食卡 handbook card | [File:LL-Q36759-Youvalentine-cheu2(6)_kak](https://commons.wikimedia.org/wiki/File:LL-Q36759-Youvalentine-cheu2(6)_kak4(8)_gue2_%E9%BC%A0%E6%AE%BC%E7%B2%BF,_%E9%BC%A0%E6%9B%B2%E7%B2%BF_-g%C3%A2teau_%27oreille_de_souris%27_(g%C3%A2teau_sal%C3%A9_%C3%A0_base_de_l%C3%A9gumes_appel%C3%A9s_gnaphales)-.wav) | Youvalentine (Lingua Libre) | CC0 1.0 | silence trimmed |
| `words/tianguo.mp3` | 甜粿 diam5 gue2 · sweet rice cake | 手帖美食卡 handbook card | [File:LL-Q36759-Youvalentine-diam5(7)_gue](https://commons.wikimedia.org/wiki/File:LL-Q36759-Youvalentine-diam5(7)_gue2_%E7%94%9C%E7%B2%BF_-type_de_g%C3%A2teau_de_teochew-.wav) | Youvalentine (Lingua Libre) | CC0 1.0 | silence trimmed |
| `words/guotiao.mp3` | 潮州粿条 dio5 jiu1 gue2 diao5 · Teochew kway teow | 手帖美食卡（粿条） handbook card | [File:LL-Q36759-Youvalentine-dio5(7)_jiu1](https://commons.wikimedia.org/wiki/File:LL-Q36759-Youvalentine-dio5(7)_jiu1_gue2(6)_diao5_%E6%BD%AE%E5%B7%9E%E7%B2%BF%E6%A2%9D_-soupe_de_nouilles_ou_de_p%C3%A2tes_de_riz_de_Teochew-.wav) | Youvalentine (Lingua Libre) | CC0 1.0 | silence trimmed |
| `words/gongfucha.mp3` | 工夫茶 gang1 hu1 de5 · kungfu tea | 词卡（如有） chip, when shown | [File:LL-Q36759-Youvalentine-gang1_hu1_de](https://commons.wikimedia.org/wiki/File:LL-Q36759-Youvalentine-gang1_hu1_de5_%E5%B7%A5%E5%A4%AB%E8%8C%B6_-th%C3%A9_Gong_Fu,_Gong_Fu_Cha_(type_de_pr%C3%A9paration_du_th%C3%A9)-.wav) | Youvalentine (Lingua Libre) | CC0 1.0 | silence trimmed |
| `words/dengrai.mp3` | 转来 deung2 lai5 · come back home | 词卡（如有） chip, when shown | [File:LL-Q36759-Youvalentine-deung2_lai5_](https://commons.wikimedia.org/wiki/File:LL-Q36759-Youvalentine-deung2_lai5_%E8%BD%89%E4%BE%86_-revenir-.wav) | Youvalentine (Lingua Libre) | CC0 1.0 | silence trimmed |
| `words/chaoshanhua.mp3` | 潮汕话 dio5 suan1 uê7 · the Teochew language | 对话词卡 dialogue chip | [File:Zh-nan-czhu,_dio5_suan1_uê7.ogg](https://commons.wikimedia.org/wiki/File:Zh-nan-czhu,_dio5_suan1_u%C3%AA7.ogg) | Austin Zhang (Wikipedia pronunciation sample) | CC BY-SA 4.0 | silence trimmed |
| `words/duoxie.mp3` | 多谢（念作「㩼谢」zoi7 sia7）· thank you | 对话词卡 dialogue chip | [File:Zh-nan-czhu,_zoi7_sia7.ogg](https://commons.wikimedia.org/wiki/File:Zh-nan-czhu,_zoi7_sia7.ogg) | Austin Zhang (Wikipedia pronunciation sample) | CC BY-SA 4.0 | loudness-normalized (found by a Codex search, 2026-10-30) |
| `words/ziahbhue.mp3` | 食未（念作「食饱未」ziah8 ba2 bhuê7）· have you eaten? | 对话词卡 dialogue chip | [File:Zh-nan-czhu,_ziah8_ba2_bhuê7.ogg](https://commons.wikimedia.org/wiki/File:Zh-nan-czhu,_ziah8_ba2_bhu%C3%AA7.ogg) | Austin Zhang (Wikipedia pronunciation sample) | CC BY-SA 4.0 | loudness-normalized (found by a Codex search, 2026-10-30) |

### 1d. Silent on purpose, and loudness — 不再合成的声音与响度

The game used to synthesize some sounds with WebAudio (music-box melodies, a formant "voice" singing street calls and
dialogue babble, UI clicks, jump/land thumps, splashes, a procedural sea and wind, cricket and cicada beds, a radio
"story", the gang theme, and stand-ins for cues such as coins, a train horn or a factory bell). They sounded odd and
were all removed (2026-10-29): a sound plays only if a recording above exists, otherwise it is silent. UI clicks and steps in water came back as recordings on 2026-10-30. Silent now:
jump, landing, dialogue voices, the shouted "—ah—!", the popcorn, melon,
bicycle-vendor and "come home for supper" calls (their speech bubbles remain), coins, pops, card slaps, the level-crossing
and train sounds, the factory bell, the arcade cabinet, skipping rope, ping-pong, the procedural sea and wind, crickets
and cicadas (the recorded waves, breeze, birds and frogs stay).

Footsteps are the real slipper clips (`cs/step-1…8.mp3`) with `gain 0.125` (was 0.35, −9 dB), plus a light random level,
pitch (±6 %) and side per step; they sit under the ambience. The drum stroke (−5 dB) and the second grass-jelly call
(−2.5 dB) were also turned down.

Research behind the choices: `docs/research/sounds.md` (dsh/DeepSeek search, 2026-10-28) and the Freesound / Commons
searches for v2 (2026-10-28); third round searched by a Claude Haiku helper (2026-10-29: Freesound, Commons, archive.org). Nothing usable was found for 潮州大锣鼓, 潮剧 or Teochew street calls under an open license; the yingge loop is now an openly licensed Commons recording (Commons search by Teochew/Chaozhou/yingge keywords, 2026-10-29).

## 2. Music — 背景音乐

| File | What | Source | License |
|---|---|---|---|
| `public/audio/guzheng-roaming.mp3` | background track 漫游 · 古筝 (guzheng, xiao, wooden percussion; 119 s, played once then rests) | `lib-guzheng-travel` from the author's own Shape of the World library (music.shapeof.world), generated with Google Lyria 3; loudness-normalized to −18 LUFS, fades, 112 kb/s. Master SHA-256 `dbf830a028dfc7150cf8b240f3ecef299150b5822ce5b4bd39801e44f6cb79e5` | Shape Audio Permission 1.0, rights profile `lyria-commercial-2026-09` (commercial use, modification and redistribution allowed; https://music.shapeof.world/audio-license.txt) |
| `public/audio/bicycle-bell-cc0.mp3` | bicycle bell one-shot | “bell” by AntumDeluge, freesound.org/people/AntumDeluge/sounds/188032/ | CC0 1.0 |

## 3. Generated 3D props (public/models/hy/) — 混元 3D 生成的物件

Pipeline (`art/hy3d/README.md`): a concept image drawn with the Codex CLI's image tool (`art/concepts/<name>.webp`) →
local **Hunyuan3D-2mini** shape generation on the author's laptop (Apple M1 Pro, MPS) → `art/hy3d/process.py`
(silhouette fit to the concept view, projected colors, flat palette, quadric decimation to ~4k triangles, normalized
GLB). No Hunyuan texture model was used.

Models: goose (狮头鹅), stonelion, redboat (红头船), censer, sedan (神轿), ridgedragon, fishboat, drum, tricycle,
luoose (hanging braised geese), lantern — whichever exist in `public/models/hy/`; missing ones fall back to the
procedural versions in code.

Hunyuan3D-2 is released under the Tencent Hunyuan 3D 2.0 Community License (not applicable in the EU, UK and South
Korea); outputs may be used, see `THIRD_PARTY_NOTICES.md`.

## 4. Images — 图片

| Files | What | Source |
|---|---|---|
| `public/cards/*.webp` | 16 food cards and 16 thing cards (物件, including the 下山虎 and 四点金 houses) in the collection book | drawn with the Codex CLI image tool (OpenAI gpt-image) from prompts written for this game, 2026-10-28 (things: 2026-10-29; the two houses 2026-10-30); originals in `art/cards/` |
| `public/textures/world-atlas.webp` | the world atlas: leaf cards (banana leaf, cane top, banyan and longan clumps, bamboo spray, kapok branch, 三角梅, grass) and building decals (嵌瓷 ridge and gable, 檐下彩画, 金漆木雕, stone and round grille windows, red door, wooden shutters, shop interior, 花砖 floor) | painted with the Codex CLI image tool (OpenAI gpt-image) from `art/textures/PROMPT.md`, 2026-10-29; originals `art/textures/*.webp`, packed by `scripts/build-atlas.mjs` |
| `art/concepts/*.webp` | concept art for the 3D props | same tool |
| `public/og.jpg` | link preview | in-game screenshot |
| `public/favicon.svg` | icon | drawn for this game |

Signs, couplets (traditional couplet lines), plaques and the letter card are drawn at runtime with the system's fonts.

## 5. People — 人物模型

`public/models/hero-player.bin.gz` is now a local generation (2026-10-29): a boy in a teal padded jacket, recolored by
outfit data. The author's earlier Tripo3D player (a paid generation from 暑假最后一天, `art/tripo/player/`) is kept in
the repo but not shipped.

The six yingge kids (ahong, ahao, ayan, ahai, ajuan, arui), the player, seven grown-ups (granny, grandpa, mom, caoguo,
beefman, uncleA, uncleB) and thirteen townsfolk (noodleman, captain, douhua, fanke, gooseaunt, guoaunt, nana, oliveaunt,
oyster, pijiao, tangcong, teafarmer, actor) are local generations, 2026-10-28/29:

| Files | What | Source |
|---|---|---|
| `art/heroes/<id>/concept.webp` | front A-pose character sheet | Codex CLI image tool (OpenAI gpt-image), prompts written for this game |
| `art/heroes/<id>/shape.glb` | the shape, decimated to 40k faces for git (`art/blender/shrink.py`) | Hunyuan3D-2mini on the author's laptop (MPS), from the concept; raw output stays out of git |
| `art/heroes/<id>/hero.json` | joints, skull, eyes (measured by `hero.py --auto`) and the color rules | this repo |
| `public/models/hero-<id>.bin.gz` | ~7.4–8.5k triangles, rigged, colored by slot | `blender -b --factory-startup -P art/blender/hero.py -- --hero <id>` |

Everyone else still uses the modelled Blender bodies (`public/models/people.bin.gz`). Hunyuan3D-2 license: see
`THIRD_PARTY_NOTICES.md`. The concepts are also shown on the dev page (`public/dev/people/<id>.webp`).

### Market cast and village dog

The concept images in `art/heroes/marketveg/`, `marketfish/`, `marketbutcher/`,
`marketgranny/`, `marketmom/` and `marketdog/` were generated with Codex image generation on
2026-10-30. They depict, respectively, a vegetable seller with a sun hat and sleeve covers, a
fishmonger in a rubber apron and boots, a butcher in a white vest, a shopper with a bamboo basket,
a mother with a red shopping basket, and a yellow village dog. The images are also copied to `public/dev/people/<id>.webp` and listed in `public/dev/models.json`.
The five market people use local Hunyuan3D-2mini shapes (`shape.glb`, 30 steps, octree 192),
`hero.json` and `public/models/hero-<id>{,-lo}.bin.gz`; low models target 2,100 triangles before basket removal.
Their generated baskets are removed after export with `scripts/market-baskets.py`; rigid hand-held basket geometry is added in code. The dog shape is
`art/heroes/marketdog/shape.glb`; `art/hy3d/process.py` colors and reduces it to 2,500 faces,
and `art/blender/dog.py` binds it to the quadruped skeleton in `public/models/dog.glb`.
The generated dog is optional: the original procedural dog is used if the file cannot load.
