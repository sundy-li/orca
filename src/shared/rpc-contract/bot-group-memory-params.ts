import * as z from 'zod'
import { lazyZodSchema } from '../schema/lazy-zod-schema'
import { requiredString } from './rpc-param-primitives'

export const BotGroupMemoryWrite = lazyZodSchema(() =>
  z.object({
    callerSessionId: requiredString('Run this in a group chat.'),
    botToken: z.string().min(1).max(512),
    shared: z.boolean().default(false),
    topic: z.string().trim().min(1).max(60),
    note: z.string().trim().min(1).max(300).nullable()
  })
)
