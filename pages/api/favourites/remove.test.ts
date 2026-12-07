import { NextApiRequest, NextApiResponse } from 'next';
import {
  getFavouriteUserFromRequest,
  removeFavourite,
} from '../../../src/service/favourite-service';
import { checkUserLoggedIn } from '../../../src/service/user-service';
import handler from './remove';

jest.mock('../../../src/service/favourite-service', () => ({
  removeFavourite: jest.fn(),
  getFavouriteUserFromRequest: jest.fn(),
}));
jest.mock('../../../src/service/user-service', () => ({
  checkUserLoggedIn: jest.fn(),
}));
jest.mock('../../../src/utils/logger', () => ({
  logger: {
    error: jest.fn(),
    utils: { addErrorInfo: jest.fn((error) => error) },
  },
}));

const mockRemoveFavourite = removeFavourite as jest.Mock;
const mockGetUser = getFavouriteUserFromRequest as jest.Mock;
const mockCheckUserLoggedIn = checkUserLoggedIn as jest.Mock;

const SEARCH_REFERER =
  'https://find.example/grants?searchTerm=farming&page=2&favouriteAdded=grant123';

const getRequest = (overrides: Partial<NextApiRequest> = {}) =>
  ({
    method: 'POST',
    body: { grantId: 'grant123' },
    headers: { referer: SEARCH_REFERER },
    ...overrides,
  }) as NextApiRequest;

const getResponse = () => {
  const res = {
    status: jest.fn(),
    end: jest.fn(),
    setHeader: jest.fn(),
    redirect: jest.fn(),
  };
  res.status.mockReturnValue(res);
  return res as unknown as NextApiResponse & typeof res;
};

describe('remove favourite handler', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = {
      ...originalEnv,
      APPLICANT_HOST: 'https://apply.example',
      FAVOURITES_ENABLED: 'true',
    };
    mockGetUser.mockReturnValue({
      jwt: 'user-jwt',
      sub: 'user-sub',
      email: 'test@test.com',
    });
    mockCheckUserLoggedIn.mockResolvedValue(true);
    mockRemoveFavourite.mockResolvedValue(undefined);
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('should remove the favourite and return to the same search results', async () => {
    const res = getResponse();

    await handler(getRequest(), res);

    expect(mockCheckUserLoggedIn).toHaveBeenCalledWith('user-jwt');
    expect(mockRemoveFavourite).toHaveBeenCalledWith({
      sub: 'user-sub',
      contentfulGrantId: 'grant123',
    });
    expect(res.redirect).toHaveBeenCalledWith(
      303,
      '/grants?searchTerm=farming&page=2&favouriteRemoved=grant123',
    );
  });

  it('should return 404 when favourites are switched off', async () => {
    process.env.FAVOURITES_ENABLED = 'false';
    const res = getResponse();

    await handler(getRequest(), res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(mockRemoveFavourite).not.toHaveBeenCalled();
  });

  it('should only accept POST', async () => {
    const res = getResponse();

    await handler(getRequest({ method: 'GET' }), res);

    expect(res.setHeader).toHaveBeenCalledWith('Allow', 'POST');
    expect(res.status).toHaveBeenCalledWith(405);
    expect(mockRemoveFavourite).not.toHaveBeenCalled();
  });

  it('should send a user whose session has ended to sign in', async () => {
    mockCheckUserLoggedIn.mockResolvedValue(false);
    const res = getResponse();

    await handler(getRequest(), res);

    expect(res.redirect).toHaveBeenCalledWith(303, 'https://apply.example');
    expect(mockRemoveFavourite).not.toHaveBeenCalled();
  });

  it('should not remove anything for an invalid grant ID', async () => {
    const res = getResponse();

    await handler(getRequest({ body: { grantId: 'not a valid id!' } }), res);

    expect(mockRemoveFavourite).not.toHaveBeenCalled();
    expect(res.redirect).toHaveBeenCalledWith(
      303,
      '/grants?searchTerm=farming&page=2',
    );
  });

  it('should return to the search results with an error when removing fails', async () => {
    mockRemoveFavourite.mockRejectedValue(new Error('backend down'));
    const res = getResponse();

    await handler(getRequest(), res);

    expect(res.redirect).toHaveBeenCalledWith(
      303,
      '/grants?searchTerm=farming&page=2&favouriteRemoveError=grant123',
    );
  });
});
