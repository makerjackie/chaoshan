import type { HumanoidId, HumanoidSpec } from '../humanoid';
import { player, ayuan, xiaopang, daqiang, xiaobo, amin, niuniu } from './kids';
import { mom } from './mom';
import { granny } from './granny';
import { nana } from './nana';
import { aunt } from './aunt';
import { chessA, chessB } from './chess';
import { repairman, gatekeeper, knitter } from './neighbors';
import { barber, customer, popcorn, melonSeller, projectionist, guard, birdman, washer, marbleA, marbleB, farmer, peddler } from './townsfolk';

export const SPECS: Record<HumanoidId, HumanoidSpec> = { player, ayuan, xiaopang, daqiang, xiaobo, amin, niuniu, mom, granny, nana, aunt, chessA, chessB, repairman, gatekeeper, knitter,
  barber, customer, popcorn, melonSeller, projectionist, guard, birdman, washer, marbleA, marbleB, farmer, peddler };
