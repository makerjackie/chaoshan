import { FOODS, FOOD_FROM, FRIENDS, NPC_PLACEMENTS, type DistrictId, type FoodId, type NpcId } from './data';
import { getLanguage } from '../i18n';

/** The collection book (收藏夹): 美食 (the 16 foods), 物件 (16 Chaoshan things hidden around the planet, two of them the old house types)
 * and 徽章. Data and copy only; the world pickups live in `src/collect.ts`, the book in `src/ui.ts`.
 * Memory texts are kept plain on purpose: only things that are true of Chaoshan life. */

export interface Bi { zh: string; en: string }
export const pick = (text: Bi): string => text[getLanguage()];

export const THING_IDS = [
  'gongfucha', 'guoyin', 'yinggechui', 'qiaopi', 'hongtouchuan', 'qianci', 'chaoxiu',
  'muji', 'ganlanhe', 'tengyi', 'yufanlan', 'xiju', 'caifuweng', 'duchuanpiao', 'xiashanhu', 'sidianjin',
] as const;
export type ThingId = typeof THING_IDS[number];

export interface ThingDef {
  id: ThingId;
  district: DistrictId;
  /** Where the marker is meant to lie (the nearest free ground is used). */
  lat: number;
  lon: number;
  name: Bi;
  hint: Bi;
  memory: Bi;
}

export const THINGS: readonly ThingDef[] = [
  { id: 'gongfucha', district: 'laocuo', lat: 3.4, lon: -8.2,
    name: { zh: '工夫茶杯', en: 'Gongfu tea cup' },
    hint: { zh: '阿嬷家前院，茶桌旁边', en: 'Grandma’s front yard, beside the tea table' },
    memory: { zh: '阿嬷的茶杯小得像核桃壳，一杯只有两三口。\n客人一进门，先冲茶，再说话。', en: 'Grandma’s cups are no bigger than walnut shells: two or three sips each.\nWhen a guest comes in, the tea is made first and the talking comes after.' } },
  { id: 'guoyin', district: 'laocuo', lat: 9.5, lon: 5.5,
    name: { zh: '粿印', en: 'Kueh mould' },
    hint: { zh: '老厝的灶间和院子边', en: 'By the kitchen and yard of the old house' },
    memory: { zh: '木头刻的粿印，往粿团上一压，就压出一只桃子。\n过年前，灶台边总摆着一排。', en: 'A carved wooden mould: press it on the dough and out comes a peach.\nBefore New Year a row of them waits by the stove.' } },
  { id: 'yinggechui', district: 'citang', lat: 20.8, lon: 3.6,
    name: { zh: '英歌槌', en: 'Yingge sticks' },
    hint: { zh: '祠堂前的空地', en: 'The forecourt of the ancestral hall' },
    memory: { zh: '英歌舞的人双手各握一根短木槌，边跳边敲，脸上画着花脸。\n一队人走过，地都跟着响。', en: 'Yingge dancers hold a short stick in each hand and strike as they step, faces painted bright.\nWhen the troupe passes, the ground rumbles.' } },
  { id: 'qiaopi', district: 'qilou', lat: 2.2, lon: 68.4,
    name: { zh: '侨批', en: 'Qiaopi letter' },
    hint: { zh: '骑楼街，旧批局门口', en: 'Arcade street, outside the old letter office' },
    memory: { zh: '出洋的人把信和钱一起托人带回家，这样的信叫侨批。\n家里收到了，还要写一封回批寄回去。', en: 'People abroad sent a letter and money home together; such a letter is a qiaopi.\nThe family wrote a reply, a huipi, to send back.' } },
  { id: 'hongtouchuan', district: 'harbor', lat: -25.4, lon: 157.2,
    name: { zh: '红头船模型', en: 'Red-headed junk model' },
    hint: { zh: '渔港的码头边', en: 'On the harbor quay' },
    memory: { zh: '潮汕的老船，船头漆成红色，画着一对大眼睛。\n从前出海下南洋，坐的就是这样的船。', en: 'The old Chaoshan boats had red-painted bows with a pair of big eyes.\nPeople sailed south to Nanyang in boats like this.' } },
  { id: 'qianci', district: 'temple', lat: 5.6, lon: -60.5,
    name: { zh: '嵌瓷碎片', en: 'Mosaic shard' },
    hint: { zh: '老爷宫的院子里', en: 'In the temple courtyard' },
    memory: { zh: '屋脊上的花鸟是嵌瓷，一片一片碎瓷嵌出来的。\n抬头看是一幅画，凑近看是满手碎片。', en: 'The birds and flowers on the ridge are mosaic work, set piece by piece from broken porcelain.\nFrom below it is a painting; up close it is a handful of shards.' } },
  { id: 'chaoxiu', district: 'paifang', lat: 30, lon: 81.5,
    name: { zh: '潮绣香包', en: 'Embroidered sachet' },
    hint: { zh: '牌坊街，石牌坊下', en: 'Archway street, under a stone archway' },
    memory: { zh: '潮绣常用金线银线，针脚垫得高高的，花是鼓起来的。\n一个小香包，也要绣上好几天。', en: 'Teochew embroidery often uses gold and silver thread, with the stitches padded so the flowers stand up.\nEven a small sachet takes days.' } },
  { id: 'muji', district: 'village', lat: -0.5, lon: -166.5,
    name: { zh: '木屐', en: 'Wooden clogs' },
    hint: { zh: '村巷里，门口边', en: 'In the village lane, by a doorway' },
    memory: { zh: '下过雨的巷子里，木屐走起来“嗒、嗒”响。\n木头被脚磨得光光滑滑。', en: 'In a lane after rain, clogs go clack, clack.\nThe wood is worn smooth by feet.' } },
  { id: 'ganlanhe', district: 'pagoda', lat: 47.5, lon: 112.5,
    name: { zh: '橄榄核雕', en: 'Olive-stone carving' },
    hint: { zh: '塔脚下', en: 'At the foot of the pagoda' },
    memory: { zh: '橄榄吃完了，核还能雕成一只小船，一串小珠。\n捧在手心里，比指甲盖大不了多少。', en: 'After the olive is eaten, its stone can be carved into a tiny boat or a string of beads.\nIt sits in your palm, hardly bigger than a fingernail.' } },
  { id: 'tengyi', district: 'temple', lat: 7.2, lon: -49.2,
    name: { zh: '老藤椅', en: 'Old rattan chair' },
    hint: { zh: '大榕树下', en: 'Under the big banyan' },
    memory: { zh: '榕树下的老藤椅，一坐就“吱呀”一声。\n阿伯们在这里泡茶、聊天，一坐就是一下午。', en: 'The old rattan chair under the banyan creaks as soon as you sit.\nThe old men brew tea and chat here all afternoon.' } },
  { id: 'yufanlan', district: 'harbor', lat: -19.5, lon: 154.5,
    name: { zh: '鱼饭竹筐', en: 'Fish-rice basket' },
    hint: { zh: '渔港，靠近渔船', en: 'The harbor, near the fishing boats' },
    memory: { zh: '鱼饭是把新鲜的鱼用盐水煮熟，放凉了再吃。\n渔家用竹筐装着，挑到岸上卖。', en: 'Yufan is fresh fish boiled in brine and eaten cold.\nFishing families carried it ashore in bamboo baskets.' } },
  { id: 'xiju', district: 'temple', lat: 12.2, lon: -64.5,
    name: { zh: '潮剧戏帽', en: 'Opera hat' },
    hint: { zh: '老爷宫戏台旁', en: 'Beside the temple’s opera stage' },
    memory: { zh: '潮剧的帽子有长长的翅，戴上去就换了一个人。\n戏台前总有阿嬷搬着小凳子来占位子。', en: 'Teochew opera hats have long wings; put one on and you become someone else.\nGrandmas come early with little stools to claim a spot before the stage.' } },
  { id: 'caifuweng', district: 'village', lat: -5.5, lon: -176.5,
    name: { zh: '菜脯瓮', en: 'Radish jar' },
    hint: { zh: '村里人家的墙边', en: 'By a wall in the village' },
    memory: { zh: '萝卜加盐腌过，晒干，装进瓮里放上几年，就是老菜脯。\n煎蛋、煮粥，都要放一点。', en: 'Radish is salted, dried, and kept in a jar for years: that is old caipu.\nIt goes into omelettes and congee.' } },
  { id: 'duchuanpiao', district: 'hanjiang', lat: -34.5, lon: 13,
    name: { zh: '渡船票', en: 'Ferry ticket' },
    hint: { zh: '韩江边', en: 'On the bank of the Han river' },
    memory: { zh: '要去江对岸，就坐渡船，一张小小的纸票就够了。\n船开的时候，水面一圈一圈荡开。', en: 'To cross the river you take the ferry; a small paper ticket is all you need.\nWhen the boat pulls out, rings spread over the water.' } },
  { id: 'xiashanhu', district: 'laocuo', lat: 6.6, lon: -1.6,
    name: { zh: '下山虎', en: 'Xiashanhu house' },
    hint: { zh: '阿嬷家门口的石阶前', en: 'By the stone steps of Grandma’s door' },
    memory: { zh: '阿嬷的老厝就是下山虎：两边的厝手房像老虎伸出两只前爪，中间凹进去的门楼，进去是天井和大厅。\n潮汕老厝里最常见的就是它。', en: 'Grandma’s old house is a xiashanhu, a “tiger coming down the hill”: the two side rooms reach forward like a tiger’s front paws, the doorway sits back between them, and inside are the sky-well and the hall.\nIt is the commonest old house in Chaoshan.' } },
  { id: 'sidianjin', district: 'laocuo', lat: 5.9, lon: 12.6,
    name: { zh: '四点金', en: 'Sidianjin house' },
    hint: { zh: '阿嬷家隔壁，阿鸿家门口', en: 'Next door to Grandma’s, at Ahong’s door' },
    memory: { zh: '四点金比下山虎多了前面两间房，四个角上的厝角头像四颗金印，所以叫四点金。\n前厅、天井、后厅，一家人住得四四方方。', en: 'A sidianjin adds two front rooms to the xiashanhu; its four corner gables look like four gold seals, hence “four gold points”.\nFront hall, sky-well, back hall: the family lives in a neat square.' } },
];

export const THING_BY_ID: Record<string, ThingDef> = Object.fromEntries(THINGS.map(thing => [thing.id, thing]));

export const FOOD_MEMORY: Record<FoodId, Bi> = {
  beefball: { zh: '牛肉丸是手打的，两根铁棒轮着捶，一直捶到肉起劲。\n好的丸子摔在桌上，会弹起来。', en: 'Beef balls are pounded by hand with two iron bars, taking turns, until the meat turns springy.\nA good one bounces off the table.' },
  guotiao: { zh: '米浆蒸成薄薄的皮，切成条，在热汤里烫一烫。\n汤清清的，撒一点芹菜和炸蒜。', en: 'Rice batter is steamed into thin sheets, cut into strips and dipped in hot broth.\nThe soup is clear, with a little celery and fried garlic.' },
  goose: { zh: '卤鹅用的是狮头鹅，卤水泡得透透的。\n切一盘，蘸蒜头醋吃。', en: 'Braised goose uses the lion-head goose, soaked through in the braising sauce.\nSliced onto a plate and dipped in garlic vinegar.' },
  tangcong: { zh: '麦芽糖拉成细细的糖丝，像一根根空心的葱。\n用薄饼皮包着，又甜又脆。', en: 'Malt sugar is pulled into thin hollow strands like spring onions.\nWrapped in a thin pancake, sweet and crisp.' },
  oyster: { zh: '蚝仔裹上番薯粉浆，在铁板上煎得边角焦脆。\n蘸鱼露吃，香得很。', en: 'Little oysters are coated in sweet-potato starch batter and fried on an iron plate until the edges crisp.\nDipped in fish sauce, it smells wonderful.' },
  fishball: { zh: '鱼肉捶到起胶，用手挤成一粒一粒的丸子。\n在汤里浮起来，就熟了。', en: 'Fish meat is pounded until sticky and squeezed by hand into balls.\nWhen they float in the soup, they are done.' },
  caoguo: { zh: '草粿是用仙草熬成的，黑黑滑滑的冻。\n加糖水，冰着吃，夏天最解渴。', en: 'Caoguo is a black, smooth jelly boiled from grass-jelly herb.\nServed cold in sugar syrup, it is the best summer thirst-quencher.' },
  douhua: { zh: '豆花软软滑滑，要用小勺子一口一口舀。\n淋上糖水，是小孩子的点心。', en: 'Tofu pudding is so soft it has to be scooped in small spoonfuls.\nWith sugar syrup, it is a child’s snack.' },
  hongtaoguo: { zh: '红色的桃子形粿，用木粿印压出花纹。\n逢年过节，常常蒸来拜祖先。', en: 'A red peach-shaped kueh, pressed with a wooden mould.\nIt is often steamed for festivals and set out for the ancestors.' },
  shuquguo: { zh: '春天采来鼠曲草，揉进粿皮里，绿绿的，带着草香。\n清明前后，家家都吃。', en: 'In spring, cudweed leaves are kneaded into the dough, which turns green and smells of grass.\nAround Qingming, many households make it.' },
  tianguo: { zh: '甜粿是过年蒸的，糯米加红糖，又黏又甜。\n切成片，也可以煎着吃。', en: 'Sweet kueh is steamed for New Year, glutinous rice with brown sugar, sticky and sweet.\nSliced, it can also be pan-fried.' },
  olive: { zh: '橄榄刚入口是涩的。\n嚼一嚼，就慢慢回甜了。', en: 'An olive is bitter at first bite.\nKeep chewing and it slowly turns sweet.' },
  tea: { zh: '单丛茶用小壶小杯冲，冲得很浓，一口就见底。\n一泡接着一泡，话也跟着一句接一句。', en: 'Dancong tea is brewed strong in a small pot and small cups, one sip to the bottom.\nOne round follows another, and so does the talk.' },
  springroll: { zh: '薄薄的皮卷着馅料，外面炸得脆脆的。\n趁热，一口一个。', en: 'A thin wrapper rolled around the filling and fried crisp.\nEat it hot, one bite each.' },
  laoxianghuang: { zh: '老香黄是用香橼腌了又晒，放很多年的。\n含一小片在嘴里，酸酸甜甜的。', en: 'Old finger citron is pickled, dried, and kept for many years.\nA small slice in the mouth is sour and sweet.' },
  shaguozhou: { zh: '夜里回到家，砂锅里的白粥熬得烂烂的。\n配点鱼和虾，一口下去，暖到肚子里。', en: 'Back home at night, the white congee in the clay pot has simmered soft.\nWith a little fish and shrimp, it warms you to the bottom.' },
};

const FOOD_HOME_NPC: Partial<Record<FoodId, NpcId>> = { shaguozhou: 'mom' };
/** Which district each food is found in (who gives it, where that person stands). */
export function foodDistrict(food: FoodId): DistrictId {
  const owner = (Object.entries(FOOD_FROM).find(([, id]) => id === food)?.[0] ?? FOOD_HOME_NPC[food] ?? 'mom') as NpcId;
  return NPC_PLACEMENTS.find(item => item.id === owner)?.district ?? 'laocuo';
}
export function foodOwner(food: FoodId): NpcId | null {
  return (Object.entries(FOOD_FROM).find(([, id]) => id === food)?.[0] as NpcId | undefined) ?? null;
}

/* ------------------------------------------------------------------ badges */

export const BADGE_IDS = [
  'shishen', 'jiaoji', 'xingbian', 'laocuo', 'gongfucha', 'yinglaoye', 'yeyou', 'piwei', 'yike', 'chaoshanzi',
] as const;
export type BadgeId = typeof BADGE_IDS[number];

export interface BadgeDef { id: BadgeId; name: Bi; how: Bi; hidden?: boolean; secret?: Bi }
export const BADGES: readonly BadgeDef[] = [
  { id: 'shishen', name: { zh: '食神', en: 'Food god' }, how: { zh: '尝遍手帖里的 16 样潮汕味', en: 'Taste all 16 Chaoshan flavours in the book' } },
  { id: 'jiaoji', name: { zh: '胶己人', en: 'One of us' }, how: { zh: '把英歌队的 6 个朋友都喊出来', en: 'Call out all 6 friends of the yingge troupe' } },
  { id: 'xingbian', name: { zh: '行遍潮汕', en: 'Everywhere' }, how: { zh: '走进星球上每一个地方', en: 'Walk into every place on the planet' } },
  { id: 'laocuo', name: { zh: '老厝寻宝', en: 'Treasure hunter' }, how: { zh: '找齐 16 件潮汕老物件', en: 'Find all 16 old Chaoshan things' } },
  { id: 'gongfucha', name: { zh: '工夫茶', en: 'Gongfu tea' }, how: { zh: '陪阿嬷、榕树下的阿伯和茶农阿叔各喝一轮茶', en: 'Share tea with Grandma, the old men under the banyan and the tea farmer' } },
  { id: 'yinglaoye', name: { zh: '营老爷', en: 'Parade day' }, how: { zh: '跟着队伍走完营老爷的五站', en: 'Walk all five stations of the parade' } },
  { id: 'yeyou', name: { zh: '夜游', en: 'Night stroll' }, how: { zh: '天黑以后，在村子里慢慢走一走', en: 'Take a slow walk around after dark' } },
  { id: 'piwei', name: { zh: '批尾添一句', en: 'Postscript' }, how: { zh: '在信的末尾，添上自己的一句话', en: 'Add a line of your own at the foot of the letter' } },
  { id: 'yike', name: { zh: '一刻钟', en: 'A little reel' }, how: { zh: '录下一小段视频', en: 'Record a short clip' } },
  { id: 'chaoshanzi', name: { zh: '潮汕仔', en: 'Chaoshan kid' }, hidden: true,
    how: { zh: '？？？', en: '???' }, secret: { zh: '集齐了别的九枚徽章', en: 'Earned the other nine badges' } },
];

/** What the badge rules look at: pure data, so tests can drive them. */
export interface BadgeFacts {
  flags: (flag: string) => boolean;
  recruited: number;
  things: number;
  visited: number;
  districts: number;
  badges: readonly string[];
  nightSteps: number;
  postscript: boolean;
  clip: boolean;
}

export const NIGHT_STEPS_NEEDED = 24;

export function earnedBadges(facts: BadgeFacts): BadgeId[] {
  const out: BadgeId[] = [];
  const has = (flag: string) => facts.flags(flag);
  if (FOODS.every(food => has(`ate.${food}`))) out.push('shishen');
  if (facts.recruited >= FRIENDS.length) out.push('jiaoji');
  if (facts.visited >= facts.districts) out.push('xingbian');
  if (facts.things >= THINGS.length) out.push('laocuo');
  if (has('tea.brewed') && has('met.uncleA') && has('met.uncleB') && has('ate.tea')) out.push('gongfucha');
  if (has('farewell')) out.push('yinglaoye');
  if (facts.nightSteps >= NIGHT_STEPS_NEEDED) out.push('yeyou');
  if (facts.postscript) out.push('piwei');
  if (facts.clip) out.push('yike');
  const others = BADGE_IDS.filter(id => id !== 'chaoshanzi');
  if (others.every(id => out.includes(id) || facts.badges.includes(id))) out.push('chaoshanzi');
  return out;
}

/* ------------------------------------------------------------- place stats */

export interface PlaceStat { things: [number, number]; foods: [number, number] }

/** Found / total 物件 and 美食 per district; districts with nothing to find show 0 / 0. */
export function placeStats(districts: readonly DistrictId[], hasThing: (id: string) => boolean, hasFood: (id: FoodId) => boolean): Record<string, PlaceStat> {
  const out: Record<string, PlaceStat> = {};
  for (const district of districts) {
    const things = THINGS.filter(thing => thing.district === district);
    const foods = FOODS.filter(food => foodDistrict(food) === district);
    out[district] = {
      things: [things.filter(thing => hasThing(thing.id)).length, things.length],
      foods: [foods.filter(hasFood).length, foods.length],
    };
  }
  return out;
}

export const BOOK_COPY = {
  tabHandbook: { zh: '手帖', en: 'Notes' },
  tabFoods: { zh: '美食', en: 'Food' },
  tabThings: { zh: '物件', en: 'Things' },
  tabBadges: { zh: '徽章', en: 'Badges' },
  foods: { zh: '尝过的潮汕味 {count} / {total}', en: 'Chaoshan tastes {count} / {total}' },
  things: { zh: '找到的老物件 {count} / {total}', en: 'Old things found {count} / {total}' },
  badges: { zh: '徽章 {count} / {total}', en: 'Badges {count} / {total}' },
  pickTip: { zh: '点一张看看', en: 'Tap a card to look closer' },
  hintLabel: { zh: '线索', en: 'Hint' },
  foodHint: { zh: '找{who}尝一尝', en: 'Taste it from {who}' },
  foodHintHome: { zh: '天黑回到家，夜宵就是它', en: 'It is the late supper when you get home' },
  thingUnknown: { zh: '一件闪闪的小东西', en: 'Something small and glinting' },
  thingPick: { zh: '捡起来', en: 'Pick up' },
  thingFound: { zh: '收进收藏夹：{name}', en: 'Added to the book: {name}' },
  badgeEarned: { zh: '新徽章：{name}', en: 'New badge: {name}' },
  newMark: { zh: '新', en: 'New' },
  secretName: { zh: '？？？', en: '???' },
  openBook: { zh: '打开收藏夹', en: 'Open the collection' },
  closeBook: { zh: '合上收藏夹', en: 'Close the collection' },
  bookTitle: { zh: '潮汕收藏夹', en: 'Chaoshan collection' },
  placeFoods: { zh: '美食', en: 'Food' },
  placeThings: { zh: '物件', en: 'Things' },
  placeList: { zh: '地点', en: 'Places' },
  placeListOpen: { zh: '地点列表', en: 'Place list' },
  peopleList: { zh: '人物', en: 'People' },
  peopleWithYou: { zh: '同行中', en: 'With you' },
  placeGo: { zh: '去', en: 'Go' },
} satisfies Record<string, Bi>;
export type BookCopyKey = keyof typeof BOOK_COPY;
export function book(key: BookCopyKey, values: Record<string, string | number> = {}): string {
  let text = pick(BOOK_COPY[key]);
  for (const [name, value] of Object.entries(values)) text = text.replaceAll(`{${name}}`, String(value));
  return text;
}
