const RESOURCE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function normalizeResourceSlug(slug: string): string {
  const normalized = slug.trim().toLowerCase();
  if (!RESOURCE_SLUG_PATTERN.test(normalized)) {
    throw new Error('Resource slug must use lowercase letters, numbers, and single hyphens.');
  }
  return normalized;
}
