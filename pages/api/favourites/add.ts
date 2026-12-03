import { addFavourite } from '../../../src/service/favourite-service';
import { FAVOURITE_QUERY_PARAMS } from '../../../src/utils/constants';
import { createFavouriteHandler } from '../../../src/utils/favouriteHandler';

export default createFavouriteHandler({
  action: (user, grantId) =>
    addFavourite({
      sub: user.sub,
      emailAddress: user.email,
      contentfulGrantId: grantId,
    }),
  failureLogMessage: 'Failed to add favourite',
  successParam: FAVOURITE_QUERY_PARAMS.ADDED,
  errorParam: FAVOURITE_QUERY_PARAMS.ERROR,
});
