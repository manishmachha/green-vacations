/**
 * Starter photography is hot-linked from Unsplash (Unsplash License). Replace it with
 * the company's own photographs from the admin portal as they become available.
 */
export const photo = (id: string, width = 1600): string =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=75`;
