import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRouter } from 'next/router';
import BrowseGrants, { getServerSideProps } from '../../pages/grants/index';
import { ElasticSearchService } from '../../src/service/elastic_service';
import { fetchFilters } from '../../src/utils/contentFulPage';
import { clearFiltersFromQuery } from '../../src/utils/transform';
import { renderWithRouter } from '../../src/utils/test/render';
import { getFavouriteGrantIdsForRequest } from '../../src/service/favourite-service';
import { AppContext, AuthContext } from '../../pages/_app';

jest.mock('next/router', () => {
  return {
    useRouter: jest.fn(),
  };
});
jest.mock('../../src/utils/transform', () => ({
  ...jest.requireActual('../../src/utils/transform'),
  clearFiltersFromQuery: jest.fn(),
}));
jest.mock('../../src/utils/contentFulPage');
jest.mock('../../src/service/favourite-service', () => ({
  getFavouriteGrantIdsForRequest: jest.fn(() => Promise.resolve([])),
}));

const mockGrant = {
  grantName: 'Some Grant Name',
  label: 'label',
  grantLocation: ['location one', 'location two'],
  grantApplicantType: ['applicant type one', 'applicant type two'],
  grantShortDescription: 'Some grant description blah blah blah',
  grantFunder: 'Grant Funder',
  grantMinimumAwardDisplay: '£500',
  grantMaximumAwardDisplay: '£10,000',
  grantTotalAwardDisplay: '£100 million',
  grantApplicationOpenDate: '2022-02-03T00:02+00:00',
  grantApplicationCloseDate: '2022-04-03T00:02+00:00',
};

const mockFilters = [
  {
    display: 'Who can apply',
    index_name: 'fields.grantApplicationType.en-US',
    sublevel: [
      {
        display: 'Personal / individual',
        id: '1',
      },
      {
        display: 'Public sector',
        id: '2',
      },
      {
        display: 'Private sector',
        id: '3',
      },
      {
        display: 'Non profit',
        id: '4',
      },
    ],
  },
];

const component = (
  <BrowseGrants
    searchResult={[mockGrant]}
    searchTerm="search"
    searchHeading="Search grants"
    filters={mockFilters}
    errors={[]}
    filterObj={{ fieldsgrantApplicationTypeenUS: '', errors: [] }}
    totalGrants={1}
    query={{}}
  />
);

const invalidFilterComponent = (
  <BrowseGrants
    searchResult={[mockGrant]}
    searchTerm="search"
    searchHeading="Search grants"
    filters={mockFilters}
    errors={[{ field: 'datepicker', error: 'Test' }]}
    filterObj={{ errors: [{ field: 'datepicker', error: 'Test' }] }}
    totalGrants={1}
    query={{}}
  />
);

const midnightGrantComponent = (
  <BrowseGrants
    searchResult={[
      {
        ...mockGrant,
        grantApplicationOpenDate: '2022-02-03T00:00+00:00',
        grantApplicationCloseDate: '2022-04-03T00:00+00:00',
      },
    ]}
    searchTerm="search"
    searchHeading="Search grants"
    filters={mockFilters}
    errors={[{ field: 'datepicker', error: 'Test' }]}
    filterObj={{ errors: [{ field: 'datepicker', error: 'Test' }] }}
    totalGrants={1}
    query={{}}
  />
);

const middayGrantComponent = (
  <BrowseGrants
    searchResult={[
      {
        ...mockGrant,
        grantApplicationOpenDate: '2022-02-03T12:00+00:00',
        grantApplicationCloseDate: '2022-04-03T12:00+00:00',
      },
    ]}
    searchTerm="search"
    searchHeading="Search grants"
    filters={mockFilters}
    errors={[{ field: 'datepicker', error: 'Test' }]}
    filterObj={{ errors: [{ field: 'datepicker', error: 'Test' }] }}
    totalGrants={1}
    query={{}}
  />
);

let pushMock = jest.fn();

describe('Rendering the browse grants page', () => {
  beforeAll(() => {
    useRouter.mockReturnValue({
      route: '/',
      prefetch: jest.fn(() => Promise.resolve()),
      back: jest.fn(),
      push: pushMock,
      query: { page: '1' },
    });
  });

  it('Should render a back button', () => {
    renderWithRouter(component);
    expect(screen.getByText('Back')).toBeDefined();
  });

  it('renders error message when error array in props is populated', () => {
    renderWithRouter(invalidFilterComponent);
    expect(
      screen.getByRole('heading', { name: 'There is a problem' }),
    ).toBeDefined();

    const summaryDatepicker = screen.getByRole('link', {
      name: 'Test',
    });

    expect(summaryDatepicker).toBeDefined();
    expect(summaryDatepicker).toHaveAttribute('href', '#datepicker');
    expect(summaryDatepicker).toHaveTextContent('Test');
  });

  it('should have a back button that retains search terms and goes back', () => {
    renderWithRouter(component);
    expect(screen.getByText('Back')).toHaveAttribute(
      'href',
      '/?searchTerm=search',
    );
  });

  it('Should render grant title link', () => {
    renderWithRouter(component);
    expect(screen.getByRole('link', { name: 'Some Grant Name' })).toBeDefined();
    expect(
      screen.getByRole('link', { name: 'Some Grant Name' }),
    ).toHaveAttribute('href', '/grants/label');
  });

  it('Should render grant description', () => {
    renderWithRouter(component);
    expect(
      screen.getByText('Some grant description blah blah blah'),
    ).toBeDefined();
  });

  it('Should render grant location', () => {
    renderWithRouter(component);
    expect(screen.getByText('Location')).toBeDefined();
    expect(screen.getByText('location one, location two')).toBeDefined();
  });

  it('Should render grant funder', () => {
    renderWithRouter(component);
    expect(screen.getByText('Funding organisation')).toBeDefined();
    expect(screen.getByText('Grant Funder')).toBeDefined();
  });

  it('Should render grant applicant type', () => {
    renderWithRouter(component);
    expect(screen.getAllByText('Who can apply')).toHaveLength(2);
    expect(
      screen.getByText('applicant type one, applicant type two'),
    ).toBeDefined();
  });

  it('Should render grant amount', () => {
    renderWithRouter(component);
    expect(screen.getByText('How much you can get')).toBeDefined();
    expect(screen.getByText('From £500 to £10,000')).toBeDefined();
  });

  it('Should render grant size', () => {
    renderWithRouter(component);
    expect(screen.getByText('Total size of grant scheme')).toBeDefined();
    expect(screen.getByText('£100 million')).toBeDefined();
  });

  it('Should render grant opening date without a suffix', () => {
    renderWithRouter(component);
    expect(
      screen.getByText((content, element) => {
        return (
          element.tagName.toLowerCase() === 'dt' && content === 'Opening date'
        );
      }),
    ).toBeDefined();
    expect(screen.getByText('3 February 2022, 12:02am')).toBeDefined();
  });

  it('Should render grant closing date without a suffix', () => {
    renderWithRouter(component);
    expect(
      screen.getByText((content, element) => {
        return (
          element.tagName.toLowerCase() === 'dt' && content === 'Closing date'
        );
      }),
    ).toBeDefined();
    expect(screen.getByText('3 April 2022, 12:02am')).toBeDefined();
  });

  it('Should render grant opening date with (Midnight)', () => {
    renderWithRouter(midnightGrantComponent);
    expect(
      screen.getByText((content, element) => {
        return (
          element.tagName.toLowerCase() === 'dt' && content === 'Opening date'
        );
      }),
    ).toBeDefined();
    const date = screen.getByText('3 February 2022, 12:01am');
    expect(date).toBeDefined();
    expect(date.parentElement.textContent).toContain('(Midnight)');
  });

  it('Should render grant closing date with (Midnight)', () => {
    renderWithRouter(midnightGrantComponent);
    expect(
      screen.getByText((content, element) => {
        return (
          element.tagName.toLowerCase() === 'dt' && content === 'Closing date'
        );
      }),
    ).toBeDefined();
    const date = screen.getByText('2 April 2022, 11:59pm');
    expect(date).toBeDefined();
    expect(date.parentElement.textContent).toContain('(Midnight)');
  });

  it('Should render grant opening date with (Midday)', () => {
    renderWithRouter(middayGrantComponent);
    expect(
      screen.getByText((content, element) => {
        return (
          element.tagName.toLowerCase() === 'dt' && content === 'Opening date'
        );
      }),
    ).toBeDefined();
    const date = screen.getByText('3 February 2022, 12:00pm');
    expect(date).toBeDefined();
    expect(date.parentElement.textContent).toContain('(Midday)');
  });

  it('Should render grant closing date with (Midday)', () => {
    renderWithRouter(middayGrantComponent);
    expect(
      screen.getByText((content, element) => {
        return (
          element.tagName.toLowerCase() === 'dt' && content === 'Closing date'
        );
      }),
    ).toBeDefined();
    const date = screen.getByText('3 April 2022, 12:00pm');
    expect(date).toBeDefined();
    expect(date.parentElement.textContent).toContain('(Midday)');
  });

  it('Should render a label for the search form', () => {
    renderWithRouter(component);
    expect(screen.getByText('Search grants')).toBeDefined();
  });

  it('Should render filters', () => {
    renderWithRouter(component);
    expect(
      screen.getByRole('heading', { name: 'Who can apply' }),
    ).toBeDefined();
    expect(screen.getByText('Personal / individual')).toBeDefined();
    expect(screen.getByText('Public sector')).toBeDefined();
    expect(screen.getByText('Private sector')).toBeDefined();
    expect(screen.getByText('Non profit')).toBeDefined();
    expect(screen.getByText('Date added')).toBeDefined();
  });

  it('Should render sort by options if theres 1 or more grants', () => {
    renderWithRouter(component);
    expect(screen.getByTestId('js-select')).toBeDefined();
    const options = screen.getAllByRole('option');
    expect(options[0].innerText).toEqual('Opening date');
    expect(options[0]).toHaveAttribute('data-value', 'openingDate');
    expect(options[1].innerText).toEqual('Closing date');
    expect(options[1]).toHaveAttribute('data-value', 'closingDate');
    expect(options[2].innerText).toEqual('Grant value: High to low');
    expect(options[2]).toHaveAttribute('data-value', 'maxValue');
    expect(options[3].innerText).toEqual('Grant value: Low to high');
    expect(options[3]).toHaveAttribute('data-value', 'minValue');
  });

  it('Should push new query when sort by is changed', () => {
    renderWithRouter(component);
    expect(screen.getByTestId('js-select')).toBeDefined();
    let options = screen.getAllByRole('option');
    userEvent.click(screen.getByRole('combobox', { name: 'Sort by' }));
    userEvent.click(options[1]);
    expect(pushMock).toHaveBeenCalledTimes(1);
    expect(pushMock).toHaveBeenCalledWith({
      query: expect.objectContaining({ sortBy: 'closingDate' }),
    });
  });
});

describe('getServerSideProps', () => {
  let elasticSearchServiceMock;
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.FAVOURITES_ENABLED = 'false';

    fetchFilters.mockReturnValue(mockFilters);

    elasticSearchServiceMock = jest
      .spyOn(ElasticSearchService.prototype, 'search')
      .mockImplementationOnce(() => {
        return {
          parsedElasticResults: [
            {
              grantName: 'test grant',
            },
          ],
          totalGrants: 1,
        };
      });
  });

  afterEach(() => {
    expect(elasticSearchServiceMock).toHaveBeenCalledTimes(1);
  });

  const getExpectedResult = ({
    searchTerm = '',
    errors = [],
    searchTermInvalid = false,
  } = {}) => ({
    props: {
      searchResult: [
        {
          grantName: 'test grant',
        },
      ],
      sortBy: 'default',
      filters: [
        {
          display: 'Who can apply',
          index_name: 'fields.grantApplicationType.en-US',
          sublevel: [
            {
              display: 'Personal / individual',
              id: '1',
            },
            {
              display: 'Public sector',
              id: '2',
            },
            {
              display: 'Private sector',
              id: '3',
            },
            {
              display: 'Non profit',
              id: '4',
            },
          ],
        },
      ],
      searchTerm: !searchTermInvalid ? searchTerm : '',
      searchHeading: 'Search grants',
      filterObj: {
        errors: [],
      },
      errors,
      totalGrants: 1,
      query: searchTerm ? { searchTerm, href: '/grants' } : { href: '/grants' },
      currentPage: '1',
      titleContent: ` Searching for \n  ${
        searchTerm && !searchTermInvalid ? searchTerm : 'all grants'
      }, \n  1 \n   \n  result  \n- Find a grant`,
      favouriteGrantIds: [],
      favouriteAddedGrantName: null,
      favouriteErrorGrantName: null,
      favouriteRemovedGrantName: null,
      favouriteRemoveErrorGrantName: null,
      favouritesEnabled: false,
      csrfToken: null,
    },
  });

  it('searches elastic service with blank searchTerm if none passed', async () => {
    const result = await getServerSideProps({ query: {} });

    expect(result).toStrictEqual(getExpectedResult());
  });

  it('searches elastic service with blank search term and returns error if searchTerm > 100 chars', async () => {
    const longSearchTerm =
      '12345678901234567890123456789012345678901234567890123456789012345678901234567890123456789012345678901';

    const result = await getServerSideProps({
      query: { searchTerm: longSearchTerm },
    });

    expect(result).toStrictEqual(
      getExpectedResult({
        searchTerm: longSearchTerm,
        errors: [
          {
            error: 'Search term must be 100 characters or less',
            field: 'searchAgainTermInput',
          },
        ],
        searchTermInvalid: true,
      }),
    );
  });

  it('searches elastic service using passed search term', async () => {
    const result = await getServerSideProps({
      query: { searchTerm: 'unit test search' },
    });

    expect(result).toStrictEqual(
      getExpectedResult({ searchTerm: 'unit test search' }),
    );
  });

  describe('filters', () => {
    const query = {
      clearFilters: 'true',
      searchTerm: 'unit test search',
      'fields.grantApplicantType.en-US': 4,
      'from-day': '9',
      'from-month': '5',
      'from-year': '2022',
      'to-day': '16',
      'to-month': '5',
      'to-year': '2022',
    };
    const mockResponseAfterClear = { searchTerm: 'unit test search' };
    beforeEach(() =>
      clearFiltersFromQuery.mockReturnValue(mockResponseAfterClear),
    );

    it('should retrieve available filters from contentful', async () => {
      const result = await getServerSideProps({
        query: { searchTerm: 'unit test search' },
      });
      expect(fetchFilters).toHaveBeenCalledTimes(1);
      expect(result.props).toEqual(
        expect.objectContaining({ filters: mockFilters }),
      );
    });

    it('should clear filters from query when requested', async () => {
      const result = await getServerSideProps({ query });

      expect(result.props).toEqual(
        expect.objectContaining({ filterObj: { errors: [] } }),
      );
    });

    it('should clear date range filters from query when requested', async () => {
      const query = {
        clearDateFilters: 'true',
        searchTerm: 'unit test search',
        'fields.grantApplicantType.en-US': 4,
        'from-day': '9',
        'from-month': '5',
        'from-year': '2022',
        'to-day': '16',
        'to-month': '5',
        'to-year': '2022',
      };
      const mockResponseAfterClear = { searchTerm: 'unit test search' };
      clearFiltersFromQuery.mockReturnValue(mockResponseAfterClear);

      await getServerSideProps({
        query,
      });
      expect(clearFiltersFromQuery).toHaveBeenCalledTimes(1);
      expect(clearFiltersFromQuery).toHaveBeenCalledWith(query, ['from', 'to']);
    });
  });

  describe('sorting', () => {
    it('should assign a default sort if none is provided', async () => {
      const result = await getServerSideProps({
        query: { searchTerm: 'unit test search' },
      });
      expect(result.props.sortBy).toBe('default');
    });

    it('should use sort provided in query', async () => {
      const result = await getServerSideProps({
        query: { searchTerm: 'unit test search', sortBy: 'openingDate' },
      });
      expect(result.props.sortBy).toBe('openingDate');
    });
  });

  describe('pagination', () => {
    it('should call search from elastic search class with pagination properties if present', async () => {
      await getServerSideProps({
        query: { searchTerm: 'unit test search', skip: 10, limit: 10, page: 2 },
      });
      expect(elasticSearchServiceMock).toHaveBeenCalledWith(
        'unit test search',
        [],
        10,
        2,
        'default',
      );
    });

    it('should use default pagination properties if none provided', async () => {
      await getServerSideProps({
        query: { searchTerm: 'unit test search' },
      });
      expect(elasticSearchServiceMock).toHaveBeenCalledWith(
        'unit test search',
        [],
        10,
        '1',
        'default',
      );
    });
  });

  describe('searchHeading', () => {
    it('should use the default heading if no dates are provided', async () => {
      const result = await getServerSideProps({ query: {} });
      expect(result.props.searchHeading).toBe('Search grants');
    });

    it('should display date if results are filtered by a date range', async () => {
      const mockDateFilterQuery = {
        'from-day': '9',
        'from-month': '5',
        'from-year': '2022',
        'to-day': '16',
        'to-month': '5',
        'to-year': '2022',
      };

      const result = await getServerSideProps({ query: mockDateFilterQuery });
      expect(result.props.searchHeading).toBe(
        'Showing grants added between 9 May 2022 to 16 May 2022',
      );
    });
  });
});

describe('favourites', () => {
  const grantWithId = { ...mockGrant, id: 'grant123' };

  const renderPage = ({
    isUserLoggedIn = false,
    oneLoginEnabled = 'true',
    ...props
  } = {}) =>
    renderWithRouter(
      <AppContext.Provider value={{ oneLoginEnabled }}>
        <AuthContext.Provider value={{ isUserLoggedIn }}>
          <BrowseGrants
            searchResult={[grantWithId]}
            searchTerm="search"
            searchHeading="Search grants"
            filters={mockFilters}
            errors={[]}
            filterObj={{ errors: [] }}
            totalGrants={1}
            query={{}}
            csrfToken="token-123"
            favouritesEnabled
            {...props}
          />
        </AuthContext.Provider>
      </AppContext.Provider>,
    );

  const addButton = () =>
    screen.queryByRole('button', {
      name: /^Save this grant ?: Some Grant Name$/,
    });

  describe('rendering', () => {
    let replaceMock;

    beforeEach(() => {
      replaceMock = jest.fn();
      useRouter.mockReturnValue({
        pathname: '/grants',
        push: jest.fn(),
        replace: replaceMock,
        query: { searchTerm: 'search' },
      });
    });

    it('should not show the add to favourites mark when logged out', () => {
      renderPage({ isUserLoggedIn: false });
      expect(addButton()).not.toBeInTheDocument();
    });

    it('should not show the mark when One Login is not enabled', () => {
      renderPage({ isUserLoggedIn: true, oneLoginEnabled: 'false' });
      expect(addButton()).not.toBeInTheDocument();
    });

    it('should show the add to favourites mark when logged in', () => {
      renderPage({ isUserLoggedIn: true });
      expect(addButton()).toBeInTheDocument();
      expect(addButton()).toHaveAttribute('form', 'add-favourite-form');
      expect(
        document.querySelector('#add-favourite-form input[name="_csrf"]'),
      ).toHaveValue('token-123');
    });

    it('should not show the mark when favourites are switched off', () => {
      renderPage({ isUserLoggedIn: true, favouritesEnabled: false });
      expect(addButton()).not.toBeInTheDocument();
      expect(document.querySelector('#add-favourite-form')).toBeNull();
    });

    it('should not show the mark when there is no CSRF token', () => {
      renderPage({ isUserLoggedIn: true, csrfToken: null });
      expect(addButton()).not.toBeInTheDocument();
      expect(document.querySelector('#add-favourite-form')).toBeNull();
    });

    it('should not render the favourite form when logged out', () => {
      renderPage({ isUserLoggedIn: false });
      expect(document.querySelector('#add-favourite-form')).toBeNull();
    });

    it('should show grants already saved with a Saved button that removes them', () => {
      renderPage({ isUserLoggedIn: true, favouriteGrantIds: ['grant123'] });
      expect(addButton()).not.toBeInTheDocument();
      expect(
        screen.getByRole('button', {
          name: /^Saved ?: remove Some Grant Name from favourites$/,
        }),
      ).toHaveAttribute('formaction', '/api/favourites/remove');
    });

    it('should confirm when a grant has been added', () => {
      renderPage({
        isUserLoggedIn: true,
        favouriteAddedGrantName: 'Some Grant Name',
      });
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Some Grant Name has been saved.',
      );
    });

    it('should show an error when a grant could not be added', () => {
      renderPage({
        isUserLoggedIn: true,
        favouriteErrorGrantName: 'Some Grant Name',
      });
      expect(
        screen.getByText(
          'Sorry, we could not save Some Grant Name. Please try again later.',
        ),
      ).toBeInTheDocument();
    });

    it('should confirm when a grant has been removed', () => {
      renderPage({
        isUserLoggedIn: true,
        favouriteRemovedGrantName: 'Some Grant Name',
      });
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Some Grant Name has been removed from your favourites.',
      );
    });

    it('should show an error when a grant could not be removed', () => {
      renderPage({
        isUserLoggedIn: true,
        favouriteRemoveErrorGrantName: 'Some Grant Name',
      });
      expect(
        screen.getByText(
          'Sorry, we could not remove Some Grant Name from your favourites. Please try again later.',
        ),
      ).toBeInTheDocument();
    });

    it('should remove the favourite result from the address after showing it', () => {
      useRouter.mockReturnValue({
        pathname: '/grants',
        push: jest.fn(),
        replace: replaceMock,
        query: { searchTerm: 'search', favouriteAdded: 'grant123' },
      });

      renderPage({ isUserLoggedIn: true });

      expect(replaceMock).toHaveBeenCalledWith(
        { pathname: '/grants', query: { searchTerm: 'search' } },
        undefined,
        { shallow: true, scroll: false },
      );
    });

    it('should not change the address when there is no favourite result', () => {
      renderPage({ isUserLoggedIn: true });
      expect(replaceMock).not.toHaveBeenCalled();
    });
  });

  describe('getServerSideProps', () => {
    const req = { cookies: {}, headers: {} };

    beforeEach(() => {
      jest.clearAllMocks();
      process.env.FAVOURITES_ENABLED = 'true';
      fetchFilters.mockReturnValue(mockFilters);
      jest
        .spyOn(ElasticSearchService.prototype, 'search')
        .mockImplementationOnce(() => ({
          parsedElasticResults: [
            { id: 'grant123', grantName: 'Some Grant Name' },
          ],
          totalGrants: 1,
        }));
    });

    it('should not look up favourites when switched off', async () => {
      process.env.FAVOURITES_ENABLED = 'false';
      const res = { getHeader: jest.fn(() => 'token-123') };

      const result = await getServerSideProps({
        query: { favouriteAdded: 'grant123' },
        req,
        res,
      });

      expect(getFavouriteGrantIdsForRequest).not.toHaveBeenCalled();
      expect(result.props).toEqual(
        expect.objectContaining({
          favouritesEnabled: false,
          favouriteGrantIds: [],
          favouriteAddedGrantName: null,
          csrfToken: null,
        }),
      );
    });

    it('should return the CSRF token set by the middleware', async () => {
      const res = {
        getHeader: jest.fn((name) =>
          name === 'x-csrf-token' ? 'token-123' : undefined,
        ),
      };

      const result = await getServerSideProps({ query: {}, req, res });

      expect(result.props.csrfToken).toBe('token-123');
    });

    it('should return no CSRF token when the middleware did not set one', async () => {
      const res = { getHeader: jest.fn(() => undefined) };

      const result = await getServerSideProps({ query: {}, req, res });

      expect(result.props.csrfToken).toBeNull();
    });

    it('should return the user’s favourite grant IDs', async () => {
      getFavouriteGrantIdsForRequest.mockResolvedValueOnce(['grant123']);

      const result = await getServerSideProps({ query: {}, req });

      expect(getFavouriteGrantIdsForRequest).toHaveBeenCalledWith(req);
      expect(result.props.favouriteGrantIds).toStrictEqual(['grant123']);
    });

    it('should return the name of the grant just added', async () => {
      const result = await getServerSideProps({
        query: { favouriteAdded: 'grant123' },
        req,
      });

      expect(result.props.favouriteAddedGrantName).toBe('Some Grant Name');
      expect(result.props.favouriteErrorGrantName).toBeNull();
    });

    it('should return the name of the grant that could not be added', async () => {
      const result = await getServerSideProps({
        query: { favouriteError: 'grant123' },
        req,
      });

      expect(result.props.favouriteErrorGrantName).toBe('Some Grant Name');
      expect(result.props.favouriteAddedGrantName).toBeNull();
    });

    it('should not confirm a grant that is not in the results', async () => {
      const result = await getServerSideProps({
        query: { favouriteAdded: 'another-grant' },
        req,
      });

      expect(result.props.favouriteAddedGrantName).toBeNull();
    });

    it('should return the name of the grant just removed', async () => {
      const result = await getServerSideProps({
        query: { favouriteRemoved: 'grant123' },
        req,
      });

      expect(result.props.favouriteRemovedGrantName).toBe('Some Grant Name');
      expect(result.props.favouriteRemoveErrorGrantName).toBeNull();
      expect(result.props.favouriteAddedGrantName).toBeNull();
    });

    it('should return the name of the grant that could not be removed', async () => {
      const result = await getServerSideProps({
        query: { favouriteRemoveError: 'grant123' },
        req,
      });

      expect(result.props.favouriteRemoveErrorGrantName).toBe(
        'Some Grant Name',
      );
      expect(result.props.favouriteRemovedGrantName).toBeNull();
    });
  });
});
