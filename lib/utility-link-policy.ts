import {isRetiredPath} from './retired-catalogue';
import {isPermanentlyRemovedPath} from './permanently-removed';

/** One rule for every link this site renders to a utility page: the page must
 * still answer 200. A retired page redirects and a pruned page answers 410, so a
 * card, a related-tool list or a worked-example list must drop both. Rendering a
 * link to either is a dead end for the reader, which is what
 * checks/verify-utility-links.mjs fails the build over. */
export function isLiveUtilityPath(path: string): boolean {
 return !isRetiredPath(path) && !isPermanentlyRemovedPath(path);
}
