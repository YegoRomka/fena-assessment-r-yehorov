import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { PATHS } from '#common/routing/paths.ts';
import { Button } from '#ui/button/button.ts';
import { ArrowLeftIcon } from '#ui/icons/icons.tsx';
import { MessagePanel } from '#ui/message-panel/message-panel.tsx';

import { AddToBasket } from './components/add-to-basket/add-to-basket.tsx';
import { ProductGallery } from './components/product-gallery/product-gallery.tsx';
import { ProductSkeleton } from './components/product-skeleton/product-skeleton.tsx';
import { ProductSummary } from './components/product-summary/product-summary.tsx';
import { SignInPrompt } from './components/sign-in-prompt/sign-in-prompt.tsx';
import { useStyles } from './use-product-page.styles.ts';
import { useProductPage } from './use-product-page.ts';

export function ProductPage() {
  const { t } = useTranslation();
  const page = useProductPage();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      <Link to={PATHS.shop} onClick={page.onBack} className={styles.back()}>
        <ArrowLeftIcon />
        {t('product.back')}
      </Link>
      {page.status === 'loading' && <ProductSkeleton />}
      {page.status === 'not-found' && (
        <MessagePanel
          titleLevel="h1"
          title={t('product.notFound.title')}
          description={t('product.notFound.description')}
        />
      )}
      {page.status === 'error' && (
        <MessagePanel
          tone="danger"
          titleLevel="h1"
          title={t('product.error')}
          description={t(page.error.errorCode, { ns: 'errors' })}
          action={
            <Button variant="secondary" onPress={page.error.onRetry}>
              {t('product.retry')}
            </Button>
          }
        />
      )}
      {page.product && (
        <div className={styles.layout()}>
          <ProductGallery imageUrl={page.product.imageUrl} isAvailable={page.product.isAvailable} />
          <div className={styles.details()}>
            <ProductSummary product={page.product} />
            {page.isSignedIn ? <AddToBasket {...page.addToBasket} /> : <SignInPrompt signInState={page.signInState} />}
          </div>
        </div>
      )}
    </div>
  );
}
