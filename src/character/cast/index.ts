import type { HumanoidId, HumanoidSpec } from '../humanoid';
import { player, ahong, ahao, ayan, ahai, ajuan, arui } from './kids';
import { mom } from './mom';
import { granny } from './granny';
import { nana } from './nana';
import {
  grandpa, uncleA, uncleB, caoguo, beefman, noodleman, gooseaunt, tangcong, oyster, guoaunt, oliveaunt,
  actor, fanke, pijiao, teafarmer, captain, douhua,
} from './folk';

export const SPECS: Record<HumanoidId, HumanoidSpec> = {
  player, ahong, ahao, ayan, ahai, ajuan, arui, mom, granny, nana,
  grandpa, uncleA, uncleB, caoguo, beefman, noodleman, gooseaunt, tangcong, oyster, guoaunt, oliveaunt,
  actor, fanke, pijiao, teafarmer, captain, douhua,
};
