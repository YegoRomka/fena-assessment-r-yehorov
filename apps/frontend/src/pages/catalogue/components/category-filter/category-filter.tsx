import { useTranslation } from 'react-i18next';

import { Button } from '#ui/button/button.ts';
import { CloseIcon } from '#ui/icons/icons.tsx';
import { ToggleTags } from '#ui/toggle-tags/toggle-tags.tsx';

import type { CategoryFilterState } from '../../catalogue.types.ts';
import { useStyles } from './use-category-filter.styles.ts';

export function CategoryFilter({ options, selected, hasSelected, onChange, onClear }: CategoryFilterState) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      <ToggleTags label={t('catalogue.categories')} options={options} selected={selected} onChange={onChange} />
      {hasSelected && (
        <Button isIconOnly size="sm" variant="ghost" aria-label={t('catalogue.clearCategories')} onPress={onClear}>
          <CloseIcon className={styles.clearIcon()} />
        </Button>
      )}
    </div>
  );
}
