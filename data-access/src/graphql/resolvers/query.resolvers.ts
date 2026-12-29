import crypto from 'node:crypto';
import type { Db } from 'mongodb';
import { ObjectId } from 'mongodb';
import { mapId } from '../../db/mongoHelpers.js';
import { normalizeResourceSlug } from './resource-slug.js';

const MAX_LIMIT = 100;

type Context = { mongoDb: Db; userId?: string; role?: string };

function requireAuth(ctx: Context): string {
  if (!ctx.userId) throw new Error('Authentication required');
  return ctx.userId;
}

function requireAdmin(ctx: Context): string {
  const userId = requireAuth(ctx);
  if (ctx.role !== 'admin') throw new Error('Administrator access required');
  return userId;
}

function requireSelfOrAdmin(ctx: Context, userId: string): void {
  const authedUserId = requireAuth(ctx);
  if (authedUserId !== userId && ctx.role !== 'admin') {
    throw new Error('Not authorized');
  }
}

function clampLimit(limit: number): number {
  if (!limit || limit <= 0) return 25;
  return Math.min(limit, MAX_LIMIT);
}

function mapUser(doc: any) {
  if (!doc) return null;
  return {
    id: String(doc._id),
    email: doc.email ?? null,
    firstName: doc.first_name ?? null,
    phoneNumber: doc.phone_number ?? null,
    role: doc.role === 'admin' ? 'admin' : 'user',
    createdAt: doc.created_at ?? null,
    updatedAt: doc.updated_at ?? null,
  };
}

// changed exported, and returns the geocoded fields too
export function mapLocation(loc: any) {
  if (!loc) return null;
  return {
    zip: loc.zip ?? null,
    city: loc.city ?? null,
    state: loc.state ?? null,
    stateCode: loc.state_code ?? null,
    countryCode: loc.country_code ?? null,
    //geocoded fields
    stateFips: loc.state_fips ?? null,
    countyFips: loc.county_fips ?? null,
    countyName: loc.county_name ?? null,
    latitude: loc.latitude ?? null,
    longitude: loc.longitude ?? null,
    precision: loc.precision ?? null,
  };
}

// exported (mutation and recovery-quiz resolvers reuse it)
export function mapSituation(doc: any) {
  if (!doc) return null;
  return {
    id: String(doc._id),
    // guest situations have no user
    userId: doc.user_id ? String(doc.user_id) : null,
    location: mapLocation(doc.location),
    timeline: doc.timeline ?? null,
    disaster: doc.disaster ?? null,
    helpTypes: Array.isArray(doc.help_types) ? doc.help_types : [],
    helpDetails: Array.isArray(doc.help_details) ? doc.help_details : [],
    insurance: Array.isArray(doc.insurance) ? doc.insurance : [],
    homeStatus: doc.home_status ?? null,
    primaryResidence: doc.primary_residence ?? null,
    household: doc.household ?? [],
    femaApplied: doc.fema_applied ?? null,
    createdAt: doc.created_at ?? null,
    updatedAt: doc.updated_at ?? null,
  };
}

function mapResource(doc: any) {
  if (!doc) return null;
  return {
    id: String(doc._id),
    slug: doc.slug ?? null,
    resourceType: doc.resource_type ?? null,
    title: doc.title ?? null,
    content: doc.content ?? null,
    tags: doc.tags ?? { gate: [], requires: [], any: [] },
    sourceUrl: doc.source_url ?? null,
    lastChecked: doc.last_checked ?? null,
    sectionGates: doc.section_gates ?? null,
    guideType: doc.guide_type ?? null,
    createdAt: doc.created_at ?? null,
    updatedAt: doc.updated_at ?? null,
  };
}

function mapGuideResource(item: any) {
  return {
    resourceId: String(item.resource_id),
    progress: item.progress ?? null,
    saved: item.saved ?? false,
  };
}

function mapGuide(doc: any) {
  if (!doc) return null;
  return {
    id: String(doc._id),
    userId: String(doc.user_id),
    situation: String(doc.situation),
    guideType: doc.guide_type,
    resources: (doc.resources ?? []).map(mapGuideResource),
    filters: doc.filters ?? null,
    femaStatus: doc.fema_status ?? null,
    createdAt: doc.created_at ?? null,
    updatedAt: doc.updated_at ?? null,
  };
}

export const queryResolvers = {
  // users
  getUser: async (_: unknown, args: { id: string }, ctx: Context) => {
    requireSelfOrAdmin(ctx, args.id);
    const doc = await ctx.mongoDb.collection('users').findOne({ _id: new ObjectId(args.id) });
    return mapUser(doc);
  },

  getUserByEmail: async (_: unknown, args: { email: string }, ctx: Context) => {
    requireAdmin(ctx);
    const doc = await ctx.mongoDb
      .collection('users')
      .findOne({ email: args.email.toLowerCase().trim() });
    return mapUser(doc);
  },

  validateResetToken: async (_: unknown, args: { token: string }, ctx: Context) => {
    const hashedToken = crypto.createHash('sha256').update(args.token).digest('hex');
    const doc = await ctx.mongoDb.collection('users').findOne({
      reset_password_token: hashedToken,
      reset_password_expires: { $gt: new Date() },
    });
    return !!doc;
  },

  getUsers: async (_: unknown, args: { limit: number; offset: number }, ctx: Context) => {
    requireAdmin(ctx);
    const docs = await ctx.mongoDb
      .collection('users')
      .find()
      .skip(args.offset)
      .limit(clampLimit(args.limit))
      .toArray();
    return docs.map(mapUser);
  },

  // recovery situations
  getSituation: async (_: unknown, args: { id: string }, ctx: Context) => {
    requireAuth(ctx);
    const doc = await ctx.mongoDb.collection('situation').findOne({ _id: new ObjectId(args.id) });
    if (doc) requireSelfOrAdmin(ctx, String(doc.user_id));
    return mapSituation(doc);
  },

  getSituationsByUser: async (_: unknown, args: { userId: string }, ctx: Context) => {
    if (!ctx.userId) throw new Error('Authentication required');
    if (ctx.userId !== args.userId) throw new Error('Not authorized');
    const docs = await ctx.mongoDb
      .collection('situation')
      .find({ user_id: new ObjectId(args.userId) })
      .toArray();
    return docs.map(mapSituation);
  },

  // resources
  getResource: async (_: unknown, args: { id: string }, ctx: Context) => {
    const doc = await ctx.mongoDb.collection('resources').findOne({ _id: new ObjectId(args.id) });
    return mapResource(doc);
  },

  getResourceBySlug: async (_: unknown, args: { slug: string }, ctx: Context) => {
    const slug = normalizeResourceSlug(args.slug);
    const doc = await ctx.mongoDb.collection('resources').findOne({ slug });
    return mapResource(doc);
  },

  getResources: async (
    _: unknown,
    args: { resourceType?: string; guideType?: string; limit: number; offset: number },
    ctx: Context
  ) => {
    const filter: any = {};
    if (args.resourceType) filter.resource_type = args.resourceType;
    if (args.guideType) filter.guide_type = args.guideType;

    const docs = await ctx.mongoDb
      .collection('resources')
      .find(filter)
      .skip(args.offset)
      .limit(clampLimit(args.limit))
      .toArray();
    return docs.map(mapResource);
  },

  getMatchingResources: async (
    _: unknown,
    args: { guideType: string; filters?: Record<string, unknown> | null; limit: number },
    ctx: Context
  ) => {
    const filters = args.filters ?? {};
    const userTags = new Set(Array.isArray(filters.tags) ? filters.tags : []);
    const gate = typeof filters.gate === 'string' ? filters.gate : null;
    const docs = await ctx.mongoDb
      .collection('resources')
      .find({ guide_type: args.guideType })
      .limit(clampLimit(args.limit))
      .toArray();

    return docs
      .filter((doc: any) => {
        const tags = doc.tags ?? {};
        const requires = Array.isArray(tags.requires) ? tags.requires : [];
        const any = Array.isArray(tags.any) ? tags.any : [];
        const gates = Array.isArray(tags.gate) ? tags.gate : [];
        return (
          requires.every((tag: unknown) => userTags.has(tag)) &&
          (any.length === 0 || any.some((tag: unknown) => userTags.has(tag))) &&
          (gates.length === 0 || (gate !== null && gates.includes(gate)))
        );
      })
      .map(mapResource);
  },

  // guides
  getGuide: async (_: unknown, args: { id: string }, ctx: Context) => {
    requireAuth(ctx);
    const doc = await ctx.mongoDb.collection('guide').findOne({ _id: new ObjectId(args.id) });
    if (doc) requireSelfOrAdmin(ctx, String(doc.user_id));
    return mapGuide(doc);
  },

  getGuidesByUser: async (_: unknown, args: { userId: string }, ctx: Context) => {
    if (!ctx.userId) throw new Error('Authentication required');
    if (ctx.userId !== args.userId) throw new Error('Not authorized');
    const docs = await ctx.mongoDb
      .collection('guide')
      .find({ user_id: new ObjectId(args.userId) })
      .toArray();
    return docs.map(mapGuide);
  },

  getGuideBySituation: async (_: unknown, args: { situation: string }, ctx: Context) => {
    requireAuth(ctx);
    const doc = await ctx.mongoDb
      .collection('guide')
      .findOne({ situation: new ObjectId(args.situation) });
    if (doc) requireSelfOrAdmin(ctx, String(doc.user_id));
    return mapGuide(doc);
  },
};

// Field resolvers for nested relations
export const typeResolvers = {
  Situation: {
    user: async (parent: any, _: unknown, ctx: Context) => {
      if (!parent.userId) return null; // guest situation
      requireSelfOrAdmin(ctx, String(parent.userId));
      const doc = await ctx.mongoDb
        .collection('users')
        .findOne({ _id: new ObjectId(parent.userId) });
      return mapUser(doc);
    },
  },

  Guide: {
    user: async (parent: any, _: unknown, ctx: Context) => {
      requireSelfOrAdmin(ctx, String(parent.userId));
      const doc = await ctx.mongoDb
        .collection('users')
        .findOne({ _id: new ObjectId(parent.userId) });
      return mapUser(doc);
    },
  },

  GuideResource: {
    resource: async (parent: any, _: unknown, ctx: Context) => {
      const doc = await ctx.mongoDb
        .collection('resources')
        .findOne({ _id: new ObjectId(parent.resourceId) });
      return mapResource(doc);
    },
  },
};
