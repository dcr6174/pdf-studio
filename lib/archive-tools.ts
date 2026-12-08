export const archiveTools = [
  { slug: 'create-zip', title: 'Create ZIP', description: 'Bundle several files into one ZIP without uploading them.' },
  { slug: 'browse-zip', title: 'Browse & extract ZIP', description: 'Inspect archive contents and download individual files without unpacking the whole ZIP.' },
  { slug: 'batch-rename', title: 'Batch rename files', description: 'Add numbered names while retaining file extensions, then download the renamed copies as a ZIP.' },
] as const;

export type ArchiveSlug = typeof archiveTools[number]['slug'];
export const archiveLimits = { input: 64 * 1024 * 1024, single: 32 * 1024 * 1024, entries: 300, directory: 1024 * 1024 };
