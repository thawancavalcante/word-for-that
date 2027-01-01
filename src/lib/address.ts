import { SITE_URL } from '../config';

/** The one address of a page, whatever form the build or the browser gives its path. */
export const pageAddress = (path: string) => SITE_URL + (path.replace(/(\/index)?\.html$/, '').replace(/\/$/, '') || '/');

/** The picture that a chat shows for a page. tools/share-images.mjs makes the files. */
export const shareImage = (path: string) => `${SITE_URL}/share${pageAddress(path).slice(SITE_URL.length).replace(/^\/$/, '/home')}.png`;
