import { NextApiRequest, NextApiResponse } from 'next';
import {
  FavouriteUser,
  getFavouriteUserFromRequest,
} from '../service/favourite-service';
import { checkUserLoggedIn } from '../service/user-service';
import { FAVOURITE_QUERY_PARAMS } from './constants';
import { isFavouritesEnabled } from './featureFlags';
import { logger } from './logger';

const SEARCH_PAGE = '/grants';
const CONTENTFUL_ID_REGEX = /^[A-Za-z0-9_-]{1,64}$/;

type FavouriteQueryParam =
  (typeof FAVOURITE_QUERY_PARAMS)[keyof typeof FAVOURITE_QUERY_PARAMS];

/**
 * Sends the user back to the search results they came from, keeping their
 * search and filters. Only the search page path is ever used, so this can't
 * redirect anywhere else.
 */
export const buildReturnUrl = (
  referer: string | undefined,
  result?: { param: FavouriteQueryParam; grantId: string },
) => {
  const target = new URL(SEARCH_PAGE, 'http://localhost');

  try {
    const previous = new URL(referer ?? '');
    if (previous.pathname === SEARCH_PAGE) target.search = previous.search;
  } catch {
    // No referer or not a URL: fall back to the search page
  }

  Object.values(FAVOURITE_QUERY_PARAMS).forEach((param) =>
    target.searchParams.delete(param),
  );
  if (result) target.searchParams.set(result.param, result.grantId);

  return `${target.pathname}${target.search}`;
};

const isLoggedIn = async (jwt: string, req: NextApiRequest) => {
  try {
    return Boolean(await checkUserLoggedIn(jwt));
  } catch (error) {
    logger.error(
      'Failed to check user is logged in',
      logger.utils.addErrorInfo(error, req),
    );
    return false;
  }
};

type FavouriteHandlerOptions = {
  action: (user: FavouriteUser, grantId: string) => Promise<unknown>;
  failureLogMessage: string;
  successParam: FavouriteQueryParam;
  errorParam: FavouriteQueryParam;
};

/**
 * Builds a favourite form route (add or remove). The middleware has already
 * checked the CSRF token. This checks the user is logged in and the grant ID
 * is valid, runs the action, then returns the user to their search results
 * with the result in the address so the page can show a banner.
 */
export const createFavouriteHandler =
  ({
    action,
    failureLogMessage,
    successParam,
    errorParam,
  }: FavouriteHandlerOptions) =>
  async (req: NextApiRequest, res: NextApiResponse) => {
    if (!isFavouritesEnabled()) return res.status(404).end();

    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return res.status(405).end(`Method ${req.method} Not Allowed`);
    }

    const user = getFavouriteUserFromRequest(req);
    if (!user || !(await isLoggedIn(user.jwt, req))) {
      return res.redirect(303, process.env.APPLICANT_HOST);
    }

    const grantId =
      typeof req.body?.grantId === 'string' ? req.body.grantId.trim() : '';
    if (!CONTENTFUL_ID_REGEX.test(grantId)) {
      return res.redirect(303, buildReturnUrl(req.headers.referer));
    }

    try {
      await action(user, grantId);
    } catch (error) {
      logger.error(failureLogMessage, logger.utils.addErrorInfo(error, req));
      return res.redirect(
        303,
        buildReturnUrl(req.headers.referer, { param: errorParam, grantId }),
      );
    }

    return res.redirect(
      303,
      buildReturnUrl(req.headers.referer, { param: successParam, grantId }),
    );
  };
