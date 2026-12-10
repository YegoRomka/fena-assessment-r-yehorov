import { useTranslation } from 'react-i18next';

import { SearchField } from '#ui/search-field/search-field.tsx';

import type { CategoryFilterState, SearchState } from '../../catalogue.types.ts';
import { CategoryFilter } from '../category-filter/category-filter.tsx';
import { useStyles } from './use-search-bar.styles.ts';

interface SearchBarProps {
  search: SearchState;
  categoryFilter: CategoryFilterState;
}

export function SearchBar({ search, categoryFilter }: SearchBarProps) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      <SearchField
        label={t('catalogue.search.label')}
        placeholder={t('catalogue.search.placeholder')}
        value={search.value}
        onChange={search.onChange}
        className={styles.search()}
      />
      {categoryFilter.options.length > 0 && <CategoryFilter {...categoryFilter} />}
    </div>
  );
}
