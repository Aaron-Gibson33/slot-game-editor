import { z } from "zod";

export const gameSpecSchema = z.object({
  name: z.string().min(1),
  theme: z.string().min(1),

  assets: z.object({
    background: z.string().optional(),
    foreground: z.string().optional(),
    logo: z.string().optional(),
  }),

  symbols: z.array(
    z.object({
      id: z.string(),
      name: z.string().min(1),
      category: z.enum(["low", "high", "special"]),
      image: z.string().optional(),
      idleAnimation: z.string().optional(),
      winAnimation: z.string().optional(),
    })
  ),

  reelSets: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string().min(1),
      layout: z.object({
        reels: z.number().int().min(1),
        rows: z.number().int().min(1),
      }),
      symbols: z.array(
        z.object({
          symbolId: z.string().min(1),
          weight: z.number().positive(),
        })
      ),
    })
  ).min(1),

  scenes: z.array(
    z.object({
      id: z.string(),
      name: z.string().min(1),
      type: z.enum(["base-game", "feature"]),
      reelSetId: z.string().min(1),
    })
  ),

  winChecks: z.array(
    z.object({
      id: z.string(),
      sceneId: z.string().min(1),
      name: z.string().min(1),
      pattern: z.enum(["payline", "ways", "scatter"]),
      minimumMatch: z.number().int().min(1),
      payout: z.number().min(0),
    })
  ),
});