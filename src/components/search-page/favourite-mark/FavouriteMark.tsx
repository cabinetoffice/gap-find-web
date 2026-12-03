import {
  CSRF_FORM_KEY,
  FAVOURITE_FORM_ID,
  favouriteRoutes,
} from '../../../utils/constants';
import styles from './FavouriteMark.module.css';

/**
 * The form the favourite marks submit. It sits outside the search form so
 * the CSRF token is never added to the search page address.
 */
export const FavouriteForm = ({ csrfToken }: { csrfToken: string }) => (
  <form id={FAVOURITE_FORM_ID} method="post" action={favouriteRoutes.add}>
    <input type="hidden" name={CSRF_FORM_KEY} value={csrfToken} />
  </form>
);

type FavouriteMarkProps = {
  grantId: string;
  grantName: string;
  isFavourite: boolean;
};

const MarkIcon = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    className={styles.icon}
  >
    <path d="M12 20.5L4.2 12.7A4.6 4.6 0 0 1 10.7 6.2L12 7.5l1.3-1.3a4.6 4.6 0 0 1 6.5 6.5z" />
  </svg>
);

/**
 * The "Save this grant" / "Saved" mark beside a grant in search results.
 * Both submit the FavouriteForm (by its id), so they work without JavaScript:
 * "Save this grant" adds the grant, and "Saved" removes it again.
 */
export const FavouriteMark = ({
  grantId,
  grantName,
  isFavourite,
}: FavouriteMarkProps) => {
  if (isFavourite) {
    return (
      <button
        type="submit"
        form={FAVOURITE_FORM_ID}
        formAction={favouriteRoutes.remove}
        name="grantId"
        value={grantId}
        className={`${styles.mark} ${styles.added}`}
        data-cy="cyFavouriteAdded"
      >
        <MarkIcon />
        <span>
          Saved
          <span className="govuk-visually-hidden">
            : remove {grantName} from favourites
          </span>
        </span>
      </button>
    );
  }

  return (
    <button
      type="submit"
      form={FAVOURITE_FORM_ID}
      name="grantId"
      value={grantId}
      className={styles.mark}
      data-cy="cyAddToFavourites"
    >
      <MarkIcon />
      <span>
        Save this grant
        <span className="govuk-visually-hidden">: {grantName}</span>
      </span>
    </button>
  );
};
