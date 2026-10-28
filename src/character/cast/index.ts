import type { HumanoidId, HumanoidSpec } from '../humanoid';
import { player, ahong, ahao, ayan, ahai, ajuan, arui } from './kids';
import { mom } from './mom';
import { granny } from './granny';
import { nana } from './nana';
import { aunt } from './aunt';
import { chessA, chessB } from './chess';
import { repairman, gatekeeper, knitter } from './neighbors';
import { barber, customer, popcorn, melonSeller, projectionist, guard, birdman, washer, farmer, peddler } from './townsfolk';

// TEMPORARY: the Chaoshan adults borrow the summer cast's bodies until their own specs land.
const as = (spec: HumanoidSpec, id: HumanoidId): HumanoidSpec => ({ ...spec, id });

export const SPECS: Record<HumanoidId, HumanoidSpec> = { player, ahong, ahao, ayan, ahai, ajuan, arui, mom, granny, nana,
  grandpa: as(guard, 'grandpa'), uncleA: as(chessA, 'uncleA'), uncleB: as(chessB, 'uncleB'),
  caoguo: as(peddler, 'caoguo'), beefman: as(popcorn, 'beefman'), noodleman: as(barber, 'noodleman'), gooseaunt: as(aunt, 'gooseaunt'),
  tangcong: as(melonSeller, 'tangcong'), oyster: as(washer, 'oyster'), guoaunt: as(knitter, 'guoaunt'), oliveaunt: as(washer, 'oliveaunt'),
  actor: as(projectionist, 'actor'), fanke: as(birdman, 'fanke'), pijiao: as(gatekeeper, 'pijiao'), teafarmer: as(farmer, 'teafarmer'),
  captain: as(repairman, 'captain'), douhua: as(customer, 'douhua') };
