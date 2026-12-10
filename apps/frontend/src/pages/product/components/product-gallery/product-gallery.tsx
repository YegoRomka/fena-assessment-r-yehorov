import { useTranslation } from 'react-i18next';

import { useStyles } from './use-product-gallery.styles.ts';

interface ProductGalleryProps {
  imageUrl: string;
  isAvailable: boolean;
}

export function ProductGallery({ imageUrl, isAvailable }: ProductGalleryProps) {
  const { t } = useTranslation();
  const styles = useStyles({ isAvailable });

  return (
    <div className={styles.root()}>
      <img src={imageUrl} alt="" className={styles.image()} />
      {!isAvailable && <span className={styles.badge()}>{t('catalogue.unavailable')}</span>}
    </div>
  );
}
