import { defineCollection, z } from "astro:content";
import { AXIS, FUNCTION, FORM, REGULATORY, slugs } from "../lib/device-facets.js";

const companies = defineCollection({
  type: "content",
  schema: z.object({
    title: z.string(),
    order: z.number().int().min(1),
    pubDate: z.coerce.date().optional(),
    updatedDate: z.coerce.date().optional(),
    // Date a human/agent last checked this brief against current public sources.
    lastVerified: z.coerce.date().optional(),
    description: z.string().optional(),
    // Where the org is primarily based (best-effort).
    region: z.enum(["American", "European", "Chinese", "Other"]).default("Other"),
    kind: z.enum(["Company", "Lab"]).default("Company"),

    // Official website (used for a prominent link at the top of the brief).
    website: z.string().url().optional(),

    // Optional mapping metadata (so we can render an atlas map page).
    // If lat/lon are not present, the entry simply won't appear on the map.
    location: z.string().optional(), // e.g., "San Francisco, CA" or "Munich, Germany"
    lat: z.number().min(-90).max(90).optional(),
    lon: z.number().min(-180).max(180).optional(),

    // Legacy editorial priority; retained for history, no longer used by the Atlas.
    sizeRank: z.number().int().positive().optional(),

    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

const designs = defineCollection({
  type: "content",
  schema: z.object({
    title: z.string(),
    order: z.number().int().min(1),
    pubDate: z.coerce.date().optional(),
    updatedDate: z.coerce.date().optional(),
    description: z.string().optional(),

    // Device metadata (matches the DEVICE_TEMPLATE.md). Optional for now.
    developer: z.string().optional(),
    developerKind: z.enum(["Lab", "Company"]).optional(),
    device_id: z.string().optional(), // internal key for photos and models; not shown on the site. The displayed code is built in src/lib/device-code.js
    interface_class: z
      .enum(["intracortical", "ecog", "seeg", "endovascular", "pni", "dbs", "scs", "cochlear", "retinal", "brainstem", "sensing", "other"])
      .default("other"),
    status: z.enum(["human", "preclinical", "research", "theoretical"]).default("theoretical"),
    last_updated: z.coerce.date().optional(),

    // Design class/type (high-level; we can refine later)
    modality: z
      .enum(["Intracortical", "Cortical surface", "Endovascular", "Peripheral nerve", "Noninvasive", "Other"])
      .default("Other"),

    website: z.string().url().optional(),

    // Optional ranking signal for directory sorting (lower = appears earlier).
    successRank: z.number().int().positive().optional(),

        // Filter fields. Leave blank when the sheet does not state the value.
    axis: z.array(z.enum(slugs(AXIS))).default([]),
    function: z.array(z.enum(slugs(FUNCTION))).default([]),
    form: z.array(z.enum(slugs(FORM))).default([]),
    regulatory: z.enum(slugs(REGULATORY)).optional(),
    origin: z.string().optional(), // country of the developing organization

    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

// An application is a device used for something: a study, a paradigm or a
// clinical program. It points at the device(s) and the organizations involved.
const applications = defineCollection({
  type: "content",
  schema: z.object({
    title: z.string(),
    order: z.number().int().min(1),
    pubDate: z.coerce.date().optional(),
    updatedDate: z.coerce.date().optional(),
    description: z.string().optional(),
    application_id: z.string().optional(),
    interface_class: z
      .enum(["intracortical", "ecog", "seeg", "endovascular", "pni", "dbs", "scs", "other"])
      .default("other"),
    status: z.enum(["human", "preclinical", "research", "theoretical"]).default("theoretical"),
    last_updated: z.coerce.date().optional(),
    modality: z
      .enum(["Intracortical", "Cortical surface", "Endovascular", "Peripheral nerve", "Noninvasive", "Other"])
      .default("Other"),
    website: z.string().url().optional(),
    successRank: z.number().int().positive().optional(),
    // Slugs of entries in the designs (device) collection.
    devices: z.array(z.string()).default([]),
    // Slugs of entries in the companies (atlas) collection.
    orgs: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { companies, designs, applications };
