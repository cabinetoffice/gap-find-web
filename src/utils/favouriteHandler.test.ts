import { buildReturnUrl } from './favouriteHandler';

describe('buildReturnUrl', () => {
  it('should keep the search query from the search page', () => {
    expect(buildReturnUrl('https://find.example/grants?searchTerm=a')).toBe(
      '/grants?searchTerm=a',
    );
  });

  it('should replace any earlier favourite result', () => {
    expect(
      buildReturnUrl(
        'https://find.example/grants?searchTerm=a&favouriteAdded=old&favouriteError=old&favouriteRemoved=old&favouriteRemoveError=old',
        { param: 'favouriteRemoved', grantId: 'new' },
      ),
    ).toBe('/grants?searchTerm=a&favouriteRemoved=new');
  });

  it.each([
    undefined,
    'not a url',
    'https://evil.example/somewhere?x=1',
    'https://find.example//evil.example/grants',
    'https://find.example/grants/some-grant',
  ])('should go to the plain search page for referer %p', (referer) => {
    expect(buildReturnUrl(referer)).toBe('/grants');
  });
});
