import { z } from 'zod';

export const createEmergencySchema = z.object({
  title: z.string().min(3).max(200),
  category: z.enum([
    'Flood',
    'Cyclone',
    'Earthquake',
    'Landslide',
    'Wildfire',
    'Heavy Rainfall',
    'Infrastructure Failure',
    'Supply Chain Disruption',
  ]),
  description: z.string().min(5).max(2000),
  location: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    address: z.string().min(2),
    district: z.string().min(2),
    state: z.string().min(2),
  }),
  affectedPopulation: z.number().int().min(1),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  requiredResources: z
    .array(
      z.object({
        itemType: z.string().min(1),
        unit: z.string().min(1).default('units'),
        requiredQty: z.number().min(1),
      })
    )
    .optional(),
  isSimulated: z.boolean().optional(),
});

export const updateEmergencySchema = z.object({
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  priorityScore: z.number().min(0).max(100).optional(),
  status: z
    .enum([
      'REPORTED',
      'ANALYZING',
      'PLAN_PROPOSED',
      'APPROVED',
      'DISPATCHED',
      'IN_PROGRESS',
      'RESOLVED',
      'CLOSED',
    ])
    .optional(),
  affectedPopulation: z.number().int().min(1).optional(),
  description: z.string().min(5).max(2000).optional(),
});
