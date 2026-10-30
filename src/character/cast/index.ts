import type { HumanoidId, HumanoidSpec } from '../humanoid';
import { player, ahong, ahao, ayan, ahai, ajuan, arui } from './kids';
import { mom } from './mom';
import { granny } from './granny';
import { nana } from './nana';
import { marketBasket } from './market';
import {
  grandpa, uncleA, uncleB, caoguo, beefman, noodleman, gooseaunt, tangcong, oyster, guoaunt, oliveaunt,
  actor, fanke, pijiao, teafarmer, captain, douhua,
} from './folk';

export const SPECS: Record<HumanoidId, HumanoidSpec> = {
  player, ahong, ahao, ayan, ahai, ajuan, arui, mom, granny, nana,
  grandpa, uncleA, uncleB, caoguo, beefman, noodleman, gooseaunt, tangcong, oyster, guoaunt, oliveaunt,
  actor, fanke, pijiao, teafarmer, captain, douhua,
  marketveg: { id: 'marketveg', hero: 'marketveg', build: 'adult', scale: 1.14, skin: '#efc7a3', shirt: '#d2cab0', pants: '#554538', shoes: '#394534', heroColors: { accent: '#302721', stripe: '#69745a', trim: '#c5a36c' } },
  marketfish: { id: 'marketfish', hero: 'marketfish', build: 'adult', scale: 1.17, skin: '#d9a77c', shirt: '#e6e3da', pants: '#363a3b', shoes: '#294d79', heroColors: { accent: '#292622', stripe: '#3869a3' } },
  marketbutcher: { id: 'marketbutcher', hero: 'marketbutcher', build: 'adult', scale: 1.17, skin: '#d9a77c', shirt: '#f0eee7', pants: '#333333', shoes: '#292622', heroColors: { accent: '#292622', stripe: '#d9d1c4' } },
  marketgranny: { id: 'marketgranny', hero: 'marketgranny', build: 'elder', scale: 1.05, skin: '#e8bf9c', shirt: '#713c63', pants: '#303034', shoes: '#242424', heroColors: { accent: '#c4c3be', stripe: '#b99256' }, decorate: c => marketBasket(c, false) },
  marketmom: { id: 'marketmom', hero: 'marketmom', build: 'adult', scale: 1.12, skin: '#efc7a3', shirt: '#e5d7c0', pants: '#333333', shoes: '#ddd0b9', heroColors: { accent: '#302721', stripe: '#c44e44' }, decorate: c => marketBasket(c, true) },
};
