import { Queue } from 'bullmq';
import { connection } from './redis.js';

export const readUserMailQueue = new Queue('readUserMailQueue', { connection });