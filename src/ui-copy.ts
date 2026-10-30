import { getLanguage } from './i18n';

/** Interface copy (menus, HUD, help, notebook, credits). Story and dialogue copy
 * lives in src/chapter/script.ts. Placeholders use `{name}` (tests enforce them). */
export const UI_COPY = {
  // Title screen
  startScreen: { zh: '开始界面', en: 'Title screen' },
  subtitle: { zh: '锣鼓响啰，阿弟，来去营老爷！\n天黑前，把英歌队喊齐。', en: 'The gongs are going, A-di. Off to the parade! Round up the yingge troupe before dark.' },
  logoName: { zh: '潮汕小星球', en: 'Chaoshan Little Planet' },
  prepare: { zh: '稍等', en: 'Getting ready' },
  start: { zh: '出门去', en: 'Head out' },
  resume: { zh: '接着玩', en: 'Continue' },
  newJourney: { zh: '从头再来', en: 'Start over' },
  waking: { zh: '正在烧滚水冲茶…', en: 'Boiling water for tea…' },
  loadingProgress: { zh: '加载进度', en: 'Loading progress' },
  restart: { zh: '重新开始', en: 'Start over' },
  language: { zh: '语言', en: 'Language' },
  retry: { zh: '重新加载', en: 'Reload' },
  notReady: { zh: '小星球还没准备好。', en: 'The little planet is not ready yet.' },
  saved: { zh: '已有进度', en: 'Saved game' },
  pageProgress: { zh: '本页进度，刷新后可能丢失', en: 'Progress on this page; a reload may lose it' },
  friendsCalled: { zh: '英歌队 {count} / {total} 人', en: 'Troupe: {count} of {total}' },
  madeWith: { zh: '代码建模 · 本地混元3D · 潮汕原声', en: 'Built in code · local Hunyuan3D · Chaoshan field sounds' },

  // Credits
  credits: { zh: '制作信息', en: 'Credits' },
  creditsClose: { zh: '关闭制作信息', en: 'Close credits' },
  creditsTitle: { zh: '制作信息', en: 'Credits' },
  creditsMadeBy: { zh: '制作：Maker Jackie', en: 'Made by Maker Jackie' },
  creditsFollow: { zh: '抖音 · 小红书 · B站 · 公众号 · X 全网同名：Maker Jackie', en: 'Find Maker Jackie on X (@maker_jackie), Bilibili, Xiaohongshu, Douyin and WeChat' },
  creditsOriginal: { zh: '故事和人物是原创的。房子、街道和人由代码和 Blender 脚本建模；狮头鹅、石狮、红头船等由本机运行的开源混元 3D 从 Codex 画的概念图生成。', en: 'Story and characters are original. Houses, streets and people are modelled in code and Blender scripts; the goose, stone lions, the red-headed junk and other sculpted props were generated on a laptop with open Hunyuan3D from concept art drawn with Codex.' },
  creditsAudio: { zh: '叫卖、锣鼓、工夫茶和阿嬷唱歌来自网友在 B 站分享的现场原声；鹅、鸡、狗、厨房、港口、鸟和蛙来自 Freesound 的开放授权录音（CC0 / CC BY：noctaro、tosha73、GaryBard、electronut 等）；潮州话词语原声来自 Lingua Libre（Youvalentine、Kbseah）。全部出处见 /dev 页面和 docs/ASSETS.md；少数叫卖仍是合成的。', en: 'Street calls, drums, kungfu tea and a grandma singing are field recordings people shared on Bilibili; geese, hens, dogs, kitchens, the harbor, birds and frogs are openly licensed Freesound recordings (CC0 / CC BY: noctaro, tosha73, GaryBard, electronut and others); Teochew words are spoken by Lingua Libre volunteers (Youvalentine, Kbseah). Every source is on the /dev page and in docs/ASSETS.md; a few calls are still synthesized.' },
  creditsFiction: { zh: '村子和人物都是虚构的，潮汕的房子、吃食、节日和话都是真的。献给每一个出门在外的胶己人。', en: 'The village and its people are fictional; the houses, food, festivals and words of Chaoshan are real. For every Teochew person far from home.' },
  creditsInspired: { zh: '灵感来自 abeto 的 Messenger 等小星球游戏。', en: 'Inspired by small-planet games such as Messenger by abeto.' },
  sourceCode: { zh: '源代码', en: 'Source code' },

  // HUD
  objective: { zh: '当前目标', en: 'Current objective' },
  compass: { zh: '目标方向', en: 'Destination compass' },
  gang: { zh: '英歌队', en: 'The troupe' },
  touchShout: { zh: '喊', en: 'Shout' },
  touchInteract: { zh: '互动', en: 'Interact' },
  joystick: { zh: '拖动摇杆走动', en: 'Drag the joystick to move' },
  hintMove: { zh: '走', en: 'Walk' },
  hintShout: { zh: '喊', en: 'Shout' },
  hintInteract: { zh: '互动', en: 'Interact' },
  hintRun: { zh: '跑', en: 'Run' },
  hintJournal: { zh: '收藏夹', en: 'Collection' },
  photoOpen: { zh: '拍照', en: 'Take a photo' },
  recordOpen: { zh: '录一段视频（再按一次停）', en: 'Record a clip (press again to stop)' },
  recordShortcut: { zh: '录像 · R', en: 'Record · R' },
  recordStarted: { zh: '在录了，最多 15 秒。再按一次就停。', en: 'Recording — up to 15 seconds. Press again to stop.' },
  recordSaved: { zh: '视频已保存，可以发到抖音、视频号。', en: 'Clip saved — ready to post.' },
  recordShared: { zh: '视频已分享。', en: 'Clip shared.' },
  recordUnsupported: { zh: '这个浏览器录不了视频，可以用手机自带的录屏。', en: 'This browser cannot record; try your phone\'s screen recorder.' },
  photoShortcut: { zh: '拍照 · F', en: 'Photo · F' },
  hintPlanet: { zh: '全览', en: 'Planet' },

  // Planet overview (M)
  planetOpen: { zh: '星球全览', en: 'Planet view' },
  planetShortcut: { zh: '星球全览 · M', en: 'Planet view · M' },
  planetTitle: { zh: '星球全览', en: 'The whole planet' },
  planetHint: { zh: '拖动转星球 · 滚轮缩放 · 点地名就能过去', en: 'Drag to turn · scroll to zoom · tap a place to go there' },
  planetHintTouch: { zh: '拖动转星球 · 双指缩放 · 点地名就能过去', en: 'Drag to turn · pinch to zoom · tap a place to go there' },
  planetClose: { zh: '回到地上', en: 'Back down' },
  planetGo: { zh: '去这儿', en: 'Go here' },
  planetYou: { zh: '你在这儿', en: 'You' },
  planetHere: { zh: '这儿', en: 'Here' },
  planetNoGround: { zh: '那儿站不住人，换个地方吧。', en: 'Nowhere to stand there. Try another spot.' },
  planetNotYet: { zh: '等一下，开场说完就能看全览。', en: 'In a moment: the planet view opens once the day starts.' },
  planetBusy: { zh: '现在走不开。', en: 'Not right now.' },
  planetEnding: { zh: '天黑了，就在这儿吧。', en: 'It’s dark now. Stay a while.' },

  // Dialogue
  dialogue: { zh: '人物对话', en: 'Conversation' },
  dialogueClose: { zh: '暂时结束对话', en: 'Leave the conversation for now' },
  dialogueKeys: { zh: 'E / 点击继续 · Esc 关闭', en: 'E / click to continue · Esc to close' },
  continue: { zh: '继续', en: 'Continue' },

  // Help
  help: { zh: '操作帮助', en: 'Controls' },
  helpOpen: { zh: '查看操作帮助', en: 'Show controls' },
  helpClose: { zh: '关闭帮助', en: 'Close controls' },
  helpTitle: { zh: '怎么玩', en: 'How to play' },
  helpIntro: { zh: '走到英歌队员跟前或窗下，喊一声他们就会出来，跟在你身后排成一条长蛇。有人遇到了麻烦，人多了才帮得上忙。天黑前把六个人叫齐，跟着神轿去营老爷。路上的阿伯阿姆会请你尝潮汕的吃食、教你说潮汕话。', en: 'Walk up to a troupe member (or under their window) and give a shout: they come out and follow you in a long snake. Some need help first, and some help needs more hands. Gather all six before dark and dance in the gods’ parade. Along the way, the aunties and uncles will feed you Chaoshan food and teach you Teochew words.' },
  helpMove: { zh: '走动', en: 'Move' },
  helpShout: { zh: '随便喊一嗓子', en: 'Shout, just because' },
  helpRun: { zh: '快跑', en: 'Run' },
  helpInteract: { zh: '喊人 · 说话 · 尝一口 · 拿东西', en: 'Call out · talk · taste · pick things up' },
  helpPhoto: { zh: '拍照', en: 'Take a photo' },
  helpOrbit: { zh: '转动视角', en: 'Look around' },
  helpZoom: { zh: '拉近拉远', en: 'Zoom' },
  helpJournal: { zh: '收藏夹（队员、美食、老物件、徽章、潮语）', en: 'Collection (troupe, food, old things, badges, Teochew words)' },
  helpPlanet: { zh: '星球全览：转着看，点个地方一下就到', en: 'Planet view: turn the globe, tap a place to jump there' },
  helpMenu: { zh: '设置 · 关闭窗口', en: 'Settings · close a window' },
  keyArrows: { zh: '/ 方向键', en: '/ arrow keys' },
  keySpace: { zh: '空格', en: 'Space' },
  keyDrag: { zh: '拖动鼠标', en: 'Drag' },
  keyWheel: { zh: '滚轮', en: 'Wheel' },
  helpTouch: { zh: '手机上：左下摇杆走动，右下两个按钮：喊、互动。拖动画面转视角，右上角的地球按钮打开星球全览。', en: 'On a phone: joystick at the lower left to walk; the two buttons at the lower right shout and interact. Drag the view to look around; the globe button at the top right opens the planet view.' },
  helpDone: { zh: '知道啦！', en: 'Got it!' },

  // Settings
  settings: { zh: '设置', en: 'Settings' },
  settingsOpen: { zh: '打开设置', en: 'Open settings' },
  wardrobe: { zh: '我的衣柜', en: 'My wardrobe' },
  wardrobeOpen: { zh: '打开衣柜', en: 'Open wardrobe' },
  wardrobeShortcut: { zh: '换衣服 · C', en: 'Wardrobe · C' },
  wardrobeClose: { zh: '关上衣柜', en: 'Close wardrobe' },
  wardrobeIntro: { zh: '挑一身出门的衣服。小伙伴的进度不受影响。', en: 'Pick what to wear outside. Your progress stays the same.' },
  wardrobeDrag: { zh: '拖动画面转一圈看看', en: 'Drag to turn around' },
  wardrobeDone: { zh: '就穿这身', en: 'Wear this' },
  wardrobeReset: { zh: '换回原来的', en: 'Back to the usual' },
  wardrobeHair: { zh: '头发', en: 'Hair' },
  wardrobeTop: { zh: '上衣', en: 'Top' },
  wardrobeBottom: { zh: '下装', en: 'Bottoms' },
  wardrobeShoes: { zh: '鞋', en: 'Shoes' },
  wardrobePrev: { zh: '上一件', en: 'Previous' },
  wardrobeNext: { zh: '下一件', en: 'Next' },
  settingsClose: { zh: '关闭设置', en: 'Close settings' },
  soundLabel: { zh: '声音', en: 'Sound' },
  guidesLabel: { zh: '方向提示', en: 'Direction guide' },
  guidesDetail: { zh: '在目标卡片上显示指南针。', en: 'Show a compass on the objective card.' },
  soundDetail: { zh: '锣鼓、叫卖和潮汕话。', en: 'Drums, street calls and Teochew voices.' },
  languageLabel: { zh: '语言', en: 'Language' },
  on: { zh: '开', en: 'On' },
  off: { zh: '关', en: 'Off' },

  // Notebook (journal)
  journalOpen: { zh: '打开收藏夹', en: 'Open the collection' },
  journalShortcut: { zh: '收藏夹 · J', en: 'Collection · J' },
  journalClose: { zh: '合上收藏夹', en: 'Close the collection' },
  journalTitle: { zh: '潮汕收藏夹', en: 'Chaoshan collection' },
  journalCount: { zh: '英歌队：{count} / {total}', en: 'Troupe: {count} / {total}' },
  journalNote: { zh: '进度会自动保存。', en: 'Progress saves automatically.' },
  journalUnavailable: { zh: '浏览器无法保存进度，刷新或关闭本页可能会丢失。', en: 'Your browser cannot save progress; reloading or closing this page may lose it.' },
  handbookFoods: { zh: '尝过的潮汕味 {count} / {total}', en: 'Chaoshan tastes {count} / {total}' },
  handbookWords: { zh: '潮语簿（{count} 个词）', en: 'Teochew words ({count})' },
  handbookWordsEmpty: { zh: '多跟阿伯阿姆说说话，就会学到潮汕话。', en: 'Talk to the aunties and uncles to pick up Teochew words.' },
  statusLocked: { zh: '要帮忙', en: 'Needs help' },
  statusAvailable: { zh: '还没叫', en: 'Not yet' },
  statusDone: { zh: '来了', en: 'In!' },

  // Start over
  resetTitle: { zh: '从头再来？', en: 'Start over?' },
  resetDetail: { zh: '这会回到营老爷那天早上，英歌队一个人都还没来。', en: 'Back to the morning of the parade, with nobody in the troupe yet.' },
  keepProgress: { zh: '接着玩', en: 'Keep playing' },

  // Photos
  postcardOpen: { zh: '拍照', en: 'Take a photo' },
  postcardPreview: { zh: '照片预览', en: 'Photo preview' },
  postcardClose: { zh: '关闭照片', en: 'Close photo' },
  postcardSave: { zh: '保存照片', en: 'Save photo' },
  postcardBack: { zh: '接着玩', en: 'Back to play' },
  postcardSaved: { zh: '照片已保存。', en: 'Photo saved.' },
  postcardShared: { zh: '照片已分享。', en: 'Photo shared.' },
  postcardFailed: { zh: '这次没能保存，请再试一次。', en: 'Could not save this time. Please try again.' },
  postcardPreparing: { zh: '正在洗照片…', en: 'Developing the photo…' },
} as const;

export type UICopyKey = keyof typeof UI_COPY;
export type CopyResolver = string | (() => string);

export function uiCopy(key: UICopyKey, values: Record<string, string | number> = {}): string {
  const copy = UI_COPY[key][getLanguage()];
  return copy.replace(/\{(\w+)\}/g, (placeholder, name: string) => String(values[name] ?? placeholder));
}

export function resolveCopy(copy: CopyResolver): string {
  return typeof copy === 'function' ? copy() : copy;
}

/** Names of the wardrobe pieces (src/character/outfit.ts). */
export const WARDROBE_NAMES: Record<string, { zh: string; en: string }> = {
  hoodie: { zh: '浅色卫衣', en: 'Light hoodie' },
  paddedTeal: { zh: '青绿棉服', en: 'Teal padded jacket' },
  paddedRed: { zh: '红棉袄', en: 'Red padded jacket' },
  jeans: { zh: '牛仔裤', en: 'Jeans' },
  greyTrousers: { zh: '深灰长裤', en: 'Dark grey trousers' },
  bowl: { zh: '西瓜头', en: 'Bowl cut' },
  buzz: { zh: '小寸头', en: 'Buzz cut' },
  flat: { zh: '板寸', en: 'Flat top' },
  part: { zh: '小分头', en: 'Side parting' },
  braids: { zh: '两根辫子', en: 'Two braids' },
  ponytail: { zh: '马尾', en: 'Ponytail' },
  bob: { zh: '齐耳短发', en: 'Bob' },
  bandTee: { zh: '蓝条白汗衫', en: 'White tee, blue band' },
  sailor: { zh: '海魂衫', en: 'Sailor stripes' },
  singlet: { zh: '白背心', en: 'White vest' },
  whiteShirt: { zh: '的确良白衬衫', en: 'White short-sleeve shirt' },
  greenPolo: { zh: '绿色翻领衫', en: 'Green polo' },
  redTrack: { zh: '红色运动衣', en: 'Red track jacket' },
  floralDress: { zh: '碎花连衣裙', en: 'Floral dress' },
  navyShorts: { zh: '蓝短裤', en: 'Navy shorts' },
  khakiShorts: { zh: '卡其短裤', en: 'Khaki shorts' },
  redShorts: { zh: '红短裤', en: 'Red shorts' },
  rolledBlack: { zh: '卷裤腿的黑裤子', en: 'Rolled-up black trousers' },
  blueTrousers: { zh: '蓝布长裤', en: 'Blue cotton trousers' },
  suspenderShorts: { zh: '背带短裤', en: 'Suspender shorts' },
  pleatSkirt: { zh: '百褶裙', en: 'Pleated skirt' },
  sandals: { zh: '塑料凉鞋', en: 'Plastic sandals' },
  whiteSneakers: { zh: '白球鞋', en: 'White sneakers' },
  clothShoes: { zh: '黑布鞋', en: 'Black cloth shoes' },
  flipflops: { zh: '人字拖', en: 'Flip-flops' },
  redShoes: { zh: '红皮鞋', en: 'Red shoes' },
  canvas: { zh: '绿胶鞋', en: 'Green canvas shoes' },
};
