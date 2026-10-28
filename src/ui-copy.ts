import { getLanguage } from './i18n';

/** Interface copy (menus, HUD, help, notebook, credits). Story and dialogue copy
 * lives in src/chapter/script.ts. Placeholders use `{name}` (tests enforce them). */
export const UI_COPY = {
  // Title screen
  startScreen: { zh: '开始界面', en: 'Title screen' },
  subtitle: { zh: '天黑之前，把小伙伴都喊下楼。', en: 'Before dark, call every friend down to play.' },
  logoName: { zh: '暑假最后一天', en: 'The Last Day of Summer' },
  nickLabel: { zh: '家里人叫你什么？', en: 'What does your family call you?' },
  fullLabel: { zh: '大名（可不填）', en: 'Full name (optional)' },
  prepare: { zh: '稍等', en: 'Getting ready' },
  start: { zh: '下楼玩', en: 'Go out and play' },
  resume: { zh: '接着玩', en: 'Continue' },
  newJourney: { zh: '从头再来', en: 'Start over' },
  waking: { zh: '正在晒被子…', en: 'Hanging out the sheets…' },
  loadingProgress: { zh: '加载进度', en: 'Loading progress' },
  restart: { zh: '重新开始', en: 'Start over' },
  language: { zh: '语言', en: 'Language' },
  retry: { zh: '重新加载', en: 'Reload' },
  notReady: { zh: '小星球还没准备好。', en: 'The little planet is not ready yet.' },
  saved: { zh: '已有进度', en: 'Saved game' },
  pageProgress: { zh: '本页进度，刷新后可能丢失', en: 'Progress on this page; a reload may lose it' },
  friendsCalled: { zh: '叫下来 {count} / {total} 个人', en: '{count} of {total} friends out' },
  madeWith: { zh: '所有模型和声音都由代码生成', en: 'Every model and sound is made in code' },

  // Credits
  credits: { zh: '制作信息', en: 'Credits' },
  creditsClose: { zh: '关闭制作信息', en: 'Close credits' },
  creditsTitle: { zh: '制作信息', en: 'Credits' },
  creditsMadeBy: { zh: '制作：Maker Jackie', en: 'Made by Maker Jackie' },
  creditsFollow: { zh: '抖音 · 小红书 · B站 · 公众号 · X 全网同名：Maker Jackie', en: 'Find Maker Jackie on X (@maker_jackie), Bilibili, Xiaohongshu, Douyin and WeChat' },
  creditsOriginal: { zh: '所有美术、角色和故事都是原创，模型全部由代码生成。', en: 'All art, characters and story are original; every model is generated in code.' },
  creditsAudio: { zh: '声音实时合成，另有少量 CC0 环境录音。', en: 'Sound is synthesized live, with a few CC0 field recordings.' },
  creditsFiction: { zh: '人物、地名都是虚构的。如果它让你想起了谁，那是因为很多人都有过这样一个下午。', en: 'Every person and place is fictional. If it reminds you of someone, it is because many of us had an afternoon like this.' },
  creditsInspired: { zh: '灵感来自 abeto 的 Messenger 等小星球游戏。', en: 'Inspired by small-planet games such as Messenger by abeto.' },
  sourceCode: { zh: '源代码', en: 'Source code' },

  // HUD
  objective: { zh: '当前目标', en: 'Current objective' },
  compass: { zh: '目标方向', en: 'Destination compass' },
  gang: { zh: '跟着你的小伙伴', en: 'Friends tagging along' },
  touchShout: { zh: '喊', en: 'Shout' },
  touchInteract: { zh: '互动', en: 'Interact' },
  joystick: { zh: '拖动摇杆走动', en: 'Drag the joystick to move' },
  hintMove: { zh: '走', en: 'Walk' },
  hintShout: { zh: '喊', en: 'Shout' },
  hintInteract: { zh: '互动', en: 'Interact' },
  hintRun: { zh: '跑', en: 'Run' },
  hintJournal: { zh: '作业本', en: 'Notebook' },
  photoOpen: { zh: '拍照', en: 'Take a photo' },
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
  planetNotYet: { zh: '等一下，开场说完就能看全览。', en: 'In a moment: the planet view opens once the afternoon starts.' },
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
  helpIntro: { zh: '走到小伙伴楼下或跟前，喊一声他们就会下楼，跟在你身后。有人遇到了麻烦，人多了才帮得上忙。天黑前把大家都叫齐，玩最后一次捉迷藏。', en: 'Walk up to a friend or under their window and call them down — they’ll tag along behind you. Some need help first, and some help needs more hands. Gather everyone before dark for one last game of hide and seek.' },
  helpMove: { zh: '走动', en: 'Move' },
  helpShout: { zh: '随便喊一嗓子', en: 'Shout, just because' },
  helpRun: { zh: '快跑', en: 'Run' },
  helpInteract: { zh: '喊人 · 说话 · 拿东西', en: 'Call down · talk · pick things up' },
  helpPhoto: { zh: '拍照', en: 'Take a photo' },
  helpOrbit: { zh: '转动视角', en: 'Look around' },
  helpZoom: { zh: '拉近拉远', en: 'Zoom' },
  helpJournal: { zh: '作业本（谁已经下楼）', en: 'Notebook (who is out)' },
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
  soundDetail: { zh: '蝉鸣、自行车铃和大家的笑声。', en: 'Cicadas, bicycle bells and everyone laughing.' },
  languageLabel: { zh: '语言', en: 'Language' },
  on: { zh: '开', en: 'On' },
  off: { zh: '关', en: 'Off' },

  // Notebook (journal)
  journalOpen: { zh: '打开作业本', en: 'Open notebook' },
  journalShortcut: { zh: '作业本 · J', en: 'Notebook · J' },
  journalClose: { zh: '合上作业本', en: 'Close notebook' },
  journalTitle: { zh: '暑假作业·最后一页', en: 'Summer homework · last page' },
  journalCount: { zh: '已经下楼：{count} / {total}', en: 'Out to play: {count} / {total}' },
  journalNote: { zh: '进度会自动保存。', en: 'Progress saves automatically.' },
  journalUnavailable: { zh: '浏览器无法保存进度，刷新或关闭本页可能会丢失。', en: 'Your browser cannot save progress; reloading or closing this page may lose it.' },
  statusLocked: { zh: '要帮忙', en: 'Needs help' },
  statusAvailable: { zh: '还没叫', en: 'Not yet' },
  statusDone: { zh: '下楼啦', en: 'Out!' },

  // Start over
  resetTitle: { zh: '从头再来？', en: 'Start over?' },
  resetDetail: { zh: '这会回到下午两点半，大家都还没下楼。', en: 'Back to half past two, with nobody out yet.' },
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
