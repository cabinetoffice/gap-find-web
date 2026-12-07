import { render, screen } from '@testing-library/react';
import {
  FavouriteForm,
  FavouriteMark,
} from '../../../src/components/search-page/favourite-mark/FavouriteMark';

describe('FavouriteMark', () => {
  it('should render a button that submits the grant with the favourite form', () => {
    render(
      <>
        <form action="/grants" method="GET">
          <FavouriteMark
            grantId="grant123"
            grantName="Farming Fund"
            isFavourite={false}
          />
        </form>
        <FavouriteForm csrfToken="token-123" />
      </>,
    );

    const button = screen.getByRole('button', {
      // jsdom puts a space before the visually hidden text; browsers do not
      name: /^Save this grant ?: Farming Fund$/,
    });
    expect(button).toHaveTextContent('Save this grant');
    expect(button).toHaveAttribute('type', 'submit');
    expect(button).toHaveAttribute('form', 'add-favourite-form');
    expect(button.form).toHaveAttribute('action', '/api/favourites/add');
    expect(button.form).toHaveAttribute('method', 'post');
    expect(button).toHaveAttribute('name', 'grantId');
    expect(button).toHaveAttribute('value', 'grant123');
  });

  it('should show a saved grant as a Saved button that removes it', () => {
    render(
      <>
        <FavouriteMark
          grantId="grant123"
          grantName="Farming Fund"
          isFavourite={true}
        />
        <FavouriteForm csrfToken="token-123" />
      </>,
    );

    const button = screen.getByRole('button', {
      // jsdom puts a space before the visually hidden text; browsers do not
      name: /^Saved ?: remove Farming Fund from favourites$/,
    });
    expect(button).toHaveTextContent(/^Saved/);
    expect(button).toHaveAttribute('type', 'submit');
    expect(button).toHaveAttribute('form', 'add-favourite-form');
    expect(button).toHaveAttribute('formaction', '/api/favourites/remove');
    expect(button.form).toHaveAttribute('method', 'post');
    expect(button).toHaveAttribute('name', 'grantId');
    expect(button).toHaveAttribute('value', 'grant123');
  });

  it('should put the CSRF token in the favourite form, not the search form', () => {
    const { container } = render(
      <>
        <form action="/grants" method="GET" data-testid="search-form" />
        <FavouriteForm csrfToken="token-123" />
      </>,
    );

    const favouriteForm = container.querySelector('#add-favourite-form');
    expect(favouriteForm.querySelector('input[name="_csrf"]')).toHaveValue(
      'token-123',
    );
    expect(
      container.querySelector('[data-testid="search-form"] input'),
    ).toBeNull();
  });
});
