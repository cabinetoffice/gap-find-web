import { removeFavourite } from '../../../src/service/favourite-service';
import { FAVOURITE_QUERY_PARAMS } from '../../../src/utils/constants';
import { createFavouriteHandler } from '../../../src/utils/favouriteHandler';

export default createFavouriteHandler({
  action: (user, grantId) =>
    removeFavourite({ sub: user.sub, contentfulGrantId: grantId }),
  failureLogMessage: 'Failed to remove favourite',
  successParam: FAVOURITE_QUERY_PARAMS.REMOVED,
  errorParam: FAVOURITE_QUERY_PARAMS.REMOVE_ERROR,
});
