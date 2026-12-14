declare module 'js-yaml' {
  export const JSON_SCHEMA: unknown;
  export function load(source: string, options: { schema: unknown; maxDepth: number }): unknown;
  export function dump(
    input: unknown,
    options: { schema: unknown; forceQuotes: boolean; lineWidth: number; noRefs: boolean },
  ): string;
}
